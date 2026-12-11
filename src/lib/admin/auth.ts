import { createHash, timingSafeEqual } from "node:crypto";

import { isValidCpf, normalizeCpf } from "@/lib/cpf";

export const ADMIN_PASSWORD_MIN_LENGTH = 12;

const DEFAULT_ADMIN_NAME = "Administrador BCTech";
const MIN_AUTH_SECRET_LENGTH = 32;
export const PUBLIC_AUTH_CONFIG_ERROR =
  "Acesso administrativo indisponível. Contate o responsável pelo sistema.";

export type AdminCredentials = {
  cpf: string;
  password: string;
};

export type AdminSessionUser = {
  id: string;
  email: string;
  name: string;
  role: "ADMIN";
};

function getConfiguredCpf(): string | null {
  const rawCpf = process.env.ADMIN_CPF?.trim();

  if (!rawCpf) {
    return null;
  }

  const normalized = normalizeCpf(rawCpf);

  return isValidCpf(normalized) ? normalized : null;
}

export function getAdminName(): string {
  return process.env.ADMIN_NAME?.trim() || DEFAULT_ADMIN_NAME;
}

/**
 * Valida a configuração do login administrativo.
 * Retorna uma mensagem pronta para a tela de login ou null quando está tudo certo.
 */
export function getAdminAuthConfigError(): string | null {
  const authSecret = process.env.AUTH_SECRET;

  if (!authSecret || authSecret.length < MIN_AUTH_SECRET_LENGTH) {
    return "AUTH_SECRET não configurado. Gere uma chave com pelo menos 32 caracteres e reinicie a aplicação.";
  }

  const rawCpf = process.env.ADMIN_CPF?.trim();

  if (!rawCpf) {
    return "ADMIN_CPF não configurado. Defina o CPF do administrador no formato 000.000.000-00.";
  }

  if (!getConfiguredCpf()) {
    return "ADMIN_CPF inválido. Informe um CPF válido com 11 dígitos ou no formato 000.000.000-00.";
  }

  const password = process.env.ADMIN_PASSWORD;

  if (!password) {
    return "ADMIN_PASSWORD não configurada. Defina a senha do administrador.";
  }

  if (password.length < ADMIN_PASSWORD_MIN_LENGTH) {
    return `ADMIN_PASSWORD deve ter pelo menos ${ADMIN_PASSWORD_MIN_LENGTH} caracteres.`;
  }

  return null;
}

/**
 * Versão segura para exibir na tela pública de login. Em produção, nunca
 * revela nomes de variáveis internas nem detalhes da política de senha.
 */
export function getPublicAdminAuthConfigError(): string | null {
  const configError = getAdminAuthConfigError();

  if (!configError) {
    return null;
  }

  return process.env.NODE_ENV === "production"
    ? PUBLIC_AUTH_CONFIG_ERROR
    : configError;
}

export function isAdminAuthConfigured(): boolean {
  return getAdminAuthConfigError() === null;
}

/**
 * Compara strings em tempo constante. O SHA-256 garante buffers do mesmo
 * tamanho mesmo quando CPF e senha possuem comprimentos diferentes.
 */
function safeEqual(left: string, right: string): boolean {
  const leftDigest = createHash("sha256").update(left, "utf8").digest();
  const rightDigest = createHash("sha256").update(right, "utf8").digest();

  return timingSafeEqual(leftDigest, rightDigest);
}

/**
 * Confere o CPF normalizado e a senha digitados contra ADMIN_CPF e
 * ADMIN_PASSWORD. Qualquer configuração ausente ou inválida bloqueia o acesso.
 */
export function validateAdminCredentials({
  cpf,
  password,
}: AdminCredentials): boolean {
  const configuredCpf = getConfiguredCpf();
  const configuredPassword = process.env.ADMIN_PASSWORD;

  if (
    !configuredCpf ||
    !configuredPassword ||
    configuredPassword.length < ADMIN_PASSWORD_MIN_LENGTH
  ) {
    return false;
  }

  const normalizedCpf = normalizeCpf(cpf);

  if (!isValidCpf(normalizedCpf)) {
    return false;
  }

  const cpfMatches = safeEqual(normalizedCpf, configuredCpf);
  const passwordMatches = safeEqual(password, configuredPassword);

  return cpfMatches && passwordMatches;
}

export function getAdminSessionUser(): AdminSessionUser | null {
  const cpf = getConfiguredCpf();

  if (!cpf) {
    return null;
  }

  return {
    id: "admin-env",
    email: "Acesso por CPF",
    name: getAdminName(),
    role: "ADMIN",
  };
}
