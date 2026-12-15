import { Prisma, type PrismaClient } from "@/generated/prisma/client";
import { requirePrismaClient } from "@/lib/prisma";
import { logServerError } from "@/lib/security/log";

import { ProspeccaoError } from "./errors";
import {
  SISTEMA_PROSPECCAO_PERMITIDO,
  sistemaNoEscopoProspeccao,
} from "./escopo";
import { isWhatsAppSendConfigured, sendWhatsAppText } from "./gateway";
import { carregarJanelaComercial, type JanelaComercial } from "./janela-comercial";
import {
  isWithinBusinessWindow,
  loadHolidays,
  planNextSlotAfter,
} from "./schedule";
import {
  gerarMensagemInicial,
  type SdrEtapaCadencia,
  type SdrLeadInput,
  type SdrSistemaInput,
} from "./sdr";

const MAX_LEADS_POR_EXECUCAO_CRON = 5;
const TOLERANCIA_ANTECIPACAO_MS = 60 * 1000;

type LeadComRelacoes = {
  id: string;
  telefone: string;
  nomeEmpresa: string;
  temSite: boolean;
  ganchoAbordagem: string | null;
  status: string;
  modoAtendimento: string;
  agendadoPara: Date | null;
  pausadoAte: Date | null;
  campanha: {
    status: string;
    nichoBusca: string;
    cidade: string;
    sistema: {
      slug: string;
      nome: string;
      urlSistema: string;
      publicoAlvo: string;
      doresResolvidas: string;
      instrucoesSdr: string;
      ativo: boolean;
    };
  };
};

type ResultadoLead =
  | "enviado"
  | "blacklist"
  | "pausa"
  | "foraJanela"
  | "jaEnviado"
  | "campanhaInativa"
  | "sistemaForaDeEscopo"
  | "statusInvalido"
  | "dryRun";

export type DispararIgnorados = {
  blacklist: number;
  pausa: number;
  foraJanela: number;
  jaEnviado: number;
  campanhaInativa: number;
  sistemaForaDeEscopo: number;
  statusInvalido: number;
};

export type DispararResultado = {
  ok: true;
  modo: "qstash" | "cron";
  dryRun: boolean;
  processados: number;
  enviados: number;
  previews: number;
  ignorados: DispararIgnorados;
  erros: number;
};

function isDryRunEnabled(): boolean {
  return process.env.PROSPECCAO_DRY_RUN?.trim().toLowerCase() === "true";
}

function criarResumo(modo: DispararResultado["modo"]): DispararResultado {
  return {
    ok: true,
    modo,
    dryRun: isDryRunEnabled(),
    processados: 0,
    enviados: 0,
    previews: 0,
    ignorados: {
      blacklist: 0,
      pausa: 0,
      foraJanela: 0,
      jaEnviado: 0,
      campanhaInativa: 0,
      sistemaForaDeEscopo: 0,
      statusInvalido: 0,
    },
    erros: 0,
  };
}

function aplicarStatus(
  resumo: DispararResultado,
  status: ResultadoLead,
): void {
  switch (status) {
    case "enviado":
      resumo.enviados += 1;
      break;
    case "blacklist":
      resumo.ignorados.blacklist += 1;
      break;
    case "pausa":
      resumo.ignorados.pausa += 1;
      break;
    case "foraJanela":
      resumo.ignorados.foraJanela += 1;
      break;
    case "jaEnviado":
      resumo.ignorados.jaEnviado += 1;
      break;
    case "campanhaInativa":
      resumo.ignorados.campanhaInativa += 1;
      break;
    case "sistemaForaDeEscopo":
      resumo.ignorados.sistemaForaDeEscopo += 1;
      break;
    case "statusInvalido":
      resumo.ignorados.statusInvalido += 1;
      break;
    case "dryRun":
      resumo.previews += 1;
      break;
  }
}

function montarSistema(lead: LeadComRelacoes): SdrSistemaInput {
  return {
    slug: lead.campanha.sistema.slug,
    nome: lead.campanha.sistema.nome,
    urlSistema: lead.campanha.sistema.urlSistema,
    publicoAlvo: lead.campanha.sistema.publicoAlvo,
    doresResolvidas: lead.campanha.sistema.doresResolvidas,
    instrucoesSdr: lead.campanha.sistema.instrucoesSdr,
  };
}

function montarLead(lead: LeadComRelacoes): SdrLeadInput {
  return {
    nomeEmpresa: lead.nomeEmpresa,
    cidade: lead.campanha.cidade,
    temSite: lead.temSite,
    ganchoAbordagem: lead.ganchoAbordagem,
    nichoBusca: lead.campanha.nichoBusca,
  };
}

async function resolverEtapaCadencia(
  prisma: PrismaClient,
  leadId: string,
): Promise<{
  etapa: SdrEtapaCadencia | null;
  ultimaCriadaEm: Date | null;
  jaRespondeu: boolean;
}> {
  const mensagens = await prisma.prospeccaoMensagem.findMany({
    where: { leadId },
    orderBy: { criadoEm: "desc" },
    select: {
      direcao: true,
      idempotencyKey: true,
      criadoEm: true,
    },
  });

  const jaRespondeu = mensagens.some((m) => m.direcao === "RECEBIDA");
  const ultimaCriadaEm = mensagens[0]?.criadoEm ?? null;
  const keys = new Set(
    mensagens
      .map((m) => m.idempotencyKey)
      .filter((k): k is string => Boolean(k)),
  );

  if (!keys.has(`initial:${leadId}`)) {
    return { etapa: "initial", ultimaCriadaEm, jaRespondeu };
  }

  if (!keys.has(`followup1:${leadId}`)) {
    return { etapa: "followup1", ultimaCriadaEm, jaRespondeu };
  }

  if (!keys.has(`followup2:${leadId}`)) {
    return { etapa: "followup2", ultimaCriadaEm, jaRespondeu };
  }

  return { etapa: null, ultimaCriadaEm, jaRespondeu };
}

async function processarLead(
  prisma: PrismaClient,
  lead: LeadComRelacoes,
  now: Date,
  holidays: Set<string>,
  dryRun: boolean,
  janela: JanelaComercial,
): Promise<ResultadoLead> {
  if (
    lead.status !== "AGENDADO" ||
    !lead.agendadoPara ||
    lead.agendadoPara.getTime() > now.getTime() + TOLERANCIA_ANTECIPACAO_MS
  ) {
    return "statusInvalido";
  }

  if (lead.campanha.status !== "ATIVA") {
    return "campanhaInativa";
  }

  if (!sistemaNoEscopoProspeccao(lead.campanha.sistema)) {
    return "sistemaForaDeEscopo";
  }

  if (lead.modoAtendimento !== "IA") {
    return "pausa";
  }

  if (lead.pausadoAte && lead.pausadoAte.getTime() > now.getTime()) {
    await prisma.prospeccaoLead.update({
      where: { id: lead.id },
      data: {
        agendadoPara: planNextSlotAfter(lead.pausadoAte, now, holidays, undefined, janela),
      },
    });

    return "pausa";
  }

  if (!isWithinBusinessWindow(now, holidays, janela)) {
    await prisma.prospeccaoLead.update({
      where: { id: lead.id },
      data: {
        agendadoPara: planNextSlotAfter(null, now, holidays, undefined, janela),
      },
    });

    return "foraJanela";
  }

  const blacklist = await prisma.prospeccaoBlacklist.findUnique({
    where: { telefone: lead.telefone },
    select: { id: true },
  });

  if (blacklist) {
    await prisma.prospeccaoLead.update({
      where: { id: lead.id },
      data: {
        status: "BLACKLIST",
        agendadoPara: null,
      },
    });

    return "blacklist";
  }

  const { etapa, ultimaCriadaEm, jaRespondeu } = await resolverEtapaCadencia(
    prisma,
    lead.id,
  );

  if (jaRespondeu) {
    await prisma.prospeccaoLead.updateMany({
      where: { id: lead.id, status: "AGENDADO" },
      data: {
        status: "EM_CONVERSA",
        agendadoPara: null,
      },
    });

    return "jaEnviado";
  }

  if (!etapa) {
    await prisma.prospeccaoLead.updateMany({
      where: { id: lead.id, status: "AGENDADO" },
      data: {
        status: "ABORDADO",
        agendadoPara: null,
        ...(ultimaCriadaEm ? { ultimaInteracao: ultimaCriadaEm } : {}),
      },
    });

    return "jaEnviado";
  }

  const idempotencyKey = `${etapa}:${lead.id}`;
  const mensagemGerada = await gerarMensagemInicial(
    montarSistema(lead),
    montarLead(lead),
    etapa,
  );

  if (dryRun) {
    await prisma.prospeccaoLead.update({
      where: { id: lead.id },
      data: {
        agendadoPara: planNextSlotAfter(null, now, holidays, undefined, janela),
      },
    });

    return "dryRun";
  }

  let mensagem: { id: string };

  try {
    mensagem = await prisma.prospeccaoMensagem.create({
      data: {
        leadId: lead.id,
        direcao: "ENVIADA",
        autor: "IA",
        conteudo: mensagemGerada.mensagem,
        idempotencyKey,
      },
      select: { id: true },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return "jaEnviado";
    }

    throw error;
  }

  let envio: { messageId: string | null };

  try {
    envio = await sendWhatsAppText({
      phone: lead.telefone,
      message: mensagemGerada.mensagem,
    });
  } catch (error) {
    try {
      await prisma.prospeccaoMensagem.deleteMany({
        where: { id: mensagem.id },
      });
    } catch (cleanupError) {
      logServerError(
        "[prospeccao] Falha ao remover placeholder de mensagem:",
        cleanupError,
      );
    }

    throw error;
  }

  if (envio.messageId) {
    try {
      await prisma.prospeccaoMensagem.update({
        where: { id: mensagem.id },
        data: { messageIdExterno: envio.messageId },
      });
    } catch (error) {
      logServerError(
        "[prospeccao] Falha ao registrar messageId do gateway:",
        error,
      );
    }
  }

  await prisma.prospeccaoLead.update({
    where: { id: lead.id },
    data: {
      status: "ABORDADO",
      agendadoPara: null,
      ultimaInteracao: new Date(),
    },
  });

  return "enviado";
}

/**
 * Dispara a mensagem da etapa atual da cadência (abertura, followup1 ou
 * followup2) para um lead (modo QStash) ou até 5 leads agendados vencidos (modo Cron).
 */
export async function dispararProspeccao(options: {
  leadId?: string;
} = {}): Promise<DispararResultado> {
  const dryRun = isDryRunEnabled();

  if (!dryRun && !isWhatsAppSendConfigured()) {
    throw new ProspeccaoError(
      503,
      "GATEWAY_NOT_CONFIGURED",
      "Gateway de WhatsApp não configurado. Nenhuma mensagem foi enviada.",
    );
  }

  const prisma = requirePrismaClient();
  const now = new Date();
  const holidays = loadHolidays();
  const janela = await carregarJanelaComercial();
  const modo = options.leadId ? "qstash" : "cron";
  const resumo = criarResumo(modo);

  if (options.leadId) {
    const lead = await prisma.prospeccaoLead.findUnique({
      where: { id: options.leadId },
      include: { campanha: { include: { sistema: true } } },
    });

    if (!lead) {
      throw new ProspeccaoError(
        404,
        "LEAD_NOT_FOUND",
        "Lead não encontrado.",
      );
    }

    resumo.processados = 1;
    const status = await processarLead(
      prisma,
      lead,
      now,
      holidays,
      dryRun,
      janela,
    );
    aplicarStatus(resumo, status);

    return resumo;
  }

  const leads = await prisma.prospeccaoLead.findMany({
    where: {
      status: "AGENDADO",
      agendadoPara: { lte: now },
      // Trava de escopo: nem leads de campanhas antigas de outros sistemas são
      // carregados no modo Cron.
      campanha: {
        status: "ATIVA",
        sistema: { ativo: true, slug: SISTEMA_PROSPECCAO_PERMITIDO },
      },
    },
    orderBy: { agendadoPara: "asc" },
    take: MAX_LEADS_POR_EXECUCAO_CRON,
    include: { campanha: { include: { sistema: true } } },
  });

  resumo.processados = leads.length;

  for (const lead of leads) {
    try {
      const status = await processarLead(
        prisma,
        lead,
        now,
        holidays,
        dryRun,
        janela,
      );
      aplicarStatus(resumo, status);
    } catch (error) {
      resumo.erros += 1;
      logServerError("[prospeccao] Falha ao disparar lead agendado:", error);
    }
  }

  return resumo;
}
