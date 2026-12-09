"use server";

import { redirect } from "next/navigation";

import { verifyPassword } from "@/lib/auth/password";
import {
  createSessionToken,
  isAuthConfigured,
  setAdminSessionCookie,
} from "@/lib/auth/session";
import { getPrismaClient, isDatabaseConfigured } from "@/lib/prisma";

export type LoginState = {
  error: string | null;
};

const invalidCredentialsMessage = "E-mail ou senha inválidos.";

export async function loginAction(
  _previousState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  if (!isAuthConfigured()) {
    return {
      error:
        "AUTH_SECRET não configurado. Defina uma chave com pelo menos 32 caracteres.",
    };
  }

  if (!isDatabaseConfigured) {
    return {
      error:
        "Banco de dados não configurado. Defina DATABASE_URL para autenticar.",
    };
  }

  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email || !password || password.length > 200) {
    return { error: invalidCredentialsMessage };
  }

  const prisma = getPrismaClient();

  if (!prisma) {
    return {
      error:
        "Banco de dados não configurado. Defina DATABASE_URL para autenticar.",
    };
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        passwordHash: true,
      },
    });

    if (
      !user ||
      user.role !== "ADMIN" ||
      !user.passwordHash ||
      !(await verifyPassword(password, user.passwordHash))
    ) {
      return { error: invalidCredentialsMessage };
    }

    const token = createSessionToken({
      id: user.id,
      email: user.email,
      name: user.name,
      role: "ADMIN",
    });

    await setAdminSessionCookie(token);
  } catch (error) {
    console.error("[auth] Falha ao autenticar administrador:", error);

    return {
      error: "Não foi possível autenticar agora. Tente novamente em instantes.",
    };
  }

  redirect("/admin");
}
