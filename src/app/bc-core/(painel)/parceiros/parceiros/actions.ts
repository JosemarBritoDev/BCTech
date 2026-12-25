"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { Prisma } from "@/generated/prisma/client";
import {
  firstValidationError,
  formDataToObject,
} from "@/lib/admin/schemas";
import { requireAdmin } from "@/lib/auth/session";
import {
  parceiroDadosAlteracaoSchema,
  parceiroStatusUpdateSchema,
  parceiroVinculosSchema,
} from "@/lib/parceiros/schemas";
import { requirePrismaClient } from "@/lib/prisma";
import { logServerError } from "@/lib/security/log";

const BASE_PATH = "/bc-core/parceiros/parceiros";

const parceiroIdFormSchema = z.object({
  parceiroId: z
    .string({ error: "Parceiro inválido." })
    .trim()
    .min(1, "Parceiro inválido.")
    .max(64, "Parceiro inválido."),
});

function redirecionarErro(mensagem: string): never {
  redirect(`${BASE_PATH}?erro=${encodeURIComponent(mensagem)}`);
}

export async function atualizarStatusParceiroAction(
  formData: FormData,
): Promise<void> {
  const session = await requireAdmin();
  const parsed = parceiroStatusUpdateSchema.safeParse(
    formDataToObject(formData),
  );

  if (!parsed.success) {
    redirecionarErro(firstValidationError(parsed.error));
  }

  const { id, status } = parsed.data;

  if (status === "PENDENTE") {
    redirecionarErro(
      "Não é possível devolver manualmente um parceiro para pendente.",
    );
  }

  let codigoSucesso:
    | "parceiro-aprovado"
    | "parceiro-bloqueado"
    | "parceiro-reativado" = "parceiro-aprovado";

  try {
    const prisma = requirePrismaClient();
    const existente = await prisma.parceiro.findUnique({
      where: { id },
      select: { id: true, status: true, nome: true },
    });

    if (!existente) {
      redirecionarErro("Parceiro não encontrado. Atualize a listagem.");
    }

    if (existente.status === status) {
      codigoSucesso =
        status === "ATIVO" ? "parceiro-aprovado" : "parceiro-bloqueado";
    } else {
      await prisma.$transaction(async (tx) => {
        await tx.parceiro.update({
          where: { id },
          data: { status },
        });

        await tx.auditoriaParceiro.create({
          data: {
            parceiroId: id,
            entidade: "Parceiro",
            entidadeId: id,
            acao: "STATUS_ALTERADO",
            ator: session.email,
            detalhes: {
              de: existente.status,
              para: status,
            },
          },
        });
      });

      if (status === "ATIVO") {
        codigoSucesso =
          existente.status === "BLOQUEADO"
            ? "parceiro-reativado"
            : "parceiro-aprovado";
      } else {
        codigoSucesso = "parceiro-bloqueado";
      }
    }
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

    logServerError("[admin] Falha ao alterar status do parceiro:", error);
    redirecionarErro(
      "Não foi possível alterar o status do parceiro. Tente novamente.",
    );
  }

  revalidatePath("/bc-core/parceiros");
  revalidatePath(BASE_PATH);
  revalidatePath("/bc-core/parceiros/indicacoes");
  revalidatePath("/bc-core/parceiros/fechamento");
  revalidatePath("/bc-core/parceiros/repasses");
  revalidatePath("/parceiros/portal");

  redirect(`${BASE_PATH}?ok=${codigoSucesso}`);
}

export async function atualizarDadosParceiroAction(
  formData: FormData,
): Promise<void> {
  const session = await requireAdmin();
  const parsed = parceiroDadosAlteracaoSchema.safeParse(
    formDataToObject(formData),
  );

  if (!parsed.success) {
    redirecionarErro(firstValidationError(parsed.error));
  }

  const { id, email, cpfCnpj, chavePix } = parsed.data;

  try {
    const prisma = requirePrismaClient();
    const existente = await prisma.parceiro.findUnique({
      where: { id },
      select: { id: true, email: true, cpfCnpj: true, chavePix: true },
    });

    if (!existente) {
      redirecionarErro("Parceiro não encontrado. Atualize a listagem.");
    }

    const documentoFinal = cpfCnpj ?? existente.cpfCnpj;
    const chaveFinal = chavePix ?? existente.chavePix;
    const chaveDigitos = chaveFinal.replace(/\D/g, "");

    if (
      (chaveDigitos.length === 11 || chaveDigitos.length === 14) &&
      chaveDigitos !== documentoFinal
    ) {
      redirecionarErro(
        "A chave Pix CPF/CNPJ deve ser idêntica ao documento cadastrado.",
      );
    }

    const alteracoes: {
      email?: string;
      cpfCnpj?: string;
      chavePix?: string;
    } = {};

    if (email !== null && email !== undefined) {
      alteracoes.email = email;
    }
    if (cpfCnpj !== null && cpfCnpj !== undefined) {
      alteracoes.cpfCnpj = cpfCnpj;
    }
    if (chavePix !== null && chavePix !== undefined) {
      alteracoes.chavePix = chavePix;
    }

    if (Object.keys(alteracoes).length === 0) {
      redirecionarErro("Informe ao menos um dado para alteração.");
    }

    await prisma.$transaction(async (tx) => {
      await tx.parceiro.update({
        where: { id },
        data: alteracoes,
      });
      await tx.auditoriaParceiro.create({
        data: {
          parceiroId: id,
          entidade: "Parceiro",
          entidadeId: id,
          acao: "DADOS_ALTERADOS",
          ator: session.email,
          detalhes: {
            campos: Object.keys(alteracoes),
            revisadoPor: session.email,
          },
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

    logServerError("[admin] Falha ao alterar dados do parceiro:", error);
    redirecionarErro(
      "Não foi possível alterar os dados do parceiro. Tente novamente.",
    );
  }

  revalidatePath("/bc-core/parceiros/parceiros");
  revalidatePath("/parceiros/portal");
  redirect(`${BASE_PATH}?ok=dados-alterados`);
}

export async function atualizarVinculosParceiroAction(
  formData: FormData,
): Promise<void> {
  const session = await requireAdmin();
  const base = parceiroIdFormSchema.safeParse({
    parceiroId: formData.get("parceiroId"),
  });

  if (!base.success) {
    redirecionarErro(firstValidationError(base.error));
  }

  const parceiroId = base.data.parceiroId;

  try {
    const prisma = requirePrismaClient();
    const [parceiro, produtos] = await Promise.all([
      prisma.parceiro.findUnique({
        where: { id: parceiroId },
        select: { id: true, nome: true },
      }),
      prisma.produtoAfiliavel.findMany({
        select: { id: true, nome: true },
        orderBy: { nome: "asc" },
      }),
    ]);

    if (!parceiro) {
      redirecionarErro("Parceiro não encontrado. Atualize a listagem.");
    }

    const vinculosBrutos = produtos.map((produto) => {
      const habilitadoRaw = formData.get(`habilitado_${produto.id}`);
      const comissaoRaw = formData.get(`comissao_${produto.id}`);

      return {
        produtoId: produto.id,
        habilitado:
          habilitadoRaw === "on" || habilitadoRaw === "true",
        comissaoCustom:
          typeof comissaoRaw === "string" ? comissaoRaw : "",
      };
    });

    const parsed = parceiroVinculosSchema.safeParse({
      parceiroId,
      vinculos: vinculosBrutos,
    });

    if (!parsed.success) {
      redirecionarErro(firstValidationError(parsed.error));
    }

    const habilitados = parsed.data.vinculos.filter(
      (vinculo) => vinculo.habilitado,
    );
    const desabilitados = parsed.data.vinculos.filter(
      (vinculo) => !vinculo.habilitado,
    );

    await prisma.$transaction(async (tx) => {
      for (const vinculo of habilitados) {
        const comissaoCustom =
          vinculo.comissaoCustom !== null
            ? new Prisma.Decimal(vinculo.comissaoCustom)
            : null;

        await tx.parceiroProduto.upsert({
          where: {
            parceiroId_produtoId: {
              parceiroId,
              produtoId: vinculo.produtoId,
            },
          },
          update: {
            habilitado: true,
            comissaoCustom,
          },
          create: {
            parceiroId,
            produtoId: vinculo.produtoId,
            habilitado: true,
            comissaoCustom,
          },
        });
      }

      if (desabilitados.length > 0) {
        await tx.parceiroProduto.deleteMany({
          where: {
            parceiroId,
            produtoId: {
              in: desabilitados.map((vinculo) => vinculo.produtoId),
            },
          },
        });
      }

      await tx.auditoriaParceiro.create({
        data: {
          parceiroId,
          entidade: "ParceiroProduto",
          entidadeId: parceiroId,
          acao: "VINCULOS_ATUALIZADOS",
          ator: session.email,
          detalhes: {
            produtos: habilitados.map((vinculo) => ({
              produtoId: vinculo.produtoId,
              comissaoCustom: vinculo.comissaoCustom,
            })),
          },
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

    logServerError("[admin] Falha ao atualizar vínculos do parceiro:", error);
    redirecionarErro(
      "Não foi possível salvar os sistemas vinculados. Tente novamente.",
    );
  }

  revalidatePath("/bc-core/parceiros");
  revalidatePath(BASE_PATH);
  revalidatePath("/bc-core/parceiros/indicacoes");
  revalidatePath("/bc-core/parceiros/fechamento");
  revalidatePath("/bc-core/parceiros/repasses");
  revalidatePath("/parceiros/portal");

  redirect(`${BASE_PATH}?ok=parceiro-vinculos-atualizados`);
}
