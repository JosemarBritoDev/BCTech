import {
  Prisma,
  type PrismaClient,
  type ProspeccaoLead,
} from "@/generated/prisma/client";
import { requirePrismaClient } from "@/lib/prisma";
import { logServerError } from "@/lib/security/log";

import { notificarGestor } from "./alertas";
import {
  detectarInteresseNoTexto,
  gerarRespostaConversa,
  type MensagemHistorico,
} from "./conversa";
import { ProspeccaoError } from "./errors";
import { sistemaNoEscopoProspeccao } from "./escopo";
import { isWhatsAppSendConfigured, sendWhatsAppText } from "./gateway";
import { detectarOptOut, normalizarTexto } from "./optout";
import { startOfTodaySaoPaulo } from "./schedule";
import type { MensagemRecebida } from "./webhook-payload";

export type AcaoWebhook =
  | "respondido"
  | "ignorado"
  | "optout"
  | "manual"
  | "handoff"
  | "duplicado";

export type ResultadoWebhook = {
  acao: AcaoWebhook;
};

const MOTIVO_OPTOUT = "Opt-out via WhatsApp";
const PREFIXO_RESPOSTA = "reply:";
const PAUSA_MANUAL_MS = 24 * 60 * 60 * 1000;
const JANELA_ECO_MS = 3 * 60 * 1000;
const JANELA_ANTI_LOOP_MS = 60 * 60 * 1000;
const LIMITE_RECEBIDAS_POR_HORA = 20;
const LIMITE_RESPOSTAS_IA_DIA = 3;
const HISTORICO_MAXIMO = 30;
const HISTORICO_CONTEUDO_MAX = 500;

const MENSAGEM_HANDOFF =
  "Perfeito! Vou chamar o Josemar, especialista da BritosCode.Tech, para continuar essa conversa por aqui. Ele assume o atendimento a partir de agora.";

function chaveResposta(messageId: string): string {
  return `${PREFIXO_RESPOSTA}${messageId}`;
}

function isUniqueViolation(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

async function tocarUltimaInteracao(
  prisma: PrismaClient,
  leadId: string,
  agora: Date,
): Promise<void> {
  await prisma.prospeccaoLead.update({
    where: { id: leadId },
    data: { ultimaInteracao: agora },
  });
}

async function criarClaimResposta(
  prisma: PrismaClient,
  leadId: string,
  messageIdRecebido: string,
  conteudo: string,
  agora: Date,
): Promise<{ id: string } | null> {
  try {
    return await prisma.prospeccaoMensagem.create({
      data: {
        leadId,
        direcao: "ENVIADA",
        autor: "IA",
        conteudo,
        idempotencyKey: chaveResposta(messageIdRecebido),
        messageIdExterno: null,
        criadoEm: agora,
      },
      select: { id: true },
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return null;
    }

    throw error;
  }
}

async function removerClaimResposta(
  prisma: PrismaClient,
  mensagemId: string,
): Promise<void> {
  try {
    await prisma.prospeccaoMensagem.deleteMany({
      where: { id: mensagemId },
    });
  } catch (error) {
    logServerError(
      "[prospeccao] Falha ao remover placeholder de resposta:",
      error,
    );
  }
}

async function registrarMessageIdDoGateway(
  prisma: PrismaClient,
  mensagemId: string,
  messageIdExterno: string | null,
): Promise<void> {
  if (!messageIdExterno) {
    return;
  }

  try {
    await prisma.prospeccaoMensagem.updateMany({
      where: { id: mensagemId, messageIdExterno: null },
      data: { messageIdExterno },
    });
  } catch (error) {
    logServerError(
      "[prospeccao] Falha ao registrar messageId do gateway:",
      error,
    );
  }
}

async function registrarOptOut(
  prisma: PrismaClient,
  lead: ProspeccaoLead,
  agora: Date,
): Promise<void> {
  for (let tentativa = 0; tentativa < 2; tentativa += 1) {
    try {
      await prisma.$transaction([
        prisma.prospeccaoBlacklist.upsert({
          where: { telefone: lead.telefone },
          create: {
            telefone: lead.telefone,
            motivo: MOTIVO_OPTOUT,
          },
          // Preserva o motivo original quando o telefone já estava bloqueado.
          update: {},
        }),
        prisma.prospeccaoLead.update({
          where: { id: lead.id },
          data: {
            status: "BLACKLIST",
            modoAtendimento: "HUMANO",
            pausadoAte: null,
            ultimaInteracao: agora,
          },
        }),
      ]);

      return;
    } catch (error) {
      if (!isUniqueViolation(error) || tentativa === 1) {
        throw error;
      }
    }
  }
}

async function processarMensagemEnviada(
  prisma: PrismaClient,
  lead: ProspeccaoLead,
  mensagem: MensagemRecebida,
  agora: Date,
): Promise<ResultadoWebhook> {
  const existente = await prisma.prospeccaoMensagem.findUnique({
    where: { messageIdExterno: mensagem.messageId },
    select: { id: true },
  });

  if (existente) {
    return { acao: "duplicado" };
  }

  const candidatos = await prisma.prospeccaoMensagem.findMany({
    where: {
      leadId: lead.id,
      direcao: "ENVIADA",
      autor: "IA",
      criadoEm: { gte: new Date(agora.getTime() - JANELA_ECO_MS) },
    },
    select: { id: true, conteudo: true, messageIdExterno: true },
    orderBy: { criadoEm: "desc" },
    take: 10,
  });

  if (mensagem.texto) {
    const textoNormalizado = normalizarTexto(mensagem.texto);
    const eco = candidatos.find(
      (candidato) => normalizarTexto(candidato.conteudo) === textoNormalizado,
    );

    if (eco) {
      if (!eco.messageIdExterno) {
        try {
          await prisma.prospeccaoMensagem.update({
            where: { id: eco.id },
            data: { messageIdExterno: mensagem.messageId },
          });
        } catch (error) {
          if (!isUniqueViolation(error)) {
            throw error;
          }
        }
      }

      return { acao: "duplicado" };
    }
  }

  try {
    await prisma.prospeccaoMensagem.create({
      data: {
        leadId: lead.id,
        direcao: "ENVIADA",
        autor: "HUMANO",
        conteudo: mensagem.texto ?? "[mídia]",
        messageIdExterno: mensagem.messageId,
        criadoEm: agora,
      },
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { acao: "duplicado" };
    }

    throw error;
  }

  await prisma.prospeccaoLead.update({
    where: { id: lead.id },
    data: {
      modoAtendimento: "HUMANO",
      pausadoAte: new Date(agora.getTime() + PAUSA_MANUAL_MS),
      ultimaInteracao: agora,
    },
  });

  return { acao: "manual" };
}

async function carregarHistorico(
  prisma: PrismaClient,
  leadId: string,
): Promise<MensagemHistorico[]> {
  const mensagens = await prisma.prospeccaoMensagem.findMany({
    where: { leadId },
    orderBy: { criadoEm: "desc" },
    take: HISTORICO_MAXIMO,
    select: { autor: true, conteudo: true },
  });

  return mensagens.reverse().map((mensagem) => ({
    autor: mensagem.autor,
    conteudo: mensagem.conteudo.slice(0, HISTORICO_CONTEUDO_MAX),
  }));
}

async function atualizarLeadAposResposta(
  prisma: PrismaClient,
  lead: ProspeccaoLead,
  agora: Date,
): Promise<void> {
  if (
    lead.status === "NA_FILA" ||
    lead.status === "AGENDADO" ||
    lead.status === "ABORDADO"
  ) {
    await prisma.prospeccaoLead.updateMany({
      where: {
        id: lead.id,
        status: { in: ["NA_FILA", "AGENDADO", "ABORDADO"] },
      },
      data: {
        status: "EM_CONVERSA",
        agendadoPara: null,
      },
    });
  }

  await tocarUltimaInteracao(prisma, lead.id, agora);
}

async function processarMensagemRecebida(
  prisma: PrismaClient,
  lead: ProspeccaoLead,
  mensagem: MensagemRecebida,
  agora: Date,
): Promise<ResultadoWebhook> {
  const texto = mensagem.texto;

  if (!texto) {
    await tocarUltimaInteracao(prisma, lead.id, agora);

    return { acao: "ignorado" };
  }

  try {
    await prisma.prospeccaoMensagem.create({
      data: {
        leadId: lead.id,
        direcao: "RECEBIDA",
        autor: "LEAD",
        conteudo: texto,
        messageIdExterno: mensagem.messageId,
        criadoEm: agora,
      },
    });
  } catch (error) {
    if (!isUniqueViolation(error)) {
      throw error;
    }

    const respostaExistente = await prisma.prospeccaoMensagem.findUnique({
      where: { idempotencyKey: chaveResposta(mensagem.messageId) },
      select: { id: true },
    });

    if (respostaExistente) {
      return { acao: "duplicado" };
    }

    // Retry de um processamento que falhou antes de registrar a resposta:
    // segue adiante, pois o claim ainda não existe.
  }

  // Opt-out tem precedência sobre qualquer outro estado, inclusive modo HUMANO.
  if (detectarOptOut(texto)) {
    await registrarOptOut(prisma, lead, agora);

    return { acao: "optout" };
  }

  if (lead.status === "BLACKLIST") {
    await tocarUltimaInteracao(prisma, lead.id, agora);

    return { acao: "ignorado" };
  }

  const blacklist = await prisma.prospeccaoBlacklist.findUnique({
    where: { telefone: lead.telefone },
    select: { id: true },
  });

  if (blacklist) {
    await prisma.prospeccaoLead.update({
      where: { id: lead.id },
      data: { status: "BLACKLIST", ultimaInteracao: agora },
    });

    return { acao: "ignorado" };
  }

  if (
    lead.modoAtendimento === "HUMANO" ||
    (lead.pausadoAte !== null && lead.pausadoAte.getTime() > agora.getTime())
  ) {
    await tocarUltimaInteracao(prisma, lead.id, agora);

    return { acao: "ignorado" };
  }

  if (
    lead.status === "QUENTE_PROPOSTA" ||
    lead.status === "DESCARTADO"
  ) {
    await tocarUltimaInteracao(prisma, lead.id, agora);

    return { acao: "ignorado" };
  }

  const campanha = await prisma.prospeccaoCampanha.findUnique({
    where: { id: lead.campanhaId },
    include: { sistema: true },
  });

  if (
    !campanha ||
    campanha.status !== "ATIVA" ||
    !campanha.sistema ||
    !sistemaNoEscopoProspeccao(campanha.sistema)
  ) {
    await tocarUltimaInteracao(prisma, lead.id, agora);

    return { acao: "ignorado" };
  }

  const sistema = campanha.sistema;

  // Limite anti-banimento: no máximo 3 mensagens da IA por conversa/dia.
  const respostasIaHoje = await prisma.prospeccaoMensagem.count({
    where: {
      leadId: lead.id,
      direcao: "ENVIADA",
      autor: "IA",
      criadoEm: { gte: startOfTodaySaoPaulo(agora) },
    },
  });

  if (respostasIaHoje >= LIMITE_RESPOSTAS_IA_DIA) {
    await prisma.prospeccaoLead.update({
      where: { id: lead.id },
      data: {
        modoAtendimento: "HUMANO",
        pausadoAte: new Date(agora.getTime() + PAUSA_MANUAL_MS),
        ultimaInteracao: agora,
      },
    });

    return { acao: "manual" };
  }

  // Proteção anti-loop: rajadas de mensagens pausam a IA por 24h.
  const recebidasNaUltimaHora = await prisma.prospeccaoMensagem.count({
    where: {
      leadId: lead.id,
      direcao: "RECEBIDA",
      criadoEm: { gte: new Date(agora.getTime() - JANELA_ANTI_LOOP_MS) },
    },
  });

  if (recebidasNaUltimaHora > LIMITE_RECEBIDAS_POR_HORA) {
    await prisma.prospeccaoLead.update({
      where: { id: lead.id },
      data: {
        modoAtendimento: "HUMANO",
        pausadoAte: new Date(agora.getTime() + PAUSA_MANUAL_MS),
        ultimaInteracao: agora,
      },
    });

    return { acao: "ignorado" };
  }

  if (!isWhatsAppSendConfigured()) {
    throw new ProspeccaoError(
      503,
      "GATEWAY_NOT_CONFIGURED",
      "Gateway de WhatsApp não configurado.",
    );
  }

  const historico = await carregarHistorico(prisma, lead.id);
  const gerada = await gerarRespostaConversa({
    sistema: {
      slug: sistema.slug,
      nome: sistema.nome,
      urlSistema: sistema.urlSistema,
      publicoAlvo: sistema.publicoAlvo,
      doresResolvidas: sistema.doresResolvidas,
      instrucoesSdr: sistema.instrucoesSdr,
    },
    lead: {
      nomeEmpresa: lead.nomeEmpresa,
      cidade: campanha.cidade,
      temSite: lead.temSite,
      ganchoAbordagem: lead.ganchoAbordagem,
      nichoBusca: campanha.nichoBusca,
    },
    historico,
    mensagemAtual: texto,
  });

  // Rechecagem antes do envio: uma intervenção manual ou opt-out pode ter
  // acontecido durante a chamada do modelo.
  const estadoAtual = await prisma.prospeccaoLead.findUnique({
    where: { id: lead.id },
    select: {
      modoAtendimento: true,
      pausadoAte: true,
      status: true,
    },
  });

  if (
    !estadoAtual ||
    estadoAtual.modoAtendimento === "HUMANO" ||
    (estadoAtual.pausadoAte !== null &&
      estadoAtual.pausadoAte.getTime() > agora.getTime()) ||
    estadoAtual.status === "BLACKLIST" ||
    estadoAtual.status === "QUENTE_PROPOSTA" ||
    estadoAtual.status === "DESCARTADO"
  ) {
    return { acao: "ignorado" };
  }

  // Classificação: curiosidade, pedido de link e respostas sobre a rotina
  // continuam em EM_CONVERSA e recebem a URL oficial pela IA. Apenas sinais
  // explícitos de compra (preço, proposta, reunião, especialista) disparam
  // handoff para QUENTE_PROPOSTA.
  const temInteresse =
    gerada.interesse !== "NENHUM" || detectarInteresseNoTexto(texto);

  if (temInteresse) {
    const claim = await criarClaimResposta(
      prisma,
      lead.id,
      mensagem.messageId,
      MENSAGEM_HANDOFF,
      agora,
    );

    if (!claim) {
      return { acao: "duplicado" };
    }

    let transicao;

    try {
      transicao = await prisma.prospeccaoLead.updateMany({
        where: {
          id: lead.id,
          modoAtendimento: "IA",
          status: { notIn: ["QUENTE_PROPOSTA", "DESCARTADO", "BLACKLIST"] },
        },
        data: {
          status: "QUENTE_PROPOSTA",
          modoAtendimento: "HUMANO",
          pausadoAte: null,
          agendadoPara: null,
          ultimaInteracao: agora,
        },
      });
    } catch (error) {
      await removerClaimResposta(prisma, claim.id);
      throw error;
    }

    if (transicao.count === 0) {
      await removerClaimResposta(prisma, claim.id);
      return { acao: "ignorado" };
    }

    try {
      const envio = await sendWhatsAppText({
        phone: lead.telefone,
        message: MENSAGEM_HANDOFF,
      });

      await registrarMessageIdDoGateway(prisma, claim.id, envio.messageId);
    } catch (error) {
      await removerClaimResposta(prisma, claim.id);
      logServerError(
        "[prospeccao] Falha ao enviar mensagem de handoff:",
        error,
      );
    }

    // O alerta é independente do envio ao lead: o humano já pode assumir.
    await notificarGestor({
      telefoneLead: lead.telefone,
      nomeEmpresa: lead.nomeEmpresa,
      nomeCampanha: campanha.nome,
      cidade: campanha.cidade,
      resumo: gerada.resumo || texto,
    });

    return { acao: "handoff" };
  }

  const claim = await criarClaimResposta(
    prisma,
    lead.id,
    mensagem.messageId,
    gerada.resposta,
    agora,
  );

  if (!claim) {
    return { acao: "duplicado" };
  }

  let envio: { messageId: string | null };

  try {
    envio = await sendWhatsAppText({
      phone: lead.telefone,
      message: gerada.resposta,
    });
  } catch (error) {
    await removerClaimResposta(prisma, claim.id);
    throw error;
  }

  await registrarMessageIdDoGateway(prisma, claim.id, envio.messageId);
  await atualizarLeadAposResposta(prisma, lead, agora);

  return { acao: "respondido" };
}

/**
 * Processa uma mensagem já normalizada. Nunca responde números desconhecidos e
 * nunca lança erro para eventos ignorados; falhas de gateway ou banco sobem
 * como `ProspeccaoError` para a rota decidir o status HTTP.
 */
export async function processarMensagemWhatsApp(
  mensagem: MensagemRecebida,
): Promise<ResultadoWebhook> {
  const prisma = requirePrismaClient();
  const agora = new Date();

  const lead = await prisma.prospeccaoLead.findUnique({
    where: { telefone: mensagem.telefone },
  });

  if (!lead) {
    return { acao: "ignorado" };
  }

  if (mensagem.fromMe) {
    return processarMensagemEnviada(prisma, lead, mensagem, agora);
  }

  return processarMensagemRecebida(prisma, lead, mensagem, agora);
}
