import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const PARCEIRO_SESSION_COOKIE = "bctech_parceiro_session";
export const PARCEIRO_SESSION_COOKIE_PATH = "/parceiros";
export const PARCEIRO_SESSION_MAX_AGE_SECONDS = 60 * 60 * 8;

export type ParceiroSession = {
  sub: string;
  role: "PARCEIRO";
  iat: number;
  exp: number;
};

function getSecretOrNull(): string | null {
  const secret = process.env.AUTH_SECRET;

  if (!secret || secret.length < 32) {
    return null;
  }

  return secret;
}

function sign(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

function isPayload(value: unknown, now: number): value is ParceiroSession {
  if (!value || typeof value !== "object") {
    return false;
  }

  const payload = value as Record<string, unknown>;

  return (
    typeof payload.sub === "string" &&
    payload.sub.length > 0 &&
    payload.role === "PARCEIRO" &&
    typeof payload.iat === "number" &&
    Number.isFinite(payload.iat) &&
    typeof payload.exp === "number" &&
    Number.isFinite(payload.exp) &&
    payload.exp > now &&
    payload.iat <= payload.exp
  );
}

export function createParceiroSessionToken(
  parceiroId: string,
  now = Date.now(),
): string {
  const secret = getSecretOrNull();

  if (!secret) {
    throw new Error(
      "AUTH_SECRET ausente ou com menos de 32 caracteres. Configure a variável para habilitar o acesso de parceiros.",
    );
  }

  const issuedAt = Math.floor(now / 1000);
  const payload: ParceiroSession = {
    sub: parceiroId,
    role: "PARCEIRO",
    iat: issuedAt,
    exp: issuedAt + PARCEIRO_SESSION_MAX_AGE_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );

  return `${encoded}.${sign(encoded, secret)}`;
}

export function verifyParceiroSessionToken(
  token: string,
  now = Date.now(),
): ParceiroSession | null {
  const secret = getSecretOrNull();

  if (!secret) {
    return null;
  }

  const [encoded, providedSignature] = token.split(".");

  if (!encoded || !providedSignature) {
    return null;
  }

  try {
    const expected = Buffer.from(sign(encoded, secret), "utf8");
    const provided = Buffer.from(providedSignature, "utf8");

    if (
      expected.length !== provided.length ||
      !timingSafeEqual(expected, provided)
    ) {
      return null;
    }

    const parsed: unknown = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    );

    return isPayload(parsed, Math.floor(now / 1000)) ? parsed : null;
  } catch {
    return null;
  }
}

export async function getParceiroSession(): Promise<ParceiroSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(PARCEIRO_SESSION_COOKIE)?.value;

  if (!token) {
    return null;
  }

  return verifyParceiroSessionToken(token);
}

export async function setParceiroSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();

  cookieStore.set(PARCEIRO_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: PARCEIRO_SESSION_COOKIE_PATH,
    maxAge: PARCEIRO_SESSION_MAX_AGE_SECONDS,
  });
}

export async function clearParceiroSessionCookie(): Promise<void> {
  const cookieStore = await cookies();

  cookieStore.set(PARCEIRO_SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: PARCEIRO_SESSION_COOKIE_PATH,
    maxAge: 0,
  });
}
