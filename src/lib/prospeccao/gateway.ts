import { ProspeccaoError } from "./errors";
import { fetchWithTimeout, isAbortError } from "./http";

const GATEWAY_SEND_TIMEOUT_MS = 12_000;

export type WhatsAppSendInput = {
  phone: string;
  message: string;
};

export type WhatsAppSendResult = {
  messageId: string | null;
};

export function isWhatsAppSendConfigured(): boolean {
  return Boolean(process.env.WHATSAPP_GATEWAY_URL?.trim());
}

function buildSendEndpoint(): string {
  const baseUrl = process.env.WHATSAPP_GATEWAY_URL?.trim();

  if (!baseUrl) {
    throw new ProspeccaoError(
      503,
      "GATEWAY_NOT_CONFIGURED",
      "Gateway de WhatsApp não configurado.",
    );
  }

  const instanceName =
    process.env.WHATSAPP_INSTANCE_NAME?.trim() || "bctech-prospeccao";
  const sendPath =
    process.env.WHATSAPP_GATEWAY_SEND_PATH?.trim() ||
    `/message/sendText/${instanceName}`;
  const normalizedPath = sendPath.startsWith("/") ? sendPath : `/${sendPath}`;

  return `${baseUrl.replace(/\/+$/, "")}${normalizedPath}`;
}

function extractMessageId(json: unknown): string | null {
  if (!json || typeof json !== "object") {
    return null;
  }

  const payload = json as Record<string, unknown>;
  const key =
    payload.key && typeof payload.key === "object"
      ? (payload.key as Record<string, unknown>)
      : null;
  const messageId = key?.id ?? payload.messageId ?? payload.id;

  return typeof messageId === "string" && messageId.trim()
    ? messageId.trim()
    : null;
}

function isExplicitFailure(json: unknown): boolean {
  return (
    Boolean(json) &&
    typeof json === "object" &&
    (json as Record<string, unknown>).ok === false
  );
}

/**
 * Envia texto pelo gateway externo de WhatsApp. Nunca marca sucesso sem HTTP
 * 2xx e nunca aceita `ok: false` como envio concluído.
 */
export async function sendWhatsAppText(
  input: WhatsAppSendInput,
): Promise<WhatsAppSendResult> {
  const endpoint = buildSendEndpoint();
  const token = process.env.WHATSAPP_GATEWAY_TOKEN?.trim() || null;

  let response: Response;

  try {
    response = await fetchWithTimeout(
      endpoint,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { apikey: token } : {}),
        },
        body: JSON.stringify({
          number: input.phone,
          text: input.message,
        }),
      },
      GATEWAY_SEND_TIMEOUT_MS,
    );
  } catch (error) {
    if (isAbortError(error)) {
      throw new ProspeccaoError(
        502,
        "GATEWAY_TIMEOUT",
        "Tempo esgotado ao enviar a mensagem pelo gateway de WhatsApp.",
      );
    }

    throw new ProspeccaoError(
      502,
      "GATEWAY_SEND_FAILED",
      "Não foi possível enviar a mensagem pelo gateway de WhatsApp.",
    );
  }

  if (!response.ok) {
    throw new ProspeccaoError(
      502,
      "GATEWAY_SEND_FAILED",
      "Não foi possível enviar a mensagem pelo gateway de WhatsApp.",
    );
  }

  const text = await response.text();

  if (!text.trim()) {
    return { messageId: null };
  }

  let json: unknown;

  try {
    json = JSON.parse(text) as unknown;
  } catch {
    // Gateway pode responder 2xx com texto simples; o HTTP 2xx é o aceite.
    return { messageId: null };
  }

  if (isExplicitFailure(json)) {
    throw new ProspeccaoError(
      502,
      "GATEWAY_SEND_FAILED",
      "Não foi possível enviar a mensagem pelo gateway de WhatsApp.",
    );
  }

  return { messageId: extractMessageId(json) };
}