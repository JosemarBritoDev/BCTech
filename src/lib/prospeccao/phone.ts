const DDI_BRASIL = "55";

function isValidDdd(ddd: string): boolean {
  if (!/^\d{2}$/.test(ddd)) {
    return false;
  }

  const value = Number(ddd);

  return value >= 11 && value <= 99;
}

function isValidLocalNumber(local: string): boolean {
  if (!/^\d{8,9}$/.test(local)) {
    return false;
  }

  return !local.startsWith("0");
}

/**
 * Normaliza telefones brasileiros para E.164 sem o sinal de `+`, no formato
 * `55DDDNUMERO` (12 ou 13 dígitos).
 *
 * Aceita:
 * - `+55 (11) 99999-9999`, `55 11 99999-9999` (DDI explícito);
 * - `(11) 99999-9999`, `11 99999-9999`, `1133334444` (DDD + número);
 * - `011 99999-9999`, `0 11 3333-4444` (zero de tronco inicial).
 *
 * Retorna `null` quando o DDD está fora de 11–99, o número local não tem 8 ou
 * 9 dígitos ou o valor é ambíguo/inválido. Nunca confie apenas no formato
 * digitado: grave, compare e envie sempre o retorno desta função.
 */
export function normalizePhone(raw: string | null | undefined): string | null {
  if (!raw) {
    return null;
  }

  let digits = raw.replace(/\D/g, "");

  if (!digits) {
    return null;
  }

  // Zero de tronco: remove apenas os zeros à esquerda do valor completo.
  digits = digits.replace(/^0+/, "");

  if (!digits) {
    return null;
  }

  // Já veio com DDI 55 (12 ou 13 dígitos no total).
  if ((digits.length === 12 || digits.length === 13) && digits.startsWith(DDI_BRASIL)) {
    const ddd = digits.slice(2, 4);
    const local = digits.slice(4);

    if (isValidDdd(ddd) && isValidLocalNumber(local)) {
      return `${DDI_BRASIL}${ddd}${local}`;
    }

    return null;
  }

  // DDD + número local (10 ou 11 dígitos).
  if (digits.length === 10 || digits.length === 11) {
    const ddd = digits.slice(0, 2);
    const local = digits.slice(2);

    if (isValidDdd(ddd) && isValidLocalNumber(local)) {
      return `${DDI_BRASIL}${ddd}${local}`;
    }
  }

  return null;
}
