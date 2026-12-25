import { createHash, timingSafeEqual } from "node:crypto";

import { NextResponse } from "next/server";
import { z } from "zod";

import { Prisma } from "@/generated/prisma/client";
import { requirePrismaClient } from "@/lib/prisma";
import { logServerError } from "@/lib/security/log";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const payloadSchema = z.object({
  eventId: z.string().trim().min(1).max(200),
  sistema: z.string().trim().min(1).max(80),
  codigoRef: z
    .string()
    .trim()
    .regex(/^[A-Z0-9]{3,24}$/i, "Código de indicação inválido."),
  referenciaExterna: z.string().trim().min(1).max(200),
  clienteNome: z.string().trim().min(2).max(160),
  planoNome: z.string().trim().max(120).optional(),
  addonsResumo: z.string().trim().max(500).optional(),
  periodicidade: z.string().trim().max(40).optional(),
  valorMensal: z.number().finite().min(0).max(9_999_999.99),
  status: z.enum(["LEAD", "TRIAL", "ATIVO", "ATRASADO", "ENCERRADO"]),
  dataEvento: z
    .string()
    .trim()
    .datetime({ offset: true })
    .optional(),
});

function autorizado(request: Request): boolean {
  const secret = process.env.PARCEIROS_WEBHOOK_SECRET;
  const authorization = request.headers.get("authorization");

  if (!secret || !authorization) {
    return false;
  }

  const esperado = createHash("sha256")
    .update(`Bearer ${secret}`, "utf8")
    .digest();
  const recebido = createHash("sha256")
    .update(authorization, "utf8")
    .digest();

  return timingSafeEqual(esperado, recebido);
}

export async function POST(request: Request) {
  if (!autorizado(request)) {
    return NextResponse.json(
      { ok: false, error: "Não autorizado." },
      { status: 401 },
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

  const parsed = payloadSchema.safeParse(body);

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

  const payload = parsed.data;

  try {
    const prisma = requirePrismaClient();

    const existente = await prisma.eventoParceiroRecebido.findUnique({
      where: { eventId: payload.eventId },
      select: { id: true },
    });

    if (existente) {
      return NextResponse.json(
        { ok: true, idempotente: true, eventId: payload.eventId },
        { status: 200 },
      );
    }

    const [parceiro, produto] = await Promise.all([
      prisma.parceiro.findUnique({
        where: { codigoRef: payload.codigoRef.toUpperCase() },
        select: { id: true, status: true },
      }),
      prisma.produtoAfiliavel.findUnique({
        where: { slug: payload.sistema.toLowerCase() },
        select: { id: true, mesesVigencia: true },
      }),
    ]);

    if (!parceiro) {
      return NextResponse.json(
        { ok: false, error: "Código de indicação não encontrado." },
        { status: 404 },
      );
    }

    if (!produto) {
      return NextResponse.json(
        { ok: false, error: "Sistema afiliado não encontrado." },
        { status: 404 },
      );
    }

    const dataEvento = payload.dataEvento
      ? new Date(payload.dataEvento)
      : new Date();

    const aplicado = await prisma.$transaction(async (tx) => {
      const atual = await tx.indicacaoVenda.findUnique({
        where: {
          produtoId_referenciaExterna: {
            produtoId: produto.id,
            referenciaExterna: payload.referenciaExterna,
          },
        },
        select: {
          id: true,
          dataAtivacao: true,
          dataFimVigencia: true,
        },
      });

      if (!atual && parceiro.status !== "ATIVO") {
        return false;
      }

      await tx.eventoParceiroRecebido.create({
        data: {
          eventId: payload.eventId,
          produtoSlug: payload.sistema.toLowerCase(),
          referenciaExterna: payload.referenciaExterna,
          statusAplicado: payload.status,
        },
      });

      const primeiraAtivacao =
        payload.status === "ATIVO" &&
        (!atual?.dataAtivacao || atual.dataAtivacao === null);
      const dataAtivacao = primeiraAtivacao ? dataEvento : atual?.dataAtivacao;
      const dataFimVigencia =
        primeiraAtivacao && dataAtivacao
          ? new Date(
              Date.UTC(
                dataAtivacao.getUTCFullYear(),
                dataAtivacao.getUTCMonth() + 12,
                dataAtivacao.getUTCDate(),
              ),
            )
          : atual?.dataFimVigencia;

      await tx.indicacaoVenda.upsert({
        where: {
          produtoId_referenciaExterna: {
            produtoId: produto.id,
            referenciaExterna: payload.referenciaExterna,
          },
        },
        create: {
          parceiroId: parceiro.id,
          produtoId: produto.id,
          clienteNome: payload.clienteNome,
          referenciaExterna: payload.referenciaExterna,
          planoNome: payload.planoNome ?? null,
          addonsResumo: payload.addonsResumo ?? null,
          periodicidade: payload.periodicidade ?? null,
          status: payload.status,
          valorMensal: payload.valorMensal,
          origem: "CODIGO",
          dataAtivacao: payload.status === "ATIVO" ? dataEvento : null,
          dataFimVigencia:
            payload.status === "ATIVO"
              ? new Date(
                  Date.UTC(
                    dataEvento.getUTCFullYear(),
                    dataEvento.getUTCMonth() + 12,
                    dataEvento.getUTCDate(),
                  ),
                )
              : null,
        },
        update: {
          clienteNome: payload.clienteNome,
          planoNome: payload.planoNome ?? null,
          addonsResumo: payload.addonsResumo ?? null,
          periodicidade: payload.periodicidade ?? null,
          status: payload.status,
          valorMensal: payload.valorMensal,
          ...(primeiraAtivacao
            ? {
                dataAtivacao,
                dataFimVigencia,
              }
            : {}),
        },
      });

      return true;
    });

    if (!aplicado) {
      return NextResponse.json(
        {
          ok: false,
          error: "Parceiro não está ativo para novas indicações.",
        },
        { status: 409 },
      );
    }

    return NextResponse.json(
      { ok: true, idempotente: false, eventId: payload.eventId },
      { status: 200 },
    );
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { ok: true, idempotente: true, eventId: payload.eventId },
        { status: 200 },
      );
    }

    logServerError("[parceiros] Falha ao receber evento de integração:", error);
    return NextResponse.json(
      { ok: false, error: "Não foi possível processar o evento." },
      { status: 500 },
    );
  }
}
