import { timingSafeEqual } from "node:crypto";

import { NextResponse } from "next/server";

import {
  clientSyncPayloadSchema,
  SyncClientConflictError,
  SyncProductNotFoundError,
  syncClientRegistration,
} from "@/lib/integrations/client-sync";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isAuthorized(request: Request) {
  const secret = process.env.BCTECH_SYNC_SECRET;

  if (!secret) {
    console.error(
      "[webhook] BCTECH_SYNC_SECRET não configurada. A rota de sincronização está bloqueada.",
    );
    return false;
  }

  const authorization = request.headers.get("authorization");

  if (!authorization) {
    return false;
  }

  const expected = Buffer.from(`Bearer ${secret}`, "utf8");
  const provided = Buffer.from(authorization, "utf8");

  return (
    provided.length === expected.length && timingSafeEqual(provided, expected)
  );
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

    console.error("[webhook] Falha ao sincronizar cliente:", error);

    return NextResponse.json(
      { ok: false, error: "Não foi possível sincronizar o cliente." },
      { status: 500 },
    );
  }
}
