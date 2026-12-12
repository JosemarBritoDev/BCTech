import { NextResponse } from "next/server";

import { getAdminApiSession } from "@/lib/auth/session";
import { ProspeccaoError } from "@/lib/prospeccao/errors";
import { garimparProspeccao } from "@/lib/prospeccao/garimpar";
import { isAllowedOrigin } from "@/lib/prospeccao/internal-auth";
import { garimparInputSchema } from "@/lib/prospeccao/schemas";
import { logServerError } from "@/lib/security/log";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function unauthorizedResponse() {
  return NextResponse.json(
    { ok: false, error: "Não autorizado." },
    { status: 401 },
  );
}

export async function POST(request: Request) {
  const session = await getAdminApiSession();

  if (!session) {
    return unauthorizedResponse();
  }

  if (!isAllowedOrigin(request)) {
    return NextResponse.json(
      { ok: false, error: "Origem da requisição não autorizada." },
      { status: 403 },
    );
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

  const parsed = garimparInputSchema.safeParse(body);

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
    const resultado = await garimparProspeccao(parsed.data);

    return NextResponse.json(resultado, { status: 200 });
  } catch (error) {
    if (error instanceof ProspeccaoError) {
      return NextResponse.json(
        { ok: false, error: error.message, code: error.code },
        { status: error.status },
      );
    }

    logServerError("[prospeccao] Falha ao garimpar leads:", error);

    return NextResponse.json(
      { ok: false, error: "Não foi possível concluir o garimpo." },
      { status: 500 },
    );
  }
}
