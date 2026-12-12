import { NextResponse } from "next/server";

import {
  API_SESSION_COOKIE_NAME,
  API_SESSION_COOKIE_PATH,
  SESSION_COOKIE_NAME,
  SESSION_COOKIE_PATH,
} from "@/lib/auth/session";

export async function POST(request: Request) {
  const response = NextResponse.redirect(
    new URL("/bc-core/acesso", request.url),
    { status: 303 },
  );

  const baseOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    maxAge: 0,
  };

  response.cookies.set(SESSION_COOKIE_NAME, "", {
    ...baseOptions,
    path: SESSION_COOKIE_PATH,
  });

  response.cookies.set(API_SESSION_COOKIE_NAME, "", {
    ...baseOptions,
    path: API_SESSION_COOKIE_PATH,
  });

  return response;
}
