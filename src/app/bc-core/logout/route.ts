import { NextResponse } from "next/server";

import {
  SESSION_COOKIE_NAME,
  SESSION_COOKIE_PATH,
} from "@/lib/auth/session";

export async function POST(request: Request) {
  const response = NextResponse.redirect(
    new URL("/bc-core/acesso", request.url),
    { status: 303 },
  );

  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: SESSION_COOKIE_PATH,
    maxAge: 0,
  });

  return response;
}
