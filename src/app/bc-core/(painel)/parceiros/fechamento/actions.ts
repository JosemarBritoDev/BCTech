"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { Prisma } from "@/generated/prisma/client";
import { requireAdmin } from "@/lib/auth/session";
import {
  calcularRepassesDoCiclo,
  totalDosRepasses,
  type DetalhamentoRepasse,
} from "@/lib/parceiros/fechamento";
import { periodoDoMesReferencia } from "@/lib/parceiros/periodo";
import {
  fechamentoGerarSchema,
  fechamentoIdSchema,
  firstValidationError,
  formDataToObject,
} from "@/lib/parceiros/schemas";
import { requirePrismaClient } from "@/lib/prisma";
import { logServerError } from "@/lib/security/log";

const BASE_PATH = "/bc-core/parceiros/fechamento";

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

function detalhamentoParaJson(
  detalhamento: DetalhamentoRepasse,
): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(detalhamento)) as Prisma.InputJsonValue;
}

function revalidarFechamento() {
  revalidatePath("/bc-core/parceiros");
  revalidatePath(BASE_PATH);
  revalidatePath("/bc-core/parceiros/repasses");
  revalidatePath("/parceiros/portal");
}

export async function gerarFechamentoAction(formData: FormData): Promise<void> {
  const session = await requireAdmin();
  const parsed = fechamentoGerarSchema.safeParse(formDataToObject(formData));

  if (!parsed.success) {
    redirecionarErro(firstValidationError(parsed.error));
  }

  const { mesReferencia } = parsed.data;
  const periodo = periodoDoMesReferencia(mesReferencia);

  if (!periodo) {
    redirecionarErro("Mês de referência inválido. Informe no formato AAAA-MM.");
  }

  try {
    const prisma = requirePrismaClient();
    const existente = await prisma.fechamentoCiclo.findUnique({
      where: { mesReferencia: periodo.mesReferencia },
      select: { id: true, status: true },
    });

    if (existente && existente.status !== "ABERTO") {
      redirecionarErro(
        "Este ciclo já foi fechado ou pago e não pode ser recalculado.",
      );
    }

    const repasses = await calcularRepassesDoCiclo({
      inicioEm: periodo.inicioEm,
      fimEm: periodo.fimEm,
    });
    const totalComissao = totalDosRepasses(repasses);
    const totalBase = repasses.reduce(
      (total, item) => total + item.baseCalculo,
      0,
    );

    await prisma.$transaction(async (tx) => {
      const ciclo = await tx.fechamentoCiclo.upsert({
        where: { mesReferencia: periodo.mesReferencia },
        update: {
          inicioEm: periodo.inicioEm,
          fimEm: periodo.fimEm,
          pagamentoEm: periodo.pagamentoEm,
        },
        create: {
          mesReferencia: periodo.mesReferencia,
          inicioEm: periodo.inicioEm,
          fimEm: periodo.fimEm,
          pagamentoEm: periodo.pagamentoEm,
          status: "ABERTO",
        },
        select: { id: true },
      });

      await tx.repasseComissao.deleteMany({
        where: { cicloId: ciclo.id },
      });

      if (repasses.length > 0) {
        await tx.repasseComissao.createMany({
          data: repasses.map((item) => ({
            cicloId: ciclo.id,
            parceiroId: item.parceiroId,
            produtoId: item.produtoId,
            indicacoesAtivas: item.indicacoesAtivas,
            baseCalculo: new Prisma.Decimal(item.baseCalculo),
            percentualEfetivo: new Prisma.Decimal(item.percentualEfetivo),
            valorComissao: new Prisma.Decimal(item.valorComissao),
            detalhamentoJson: detalhamentoParaJson(item.detalhamento),
            status: "ABERTO",
          })),
        });
      }

      await tx.auditoriaParceiro.create({
        data: {
          entidade: "FechamentoCiclo",
          entidadeId: ciclo.id,
          acao: "FECHAMENTO_GERADO",
          ator: session.email,
          detalhes: {
            mesReferencia: periodo.mesReferencia,
            repasses: repasses.length,
            totalBase,
            totalComissao,
          },
        },
      });
    });
  } catch (error) {
    if (isRedirectError(error)) {
      throw error;
    }

    logServerError("[admin] Falha ao gerar fechamento de ciclo:", error);
    redirecionarErro(
      "Não foi possível gerar os repasses do ciclo agora. Tente novamente.",
    );
  }

  revalidarFechamento();
  redirect(
    `${BASE_PATH}?mes=${encodeURIComponent(periodo.mesReferencia)}&ok=fechamento-gerado`,
  );
}

export async function fecharCicloAction(formData: FormData): Promise<void> {
  const session = await requireAdmin();
  const parsed = fechamentoIdSchema.safeParse(formDataToObject(formData));

  if (!parsed.success) {
    redirecionarErro(firstValidationError(parsed.error));
  }

  const { id } = parsed.data;
  let mesReferencia = "";

  try {
    const prisma = requirePrismaClient();
    const ciclo = await prisma.fechamentoCiclo.findUnique({
      where: { id },
      select: {
        id: true,
        mesReferencia: true,
        status: true,
        _count: { select: { repasses: true } },
      },
    });

    if (!ciclo) {
      redirecionarErro("Ciclo não encontrado. Atualize a página.");
    }

    if (ciclo.status !== "ABERTO") {
      redirecionarErro(
        "Este ciclo já foi fechado ou pago. Consulte os repasses para dar baixa.",
      );
    }

    if (ciclo._count.repasses === 0) {
      redirecionarErro(
        "Não há repasses calculados neste ciclo. Gere os repasses antes de fechar o ciclo.",
      );
    }

    mesReferencia = ciclo.mesReferencia;
    const agora = new Date();

    await prisma.$transaction(async (tx) => {
      await tx.fechamentoCiclo.update({
        where: { id: ciclo.id },
        data: {
          status: "FECHADO",
          fechadoEm: agora,
          fechadoPor: session.email,
        },
      });

      await tx.repasseComissao.updateMany({
        where: { cicloId: ciclo.id, status: "ABERTO" },
        data: { status: "FECHADO" },
      });

      await tx.auditoriaParceiro.create({
        data: {
          entidade: "FechamentoCiclo",
          entidadeId: ciclo.id,
          acao: "CICLO_FECHADO",
          ator: session.email,
          detalhes: {
            mesReferencia: ciclo.mesReferencia,
            repasses: ciclo._count.repasses,
          },
        },
      });
    });
  } catch (error) {
    if (isRedirectError(error)) {
      throw error;
    }

    logServerError("[admin] Falha ao fechar ciclo de fechamento:", error);
    redirecionarErro(
      "Não foi possível fechar o ciclo agora. Tente novamente.",
    );
  }

  revalidarFechamento();
  redirect(
    `${BASE_PATH}?mes=${encodeURIComponent(mesReferencia)}&ok=fechamento-fechado`,
  );
}
