"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { Prisma } from "@/generated/prisma/client";
import { firstValidationError, formDataToObject } from "@/lib/admin/schemas";
import { requireAdmin } from "@/lib/auth/session";
import type { DegrauComissao } from "@/lib/parceiros/calc";
import {
  produtoAfiliavelSchema,
  produtoAfiliavelUpdateSchema,
} from "@/lib/parceiros/schemas";
import { requirePrismaClient } from "@/lib/prisma";
import { logServerError } from "@/lib/security/log";

export type ProdutoAfiliavelActionState = {
  error: string | null;
};

function degrausParaJson(degraus: DegrauComissao[]): Prisma.InputJsonValue {
  return degraus.map((degrau) => ({
    min: degrau.min,
    max: degrau.max,
    percentual: degrau.percentual,
  }));
}

function revalidarPaginasPublicas() {
  revalidatePath("/");
  revalidatePath("/parceiros");
  revalidatePath("/parceiros/contrato");
  revalidatePath("/sitemap.xml");
}

export async function criarProdutoAfiliavelAction(
  _previousState: ProdutoAfiliavelActionState,
  formData: FormData,
): Promise<ProdutoAfiliavelActionState> {
  void _previousState;
  await requireAdmin();

  const parsed = produtoAfiliavelSchema.safeParse(
    formDataToObject(formData),
  );

  if (!parsed.success) {
    return { error: firstValidationError(parsed.error) };
  }

  const data = parsed.data;

  try {
    const prisma = requirePrismaClient();
    const existente = await prisma.produtoAfiliavel.findUnique({
      where: { slug: data.slug },
      select: { id: true },
    });

    if (existente) {
      return {
        error:
          "Já existe um sistema afiliável com este slug. Escolha outro identificador.",
      };
    }

    await prisma.produtoAfiliavel.create({
      data: {
        slug: data.slug,
        nome: data.nome,
        segmento: data.segmento,
        urlDestino: data.urlDestino,
        ticketBaseDecimal: new Prisma.Decimal(data.ticketBaseDecimal),
        ativo: data.ativo,
        degrausJson: degrausParaJson(data.degrausJson),
        mesesVigencia: data.mesesVigencia,
        diasCookie: data.diasCookie,
        regraUnidade: data.regraUnidade,
      },
    });
  } catch (error) {
    logServerError("[admin] Falha ao criar sistema afiliável:", error);

    return {
      error:
        "Não foi possível cadastrar o sistema afiliável. Revise os dados e a conexão com o banco.",
    };
  }

  revalidatePath("/bc-core/parceiros");
  revalidatePath("/bc-core/parceiros/sistemas");
  revalidarPaginasPublicas();

  redirect("/bc-core/parceiros/sistemas?ok=sistema-afiliavel-criado");
}

export async function atualizarProdutoAfiliavelAction(
  _previousState: ProdutoAfiliavelActionState,
  formData: FormData,
): Promise<ProdutoAfiliavelActionState> {
  void _previousState;
  await requireAdmin();

  const parsed = produtoAfiliavelUpdateSchema.safeParse(
    formDataToObject(formData),
  );

  if (!parsed.success) {
    return { error: firstValidationError(parsed.error) };
  }

  const data = parsed.data;
  const id = data.id;

  try {
    const prisma = requirePrismaClient();
    const atual = await prisma.produtoAfiliavel.findUnique({
      where: { id },
      select: { id: true, slug: true },
    });

    if (!atual) {
      return {
        error:
          "Sistema afiliável não encontrado. Ele pode ter sido removido.",
      };
    }

    if (data.slug !== atual.slug) {
      const conflito = await prisma.produtoAfiliavel.findUnique({
        where: { slug: data.slug },
        select: { id: true },
      });

      if (conflito) {
        return {
          error:
            "Já existe outro sistema afiliável com este slug. Escolha um identificador diferente.",
        };
      }
    }

    await prisma.produtoAfiliavel.update({
      where: { id },
      data: {
        slug: data.slug,
        nome: data.nome,
        segmento: data.segmento,
        urlDestino: data.urlDestino,
        ticketBaseDecimal: new Prisma.Decimal(data.ticketBaseDecimal),
        ativo: data.ativo,
        degrausJson: degrausParaJson(data.degrausJson),
        mesesVigencia: data.mesesVigencia,
        diasCookie: data.diasCookie,
        regraUnidade: data.regraUnidade,
      },
    });
  } catch (error) {
    logServerError("[admin] Falha ao atualizar sistema afiliável:", error);

    return {
      error:
        "Não foi possível atualizar o sistema afiliável. Revise os dados e a conexão com o banco.",
    };
  }

  revalidatePath("/bc-core/parceiros");
  revalidatePath("/bc-core/parceiros/sistemas");
  revalidatePath(`/bc-core/parceiros/sistemas/${id}`);
  revalidarPaginasPublicas();

  redirect(
    `/bc-core/parceiros/sistemas/${id}?ok=sistema-afiliavel-atualizado`,
  );
}

export async function excluirProdutoAfiliavelAction(
  formData: FormData,
): Promise<void> {
  const session = await requireAdmin();
  const id = formData.get("id");

  if (typeof id !== "string" || id.trim() === "" || id.length > 64) {
    redirect(
      `/bc-core/parceiros/sistemas?erro=${encodeURIComponent("Sistema afiliável inválido.")}`,
    );
  }

  try {
    const prisma = requirePrismaClient();
    const produto = await prisma.produtoAfiliavel.findUnique({
      where: { id: id.trim() },
      select: {
        id: true,
        nome: true,
        slug: true,
        _count: {
          select: { parceiros: true, indicacoes: true, repasses: true },
        },
      },
    });

    if (!produto) {
      redirect(
        `/bc-core/parceiros/sistemas?erro=${encodeURIComponent("Sistema afiliável não encontrado. Atualize a listagem.")}`,
      );
    }

    if (
      produto._count.parceiros > 0 ||
      produto._count.indicacoes > 0 ||
      produto._count.repasses > 0
    ) {
      redirect(
        `/bc-core/parceiros/sistemas/${produto.id}?erro=${encodeURIComponent("Este sistema já possui parceiros vinculados, indicações ou repasses. Desative-o na opção Disponibilidade pública em vez de excluir, para preservar o histórico.")}`,
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.produtoAfiliavel.delete({ where: { id: produto.id } });

      await tx.auditoriaParceiro.create({
        data: {
          entidade: "ProdutoAfiliavel",
          entidadeId: produto.id,
          acao: "SISTEMA_AFILIAVEL_EXCLUIDO",
          ator: session.email,
          detalhes: { nome: produto.nome, slug: produto.slug },
        },
      });
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "digest" in error &&
      typeof error.digest === "string" &&
      error.digest.startsWith("NEXT_REDIRECT")
    ) {
      throw error;
    }

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2003"
    ) {
      redirect(
        `/bc-core/parceiros/sistemas/${id.trim()}?erro=${encodeURIComponent("Este sistema possui registros vinculados e não pode ser excluído. Desative-o para preservar o histórico.")}`,
      );
    }

    logServerError("[admin] Falha ao excluir sistema afiliável:", error);
    redirect(
      `/bc-core/parceiros/sistemas/${id.trim()}?erro=${encodeURIComponent("Não foi possível excluir o sistema afiliável agora. Tente novamente.")}`,
    );
  }

  revalidatePath("/bc-core/parceiros");
  revalidatePath("/bc-core/parceiros/sistemas");
  revalidarPaginasPublicas();

  redirect("/bc-core/parceiros/sistemas?ok=sistema-afiliavel-excluido");
}
