import { z } from "zod";

/** Valor do select que representa a criação de um novo produto em rascunho. */
export const NOVO_PRODUTO_VALUE = "__novo__";

const idField = z
  .string({ error: "Registro inválido." })
  .trim()
  .min(1, "Registro inválido.");

const requiredText = (label: string, min: number, max: number) =>
  z
    .string({ error: `${label} é obrigatório.` })
    .trim()
    .min(min, `${label} deve ter pelo menos ${min} caracteres.`)
    .max(max, `${label} deve ter no máximo ${max} caracteres.`);

function emptyToNull(value: unknown) {
  if (typeof value === "string" && value.trim() === "") {
    return null;
  }

  return value;
}

const optionalText = (max: number, label: string) =>
  z.preprocess(
    emptyToNull,
    z
      .string()
      .trim()
      .max(max, `${label} deve ter no máximo ${max} caracteres.`)
      .nullable()
      .optional(),
  );

const checkboxField = z.preprocess(
  (value) => value === "on" || value === "true" || value === true,
  z.boolean(),
);

const limiteDiarioField = z.preprocess(
  (value) => {
    if (typeof value === "string" && value.trim() !== "") {
      return Number(value);
    }

    return value;
  },
  z
    .number({ error: "Informe um limite diário entre 1 e 200." })
    .int("O limite diário deve ser um número inteiro.")
    .min(1, "O limite diário deve ser de pelo menos 1.")
    .max(200, "O limite diário deve ser de no máximo 200."),
);

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);

    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

const urlSistemaField = z
  .string({ error: "Informe a URL do sistema." })
  .trim()
  .min(10, "A URL do sistema deve ter pelo menos 10 caracteres.")
  .max(500, "A URL do sistema deve ter no máximo 500 caracteres.")
  .url("Informe uma URL válida, começando com http:// ou https://.")
  .refine(isHttpUrl, "Informe uma URL http:// ou https://.");

export const produtoSlugField = z
  .string({ error: "Informe o slug do produto." })
  .trim()
  .min(3, "O slug do produto deve ter pelo menos 3 caracteres.")
  .max(80, "O slug do produto deve ter no máximo 80 caracteres.")
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Use apenas letras minúsculas, números e hífens (ex.: atos-office).",
  );

const sistemaFields = z.object({
  nome: requiredText("O nome do sistema", 2, 120),
  urlSistema: urlSistemaField,
  publicoAlvo: requiredText("O público-alvo", 10, 2000),
  doresResolvidas: requiredText("As dores resolvidas", 10, 4000),
  instrucoesSdr: requiredText("As instruções para o agente SDR", 10, 8000),
  produtoId: optionalText(64, "O produto vinculado"),
  produtoNome: optionalText(120, "O nome do produto"),
  produtoSlug: z.preprocess(
    emptyToNull,
    z
      .string()
      .trim()
      .max(80, "O slug do produto deve ter no máximo 80 caracteres.")
      .refine(
        (value) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value),
        "Use apenas letras minúsculas, números e hífens (ex.: atos-office).",
      )
      .refine(
        (value) => value.length >= 3,
        "O slug do produto deve ter pelo menos 3 caracteres.",
      )
      .nullable()
      .optional(),
  ),
  produtoDescricao: optionalText(2000, "A descrição pública do produto"),
  ativo: checkboxField,
});

function validarProdutoRascunho(
  data: z.infer<typeof sistemaFields>,
  ctx: z.RefinementCtx,
) {
  if (data.produtoId !== NOVO_PRODUTO_VALUE) {
    return;
  }

  if (!data.produtoNome || data.produtoNome.length < 2) {
    ctx.addIssue({
      code: "custom",
      path: ["produtoNome"],
      message: "Informe o nome do novo produto.",
    });
  }

  if (!data.produtoSlug || data.produtoSlug.length < 3) {
    ctx.addIssue({
      code: "custom",
      path: ["produtoSlug"],
      message: "Informe o slug do novo produto.",
    });
  }

  if (!data.produtoDescricao || data.produtoDescricao.length < 10) {
    ctx.addIssue({
      code: "custom",
      path: ["produtoDescricao"],
      message: "A descrição pública deve ter pelo menos 10 caracteres.",
    });
  }
}

export const prospeccaoSistemaCreateSchema = sistemaFields.superRefine(
  validarProdutoRascunho,
);

export const prospeccaoSistemaUpdateSchema = sistemaFields
  .extend({ id: idField })
  .superRefine(validarProdutoRascunho);

export type ProspeccaoSistemaInput = z.infer<typeof sistemaFields>;

export const prospeccaoCampanhaCreateSchema = z.object({
  sistemaId: idField,
  nome: requiredText("O nome da campanha", 2, 120),
  nichoBusca: requiredText("O nicho de busca", 2, 200),
  cidade: requiredText("A cidade", 2, 120),
  limiteDiario: limiteDiarioField,
});

export const prospeccaoConversaAcaoSchema = z.object({
  leadId: idField,
  returnTo: z
    .string()
    .trim()
    .max(500, "O caminho de retorno é muito longo.")
    .optional(),
});

export const prospeccaoCampanhaIdSchema = z
  .string({ error: "Campanha inválida." })
  .trim()
  .min(1, "Campanha inválida.")
  .max(64, "Campanha inválida.");

export const prospeccaoLeadStatusSchema = z.enum([
  "NA_FILA",
  "AGENDADO",
  "ABORDADO",
  "EM_CONVERSA",
  "QUENTE_PROPOSTA",
  "DESCARTADO",
  "BLACKLIST",
]);

export const prospeccaoLeadStatusKanbanSchema = z.enum([
  "NA_FILA",
  "AGENDADO",
  "ABORDADO",
  "EM_CONVERSA",
  "QUENTE_PROPOSTA",
  "DESCARTADO",
]);

export const prospeccaoOrigemSchema = z.enum([
  "GOOGLE_MAPS",
  "RECEITA_FEDERAL",
]);

/**
 * Resposta válida de `/api/bc-core/prospeccao/garimpar`. Usada no client para
 * aceitar apenas o contrato conhecido, sem expor o corpo cru ao usuário.
 */
export const garimpoRespostaSchema = z.object({
  ok: z.literal(true),
  encontrados: z.number().int().nonnegative(),
  paginasConsultadas: z.number().int().nonnegative().default(0),
  salvos: z.number().int().nonnegative(),
  ignorados: z.object({
    semTelefone: z.number().int().nonnegative().default(0),
    telefoneInvalido: z.number().int().nonnegative().default(0),
    duplicados: z.number().int().nonnegative().default(0),
    blacklist: z.number().int().nonnegative().default(0),
    gateway: z.number().int().nonnegative().default(0),
    gatewayFalhaTecnica: z.number().int().nonnegative().default(0),
    limiteDiario: z.number().int().nonnegative().default(0),
    enriquecimento: z.number().int().nonnegative().default(0),
  }),
  gatewayValidado: z.boolean(),
  motivo: z.string().trim().max(500).optional(),
});

export type GarimpoResposta = z.infer<typeof garimpoRespostaSchema>;

export const prospeccaoSettingsSchema = z.object({
  activeWeekdays: z
    .array(z.number().int().min(1).max(7))
    .min(1, "Selecione ao menos um dia da semana."),
  startTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Horário inicial inválido."),
  endTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Horário final inválido."),
});

/**
 * Gera o slug do `ProspeccaoSistema` a partir do nome: minúsculas, sem
 * acentos, apenas letras/números/hífens, com no máximo 80 caracteres.
 */
export function slugifySistema(nome: string): string {
  const slug = nome
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");

  return slug || "sistema";
}

/**
 * Candidato de slug para a tentativa `indice` (0 = base, 1 = `-2`, 2 = `-3`).
 * O sufixo é contabilizado dentro do limite de 80 caracteres.
 */
export function slugComIndice(base: string, indice: number): string {
  if (indice === 0) {
    return base;
  }

  const sufixo = `-${indice + 1}`;
  const truncado = base.slice(0, 80 - sufixo.length).replace(/-+$/g, "");

  return `${truncado}${sufixo}`;
}
