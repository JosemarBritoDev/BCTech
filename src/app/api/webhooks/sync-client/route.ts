import { createHash, timingSafeEqual } from "node:crypto";

import { NextResponse } from "next/server";

import {
  clientSyncPayloadSchema,
  SyncClientConflictError,
  SyncProductNotFoundError,
  syncClientRegistration,
} from "@/lib/integrations/client-sync";
import { logServerError } from "@/lib/security/log";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isAuthorized(request: Request) {
  const secret = process.env.BCTECH_SYNC_SECRET;

  if (!secret) {
    logServerError("[webhook] Configuração de sincronização inválida.", {
      code: "SYNC_CONFIG",
    });
    return false;
  }

  const authorization = request.headers.get("authorization");

  if (!authorization) {
    return false;
  }

  const expectedDigest = createHash("sha256")
    .update(`Bearer ${secret}`, "utf8")
    .digest();
  const providedDigest = createHash("sha256")
    .update(authorization, "utf8")
    .digest();

  return timingSafeEqual(expectedDigest, providedDigest);
}

function unauthorizedResponse() {
  return NextResponse.json(
    { ok: false, error: "Não autorizado." },
    { status: 401 },
  );
}

export async function POST(request: Request) {
  if (!isAuthorized(request)) {
    return unauthorizedResponse();
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Corpo da requisição deve ser um JSON válido." },
      { status: 400 },
    );
  }

  const parsed = clientSyncPayloadSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: "Payload inválido.",
        details: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 },
    );
  }

  try {
    const result = await syncClientRegistration(parsed.data);

    return NextResponse.json({ ok: true, ...result }, { status: 200 });
  } catch (error) {
    if (error instanceof SyncProductNotFoundError) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 404 },
      );
    }

    if (error instanceof SyncClientConflictError) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 409 },
      );
    }

    logServerError("[webhook] Falha ao sincronizar cliente:", error);

    return NextResponse.json(
      { ok: false, error: "Não foi possível sincronizar o cliente." },
      { status: 500 },
    );
  }
}
