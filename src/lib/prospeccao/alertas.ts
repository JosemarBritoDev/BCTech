import { logServerError } from "@/lib/security/log";
import { SITE } from "@/lib/site";

import { ProspeccaoError } from "./errors";
import { sendWhatsAppText } from "./gateway";
import { normalizePhone } from "./phone";

const LIMITE_RESUMO = 300;

export type AlertaGestorInput = {
  telefoneLead: string;
  nomeEmpresa: string;
  nomeCampanha: string;
  cidade: string;
  resumo: string;
};

export function sanitizarResumoAlerta(value: string): string {
  return value
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, LIMITE_RESUMO)
    .trim();
}

function valorOuPadrao(value: string | null | undefined, padrao: string): string {
  const limpo = value?.replace(/\s+/g, " ").trim();

  return limpo || padrao;
}

/**
 * Monta o alerta operacional enviado ao WhatsApp do gestor. É uma mensagem
 * interna para número allowlisted, não marketing, e não inclui histórico,
 * documentos ou dados sensíveis.
 */
export function montarMensagemAlerta(input: AlertaGestorInput): string {
  const telefone = normalizePhone(input.telefoneLead);
  const linhas = [
    "*BCTech_Leads*",
    "",
    `Empresa: ${valorOuPadrao(input.nomeEmpresa, "não informada")}`,
    `Telefone: ${telefone || "não informado"}`,
    `Campanha: ${valorOuPadrao(input.nomeCampanha, "não informada")}`,
    `Cidade: ${valorOuPadrao(input.cidade, "não informada")}`,
    `Resumo: ${sanitizarResumoAlerta(input.resumo) || "sem resumo"}`,
  ];

  if (telefone) {
    linhas.push(`Conversa: https://wa.me/${telefone}`);
  }

  return linhas.join("\n");
}

/**
 * Envia o alerta ao gestor. Nunca lança: uma falha aqui não pode derrubar o
 * fluxo de handoff, que já pausou a IA. O telefone, o conteúdo e o resumo
 * jamais são registrados em log.
 */
export async function notificarGestor(
  input: AlertaGestorInput,
): Promise<boolean> {
  const telefoneGestor = normalizePhone(
    process.env.GESTOR_WHATSAPP_NUMBER?.trim() || SITE.whatsappNumber,
  );

  if (!telefoneGestor) {
    logServerError(
      "[prospeccao] GESTOR_WHATSAPP_NUMBER ausente ou inválida e WhatsApp oficial indisponível. Alerta não enviado.",
      { code: "GESTOR_WHATSAPP_INVALID" },
    );

    return false;
  }

  try {
    await sendWhatsAppText({
      phone: telefoneGestor,
      message: montarMensagemAlerta(input),
    });

    return true;
  } catch (error) {
    logServerError("[prospeccao] Falha ao enviar alerta ao gestor.", {
      code:
        error instanceof ProspeccaoError
          ? error.code
          : "GESTOR_ALERTA_FAILED",
    });

    return false;
  }
}
