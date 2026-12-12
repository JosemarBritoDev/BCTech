import { ProspeccaoError } from "./errors";
import { fetchWithTimeout, isAbortError } from "./http";
import { getConfiguredInternalTokens } from "./internal-auth";

const QSTASH_TIMEOUT_MS = 10_000;
const PUBLISH_CONCURRENCY = 5;
const DEFAULT_QSTASH_URL = "https://qstash.upstash.io";
const DISPARAR_PATH = "/api/bc-core/prospeccao/disparar";

export type QstashJob = {
  leadId: string;
  notBefore: Date;
};

type QstashConfig = {
  token: string;
  baseUrl: string;
  appUrl: string;
  internalToken: string;
};

function normalizeBaseUrl(value: string): string | null {
  try {
    const url = new URL(value);

    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return null;
    }

    return url.toString().replace(/\/+$/, "");
  } catch {
    return null;
  }
}

function resolveAppUrl(): string | null {
  const explicit = process.env.APP_URL?.trim();

  if (explicit) {
    return normalizeBaseUrl(explicit);
  }

  const vercelUrl = process.env.VERCEL_URL?.trim();

  if (!vercelUrl) {
    return null;
  }

  return normalizeBaseUrl(
    vercelUrl.startsWith("http") ? vercelUrl : `https://${vercelUrl}`,
  );
}

/**
 * Configuração ativa do QStash. Sem token, URL pública do app ou token interno
 * para o destino, o publish é desabilitado e o modo Cron/DB assume.
 */
export function getQstashConfig(): QstashConfig | null {
  const token = process.env.QSTASH_TOKEN?.trim();
  const internalToken = getConfiguredInternalTokens()[0] ?? null;
  const appUrl = resolveAppUrl();

  if (!token || !internalToken || !appUrl) {
    return null;
  }

  const baseUrl = normalizeBaseUrl(
    process.env.QSTASH_URL?.trim() || DEFAULT_QSTASH_URL,
  );

  if (!baseUrl) {
    return null;
  }

  return { token, baseUrl, appUrl, internalToken };
}

export function isQstashConfigured(): boolean {
  return getQstashConfig() !== null;
}

export async function publishDisparoJob(
  config: QstashConfig,
  job: QstashJob,
): Promise<string | null> {
  const endpoint = `${config.baseUrl}/v2/publish/${config.appUrl}${DISPARAR_PATH}`;
  const notBefore = Math.floor(job.notBefore.getTime() / 1000);

  let response: Response;

  try {
    response = await fetchWithTimeout(
      endpoint,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${config.token}`,
          "Content-Type": "application/json",
          "Upstash-Not-Before": String(notBefore),
          "Upstash-Retries": "3",
          "Upstash-Deduplication-Id": `prospeccao:${job.leadId}:initial`,
          "Upstash-Forward-Authorization": `Bearer ${config.internalToken}`,
          "Upstash-Forward-Content-Type": "application/json",
        },
        body: JSON.stringify({ leadId: job.leadId }),
      },
      QSTASH_TIMEOUT_MS,
    );
  } catch (error) {
    if (isAbortError(error)) {
      throw new ProspeccaoError(
        502,
        "QSTASH_TIMEOUT",
        "Tempo esgotado ao publicar o job de disparo.",
      );
    }

    throw new ProspeccaoError(
      502,
      "QSTASH_PUBLISH_FAILED",
      "Não foi possível publicar o job de disparo.",
    );
  }

  if (!response.ok) {
    throw new ProspeccaoError(
      502,
      "QSTASH_PUBLISH_FAILED",
      "Não foi possível publicar o job de disparo.",
    );
  }

  let json: unknown;

  try {
    json = await response.json();
  } catch {
    return null;
  }

  if (json && typeof json === "object" && "messageId" in json) {
    const messageId = (json as Record<string, unknown>).messageId;

    return typeof messageId === "string" ? messageId : null;
  }

  return null;
}

/**
 * Publica jobs com concorrência máxima de 5. Falhas individuais não derrubam o
 * lote; o lead permanece `AGENDADO` e pode ser processado pelo Cron/DB.
 */
export async function publishDisparoJobs(
  jobs: QstashJob[],
): Promise<{ publicados: number; falhos: number }> {
  const config = getQstashConfig();

  if (!config || jobs.length === 0) {
    return { publicados: 0, falhos: 0 };
  }

  const qstashConfig = config;
  let index = 0;
  let publicados = 0;
  let falhos = 0;

  async function worker(): Promise<void> {
    while (index < jobs.length) {
      const current = index;
      index += 1;

      try {
        await publishDisparoJob(qstashConfig, jobs[current]);
        publicados += 1;
      } catch {
        falhos += 1;
      }
    }
  }

  const workers = Math.min(PUBLISH_CONCURRENCY, jobs.length);

  await Promise.all(Array.from({ length: workers }, () => worker()));

  return { publicados, falhos };
}
