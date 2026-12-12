import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const SESSION_COOKIE_NAME = "bctech_admin_session";
export const SESSION_COOKIE_PATH = "/bc-core";

/**
 * O cookie de página usa `Path=/bc-core` e não é enviado pelo navegador para
 * `/api/bc-core/*`. Este segundo cookie carrega a mesma sessão HMAC com
 * `Path=/api/bc-core` para autenticar as rotas internas da API.
 */
export const API_SESSION_COOKIE_NAME = "bctech_admin_api_session";
export const API_SESSION_COOKIE_PATH = "/api/bc-core";

export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 8;

export type SessionRole = "ADMIN" | "CLIENT";

export type AdminSession = {
  sub: string;
  email: string;
  name: string;
  role: SessionRole;
  iat: number;
  exp: number;
};

type SessionPayload = AdminSession;

function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error(
      "AUTH_SECRET ausente ou com menos de 32 caracteres. Configure uma chave forte no .env.",
    );
  }

  return secret;
}

export function isAuthConfigured(): boolean {
  return Boolean(process.env.AUTH_SECRET && process.env.AUTH_SECRET.length >= 32);
}

function encodeBase64Url(value: string): string {
  return Buffer.from(value, "utf8").toString("base64url");
}

function decodeBase64Url(value: string): string {
  return Buffer.from(value, "base64url").toString("utf8");
}

function sign(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

function isSessionPayload(value: unknown, now: number): value is SessionPayload {
  if (!value || typeof value !== "object") {
    return false;
  }

  const payload = value as Record<string, unknown>;

  return (
    typeof payload.sub === "string" &&
    payload.sub.length > 0 &&
    typeof payload.email === "string" &&
    payload.email.length > 0 &&
    typeof payload.name === "string" &&
    payload.name.length > 0 &&
    (payload.role === "ADMIN" || payload.role === "CLIENT") &&
    typeof payload.iat === "number" &&
    Number.isFinite(payload.iat) &&
    typeof payload.exp === "number" &&
    Number.isFinite(payload.exp) &&
    payload.exp > now &&
    payload.iat <= payload.exp
  );
}

export function createSessionToken(
  user: { id: string; email: string; name: string; role: SessionRole },
  now = Date.now(),
): string {
  const issuedAt = Math.floor(now / 1000);
  const payload: SessionPayload = {
    sub: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    iat: issuedAt,
    exp: issuedAt + SESSION_MAX_AGE_SECONDS,
  };

  const encodedPayload = encodeBase64Url(JSON.stringify(payload));
  const signature = sign(encodedPayload, getAuthSecret());

  return `${encodedPayload}.${signature}`;
}

export function verifySessionToken(
  token: string,
  now = Date.now(),
): AdminSession | null {
  const [encodedPayload, providedSignature] = token.split(".");

  if (!encodedPayload || !providedSignature) {
    return null;
  }

  try {
    const expectedSignature = sign(encodedPayload, getAuthSecret());
    const expected = Buffer.from(expectedSignature, "utf8");
    const provided = Buffer.from(providedSignature, "utf8");

    if (
      expected.length !== provided.length ||
      !timingSafeEqual(expected, provided)
    ) {
      return null;
    }

    const payload: unknown = JSON.parse(decodeBase64Url(encodedPayload));

    return isSessionPayload(payload, Math.floor(now / 1000)) ? payload : null;
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSession | null> {
  if (!isAuthConfigured()) {
    return null;
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!token) {
    return null;
  }

  return verifySessionToken(token);
}

/**
 * Guarda de acesso do backoffice. Toda rota protegida (páginas e Server
 * Actions) deve chamar esta função antes de consultar ou alterar dados.
 */
export async function requireAdmin(): Promise<AdminSession> {
  const session = await getAdminSession();

  if (!session || session.role !== "ADMIN") {
    redirect("/bc-core/acesso");
  }

  return session;
}

/**
 * Sessão para rotas internas da API (`/api/bc-core/*`). Lê o cookie de API e,
 * como fallback para chamadas feitas no servidor (onde o path do cookie não
 * importa), aceita o cookie de página. Exige papel `ADMIN`.
 */
export async function getAdminApiSession(): Promise<AdminSession | null> {
  if (!isAuthConfigured()) {
    return null;
  }

  const cookieStore = await cookies();
  const tokens = [
    cookieStore.get(API_SESSION_COOKIE_NAME)?.value,
    cookieStore.get(SESSION_COOKIE_NAME)?.value,
  ];

  for (const token of tokens) {
    if (!token) {
      continue;
    }

    const session = verifySessionToken(token);

    if (session?.role === "ADMIN") {
      return session;
    }
  }

  return null;
}

export async function setAdminSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  const baseOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
  };

  cookieStore.set(SESSION_COOKIE_NAME, token, {
    ...baseOptions,
    path: SESSION_COOKIE_PATH,
    maxAge: SESSION_MAX_AGE_SECONDS,
  });

  cookieStore.set(API_SESSION_COOKIE_NAME, token, {
    ...baseOptions,
    path: API_SESSION_COOKIE_PATH,
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function clearAdminSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  const baseOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
  };

  cookieStore.set(SESSION_COOKIE_NAME, "", {
    ...baseOptions,
    path: SESSION_COOKIE_PATH,
    maxAge: 0,
  });

  cookieStore.set(API_SESSION_COOKIE_NAME, "", {
    ...baseOptions,
    path: API_SESSION_COOKIE_PATH,
    maxAge: 0,
  });
}
