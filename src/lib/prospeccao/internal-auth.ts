import { createHash, timingSafeEqual } from "node:crypto";

function sha256(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}

/**
 * Tokens internos aceitos pelas rotas de automação. `PROSPECCAO_INTERNAL_TOKEN`
 * tem precedência; `CRON_SECRET` cobre o cron da Vercel.
 */
export function getConfiguredInternalTokens(): string[] {
  const tokens = [
    process.env.PROSPECCAO_INTERNAL_TOKEN?.trim(),
    process.env.CRON_SECRET?.trim(),
  ].filter((token): token is string => Boolean(token));

  return [...new Set(tokens)];
}

export function isInternalTokenValid(provided: string | null): boolean {
  if (!provided) {
    return false;
  }

  const tokens = getConfiguredInternalTokens();

  if (tokens.length === 0) {
    return false;
  }

  const providedDigest = sha256(provided);

  return tokens.some((token) =>
    timingSafeEqual(sha256(token), providedDigest),
  );
}

export function extractInternalToken(request: Request): string | null {
  const authorization = request.headers.get("authorization");
  const bearer = authorization?.match(/^Bearer\s+(.+)$/i);

  if (bearer?.[1]) {
    return bearer[1].trim();
  }

  const headerToken = request.headers.get("x-internal-token")?.trim();

  return headerToken || null;
}

function getRequestHost(request: Request): string | null {
  const forwardedHost = request.headers.get("x-forwarded-host");
  const host = forwardedHost ?? request.headers.get("host");

  if (!host) {
    return null;
  }

  const first = host.split(",")[0]?.trim();

  return first ? first.toLowerCase() : null;
}

/**
 * Verifica CSRF de rotas autenticadas por cookie: se `Origin` existir, o host
 * precisa ser o mesmo da requisição. Chamadas servidor-a-servidor sem `Origin`
 * (QStash, cron) continuam válidas.
 */
export function isAllowedOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");

  if (!origin) {
    return true;
  }

  let originHost: string;

  try {
    originHost = new URL(origin).host.toLowerCase();
  } catch {
    return false;
  }

  const requestHost = getRequestHost(request);

  if (!requestHost) {
    return false;
  }

  return originHost === requestHost;
}
