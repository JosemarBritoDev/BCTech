/**
 * Rate limit em memória para o login administrativo.
 *
 * Limitação conhecida: cada instância do servidor possui seu próprio mapa.
 * Em ambientes serverless com múltiplas instâncias, o limite é aplicado por
 * instância. Para proteção distribuída, troque por Redis/Upstash mantendo a
 * mesma interface.
 */

export const LOGIN_RATE_LIMIT_MAX_ATTEMPTS = 5;
export const LOGIN_RATE_LIMIT_WINDOW_MS = 60_000;

type LoginAttemptBucket = {
  count: number;
  resetAt: number;
};

const buckets = new Map<string, LoginAttemptBucket>();

function pruneExpiredBuckets(now: number): void {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) {
      buckets.delete(key);
    }
  }
}

export type LoginRateLimitResult = {
  allowed: boolean;
  retryAfterSeconds: number;
};

/**
 * Registra uma tentativa de login para a chave informada (normalmente o IP).
 * Retorna `allowed: false` quando o limite de 5 tentativas por minuto foi
 * excedido.
 */
export function consumeLoginAttempt(
  key: string,
  now = Date.now(),
): LoginRateLimitResult {
  pruneExpiredBuckets(now);

  const current = buckets.get(key);

  if (!current || current.resetAt <= now) {
    buckets.set(key, {
      count: 1,
      resetAt: now + LOGIN_RATE_LIMIT_WINDOW_MS,
    });

    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (current.count >= LOGIN_RATE_LIMIT_MAX_ATTEMPTS) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(
        1,
        Math.ceil((current.resetAt - now) / 1000),
      ),
    };
  }

  current.count += 1;

  return { allowed: true, retryAfterSeconds: 0 };
}

/** Zera o contador após autenticação bem-sucedida. */
export function resetLoginAttempts(key: string): void {
  buckets.delete(key);
}
