"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { Prisma } from "@/generated/prisma/client";
import { requireAdmin } from "@/lib/auth/session";
import { adicionarMeses } from "@/lib/parceiros/periodo";
import {
  firstValidationError,
  formDataToObject,
  indicacaoStatusUpdateSchema,
  indicacaoVendaSchema,
  revisaoExcepcionalSchema,
} from "@/lib/parceiros/schemas";
import { requirePrismaClient } from "@/lib/prisma";
import { logServerError } from "@/lib/security/log";

const BASE_PATH = "/bc-core/parceiros/indicacoes";
const PRAZO_REVISAO_MS = 7 * 24 * 60 * 60 * 1000;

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

function revalidarIndicacoes() {
  revalidatePath("/bc-core/parceiros");
  revalidatePath(BASE_PATH);
  revalidatePath("/bc-core/parceiros/parceiros");
  revalidatePath("/bc-core/parceiros/fechamento");
  revalidatePath("/bc-core/parceiros/repasses");
  revalidatePath("/parceiros/portal");
}

export async function criarIndicacaoAction(formData: FormData): Promise<void> {
  const session = await requireAdmin();
  const parsed = indicacaoVendaSchema.safeParse(formDataToObject(formData));

  if (!parsed.success) {
    redirecionarErro(firstValidationError(parsed.error));
  }

  const data = parsed.data;

  try {
    const prisma = requirePrismaClient();
    const [parceiro, produto] = await Promise.all([
      prisma.parceiro.findUnique({
        where: { id: data.parceiroId },
        select: {
          id: true,
          status: true,
          produtos: {
            where: { habilitado: true },
            select: { produtoId: true },
          },
        },
      }),
      prisma.produtoAfiliavel.findUnique({
        where: { id: data.produtoId },
        select: { id: true, nome: true, mesesVigencia: true },
      }),
    ]);

    if (!parceiro) {
      redirecionarErro("Parceiro não encontrado. Atualize a listagem.");
    }

    if (!produto) {
      redirecionarErro("Sistema afiliável não encontrado. Atualize a listagem.");
    }

    if (!parceiro.produtos.some((vinculo) => vinculo.produtoId === produto.id)) {
      redirecionarErro(
        "O parceiro não possui vínculo habilitado com este sistema. Ative o vínculo na aba Parceiros antes de registrar a indicação.",
      );
    }

    const dataAtivacao =
      data.status === "ATIVO"
        ? (data.dataAtivacao ?? new Date())
        : (data.dataAtivacao ?? null);
    const dataFimVigencia =
      data.dataFimVigencia ??
      (data.status === "ATIVO" && dataAtivacao
        ? adicionarMeses(dataAtivacao, produto.mesesVigencia)
        : null);

    await prisma.$transaction(async (tx) => {
      const criada = await tx.indicacaoVenda.create({
        data: {
          parceiroId: parceiro.id,
          produtoId: produto.id,
          clienteNome: data.clienteNome,
          referenciaExterna: data.referenciaExterna,
          planoNome: data.planoNome,
          addonsResumo: data.addonsResumo,
          periodicidade: data.periodicidade,
          status: data.status,
          valorMensal: new Prisma.Decimal(data.valorMensal),
          dataAtivacao,
          dataFimVigencia,
          origem: data.origem,
        },
        select: { id: true },
      });

      await tx.auditoriaParceiro.create({
        data: {
          parceiroId: parceiro.id,
          entidade: "IndicacaoVenda",
          entidadeId: criada.id,
          acao: "INDICACAO_CRIADA",
          ator: session.email,
          detalhes: {
            produtoId: produto.id,
            produtoNome: produto.nome,
            status: data.status,
            origem: data.origem,
            valorMensal: data.valorMensal,
          },
        },
      });
    });
  } catch (error) {
    if (isRedirectError(error)) {
      throw error;
    }

    logServerError("[admin] Falha ao criar indicação:", error);
    redirecionarErro(
      "Não foi possível registrar a indicação agora. Tente novamente.",
    );
  }

  revalidarIndicacoes();
  redirect(`${BASE_PATH}?ok=indicacao-criada`);
}

export async function atualizarStatusIndicacaoAction(
  formData: FormData,
): Promise<void> {
  const session = await requireAdmin();
  const parsed = indicacaoStatusUpdateSchema.safeParse(
    formDataToObject(formData),
  );

  if (!parsed.success) {
    redirecionarErro(firstValidationError(parsed.error));
  }

  const { id, status } = parsed.data;

  try {
    const prisma = requirePrismaClient();
    const existente = await prisma.indicacaoVenda.findUnique({
      where: { id },
      select: {
        id: true,
        parceiroId: true,
        status: true,
        valorMensal: true,
        dataAtivacao: true,
        dataFimVigencia: true,
        produto: { select: { mesesVigencia: true } },
      },
    });

    if (!existente) {
      redirecionarErro("Indicação não encontrada. Atualize a listagem.");
    }

    if (existente.status === status) {
      redirect(`${BASE_PATH}?ok=indicacao-status-atualizado`);
    }

    let dataAtivacao: Date | null = null;
    let dataFimVigencia: Date | null = null;

    if (status === "ATIVO") {
      if (existente.valorMensal.lessThanOrEqualTo(0)) {
        redirecionarErro(
          "Defina um valor mensal maior que zero para ativar a indicação.",
        );
      }

      dataAtivacao = existente.dataAtivacao ?? new Date();
      dataFimVigencia =
        existente.dataFimVigencia ??
        adicionarMeses(dataAtivacao, existente.produto.mesesVigencia);
    }

    await prisma.$transaction(async (tx) => {
      await tx.indicacaoVenda.update({
        where: { id },
        data: {
          status,
          ...(dataAtivacao ? { dataAtivacao } : {}),
          ...(dataFimVigencia ? { dataFimVigencia } : {}),
        },
      });

      await tx.auditoriaParceiro.create({
        data: {
          parceiroId: existente.parceiroId,
          entidade: "IndicacaoVenda",
          entidadeId: id,
          acao: "INDICACAO_STATUS_ALTERADO",
          ator: session.email,
          detalhes: {
            de: existente.status,
            para: status,
          },
        },
      });
    });
  } catch (error) {
    if (isRedirectError(error)) {
      throw error;
    }

    logServerError("[admin] Falha ao atualizar status da indicação:", error);
    redirecionarErro(
      "Não foi possível atualizar o status da indicação. Tente novamente.",
    );
  }

  revalidarIndicacoes();
  redirect(`${BASE_PATH}?ok=indicacao-status-atualizado`);
}

export async function aprovarRevisaoExcepcionalAction(
  formData: FormData,
): Promise<void> {
  const session = await requireAdmin();
  const parsed = revisaoExcepcionalSchema.safeParse(
    formDataToObject(formData),
  );

  if (!parsed.success) {
    redirecionarErro(firstValidationError(parsed.error));
  }

  const { id, motivo } = parsed.data;

  try {
    const prisma = requirePrismaClient();
    const existente = await prisma.indicacaoVenda.findUnique({
      where: { id },
      select: {
        id: true,
        parceiroId: true,
        produtoId: true,
        status: true,
        origem: true,
        valorMensal: true,
        dataAtivacao: true,
        dataFimVigencia: true,
        createdAt: true,
        produto: { select: { mesesVigencia: true } },
      },
    });

    if (!existente) {
      redirecionarErro("Indicação não encontrada. Atualize a listagem.");
    }

    if (existente.status === "ATIVO") {
      redirecionarErro(
        "Esta indicação já está ativa. A revisão excepcional serve para ativar indicações sem vínculo automático.",
      );
    }

    if (existente.valorMensal.lessThanOrEqualTo(0)) {
      redirecionarErro(
        "Defina um valor mensal maior que zero para ativar a indicação pela revisão excepcional.",
      );
    }

    const agora = new Date();

    if (agora.getTime() - existente.createdAt.getTime() > PRAZO_REVISAO_MS) {
      redirecionarErro(
        "O prazo de 7 dias corridos para revisão excepcional após o cadastro do cliente expirou.",
      );
    }

    const dataAtivacao = existente.dataAtivacao ?? agora;
    const dataFimVigencia =
      existente.dataFimVigencia ??
      adicionarMeses(dataAtivacao, existente.produto.mesesVigencia);

    await prisma.$transaction(async (tx) => {
      await tx.indicacaoVenda.update({
        where: { id },
        data: {
          status: "ATIVO",
          origem: "REVISAO_EXCEPCIONAL",
          revisaoMotivo: motivo,
          revisaoSolicitadaEm: agora,
          revisaoSolicitadaPor: session.email,
          dataAtivacao,
          dataFimVigencia,
        },
      });

      await tx.auditoriaParceiro.create({
        data: {
          parceiroId: existente.parceiroId,
          entidade: "IndicacaoVenda",
          entidadeId: id,
          acao: "REVISAO_EXCEPCIONAL_APROVADA",
          ator: session.email,
          detalhes: {
            motivo,
            statusAnterior: existente.status,
            origemAnterior: existente.origem,
            produtoId: existente.produtoId,
          },
        },
      });
    });
  } catch (error) {
    if (isRedirectError(error)) {
      throw error;
    }

    logServerError("[admin] Falha ao aprovar revisão excepcional:", error);
    redirecionarErro(
      "Não foi possível aprovar a revisão excepcional. Tente novamente.",
    );
  }

  revalidarIndicacoes();
  redirect(`${BASE_PATH}?ok=indicacao-revisao-aprovada`);
}
