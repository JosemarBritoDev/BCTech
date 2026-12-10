"use server";

import { redirect } from "next/navigation";

import {
  getAdminAuthConfigError,
  getAdminSessionUser,
  validateAdminCredentials,
} from "@/lib/admin/auth";
import {
  adminLoginSchema,
  formDataToObject,
} from "@/lib/admin/schemas";
import {
  createSessionToken,
  setAdminSessionCookie,
} from "@/lib/auth/session";

export type LoginState = {
  error: string | null;
};

const invalidCredentialsMessage = "CPF ou senha inválidos.";

export async function loginAction(
  _previousState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const configError = getAdminAuthConfigError();

  if (configError) {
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
      error:
        "Login administrativo indisponível. Revise ADMIN_CPF e ADMIN_PASSWORD.",
    };
  }

  const token = createSessionToken(user);

  try {
    await setAdminSessionCookie(token);
  } catch (error) {
    console.error("[auth] Falha ao criar sessão administrativa:", error);

    return {
      error: "Não foi possível autenticar agora. Tente novamente em instantes.",
    };
  }

  redirect("/admin");
}
