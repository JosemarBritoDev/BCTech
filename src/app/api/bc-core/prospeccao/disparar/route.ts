import { NextResponse } from "next/server";

import { dispararProspeccao } from "@/lib/prospeccao/disparar";
import { ProspeccaoError } from "@/lib/prospeccao/errors";
import {
  extractInternalToken,
  isInternalTokenValid,
} from "@/lib/prospeccao/internal-auth";
import { dispararInputSchema } from "@/lib/prospeccao/schemas";
import { logServerError } from "@/lib/security/log";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function jsonError(status: number, error: string, code?: string) {
  return NextResponse.json({ ok: false, error, ...(code ? { code } : {}) }, {
    status,
  });
}

function internalAuthorized(
  request: Request,
): "ok" | "unauthorized" | "unconfigured" {
  const tokensConfigured =
    Boolean(process.env.PROSPECCAO_INTERNAL_TOKEN?.trim()) ||
    Boolean(process.env.CRON_SECRET?.trim());

  if (!tokensConfigured) {
    return "unconfigured";
  }

  return isInternalTokenValid(extractInternalToken(request))
    ? "ok"
    : "unauthorized";
}

function internalError(authorization: "unauthorized" | "unconfigured") {
  if (authorization === "unconfigured") {
    return jsonError(
      503,
      "Nenhum token interno configurado para executar o disparo.",
      "INTERNAL_TOKEN_NOT_CONFIGURED",
    );
  }

  return jsonError(401, "Não autorizado.");
}

async function executarDisparo(leadId?: string): Promise<NextResponse> {
  try {
    const resultado = await dispararProspeccao(
      leadId ? { leadId } : {},
    );

    return NextResponse.json(resultado, { status: 200 });
  } catch (error) {
    if (error instanceof ProspeccaoError) {
      return jsonError(error.status, error.message, error.code);
    }

    logServerError("[prospeccao] Falha ao disparar mensagens:", error);

    return jsonError(500, "Não foi possível concluir o disparo.");
  }
}

/**
 * Cron da Vercel (GET) em modo lote: processa leads `AGENDADO` vencidos que o
 * QStash não entregou. Exige token interno.
 */
export async function GET(request: Request) {
  const authorization = internalAuthorized(request);

  if (authorization !== "ok") {
    return internalError(authorization);
  }

  return executarDisparo();
}

/**
 * Job do QStash (POST): corpo `{ "leadId": "..." }` publica um envio único.
 * Corpo vazio mantém o modo lote, permitindo usar o mesmo endpoint como
 * fallback chamado por um Schedule do QStash.
 */
export async function POST(request: Request) {
  const authorization = internalAuthorized(request);

  if (authorization !== "ok") {
    return internalError(authorization);
  }

  const rawBody = await request.text();
  let leadId: string | undefined;

  if (rawBody.trim()) {
    let body: unknown;

    try {
      body = JSON.parse(rawBody) as unknown;
    } catch {
      return jsonError(400, "Corpo da requisição deve ser um JSON válido.");
    }

    const parsed = dispararInputSchema.safeParse(body);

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

    leadId = parsed.data.leadId;
  }

  return executarDisparo(leadId);
}
