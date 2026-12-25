"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireAdmin } from "@/lib/auth/session";
import { decimalParaNumero } from "@/lib/parceiros/numero";
import {
  firstValidationError,
  formDataToObject,
  repassePagarSchema,
} from "@/lib/parceiros/schemas";
import { requirePrismaClient } from "@/lib/prisma";
import { logServerError } from "@/lib/security/log";

const BASE_PATH = "/bc-core/parceiros/repasses";

function redirecionarErro(mensagem: string): never {
  redirect(`${BASE_PATH}?erro=${encodeURIComponent(mensagem)}`);
}

function isRedirectError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    typeof error.digest === "string" &&
    error.digest.startsWith("NEXT_REDIRECT")
  );
}

export async function pagarRepasseAction(formData: FormData): Promise<void> {
  const session = await requireAdmin();
  const parsed = repassePagarSchema.safeParse(formDataToObject(formData));

  if (!parsed.success) {
    redirecionarErro(firstValidationError(parsed.error));
  }

  const { id, comprovanteRef } = parsed.data;

  try {
    const prisma = requirePrismaClient();
    const repasse = await prisma.repasseComissao.findUnique({
      where: { id },
      select: {
        id: true,
        cicloId: true,
        parceiroId: true,
        valorComissao: true,
        status: true,
        parceiro: {
          select: { nome: true, status: true },
        },
        ciclo: {
          select: { id: true, mesReferencia: true, status: true },
        },
      },
    });

    if (!repasse) {
      redirecionarErro("Repasse não encontrado. Atualize a listagem.");
    }

    if (repasse.status === "PAGO") {
      redirecionarErro("Este repasse já foi marcado como pago.");
    }

    if (repasse.parceiro.status !== "ATIVO") {
      redirecionarErro(
        "O parceiro não está com status ATIVO. Regularize o cadastro na aba Parceiros antes de pagar o repasse.",
      );
    }

    if (repasse.ciclo.status === "ABERTO") {
      redirecionarErro(
        "O ciclo ainda está aberto. Feche o ciclo na aba Fechamento 25–24 antes de dar baixa nos repasses.",
      );
    }

    const agora = new Date();
    const valorComissao = decimalParaNumero(repasse.valorComissao);

    await prisma.$transaction(async (tx) => {
      await tx.repasseComissao.update({
        where: { id: repasse.id },
        data: {
          status: "PAGO",
          pagoEm: agora,
          comprovanteRef: comprovanteRef ?? null,
        },
      });

      const pendentes = await tx.repasseComissao.count({
        where: {
          cicloId: repasse.cicloId,
          status: { not: "PAGO" },
        },
      });
      const cicloQuitado = pendentes === 0;

      if (cicloQuitado) {
        await tx.fechamentoCiclo.update({
          where: { id: repasse.cicloId },
          data: { status: "PAGO" },
        });
      }

      await tx.auditoriaParceiro.create({
        data: {
          parceiroId: repasse.parceiroId,
          entidade: "RepasseComissao",
          entidadeId: repasse.id,
          acao: "REPASSE_PAGO",
          ator: session.email,
          detalhes: {
            cicloId: repasse.cicloId,
            mesReferencia: repasse.ciclo.mesReferencia,
            valorComissao,
            comprovanteRef,
            cicloQuitado,
          },
        },
      });
    });
  } catch (error) {
    if (isRedirectError(error)) {
      throw error;
    }

    logServerError("[admin] Falha ao marcar repasse como pago:", error);
    redirecionarErro(
      "Não foi possível marcar o repasse como pago. Tente novamente.",
    );
  }

  revalidatePath("/bc-core/parceiros");
  revalidatePath("/bc-core/parceiros/fechamento");
  revalidatePath("/bc-core/parceiros/repasses");
  revalidatePath("/parceiros/portal");

  redirect(`${BASE_PATH}?ok=repasse-pago`);
}
