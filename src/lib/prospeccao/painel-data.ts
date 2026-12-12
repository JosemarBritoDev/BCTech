import { fetchWithTimeout } from "@/lib/prospeccao/http";

/**
 * Integrações server-only do painel de prospecção.
 *
 * Este módulo lê variáveis de ambiente do gateway de WhatsApp e nunca deve ser
 * importado por Client Components. A URL e o token jamais retornam para o
 * navegador: as funções abaixo devolvem apenas estado normalizado e dados
 * públicos do QR Code.
 */

const STATUS_TIMEOUT_MS = 10_000;
const QR_TIMEOUT_MS = 12_000;

export type GatewayEstado = "ONLINE" | "OFFLINE" | "NAO_CONFIGURADO";

export type GatewayStatus = {
  estado: GatewayEstado;
  atualizadoEm: string;
};

export type QrCodeResultado =
  | { ok: true; imageDataUrl: string }
  | { ok: true; code: string }
  | { ok: false; error: string };

function gatewayBaseUrl(): string | null {
  const base = process.env.WHATSAPP_GATEWAY_URL?.trim();

  return base ? base.replace(/\/+$/, "") : null;
}

function gatewayToken(): string | null {
  return process.env.WHATSAPP_GATEWAY_TOKEN?.trim() || null;
}

function gatewayInstanceName(): string {
  return process.env.WHATSAPP_INSTANCE_NAME?.trim() || "bctech-prospeccao";
}

function buildEndpoint(
  base: string,
  rawPath: string | undefined,
  fallback: string,
) {
  const path = rawPath?.trim() || fallback;
  const normalized = path.startsWith("/") ? path : `/${path}`;

  return `${base}${normalized}`;
}

function statusPath() {
  return (
    process.env.WHATSAPP_GATEWAY_STATUS_PATH?.trim() ||
    `/instance/connectionState/${gatewayInstanceName()}`
  );
}

function qrPath() {
  return (
    process.env.WHATSAPP_GATEWAY_QR_PATH?.trim() ||
    `/instance/connect/${gatewayInstanceName()}`
  );
}

function headers(extra: Record<string, string> = {}) {
  const token = gatewayToken();

  return {
    ...extra,
    ...(token ? { apikey: token } : {}),
  };
}

const ONLINE_VALUES = new Set([
  "CONNECTED",
  "OPEN",
  "ONLINE",
  "READY",
  "AUTHENTICATED",
]);

const OFFLINE_VALUES = new Set([
  "DISCONNECTED",
  "CLOSED",
  "CLOSE",
  "OFFLINE",
  "UNPAIRED",
  "QR",
  "QRCODE",
]);

function estadoOnline(value: string): boolean | null {
  const normalized = value.trim().toUpperCase();

  if (ONLINE_VALUES.has(normalized)) {
    return true;
  }

  if (OFFLINE_VALUES.has(normalized)) {
    return false;
  }

  return null;
}

/**
 * Interpreta os formatos de status aceitos pelo adapter:
 * `{ connected }`, `{ status }`, `{ state }` e `{ instance: { state } }`.
 */
function interpretarStatus(payload: unknown): boolean | null {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const body = payload as Record<string, unknown>;

  if (typeof body.connected === "boolean") {
    return body.connected;
  }

  if (typeof body.status === "boolean") {
    return body.status;
  }

  if (typeof body.status === "string") {
    const resultado = estadoOnline(body.status);

    if (resultado !== null) {
      return resultado;
    }
  }

  if (typeof body.state === "string") {
    const resultado = estadoOnline(body.state);

    if (resultado !== null) {
      return resultado;
    }
  }

  if (body.instance && typeof body.instance === "object") {
    const instance = body.instance as Record<string, unknown>;

    if (typeof instance.state === "string") {
      const resultado = estadoOnline(instance.state);

      if (resultado !== null) {
        return resultado;
      }
    }

    if (typeof instance.status === "string") {
      const resultado = estadoOnline(instance.status);

      if (resultado !== null) {
        return resultado;
      }
    }
  }

  return null;
}

/**
 * Consulta o estado atual do gateway. Falhas de rede, HTTP ou payload são
 * tratadas como `OFFLINE` — a página nunca quebra por causa do gateway.
 */
export async function consultarGateway(): Promise<GatewayStatus> {
  const atualizadoEm = new Date().toISOString();
  const base = gatewayBaseUrl();

  if (!base) {
    return { estado: "NAO_CONFIGURADO", atualizadoEm };
  }

  try {
    const response = await fetchWithTimeout(
      buildEndpoint(
        base,
        statusPath(),
        `/instance/connectionState/${gatewayInstanceName()}`,
      ),
      {
        method: "GET",
        headers: headers({ Accept: "application/json" }),
      },
      STATUS_TIMEOUT_MS,
    );

    if (!response.ok) {
      return { estado: "OFFLINE", atualizadoEm };
    }

    let payload: unknown;

    try {
      payload = await response.json();
    } catch {
      return { estado: "OFFLINE", atualizadoEm };
    }

    const online = interpretarStatus(payload);

    return {
      estado: online === true ? "ONLINE" : "OFFLINE",
      atualizadoEm,
    };
  } catch {
    return { estado: "OFFLINE", atualizadoEm };
  }
}

function pareceBase64(value: string): boolean {
  const compact = value.replace(/\s+/g, "");

  return compact.length >= 64 && /^[A-Za-z0-9+/]+={0,2}$/.test(compact);
}

function normalizarImagem(value: string): string | null {
  const trimmed = value.trim();

  if (!trimmed) {
    return null;
  }

  if (/^data:image\/[a-z0-9.+-]+;base64,/i.test(trimmed)) {
    return trimmed;
  }

  if (pareceBase64(trimmed)) {
    return `data:image/png;base64,${trimmed.replace(/\s+/g, "")}`;
  }

  return null;
}

function codigoTextual(value: string): string | null {
  const trimmed = value.trim();

  if (!trimmed || trimmed.length > 10_000) {
    return null;
  }

  return trimmed;
}

function extrairQr(payload: unknown): QrCodeResultado | null {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const body = payload as Record<string, unknown>;

  for (const chave of ["qrcode", "qr", "base64"] as const) {
    const valor = body[chave];

    if (typeof valor !== "string" || !valor.trim()) {
      continue;
    }

    const imagem = normalizarImagem(valor);

    if (imagem) {
      return { ok: true, imageDataUrl: imagem };
    }

    const codigo = codigoTextual(valor);

    if (codigo) {
      return { ok: true, code: codigo };
    }
  }

  if (typeof body.code === "string") {
    const codigo = codigoTextual(body.code);

    if (codigo) {
      return { ok: true, code: codigo };
    }
  }

  if (body.data && typeof body.data === "object") {
    return extrairQr(body.data);
  }

  return null;
}

function erroQrPadrao() {
  return {
    ok: false as const,
    error:
      "O gateway não disponibilizou o QR Code agora. Verifique se ele está online e tente novamente.",
  };
}

/**
 * Solicita o QR Code de pareamento ao gateway. Devolve uma imagem em data URL
 * ou um código textual para exibição em `<pre>`; nunca devolve a URL/token do
 * gateway nem o corpo cru da resposta.
 */
export async function obterQrCodeGateway(): Promise<QrCodeResultado> {
  const base = gatewayBaseUrl();

  if (!base) {
    return {
      ok: false,
      error:
        "Gateway de WhatsApp não configurado. Defina WHATSAPP_GATEWAY_URL no servidor.",
    };
  }

  try {
    const response = await fetchWithTimeout(
      buildEndpoint(
        base,
        qrPath(),
        `/instance/connect/${gatewayInstanceName()}`,
      ),
      {
        method: "GET",
        headers: headers({ Accept: "application/json" }),
      },
      QR_TIMEOUT_MS,
    );

    if (!response.ok) {
      return erroQrPadrao();
    }

    const contentType = response.headers.get("content-type") ?? "";
    const text = await response.text();
    const trimmed = text.trim();

    if (!trimmed) {
      return erroQrPadrao();
    }

    if (contentType.includes("application/json") || trimmed.startsWith("{")) {
      let payload: unknown;

      try {
        payload = JSON.parse(trimmed) as unknown;
      } catch {
        return erroQrPadrao();
      }

      const resultado = extrairQr(payload);

      return resultado ?? erroQrPadrao();
    }

    if (contentType.includes("text/html")) {
      return erroQrPadrao();
    }

    const imagem = normalizarImagem(trimmed);

    if (imagem) {
      return { ok: true, imageDataUrl: imagem };
    }

    const codigo = codigoTextual(trimmed);

    if (codigo) {
      return { ok: true, code: codigo };
    }

    return erroQrPadrao();
  } catch {
    return erroQrPadrao();
  }
}

const BRT_OFFSET_MS = -3 * 60 * 60 * 1000;

/**
 * Intervalo [início, fim) do dia corrente em America/Sao_Paulo (UTC-3),
 * devolvido em instantes UTC para consultar `criadoEm` no PostgreSQL.
 */
export function intervaloDoDiaSaoPaulo(now = new Date()) {
  const wall = new Date(now.getTime() + BRT_OFFSET_MS);
  const inicio = new Date(
    Date.UTC(wall.getUTCFullYear(), wall.getUTCMonth(), wall.getUTCDate()) -
      BRT_OFFSET_MS,
  );
  const fim = new Date(
    Date.UTC(
      wall.getUTCFullYear(),
      wall.getUTCMonth(),
      wall.getUTCDate() + 1,
    ) - BRT_OFFSET_MS,
  );

  return { inicio, fim };
}