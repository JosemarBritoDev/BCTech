import { createHash, timingSafeEqual } from "node:crypto";

import { NextResponse } from "next/server";

import { requirePrismaClient } from "@/lib/prisma";
import { logServerError } from "@/lib/security/log";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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

export async function GET(request: Request) {
  if (!autorizado(request)) {
    return NextResponse.json(
      { ok: false, error: "Não autorizado." },
      { status: 401 },
    );
  }

  const url = new URL(request.url);
  const sistemaParam = url.searchParams.get("sistema");
  let sistema: string | null = null;

  if (sistemaParam !== null) {
    const normalizado = sistemaParam.trim().toLowerCase();

    if (normalizado.length === 0 || normalizado.length > 80) {
      return NextResponse.json(
        { ok: false, error: "Parâmetro sistema inválido." },
        { status: 400 },
      );
    }

    sistema = normalizado;
  }

  try {
    const prisma = requirePrismaClient();
    const parceiros = await prisma.parceiro.findMany({
      where: {
        status: "ATIVO",
        ...(sistema
          ? {
              produtos: {
                some: {
                  habilitado: true,
                  produto: {
                    is: { slug: sistema },
                  },
                },
              },
            }
          : {}),
      },
      select: {
        codigoRef: true,
        nome: true,
        status: true,
      },
      orderBy: [{ nome: "asc" }, { codigoRef: "asc" }],
    });

    return NextResponse.json(
      { ok: true, parceiros },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    logServerError("[parceiros] Falha ao listar parceiros ativos:", error);
    return NextResponse.json(
      { ok: false, error: "Não foi possível listar os parceiros ativos." },
      { status: 500 },
    );
  }
}
