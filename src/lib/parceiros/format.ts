import { isValidCpf } from "@/lib/cpf";

/**
 * Utilitários puros de formatação/validação usados no formulário público,
 * nas Server Actions e no painel administrativo.
 */

export function somenteDigitos(value: string | null | undefined): string {
  return (value ?? "").replace(/\D/g, "");
}

export function sanitizarCodigoRefInput(value: string | null | undefined): string {
  if (typeof value !== "string") {
    return "";
  }

  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 24);
}

export function normalizarCodigoRef(
  value: string | null | undefined,
): string {
  if (typeof value !== "string") {
    return "";
  }

  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

export function codigoRefValido(value: string): boolean {
  return /^[A-Z0-9]{3,24}$/.test(value);
}

export function sugerirCodigoRef(nome: string): string {
  return sanitizarCodigoRefInput(nome);
}

export function normalizarDocumento(value: string | null | undefined): string {
  return somenteDigitos(value);
}

export function isValidCnpj(value: string): boolean {
  const cnpj = somenteDigitos(value);

  if (cnpj.length !== 14 || /^(\d)\1{13}$/.test(cnpj)) {
    return false;
  }

  function calcularDigito(base: string, pesos: number[]): number {
    const soma = pesos.reduce(
      (total, peso, indice) => total + Number(base[indice]) * peso,
      0,
    );
    const resto = soma % 11;

    return resto < 2 ? 0 : 11 - resto;
  }

  const primeiro = calcularDigito(cnpj.slice(0, 12), [
    5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2,
  ]);
  const segundo = calcularDigito(cnpj.slice(0, 13), [
    6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2,
  ]);

  return Number(cnpj[12]) === primeiro && Number(cnpj[13]) === segundo;
}

export function isValidCpfCnpj(value: string): boolean {
  const digitos = normalizarDocumento(value);

  if (digitos.length === 11) {
    return isValidCpf(digitos);
  }

  if (digitos.length === 14) {
    return isValidCnpj(digitos);
  }

  return false;
}

export function formatarDocumento(value: string | null | undefined): string {
  const digitos = normalizarDocumento(value).slice(0, 14);

  if (digitos.length <= 11) {
    return formatarCpfParcial(digitos);
  }

  return digitos
    .replace(/^(\d{2})(\d)/, "$1.$2")
    .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1/$2")
    .replace(/(\d{4})(\d)/, "$1-$2");
}

function formatarCpfParcial(digitos: string): string {
  if (digitos.length <= 3) {
    return digitos;
  }

  if (digitos.length <= 6) {
    return `${digitos.slice(0, 3)}.${digitos.slice(3)}`;
  }

  if (digitos.length <= 9) {
    return `${digitos.slice(0, 3)}.${digitos.slice(3, 6)}.${digitos.slice(6)}`;
  }

  return `${digitos.slice(0, 3)}.${digitos.slice(3, 6)}.${digitos.slice(6, 9)}-${digitos.slice(9)}`;
}

export function mascararDocumento(value: string | null | undefined): string {
  const digitos = normalizarDocumento(value);

  if (digitos.length === 11) {
    return "***.***.***-**";
  }

  if (digitos.length === 14) {
    return "**.***.***/****-**";
  }

  return "—";
}

export function mascararChavePix(value: string | null | undefined): string {
  const chave = (value ?? "").trim();

  if (!chave) {
    return "—";
  }

  const digitos = somenteDigitos(chave);

  if (digitos.length === 11) {
    return "***.***.***-**";
  }

  if (digitos.length === 14) {
    return "**.***.***/****-**";
  }

  if (chave.includes("@")) {
    const [nome, dominio = ""] = chave.split("@");
    return `${nome.slice(0, 2)}***@${dominio}`;
  }

  if (chave.length <= 6) {
    return "***";
  }

  return `${chave.slice(0, 3)}***${chave.slice(-3)}`;
}

export function montarLinkIndicacao(
  urlDestino: string,
  codigo: string,
): string {
  const codigoNormalizado = normalizarCodigoRef(codigo) || "CODIGO";
  const separador = urlDestino.includes("?") ? "&" : "?";

  return `${urlDestino}${separador}ref=${codigoNormalizado}`;
}
