import { cache } from "react";

import type { ProdutoAfiliavel } from "@/generated/prisma/client";
import { parseDegraus, type DegrauComissao } from "@/lib/parceiros/calc";
import { decimalParaNumero } from "@/lib/parceiros/numero";
import { requirePrismaClient } from "@/lib/prisma";

export type ProdutoAfiliavelPublico = {
  id: string;
  slug: string;
  nome: string;
  segmento: string;
  urlDestino: string;
  ticketBase: number;
  ativo: boolean;
  degraus: DegrauComissao[];
  mesesVigencia: number;
  diasCookie: number;
  regraUnidade: string;
  planos: PlanoAfiliavel[];
};

export type PlanoAfiliavel = {
  slug: string;
  nome: string;
  valorMensal: number;
};

function parsePlanosJson(value: unknown): PlanoAfiliavel[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.flatMap((item) => {
    if (typeof item !== "object" || item === null) {
      return [];
    }

    const registro = item as Record<string, unknown>;
    const slug = typeof registro.slug === "string" ? registro.slug.trim() : "";
    const nome = typeof registro.nome === "string" ? registro.nome.trim() : "";
    const valorMensal =
      typeof registro.valorMensal === "number"
        ? registro.valorMensal
        : typeof registro.valorMensal === "string"
          ? Number(registro.valorMensal)
          : Number.NaN;

    return slug && nome && Number.isFinite(valorMensal) && valorMensal >= 0
      ? [{ slug, nome, valorMensal }]
      : [];
  });
}

export type ProdutoAfiliavelDetalhe = ProdutoAfiliavelPublico & {
  createdAt: Date;
  updatedAt: Date;
};

function serializarProduto(
  record: ProdutoAfiliavel,
): ProdutoAfiliavelDetalhe {
  return {
    id: record.id,
    slug: record.slug,
    nome: record.nome,
    segmento: record.segmento,
    urlDestino: record.urlDestino,
    ticketBase: decimalParaNumero(record.ticketBaseDecimal),
    ativo: record.ativo,
    degraus: parseDegraus(record.degrausJson),
    mesesVigencia: record.mesesVigencia,
    diasCookie: record.diasCookie,
    regraUnidade: record.regraUnidade,
    planos: parsePlanosJson(record.planosJson),
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

export const listarProdutosAfiliaveisAtivos = cache(
  async (): Promise<ProdutoAfiliavelPublico[]> => {
    const prisma = requirePrismaClient();
    const records = await prisma.produtoAfiliavel.findMany({
      where: { ativo: true },
      orderBy: { nome: "asc" },
    });

    return records.map(serializarProduto);
  },
);

export async function listarTodosProdutosAfiliaveis(): Promise<
  Array<ProdutoAfiliavelDetalhe & { totalParceiros: number; totalIndicacoes: number }>
> {
  const prisma = requirePrismaClient();
  const records = await prisma.produtoAfiliavel.findMany({
    orderBy: [{ ativo: "desc" }, { nome: "asc" }],
    include: {
      _count: {
        select: {
          parceiros: true,
          indicacoes: true,
        },
      },
    },
  });

  return records.map((record) => ({
    ...serializarProduto(record),
    totalParceiros: record._count.parceiros,
    totalIndicacoes: record._count.indicacoes,
  }));
}

export async function buscarProdutoAfiliavelPorId(
  id: string,
): Promise<ProdutoAfiliavelDetalhe | null> {
  const prisma = requirePrismaClient();
  const record = await prisma.produtoAfiliavel.findUnique({ where: { id } });

  return record ? serializarProduto(record) : null;
}

export async function buscarProdutoAfiliavelPorSlug(
  slug: string,
): Promise<ProdutoAfiliavelDetalhe | null> {
  const prisma = requirePrismaClient();
  const record = await prisma.produtoAfiliavel.findUnique({ where: { slug } });

  return record ? serializarProduto(record) : null;
}

export function serializarProdutoPublico(
  produto: ProdutoAfiliavelPublico,
): ProdutoAfiliavelPublico {
  return {
    id: produto.id,
    slug: produto.slug,
    nome: produto.nome,
    segmento: produto.segmento,
    urlDestino: produto.urlDestino,
    ticketBase: produto.ticketBase,
    ativo: produto.ativo,
    degraus: produto.degraus,
    mesesVigencia: produto.mesesVigencia,
    diasCookie: produto.diasCookie,
    regraUnidade: produto.regraUnidade,
    planos: produto.planos,
  };
}
