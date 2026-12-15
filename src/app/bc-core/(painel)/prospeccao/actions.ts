"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { Prisma } from "@/generated/prisma/client";
import {
  NOVO_PRODUTO_VALUE,
  prospeccaoCampanhaCreateSchema,
  prospeccaoCampanhaIdSchema,
  prospeccaoConversaAcaoSchema,
  prospeccaoSettingsSchema,
  prospeccaoSistemaCreateSchema,
  prospeccaoSistemaUpdateSchema,
  slugComIndice,
  slugifySistema,
} from "@/lib/admin/prospeccao-schemas";
import { firstValidationError, formDataToObject } from "@/lib/admin/schemas";
import { requireAdmin } from "@/lib/auth/session";
import { requirePrismaClient } from "@/lib/prisma";
import {
  SISTEMA_PROSPECCAO_PERMITIDO,
  sistemaNoEscopoProspeccao,
  slugNoEscopoProspeccao,
} from "@/lib/prospeccao/escopo";
import {
  consultarGateway,
  obterQrCodeGateway,
  type GatewayStatus,
  type QrCodeResultado,
} from "@/lib/prospeccao/painel-data";
import { logServerError } from "@/lib/security/log";

export type ProspeccaoSistemaActionState = {
  error: string | null;
  ok?: boolean;
};

export type ProspeccaoCampanhaActionState = {
  error: string | null;
  campanhaId?: string;
  campanhaNome?: string;
  sistemaId?: string;
};

export type ExcluirCampanhaActionState =
  | { ok: true }
  | { ok: false; error: string | null };

const PROSPECCAO_PATH = "/bc-core/prospeccao";

function isUniqueConstraintError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

/**
 * Gera um slug único para `ProspeccaoSistema`, tentando até 20 sufixos
 * (`-2` a `-20`). Retorna `null` quando todas as opções estão em uso.
 */
async function gerarSlugUnico(nome: string): Promise<string | null> {
  const prisma = requirePrismaClient();
  const base = slugifySistema(nome);

  for (let indice = 0; indice < 20; indice += 1) {
    const candidato = slugComIndice(base, indice);
    const existente = await prisma.prospeccaoSistema.findUnique({
      where: { slug: candidato },
      select: { id: true },
    });

    if (!existente) {
      return candidato;
    }
  }

  return null;
}

function revalidateProspeccao() {
  revalidatePath(PROSPECCAO_PATH);
}

export async function criarSistemaAction(
  _previousState: ProspeccaoSistemaActionState,
  formData: FormData,
): Promise<ProspeccaoSistemaActionState> {
  await requireAdmin();

  const parsed = prospeccaoSistemaCreateSchema.safeParse(
    formDataToObject(formData),
  );

  if (!parsed.success) {
    return { error: firstValidationError(parsed.error) };
  }

  const input = parsed.data;

  try {
    const prisma = requirePrismaClient();
    const criarProduto = input.produtoId === NOVO_PRODUTO_VALUE;
    let produtoExistenteId: string | null = null;

    if (!criarProduto && input.produtoId) {
      const produto = await prisma.product.findUnique({
        where: { id: input.produtoId },
        select: { id: true },
      });

      if (!produto) {
        return {
          error:
            "O produto selecionado não existe mais. Atualize a página e tente novamente.",
        };
      }

      produtoExistenteId = produto.id;
    }

    if (criarProduto && input.produtoSlug) {
      const slugEmUso = await prisma.product.findUnique({
        where: { slug: input.produtoSlug },
        select: { id: true },
      });

      if (slugEmUso) {
        return {
          error:
            "Já existe um produto com este slug. Ajuste o identificador do novo produto.",
        };
      }
    }

    const slug = await gerarSlugUnico(input.nome);

    if (!slug) {
      return {
        error:
          "Não foi possível gerar um identificador único para o sistema. Altere o nome e tente novamente.",
      };
    }

    if (input.ativo && !slugNoEscopoProspeccao(slug)) {
      return {
        error:
          "A prospecção está limitada ao Atos Office. Cadastre o sistema como inativo; ele continuará disponível no catálogo, mas não poderá receber campanhas.",
      };
    }

    await prisma.$transaction(async (tx) => {
      let produtoId = produtoExistenteId;

      if (criarProduto) {
        const produto = await tx.product.create({
          data: {
            name: input.produtoNome ?? input.nome,
            slug: input.produtoSlug ?? slug,
            description: input.produtoDescricao ?? input.publicoAlvo,
            status: "ACTIVE",
            published: false,
            demoUrl: input.urlSistema,
          },
          select: { id: true },
        });

        produtoId = produto.id;
      }

      await tx.prospeccaoSistema.create({
        data: {
          nome: input.nome,
          slug,
          urlSistema: input.urlSistema,
          publicoAlvo: input.publicoAlvo,
          doresResolvidas: input.doresResolvidas,
          instrucoesSdr: input.instrucoesSdr,
          ativo: input.ativo,
          produtoId,
        },
      });
    });

    revalidateProspeccao();
    revalidatePath("/bc-core/produtos");

    return { error: null, ok: true };
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return {
        error:
          "Já existe um produto ou sistema com este identificador. Ajuste o slug do produto e tente novamente.",
      };
    }

    logServerError("[prospeccao] Falha ao criar sistema:", error);

    return {
      error: "Não foi possível salvar o sistema agora. Tente novamente em instantes.",
    };
  }
}

export async function atualizarSistemaAction(
  _previousState: ProspeccaoSistemaActionState,
  formData: FormData,
): Promise<ProspeccaoSistemaActionState> {
  await requireAdmin();

  const parsed = prospeccaoSistemaUpdateSchema.safeParse(
    formDataToObject(formData),
  );

  if (!parsed.success) {
    return { error: firstValidationError(parsed.error) };
  }

  const input = parsed.data;

  try {
    const prisma = requirePrismaClient();
    const sistema = await prisma.prospeccaoSistema.findUnique({
      where: { id: input.id },
      select: { id: true, slug: true },
    });

    if (!sistema) {
      return {
        error: "Sistema não encontrado. Atualize a página e tente novamente.",
      };
    }

    if (input.ativo && !slugNoEscopoProspeccao(sistema.slug)) {
      return {
        error:
          "A prospecção está limitada ao Atos Office. Este sistema pode continuar cadastrado, mas precisa permanecer inativo.",
      };
    }

    const criarProduto = input.produtoId === NOVO_PRODUTO_VALUE;
    let produtoExistenteId: string | null = null;

    if (!criarProduto && input.produtoId) {
      const produto = await prisma.product.findUnique({
        where: { id: input.produtoId },
        select: { id: true },
      });

      if (!produto) {
        return {
          error:
            "O produto selecionado não existe mais. Atualize a página e tente novamente.",
        };
      }

      produtoExistenteId = produto.id;
    }

    if (criarProduto && input.produtoSlug) {
      const slugEmUso = await prisma.product.findUnique({
        where: { slug: input.produtoSlug },
        select: { id: true },
      });

      if (slugEmUso) {
        return {
          error:
            "Já existe um produto com este slug. Ajuste o identificador do novo produto.",
        };
      }
    }

    await prisma.$transaction(async (tx) => {
      let produtoId = produtoExistenteId;

      if (criarProduto) {
        const produto = await tx.product.create({
          data: {
            name: input.produtoNome ?? input.nome,
            slug: input.produtoSlug ?? input.id,
            description: input.produtoDescricao ?? input.publicoAlvo,
            status: "ACTIVE",
            published: false,
            demoUrl: input.urlSistema,
          },
          select: { id: true },
        });

        produtoId = produto.id;
      }

      await tx.prospeccaoSistema.update({
        where: { id: input.id },
        data: {
          nome: input.nome,
          urlSistema: input.urlSistema,
          publicoAlvo: input.publicoAlvo,
          doresResolvidas: input.doresResolvidas,
          instrucoesSdr: input.instrucoesSdr,
          ativo: input.ativo,
          produtoId,
        },
      });
    });

    revalidateProspeccao();
    revalidatePath("/bc-core/produtos");

    return { error: null, ok: true };
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return {
        error:
          "Já existe um produto ou sistema com este identificador. Ajuste o slug do produto e tente novamente.",
      };
    }

    logServerError("[prospeccao] Falha ao atualizar sistema:", error);

    return {
      error: "Não foi possível salvar o sistema agora. Tente novamente em instantes.",
    };
  }
}

export async function criarCampanhaAction(
  _previousState: ProspeccaoCampanhaActionState,
  formData: FormData,
): Promise<ProspeccaoCampanhaActionState> {
  await requireAdmin();

  const parsed = prospeccaoCampanhaCreateSchema.safeParse(
    formDataToObject(formData),
  );

  if (!parsed.success) {
    return { error: firstValidationError(parsed.error) };
  }

  const input = parsed.data;

  try {
    const prisma = requirePrismaClient();
    const sistema = await prisma.prospeccaoSistema.findFirst({
      where: {
        id: input.sistemaId,
        ativo: true,
        slug: SISTEMA_PROSPECCAO_PERMITIDO,
      },
      select: { id: true },
    });

    if (!sistema) {
      return {
        error:
          "A prospecção está limitada ao Atos Office. Selecione o Atos Office para criar uma campanha.",
      };
    }

    const campanha = await prisma.prospeccaoCampanha.create({
      data: {
        sistemaId: sistema.id,
        nome: input.nome,
        nichoBusca: input.nichoBusca,
        cidade: input.cidade,
        limiteDiario: input.limiteDiario,
        status: "ATIVA",
      },
      select: { id: true, nome: true, sistemaId: true },
    });

    revalidateProspeccao();

    return {
      error: null,
      campanhaId: campanha.id,
      campanhaNome: campanha.nome,
      sistemaId: campanha.sistemaId,
    };
  } catch (error) {
    logServerError("[prospeccao] Falha ao criar campanha:", error);

    return {
      error: "Não foi possível criar a campanha agora. Tente novamente em instantes.",
    };
  }
}

const campanhaUpdateSchema = z.object({
  id: z.string().trim().min(1, "Campanha inválida."),
  nome: z.string().trim().min(2, "Informe o nome da campanha."),
  nichoBusca: z.string().trim().min(2, "Informe o nicho de busca."),
  cidade: z.string().trim().min(2, "Informe a cidade."),
  limiteDiario: z.coerce
    .number()
    .int()
    .min(1, "Limite mínimo é 1 envio/dia.")
    .max(200, "Limite máximo é 200 envios/dia."),
  status: z.enum(["ATIVA", "PAUSADA", "CONCLUIDA"]),
});

const campanhaDeleteSchema = z.object({
  id: z.string().trim().min(1, "Campanha inválida.").max(64, "Campanha inválida."),
});

export async function atualizarCampanhaAction(
  _previousState: ProspeccaoSistemaActionState,
  formData: FormData,
): Promise<ProspeccaoSistemaActionState> {
  await requireAdmin();

  const parsed = campanhaUpdateSchema.safeParse(formDataToObject(formData));

  if (!parsed.success) {
    return { error: firstValidationError(parsed.error) };
  }

  const input = parsed.data;

  try {
    const prisma = requirePrismaClient();

    if (input.status === "ATIVA") {
      const campanha = await prisma.prospeccaoCampanha.findUnique({
        where: { id: input.id },
        select: {
          sistema: { select: { slug: true, ativo: true } },
        },
      });

      if (!campanha) {
        return {
          error: "Campanha não encontrada. Atualize a página e tente novamente.",
        };
      }

      if (!sistemaNoEscopoProspeccao(campanha.sistema)) {
        return {
          error:
            "A prospecção está limitada ao Atos Office. Esta campanha não pode ser reativada.",
        };
      }
    }

    await prisma.prospeccaoCampanha.update({
      where: { id: input.id },
      data: {
        nome: input.nome,
        nichoBusca: input.nichoBusca,
        cidade: input.cidade,
        limiteDiario: input.limiteDiario,
        status: input.status,
      },
    });

    revalidateProspeccao();

    return { error: null, ok: true };
  } catch (error) {
    logServerError("[prospeccao] Falha ao atualizar campanha:", error);

    return {
      error: "Não foi possível atualizar a campanha agora.",
    };
  }
}

export async function excluirCampanhaAction(
  _previousState: ExcluirCampanhaActionState,
  formData: FormData,
): Promise<ExcluirCampanhaActionState> {
  await requireAdmin();

  const parsed = campanhaDeleteSchema.safeParse(formDataToObject(formData));

  if (!parsed.success) {
    return { ok: false, error: firstValidationError(parsed.error) };
  }

  try {
    const prisma = requirePrismaClient();

    const excluida = await prisma.$transaction(async (tx) => {
      const campanha = await tx.prospeccaoCampanha.findUnique({
        where: { id: parsed.data.id },
        select: { id: true },
      });

      if (!campanha) {
        return false;
      }

      const leads = await tx.prospeccaoLead.findMany({
        where: { campanhaId: campanha.id },
        select: { id: true },
      });

      await tx.prospeccaoMensagem.deleteMany({
        where: { leadId: { in: leads.map((lead) => lead.id) } },
      });

      await tx.prospeccaoLead.deleteMany({
        where: { campanhaId: campanha.id },
      });

      await tx.prospeccaoCampanha.delete({
        where: { id: campanha.id },
      });

      return true;
    });

    if (!excluida) {
      return {
        ok: false,
        error: "Campanha não encontrada. Atualize a página e tente novamente.",
      };
    }

    revalidateProspeccao();

    return { ok: true };
  } catch (error) {
    logServerError("[prospeccao] Falha ao excluir campanha:", error);

    return {
      ok: false,
      error: "Não foi possível excluir a campanha agora. Tente novamente.",
    };
  }
}

/**
 * Chave geral de pausa. Se existe campanha ATIVA, pausa todas as ativas;
 * caso contrário, reativa todas as pausadas. Campanhas concluídas não mudam.
 */
export async function alternarPausaProspeccaoAction(): Promise<void> {
  await requireAdmin();

  try {
    const prisma = requirePrismaClient();
    const ativas = await prisma.prospeccaoCampanha.count({
      where: { status: "ATIVA" },
    });

    if (ativas > 0) {
      await prisma.prospeccaoCampanha.updateMany({
        where: { status: "ATIVA" },
        data: { status: "PAUSADA" },
      });
    } else {
      // Reativa somente campanhas do Atos Office. Campanhas antigas de outros
      // sistemas permanecem pausadas, fora do escopo comercial.
      await prisma.prospeccaoCampanha.updateMany({
        where: {
          status: "PAUSADA",
          sistema: {
            ativo: true,
            slug: SISTEMA_PROSPECCAO_PERMITIDO,
          },
        },
        data: { status: "ATIVA" },
      });
    }

    revalidateProspeccao();
  } catch (error) {
    logServerError("[prospeccao] Falha ao alternar pausa geral:", error);
  }
}

export async function consultarStatusGatewayAction(): Promise<GatewayStatus> {
  await requireAdmin();

  return consultarGateway();
}

export async function obterQrCodeAction(): Promise<QrCodeResultado> {
  await requireAdmin();

  return obterQrCodeGateway();
}

function returnToSeguro(value: string | undefined): string {
  const raw = value?.trim();

  if (!raw) {
    return PROSPECCAO_PATH;
  }

  try {
    const url = new URL(raw, "https://bctech.local");
    const queryPermitida = new Set([
      "page",
      "status",
      "sistema",
      "campanha",
      "lead",
      "erro",
    ]);

    if (
      url.origin !== "https://bctech.local" ||
      url.pathname !== PROSPECCAO_PATH ||
      [...url.searchParams.keys()].some((chave) => !queryPermitida.has(chave))
    ) {
      return PROSPECCAO_PATH;
    }

    return `${url.pathname}${url.search}`;
  } catch {
    return PROSPECCAO_PATH;
  }
}

function hrefComFlash(
  href: string,
  chave: "ok" | "erro",
  valor: string,
): string {
  const url = new URL(href, "https://bctech.local");
  url.searchParams.delete("ok");
  url.searchParams.delete("erro");
  url.searchParams.set(chave, valor);

  return `${url.pathname}${url.search}`;
}

function hrefComErro(href: string, message: string): string {
  return hrefComFlash(href, "erro", message);
}

function hrefComSucesso(href: string, chave: string): string {
  return hrefComFlash(href, "ok", chave);
}

function hrefLimpezaConcluida(href: string): string {
  const url = new URL(href, "https://bctech.local");
  url.searchParams.delete("page");
  url.searchParams.delete("status");

  return `${url.pathname}${url.search}`;
}

function returnToDoFormulario(formData: FormData): string {
  const raw = formData.get("returnTo");

  return returnToSeguro(typeof raw === "string" ? raw : undefined);
}

async function alterarModoAtendimento(
  formData: FormData,
  modo: "HUMANO" | "IA",
): Promise<void> {
  await requireAdmin();

  const parsed = prospeccaoConversaAcaoSchema.safeParse(
    formDataToObject(formData),
  );

  if (!parsed.success) {
    redirect(
      hrefComErro(PROSPECCAO_PATH, firstValidationError(parsed.error)),
    );
  }

  const returnTo = returnToSeguro(parsed.data.returnTo);
  let falha: string | null = null;

  try {
    const prisma = requirePrismaClient();
    const lead = await prisma.prospeccaoLead.findUnique({
      where: { id: parsed.data.leadId },
      select: { id: true, status: true },
    });

    if (!lead) {
      falha = "Lead não encontrado. Atualize a página e tente novamente.";
    } else if (lead.status === "BLACKLIST") {
      falha = "Este lead está na blacklist. Nenhum envio será feito.";
    } else {
      await prisma.prospeccaoLead.update({
        where: { id: lead.id },
        data: {
          modoAtendimento: modo,
          pausadoAte: null,
        },
      });

      revalidateProspeccao();
    }
  } catch (error) {
    logServerError("[prospeccao] Falha ao alterar modo de atendimento:", error);
    falha = "Não foi possível atualizar o atendimento agora.";
  }

  if (falha) {
    redirect(hrefComErro(returnTo, falha));
  }

  redirect(returnTo);
}

export async function assumirConversaAction(formData: FormData): Promise<void> {
  await alterarModoAtendimento(formData, "HUMANO");
}

export async function devolverParaIAAction(formData: FormData): Promise<void> {
  await alterarModoAtendimento(formData, "IA");
}

const kanbanStatusSchema = z.object({
  leadId: z.string().trim().min(1).max(64),
  status: z.enum([
    "NA_FILA",
    "AGENDADO",
    "ABORDADO",
    "EM_CONVERSA",
    "QUENTE_PROPOSTA",
    "DESCARTADO",
  ]),
  returnTo: z.string().trim().max(500).optional(),
});

export async function moverLeadKanbanAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const destinoFormulario = returnToDoFormulario(formData);
  const parsed = kanbanStatusSchema.safeParse(formDataToObject(formData));

  if (!parsed.success) {
    redirect(
      hrefComErro(destinoFormulario, firstValidationError(parsed.error)),
    );
  }

  const returnTo = returnToSeguro(parsed.data.returnTo ?? destinoFormulario);
  let falha: string | null = null;

  try {
    const prisma = requirePrismaClient();
    const lead = await prisma.prospeccaoLead.findUnique({
      where: { id: parsed.data.leadId },
      select: { status: true },
    });

    if (!lead) {
      falha = "Lead não encontrado. Atualize a página e tente novamente.";
    } else if (lead.status === "BLACKLIST") {
      falha = "Lead na blacklist não pode ser movido manualmente.";
    } else {
      const atualizado = await prisma.prospeccaoLead.updateMany({
        where: {
          id: parsed.data.leadId,
          status: { not: "BLACKLIST" },
        },
        data: {
          status: parsed.data.status,
          agendadoPara: null,
          pausadoAte: null,
          modoAtendimento:
            parsed.data.status === "EM_CONVERSA" ||
            parsed.data.status === "QUENTE_PROPOSTA"
              ? "HUMANO"
              : "IA",
        },
      });

      if (atualizado.count === 0) {
        falha = "Lead não encontrado ou na blacklist não pode ser movido manualmente.";
      } else {
        revalidateProspeccao();
      }
    }
  } catch (error) {
    logServerError("[prospeccao] Falha ao mover lead no Kanban:", error);
    falha = "Não foi possível mover o lead agora.";
  }

  if (falha) {
    redirect(hrefComErro(returnTo, falha));
  }
}

const leadExclusaoSchema = z.object({
  leadId: z.string().trim().min(1).max(64),
  returnTo: z.string().trim().max(500).optional(),
});

export async function excluirLeadProspeccaoAction(
  formData: FormData,
): Promise<void> {
  await requireAdmin();

  const destinoFormulario = returnToDoFormulario(formData);
  const parsed = leadExclusaoSchema.safeParse(formDataToObject(formData));

  if (!parsed.success) {
    redirect(
      hrefComErro(destinoFormulario, firstValidationError(parsed.error)),
    );
  }

  const returnTo = returnToSeguro(parsed.data.returnTo ?? destinoFormulario);

  try {
    const prisma = requirePrismaClient();

    await prisma.$transaction(async (tx) => {
      await tx.prospeccaoMensagem.deleteMany({
        where: { leadId: parsed.data.leadId },
      });
      await tx.prospeccaoLead.delete({ where: { id: parsed.data.leadId } });
    });

    revalidateProspeccao();
  } catch (error) {
    logServerError("[prospeccao] Falha ao excluir lead:", error);
    redirect(
      hrefComErro(returnTo, "Não foi possível excluir o lead agora."),
    );
  }
}

function emptyToNull(value: unknown) {
  if (typeof value === "string" && value.trim() === "") {
    return null;
  }

  return value;
}

const limpezaDescartadosSchema = z
  .object({
    campanhaId: z.preprocess(
      emptyToNull,
      prospeccaoCampanhaIdSchema.nullable().optional(),
    ),
    sistemaId: z.preprocess(
      emptyToNull,
      prospeccaoCampanhaIdSchema.nullable().optional(),
    ),
    returnTo: z.string().trim().max(500).optional(),
  })
  .refine((data) => !(data.campanhaId && data.sistemaId), {
    message: "Escopo de limpeza inválido.",
    path: ["campanhaId"],
  });

type ResultadoLimpezaDescartados =
  | { ok: true; removidos: number }
  | { ok: false; error: string };

function isConflitoDeTransacao(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2034"
  );
}

async function executarLimpezaDescartados(
  campanhaId: string | null,
  sistemaId: string | null,
): Promise<ResultadoLimpezaDescartados> {
  const prisma = requirePrismaClient();
  const maxTentativas = 3;

  for (let tentativa = 1; tentativa <= maxTentativas; tentativa += 1) {
    try {
      return await prisma.$transaction(
        async (tx) => {
          if (campanhaId) {
            const campanha = await tx.prospeccaoCampanha.findUnique({
              where: { id: campanhaId },
              select: { id: true },
            });

            if (!campanha) {
              return {
                ok: false as const,
                error:
                  "Campanha não encontrada. Atualize a página e tente novamente.",
              };
            }
          } else if (sistemaId) {
            const sistema = await tx.prospeccaoSistema.findUnique({
              where: { id: sistemaId },
              select: { id: true },
            });

            if (!sistema) {
              return {
                ok: false as const,
                error:
                  "Sistema não encontrado. Atualize a página e tente novamente.",
              };
            }
          }

          const whereDescartados = {
            status: "DESCARTADO" as const,
            ...(campanhaId
              ? { campanhaId }
              : sistemaId
                ? { campanha: { sistemaId } }
                : {}),
          };

          // Sob Serializable, uma mudança concorrente de status (ex.: mover
          // para BLACKLIST) conflita com esta transação e é abortada com
          // P2034, evitando apagar mensagens de um lead preservado.
          await tx.prospeccaoMensagem.deleteMany({
            where: { lead: whereDescartados },
          });
          const removidos = await tx.prospeccaoLead.deleteMany({
            where: whereDescartados,
          });

          return { ok: true as const, removidos: removidos.count };
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
          maxWait: 10_000,
          timeout: 60_000,
        },
      );
    } catch (error) {
      if (isConflitoDeTransacao(error) && tentativa < maxTentativas) {
        continue;
      }

      throw error;
    }
  }

  throw new Error("Limpeza de descartados excedeu o número de tentativas.");
}

export async function limparLeadsDescartadosAction(
  formData: FormData,
): Promise<void> {
  await requireAdmin();

  const destinoFormulario = returnToDoFormulario(formData);
  const parsed = limpezaDescartadosSchema.safeParse(
    formDataToObject(formData),
  );

  if (!parsed.success) {
    redirect(
      hrefComErro(destinoFormulario, firstValidationError(parsed.error)),
    );
  }

  const returnTo = returnToSeguro(parsed.data.returnTo ?? destinoFormulario);
  const campanhaId = parsed.data.campanhaId ?? null;
  const sistemaId = campanhaId ? null : (parsed.data.sistemaId ?? null);
  let falha: string | null = null;
  let chaveSucesso = "leads-descartados-limpos";

  try {
    const resultado = await executarLimpezaDescartados(campanhaId, sistemaId);

    if (!resultado.ok) {
      falha = resultado.error;
    } else {
      revalidateProspeccao();

      if (resultado.removidos === 0) {
        chaveSucesso = "leads-descartados-vazio";
      }
    }
  } catch (error) {
    logServerError("[prospeccao] Falha ao limpar leads descartados:", error);
    falha =
      "Não foi possível limpar os leads descartados agora. Tente novamente.";
  }

  if (falha) {
    redirect(hrefComErro(returnTo, falha));
  }

  redirect(
    `${hrefComSucesso(hrefLimpezaConcluida(returnTo), chaveSucesso)}#leads`,
  );
}

export async function atualizarJanelaComercialAction(
  formData: FormData,
): Promise<void> {
  await requireAdmin();

  const parsed = prospeccaoSettingsSchema.safeParse({
    activeWeekdays: formData
      .getAll("activeWeekdays")
      .map((value) => Number(value)),
    startTime: String(formData.get("startTime") ?? "").trim(),
    endTime: String(formData.get("endTime") ?? "").trim(),
  });

  if (!parsed.success) {
    redirect(hrefComErro(PROSPECCAO_PATH, firstValidationError(parsed.error)));
  }

  const weekdays = [...new Set(parsed.data.activeWeekdays)].sort(
    (a, b) => a - b,
  );

  if (parsed.data.startTime >= parsed.data.endTime) {
    redirect(
      hrefComErro(
        PROSPECCAO_PATH,
        "O horário final deve ser maior que o inicial.",
      ),
    );
  }

  try {
    await requirePrismaClient().prospeccaoSettings.upsert({
      where: { id: "default" },
      create: {
        id: "default",
        activeWeekdays: weekdays,
        startTime: parsed.data.startTime,
        endTime: parsed.data.endTime,
        timezone: "America/Sao_Paulo",
      },
      update: {
        activeWeekdays: weekdays,
        startTime: parsed.data.startTime,
        endTime: parsed.data.endTime,
      },
    });
    revalidateProspeccao();
  } catch (error) {
    logServerError("[prospeccao] Falha ao salvar janela comercial:", error);
    redirect(hrefComErro(PROSPECCAO_PATH, "Não foi possível salvar a janela comercial."));
  }
}
