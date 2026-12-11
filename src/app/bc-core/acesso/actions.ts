"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import {
  getAdminSessionUser,
  getPublicAdminAuthConfigError,
  PUBLIC_AUTH_CONFIG_ERROR,
  validateAdminCredentials,
} from "@/lib/admin/auth";
import {
  adminLoginSchema,
  formDataToObject,
} from "@/lib/admin/schemas";
import {
  consumeLoginAttempt,
  resetLoginAttempts,
} from "@/lib/auth/rate-limit";
import {
  createSessionToken,
  setAdminSessionCookie,
} from "@/lib/auth/session";
import { logServerError } from "@/lib/security/log";

export type LoginState = {
  error: string | null;
};

const invalidCredentialsMessage = "CPF ou senha inválidos.";

const IP_PATTERN = /^[0-9a-fA-F:.]{3,45}$/;

function normalizeIp(value: string | null): string | null {
  const trimmed = value?.trim();

  if (!trimmed || !IP_PATTERN.test(trimmed)) {
    return null;
  }

  return trimmed;
}

/**
 * Obtém o IP do cliente priorizando cabeçalhos definidos pela plataforma.
 *
 * Na Vercel, `x-real-ip` e `x-forwarded-for` são sobrescritos com o IP real,
 * impedindo spoofing. Atrás de um proxy próprio, a última entrada de
 * `x-forwarded-for` foi adicionada pelo salto confiável mais próximo; as
 * entradas anteriores podem ter sido enviadas pelo cliente.
 */
async function getClientKey(): Promise<string> {
  const headerStore = await headers();
  const realIp = normalizeIp(headerStore.get("x-real-ip"));

  if (realIp) {
    return realIp;
  }

  const forwardedEntries = headerStore.get("x-forwarded-for")?.split(",") ?? [];

  for (let index = forwardedEntries.length - 1; index >= 0; index -= 1) {
    const forwardedIp = normalizeIp(forwardedEntries[index]);

    if (forwardedIp) {
      return forwardedIp;
    }
  }

  return normalizeIp(headerStore.get("x-vercel-forwarded-for")) ?? "unknown";
}

export async function loginAction(
  _previousState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const clientKey = await getClientKey();
  const rateLimit = consumeLoginAttempt(clientKey);

  if (!rateLimit.allowed) {
    return {
      error: `Muitas tentativas de login. Aguarde ${rateLimit.retryAfterSeconds}s e tente novamente.`,
    };
  }

  const configError = getPublicAdminAuthConfigError();

  if (configError) {
    if (process.env.NODE_ENV === "production") {
      logServerError("[auth] Configuração administrativa inválida.", {
        code: "AUTH_CONFIG",
      });
    }

    return { error: configError };
  }

  const parsed = adminLoginSchema.safeParse(formDataToObject(formData));

  if (!parsed.success) {
    return { error: invalidCredentialsMessage };
  }

  if (!validateAdminCredentials(parsed.data)) {
    return { error: invalidCredentialsMessage };
  }

  const user = getAdminSessionUser();

  if (!user) {
    return {
      error: PUBLIC_AUTH_CONFIG_ERROR,
    };
  }

  const token = createSessionToken(user);

  try {
    await setAdminSessionCookie(token);
  } catch (error) {
    logServerError("[auth] Falha ao criar sessão administrativa:", error);

    return {
      error: "Não foi possível autenticar agora. Tente novamente em instantes.",
    };
  }

  resetLoginAttempts(clientKey);
  redirect("/bc-core");
}
