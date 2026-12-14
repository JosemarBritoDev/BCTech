import { randomInt } from "node:crypto";

import { ProspeccaoError } from "./errors";
import { fetchWithTimeout, isAbortError } from "./http";
import { whatsappCheckResponseSchema } from "./schemas";

const GATEWAY_CHECK_TIMEOUT_MS = 10_000;
const GATEWAY_CHECK_CONCURRENCY = 2;
const GATEWAY_CHECK_DELAY_MS = 800;
const GATEWAY_MAX_TENTATIVAS = 3;

function aguardar(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function isWhatsAppGatewayConfigured(): boolean {
  return Boolean(process.env.WHATSAPP_GATEWAY_URL?.trim());
}

function buildCheckEndpoint(): string {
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
  const checkPath =
    process.env.WHATSAPP_GATEWAY_CHECK_PATH?.trim() ||
    `/chat/whatsappNumbers/${instanceName}`;
  const normalizedPath = checkPath.startsWith("/")
    ? checkPath
    : `/${checkPath}`;

  return `${baseUrl.replace(/\/+$/, "")}${normalizedPath}`;
}

async function verificarNumero(
  endpoint: string,
  telefone: string,
  token: string | null,
): Promise<boolean> {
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
        body: JSON.stringify({ numbers: [telefone] }),
      },
      GATEWAY_CHECK_TIMEOUT_MS,
    );
  } catch (error) {
    if (isAbortError(error)) {
      throw new ProspeccaoError(
        502,
        "GATEWAY_TIMEOUT",
        "Tempo esgotado ao validar os números no gateway de WhatsApp.",
      );
    }

    throw new ProspeccaoError(
      502,
      "GATEWAY_UNAVAILABLE",
      "Não foi possível validar os números no gateway de WhatsApp.",
    );
  }

  if (!response.ok) {
    throw new ProspeccaoError(
      502,
      "GATEWAY_FAILURE",
      "Não foi possível validar os números no gateway de WhatsApp.",
    );
  }

  let json: unknown;

  try {
    json = await response.json();
  } catch {
    throw new ProspeccaoError(
      502,
      "GATEWAY_INVALID_RESPONSE",
      "Resposta inválida do gateway de WhatsApp.",
    );
  }

  const candidate = Array.isArray(json) ? json[0] : json;
  const parsed = whatsappCheckResponseSchema.safeParse(candidate);

  if (!parsed.success) {
    throw new ProspeccaoError(
      502,
      "GATEWAY_INVALID_RESPONSE",
      "Resposta inválida do gateway de WhatsApp.",
    );
  }

  if (typeof parsed.data.exists === "boolean") {
    return parsed.data.exists;
  }

  if (typeof parsed.data.numberExists === "boolean") {
    return parsed.data.numberExists;
  }

  if (parsed.data.status === "exists") {
    return true;
  }

  if (parsed.data.status === "not_exists") {
    return false;
  }

  throw new ProspeccaoError(
    502,
    "GATEWAY_INVALID_RESPONSE",
    "Resposta inválida do gateway de WhatsApp.",
  );
}

/**
 * Valida números no gateway antes de persistir leads. Qualquer falha de rede,
 * HTTP ou payload interrompe o lote com erro 502 (fail closed). Números
 * inexistentes são simplesmente omitidos do conjunto retornado.
 */
export async function validarTelefonesNoGateway(
  telefones: string[],
): Promise<Set<string>> {
  const endpoint = buildCheckEndpoint();
  const token = process.env.WHATSAPP_GATEWAY_TOKEN?.trim() || null;
  const validos = new Set<string>();
  const fila = [...telefones];
  let index = 0;

  async function verificarComRetentativa(telefone: string): Promise<boolean> {
    let ultimoErro: unknown = null;

    for (let tentativa = 0; tentativa < GATEWAY_MAX_TENTATIVAS; tentativa += 1) {
      try {
        return await verificarNumero(endpoint, telefone, token);
      } catch (error) {
        ultimoErro = error;

        if (!(error instanceof ProspeccaoError && error.code === "GATEWAY_FAILURE") && tentativa === 0) {
          throw error;
        }

        if (tentativa < GATEWAY_MAX_TENTATIVAS - 1) {
          await aguardar(
            GATEWAY_CHECK_DELAY_MS * (tentativa + 1) + randomInt(0, 250),
          );
        }
      }
    }

    throw ultimoErro;
  }

  async function worker(): Promise<void> {
    while (index < fila.length) {
      const current = index;
      index += 1;
      const telefone = fila[current];

      if (current > 0 && current % GATEWAY_CHECK_CONCURRENCY === 0) {
        await aguardar(GATEWAY_CHECK_DELAY_MS + randomInt(0, 250));
      }

      const exists = await verificarComRetentativa(telefone);

      if (exists) {
        validos.add(telefone);
      }
    }
  }

  const workers = Math.min(GATEWAY_CHECK_CONCURRENCY, fila.length);

  await Promise.all(Array.from({ length: workers }, () => worker()));

  return validos;
}