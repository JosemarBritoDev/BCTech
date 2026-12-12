import { normalizePhone } from "./phone";
import {
  evolutionWebhookSchema,
  wppConnectWebhookSchema,
} from "./webhook-schemas";

/**
 * Normalização dos webhooks de WhatsApp. A saída é sempre a mesma,
 * independentemente do provedor (WPPConnect ou Evolution API). Mensagens que
 * não são conversa 1:1 (grupos, status, broadcast e canais) retornam `null`.
 */

export type ProvedorWhatsApp = "WPPCONNECT" | "EVOLUTION";

export type MensagemRecebida = {
  provedor: ProvedorWhatsApp;
  fromMe: boolean;
  /** Telefone normalizado no formato `55DDDNUMERO`. */
  telefone: string;
  /** Texto recebido ou `null` para mídia sem legenda. */
  texto: string | null;
  messageId: string;
  timestamp: Date | null;
  pushName?: string;
};

const MAX_TEXTO = 2_000;
const MAX_PUSH_NAME = 120;
const TOLERANCIA_FUTURO_MS = 5 * 60 * 1000;
const JANELA_PASSADO_MS = 7 * 24 * 60 * 60 * 1000;

const EVENTOS_WPPCONNECT = new Set([
  "onmessage",
  "onmessage_create",
  "message",
]);

const EVENTOS_EVOLUTION = new Set(["messages.upsert"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function limitarTexto(value: string): string | null {
  const texto = value.trim();

  return texto ? texto.slice(0, MAX_TEXTO) : null;
}

function isJidIgnorado(jid: string): boolean {
  const lower = jid.toLowerCase();

  return (
    lower.endsWith("@g.us") ||
    lower.includes("@broadcast") ||
    lower.endsWith("@newsletter") ||
    lower.startsWith("status@")
  );
}

function isJidLid(jid: string): boolean {
  return jid.toLowerCase().endsWith("@lid");
}

/**
 * Converte um JID do WhatsApp em telefone normalizado. Remove o sufixo de
 * device (`5511999999999:12@s.whatsapp.net`) e aceita apenas os domínios de
 * conversa individual (`s.whatsapp.net` e `c.us`).
 */
export function extrairTelefoneDeJid(jid: string | null | undefined): string | null {
  if (!jid) {
    return null;
  }

  const value = jid.trim();
  const at = value.lastIndexOf("@");

  if (at <= 0) {
    return null;
  }

  const dominio = value.slice(at + 1).toLowerCase();

  if (dominio !== "s.whatsapp.net" && dominio !== "c.us") {
    return null;
  }

  const usuario = value.slice(0, at).split(":")[0] ?? "";

  return normalizePhone(usuario);
}

/**
 * Aceita timestamps em segundos ou milissegundos. Valores implausíveis
 * (mais de 5 minutos no futuro ou mais de 7 dias no passado) viram `null`.
 */
export function converterTimestamp(raw: unknown): Date | null {
  let valor: number | null = null;

  if (typeof raw === "number" && Number.isFinite(raw)) {
    valor = raw;
  } else if (
    typeof raw === "string" &&
    /^\d+(?:\.\d+)?$/.test(raw.trim())
  ) {
    valor = Number(raw.trim());
  }

  if (valor === null || !Number.isFinite(valor) || valor <= 0) {
    return null;
  }

  const milissegundos = valor < 1_000_000_000_000 ? valor * 1_000 : valor;
  const agora = Date.now();

  if (
    milissegundos > agora + TOLERANCIA_FUTURO_MS ||
    milissegundos < agora - JANELA_PASSADO_MS
  ) {
    return null;
  }

  return new Date(milissegundos);
}

function extrairIdWppConnect(raw: unknown): {
  messageId: string | null;
  fromMe: boolean;
} {
  if (typeof raw === "string") {
    return { messageId: raw.trim() || null, fromMe: false };
  }

  if (!isRecord(raw)) {
    return { messageId: null, fromMe: false };
  }

  const serialized =
    typeof raw._serialized === "string" ? raw._serialized.trim() : "";
  const id = typeof raw.id === "string" ? raw.id.trim() : "";

  return {
    messageId: serialized || id || null,
    fromMe: raw.fromMe === true,
  };
}

function extrairTextoWppConnect(
  body: unknown,
  content: unknown,
): string | null {
  for (const candidato of [body, content]) {
    if (typeof candidato === "string") {
      const texto = limitarTexto(candidato);

      if (texto) {
        return texto;
      }
    }
  }

  return null;
}

function extrairTextoEvolution(message: unknown): string | null {
  if (!isRecord(message)) {
    return null;
  }

  const extended = isRecord(message.extendedTextMessage)
    ? message.extendedTextMessage.text
    : undefined;
  const buttons = isRecord(message.buttonsResponseMessage)
    ? message.buttonsResponseMessage.selectedDisplayText
    : undefined;
  const list = isRecord(message.listResponseMessage)
    ? message.listResponseMessage.title
    : undefined;
  const template = isRecord(message.templateButtonReplyMessage)
    ? message.templateButtonReplyMessage.selectedDisplayText
    : undefined;

  for (const candidato of [
    message.conversation,
    extended,
    buttons,
    list,
    template,
  ]) {
    if (typeof candidato === "string") {
      const texto = limitarTexto(candidato);

      if (texto) {
        return texto;
      }
    }
  }

  return null;
}

function normalizarWppConnect(payload: unknown): MensagemRecebida | null {
  const parsed = wppConnectWebhookSchema.safeParse(payload);

  if (!parsed.success) {
    return null;
  }

  const { event, data } = parsed.data;
  const evento = event?.trim().toLowerCase();

  if (evento && !EVENTOS_WPPCONNECT.has(evento)) {
    return null;
  }

  const idInfo = extrairIdWppConnect(data.id);

  if (!idInfo.messageId) {
    return null;
  }

  const fromMe = data.fromMe === true || idInfo.fromMe;
  const jid = fromMe ? data.to : data.from;

  if (!jid || isJidIgnorado(jid) || isJidLid(jid)) {
    return null;
  }

  const telefone = extrairTelefoneDeJid(jid);

  if (!telefone) {
    return null;
  }

  return {
    provedor: "WPPCONNECT",
    fromMe,
    telefone,
    texto: extrairTextoWppConnect(data.body, data.content),
    messageId: idInfo.messageId,
    timestamp: converterTimestamp(data.timestamp),
  };
}

function resolverJidEvolution(
  remoteJid: string | undefined,
  remoteJidAlt: string | undefined,
): string | null {
  if (!remoteJid) {
    return remoteJidAlt &&
      !isJidIgnorado(remoteJidAlt) &&
      !isJidLid(remoteJidAlt)
      ? remoteJidAlt
      : null;
  }

  if (isJidIgnorado(remoteJid)) {
    return null;
  }

  if (isJidLid(remoteJid)) {
    return remoteJidAlt &&
      !isJidIgnorado(remoteJidAlt) &&
      !isJidLid(remoteJidAlt)
      ? remoteJidAlt
      : null;
  }

  return remoteJid;
}

function normalizarEvolution(payload: unknown): MensagemRecebida | null {
  const parsed = evolutionWebhookSchema.safeParse(payload);

  if (!parsed.success) {
    return null;
  }

  const { event, data } = parsed.data;
  const evento = event?.trim().toLowerCase().replace(/_/g, ".");

  if (evento && !EVENTOS_EVOLUTION.has(evento)) {
    return null;
  }

  const messageId = data.key.id?.trim();

  if (!messageId) {
    return null;
  }

  const jid = resolverJidEvolution(
    data.key.remoteJid,
    data.key.remoteJidAlt,
  );

  if (!jid) {
    return null;
  }

  const telefone = extrairTelefoneDeJid(jid);

  if (!telefone) {
    return null;
  }

  const fromMe = data.key.fromMe === true || data.fromMe === true;
  const pushName = data.pushName?.trim()
    ? data.pushName.trim().slice(0, MAX_PUSH_NAME)
    : undefined;

  return {
    provedor: "EVOLUTION",
    fromMe,
    telefone,
    texto: extrairTextoEvolution(data.message),
    messageId,
    timestamp: converterTimestamp(data.messageTimestamp),
    ...(pushName ? { pushName } : {}),
  };
}

/**
 * Normaliza um payload de webhook de qualquer provedor suportado.
 * Retorna `null` (sem lançar erro) para eventos que não são mensagem 1:1.
 */
export function normalizarPayloadWhatsApp(
  payload: unknown,
): MensagemRecebida | null {
  if (!isRecord(payload)) {
    return null;
  }

  const data = payload.data;

  if (!isRecord(data)) {
    return null;
  }

  if (isRecord(data.key)) {
    const evolution = normalizarEvolution(payload);

    if (evolution) {
      return evolution;
    }
  }

  return normalizarWppConnect(payload);
}
