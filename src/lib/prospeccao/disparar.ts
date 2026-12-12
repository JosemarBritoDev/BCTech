import { Prisma, type PrismaClient } from "@/generated/prisma/client";
import { requirePrismaClient } from "@/lib/prisma";
import { logServerError } from "@/lib/security/log";

import { ProspeccaoError } from "./errors";
import { isWhatsAppSendConfigured, sendWhatsAppText } from "./gateway";
import {
  isWithinBusinessWindow,
  loadHolidays,
  planNextSlotAfter,
} from "./schedule";
import {
  gerarMensagemInicial,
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
  | "statusInvalido"
  | "dryRun";

export type DispararIgnorados = {
  blacklist: number;
  pausa: number;
  foraJanela: number;
  jaEnviado: number;
  campanhaInativa: number;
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

async function processarLead(
  prisma: PrismaClient,
  lead: LeadComRelacoes,
  now: Date,
  holidays: Set<string>,
  dryRun: boolean,
): Promise<ResultadoLead> {
  if (
    lead.status !== "AGENDADO" ||
    !lead.agendadoPara ||
    lead.agendadoPara.getTime() > now.getTime() + TOLERANCIA_ANTECIPACAO_MS
  ) {
    return "statusInvalido";
  }

  if (
    lead.campanha.status !== "ATIVA" ||
    !lead.campanha.sistema.ativo
  ) {
    return "campanhaInativa";
  }

  // Modo humano: a IA não envia; o lead permanece agendado para revisão.
  if (lead.modoAtendimento !== "IA") {
    return "pausa";
  }

  if (lead.pausadoAte && lead.pausadoAte.getTime() > now.getTime()) {
    await prisma.prospeccaoLead.update({
      where: { id: lead.id },
      data: {
        agendadoPara: planNextSlotAfter(lead.pausadoAte, now, holidays),
      },
    });

    return "pausa";
  }

  if (!isWithinBusinessWindow(now, holidays)) {
    await prisma.prospeccaoLead.update({
      where: { id: lead.id },
      data: {
        agendadoPara: planNextSlotAfter(null, now, holidays),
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

  const mensagemExistente = await prisma.prospeccaoMensagem.findUnique({
    where: { idempotencyKey: `initial:${lead.id}` },
    select: { id: true, criadoEm: true },
  });

  if (mensagemExistente) {
    await prisma.prospeccaoLead.updateMany({
      where: { id: lead.id, status: "AGENDADO" },
      data: {
        status: "ABORDADO",
        ultimaInteracao: mensagemExistente.criadoEm,
      },
    });

    return "jaEnviado";
  }

  const mensagemGerada = await gerarMensagemInicial(
    montarSistema(lead),
    montarLead(lead),
  );

  if (dryRun) {
    // Prévia: exercita geração, blacklist, janela e idempotência, mas não
    // persiste mensagem, não chama o gateway e não marca o lead como abordado.
    await prisma.prospeccaoLead.update({
      where: { id: lead.id },
      data: {
        agendadoPara: planNextSlotAfter(null, now, holidays),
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
        idempotencyKey: `initial:${lead.id}`,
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
      ultimaInteracao: new Date(),
    },
  });

  return "enviado";
}

/**
 * Dispara a mensagem inicial de um lead (modo QStash) ou de até 5 leads
 * agendados vencidos (modo Cron). Revalida campanha, janela, pausa, blacklist e
 * idempotência antes de qualquer envio. Com `PROSPECCAO_DRY_RUN=true`, gera a
 * mensagem, reagenda o lead e não envia nem grava histórico.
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
    );
    aplicarStatus(resumo, status);

    return resumo;
  }

  const leads = await prisma.prospeccaoLead.findMany({
    where: {
      status: "AGENDADO",
      agendadoPara: { lte: now },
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
      );
      aplicarStatus(resumo, status);
    } catch (error) {
      resumo.erros += 1;
      logServerError("[prospeccao] Falha ao disparar lead agendado:", error);
    }
  }

  return resumo;
}
