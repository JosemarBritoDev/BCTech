import { createHash, timingSafeEqual } from "node:crypto";

import { NextResponse } from "next/server";

import { ProspeccaoError } from "@/lib/prospeccao/errors";
import { processarMensagemWhatsApp } from "@/lib/prospeccao/processar-webhook";
import { normalizarPayloadWhatsApp } from "@/lib/prospeccao/webhook-payload";
import { logServerError } from "@/lib/security/log";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_BODY_BYTES = 1024 * 1024;

function jsonError(status: number, message: string) {
  return NextResponse.json({ ok: false, error: message }, { status });
}

function sha256(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}

function getWebhookSecret(): string | null {
  const secret = process.env.WHATSAPP_WEBHOOK_SECRET?.trim();

  return secret || null;
}

function extrairToken(request: Request): string | null {
  const headerToken = request.headers.get("x-webhook-token")?.trim();

  if (headerToken) {
    return headerToken;
  }

  const authorization = request.headers.get("authorization");
  const bearer = authorization?.match(/^Bearer\s+(.+)$/i);

  if (bearer?.[1]?.trim()) {
    return bearer[1].trim();
  }

  try {
    const url = new URL(request.url);
    const queryToken = url.searchParams.get("token")?.trim();

    return queryToken || null;
  } catch {
    return null;
  }
}

function isAuthorized(request: Request, secret: string): boolean {
  const provided = extrairToken(request);

  if (!provided) {
    return false;
  }

  return timingSafeEqual(sha256(secret), sha256(provided));
}

function isBodyTooLarge(request: Request): boolean {
  const contentLength = request.headers.get("content-length");

  if (!contentLength) {
    return false;
  }

  const tamanho = Number(contentLength);

  return Number.isFinite(tamanho) && tamanho > MAX_BODY_BYTES;
}

export async function POST(request: Request) {
  const secret = getWebhookSecret();

  if (!secret) {
    logServerError(
      "[prospeccao] WHATSAPP_WEBHOOK_SECRET não configurado.",
      { code: "WEBHOOK_NOT_CONFIGURED" },
    );

    return jsonError(503, "Webhook não configurado.");
  }

  if (!isAuthorized(request, secret)) {
    return jsonError(401, "Não autorizado.");
  }

  if (isBodyTooLarge(request)) {
    return jsonError(413, "Payload muito grande.");
  }

  let corpo: string;

  try {
    corpo = await request.text();
  } catch {
    return jsonError(400, "Não foi possível ler a requisição.");
  }

  if (Buffer.byteLength(corpo, "utf8") > MAX_BODY_BYTES) {
    return jsonError(413, "Payload muito grande.");
  }

  let payload: unknown;

  try {
    payload = JSON.parse(corpo) as unknown;
  } catch {
    return jsonError(400, "Corpo da requisição deve ser um JSON válido.");
  }

  const mensagem = normalizarPayloadWhatsApp(payload);

  if (!mensagem) {
    return NextResponse.json({ ok: true, acao: "ignorado" });
  }

  try {
    const resultado = await processarMensagemWhatsApp(mensagem);

    return NextResponse.json({ ok: true, acao: resultado.acao });
  } catch (error) {
    if (error instanceof ProspeccaoError) {
      logServerError(
        `[prospeccao] Webhook interrompido (${error.code}).`,
        { code: error.code },
      );

      return jsonError(error.status, error.message);
    }

    logServerError("[prospeccao] Erro inesperado no webhook:", error);

    return jsonError(500, "Não foi possível processar a mensagem.");
  }
}

export function GET() {
  return NextResponse.json(
    { ok: false, error: "Método não permitido." },
    { status: 405, headers: { Allow: "POST" } },
  );
}
