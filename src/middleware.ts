import { NextResponse, type NextRequest } from "next/server";

export const PARCEIRO_REF_COOKIE = "bctech_ref";
const REF_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

function normalizarCodigoRef(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 24);
}

/**
 * Captura `?ref=CODIGO` em páginas públicas e grava o cookie de rastreamento
 * por 30 dias (renovado a cada novo acesso com código válido). O cadastro no
 * formulário ainda tem precedência sobre o cookie.
 */
export function middleware(request: NextRequest) {
  const response = NextResponse.next();

  if (request.nextUrl.pathname.startsWith("/bc-core")) {
    return response;
  }

  const rawRef = request.nextUrl.searchParams.get("ref");

  if (!rawRef) {
    return response;
  }

  const codigo = normalizarCodigoRef(rawRef);

  if (!/^[A-Z0-9]{3,24}$/.test(codigo)) {
    return response;
  }

  if (request.cookies.get(PARCEIRO_REF_COOKIE)?.value !== codigo) {
    response.cookies.set(PARCEIRO_REF_COOKIE, codigo, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: REF_COOKIE_MAX_AGE_SECONDS,
    });
  }

  return response;
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|.*\\..*).*)"],
};
