/**
 * Rate limit em memória para as rotas públicas do programa de parceiros.
 * Cada instância serverless possui seu próprio mapa; a chave combina rota e
 * IP para dificultar abuso por formulário ou tentativa de login.
 */

type Bucket = {
  count: number;
  resetAt: number;
};

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 5_000;

function limparExpirados(now: number) {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) {
      buckets.delete(key);
    }
  }
}

export type ResultadoRateLimit = {
  permitido: boolean;
  restantes: number;
  tentarEmSegundos: number;
};

export function consumirRateLimit(
  chave: string,
  limite: number,
  janelaMs: number,
  now = Date.now(),
): ResultadoRateLimit {
  if (buckets.size > MAX_BUCKETS) {
    limparExpirados(now);
  }

  const atual = buckets.get(chave);

  if (!atual || atual.resetAt <= now) {
    buckets.set(chave, { count: 1, resetAt: now + janelaMs });

    return { permitido: true, restantes: Math.max(0, limite - 1), tentarEmSegundos: 0 };
  }

  if (atual.count >= limite) {
    return {
      permitido: false,
      restantes: 0,
      tentarEmSegundos: Math.max(1, Math.ceil((atual.resetAt - now) / 1000)),
    };
  }

  atual.count += 1;

  return {
    permitido: true,
    restantes: Math.max(0, limite - atual.count),
    tentarEmSegundos: 0,
  };
}

const IP_PATTERN = /^[0-9a-fA-F:.]{3,45}$/;

function normalizarIp(value: string | null): string | null {
  const trimmed = value?.trim();

  if (!trimmed || !IP_PATTERN.test(trimmed)) {
    return null;
  }

  return trimmed;
}

/**
 * Obtém o IP do cliente priorizando cabeçalhos confiáveis da plataforma.
 * Na Vercel, `x-real-ip` e `x-forwarded-for` são sobrescritos pelo edge.
 */
export function obterIpDoCliente(headerStore: Headers): string {
  const realIp = normalizarIp(headerStore.get("x-real-ip"));

  if (realIp) {
    return realIp;
  }

  const forwarded = headerStore.get("x-forwarded-for")?.split(",") ?? [];

  for (let index = forwarded.length - 1; index >= 0; index -= 1) {
    const candidate = normalizarIp(forwarded[index]);

    if (candidate) {
      return candidate;
    }
  }

  return normalizarIp(headerStore.get("x-vercel-forwarded-for")) ?? "unknown";
}
