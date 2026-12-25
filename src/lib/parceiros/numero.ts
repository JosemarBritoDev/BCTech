export type DecimalLike =
  | { toString(): string }
  | number
  | string
  | null
  | undefined;

/** Converte Decimal/number/string do Prisma para número finito com segurança. */
export function decimalParaNumero(value: DecimalLike): number {
  if (value === null || value === undefined || value === "") {
    return 0;
  }

  const numero =
    typeof value === "number"
      ? value
      : Number(typeof value === "string" ? value : value.toString());

  return Number.isFinite(numero) ? numero : 0;
}

export function arredondarMoeda(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** Converte texto monetário pt-BR ("97,50") ou padrão ("97.50") em número. */
export function parseValorMonetario(value: unknown): unknown {
  if (typeof value === "string") {
    const limpo = value.trim();
    const normalizado = limpo.includes(",")
      ? limpo.replace(/\./g, "").replace(",", ".")
      : limpo;

    if (normalizado === "") {
      return Number.NaN;
    }

    return Number(normalizado);
  }

  return value;
}
