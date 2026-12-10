export const CPF_LENGTH = 11;

/**
 * Remove qualquer máscara ou caractere não numérico do CPF.
 */
export function normalizeCpf(value: string): string {
  return value.replace(/\D/g, "");
}

function calculateCheckDigit(digits: string, length: number): number {
  let sum = 0;

  for (let index = 0; index < length; index += 1) {
    sum += Number(digits[index]) * (length + 1 - index);
  }

  const remainder = (sum * 10) % 11;

  return remainder === 10 ? 0 : remainder;
}

/**
 * Valida um CPF pelos dígitos verificadores.
 * Aceita tanto 11 dígitos limpos quanto o formato 000.000.000-00.
 */
export function isValidCpf(value: string): boolean {
  const digits = normalizeCpf(value);

  if (digits.length !== CPF_LENGTH) {
    return false;
  }

  if (/^(\d)\1{10}$/.test(digits)) {
    return false;
  }

  return (
    calculateCheckDigit(digits, 9) === Number(digits[9]) &&
    calculateCheckDigit(digits, 10) === Number(digits[10])
  );
}

/**
 * Formata o CPF como 000.000.000-00.
 * Valores parciais também são mascarados para uso durante a digitação.
 */
export function formatCpf(value: string): string {
  const digits = normalizeCpf(value).slice(0, CPF_LENGTH);

  if (digits.length <= 3) {
    return digits;
  }

  if (digits.length <= 6) {
    return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  }

  if (digits.length <= 9) {
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  }

  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
}
