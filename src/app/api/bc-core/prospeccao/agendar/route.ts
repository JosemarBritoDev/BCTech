import { NextResponse } from "next/server";

import { getAdminApiSession } from "@/lib/auth/session";
import { agendarProspeccao } from "@/lib/prospeccao/agendar";
import { ProspeccaoError } from "@/lib/prospeccao/errors";
import {
  extractInternalToken,
  isAllowedOrigin,
  isInternalTokenValid,
} from "@/lib/prospeccao/internal-auth";
import { logServerError } from "@/lib/security/log";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function jsonError(status: number, error: string, code?: string) {
  return NextResponse.json({ ok: false, error, ...(code ? { code } : {}) }, {
    status,
  });
}

function internalAuthorized(request: Request): "ok" | "unauthorized" | "unconfigured" {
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

async function executarAgendamento(): Promise<NextResponse> {
  try {
    const resultado = await agendarProspeccao();

    return NextResponse.json(resultado, { status: 200 });
  } catch (error) {
    if (error instanceof ProspeccaoError) {
      return jsonError(error.status, error.message, error.code);
    }

    logServerError("[prospeccao] Falha ao agendar leads:", error);

    return jsonError(500, "Não foi possível concluir o agendamento.");
  }
}

/**
 * Execução pelo painel: exige sessão de API (cookie `bctech_admin_api_session`
 * com fallback para o cookie de página) e valida a origem para barrar CSRF.
 */
export async function POST(request: Request) {
  const session = await getAdminApiSession();

  if (!session) {
    return jsonError(401, "Não autorizado.");
  }

  if (!isAllowedOrigin(request)) {
    return jsonError(403, "Origem da requisição não autorizada.");
  }

  return executarAgendamento();
}

/**
 * Execução pelo cron da Vercel ou por um Schedule do QStash. Exige token
 * interno em `Authorization: Bearer` ou `x-internal-token`.
 */
export async function GET(request: Request) {
  const authorization = internalAuthorized(request);

  if (authorization === "unconfigured") {
    return jsonError(
      503,
      "Nenhum token interno configurado para executar o agendamento.",
      "INTERNAL_TOKEN_NOT_CONFIGURED",
    );
  }

  if (authorization === "unauthorized") {
    return jsonError(401, "Não autorizado.");
  }

  return executarAgendamento();
}
