import { z } from "zod";

const SOMENTE_NAO_DIGITOS = /\D+/g;

export function somenteDigitos(value: string): string {
  return value.replace(SOMENTE_NAO_DIGITOS, "");
}

export function normalizarCnpj(value: string): string | null {
  const digits = somenteDigitos(value);

  return digits.length === 14 ? digits : null;
}

const cnpjInputSchema = z
  .string()
  .trim()
  .min(1, "CNPJ não pode ser vazio.")
  .transform(somenteDigitos)
  .refine((value) => value.length === 14, "CNPJ deve ter 14 dígitos.");

const ufInputSchema = z
  .string()
  .trim()
  .transform((value) => value.toUpperCase())
  .refine((value) => /^[A-Z]{2}$/.test(value), "UF deve ter 2 letras.");

const cnaeInputSchema = z
  .string()
  .trim()
  .transform(somenteDigitos)
  .refine((value) => /^\d{7}$/.test(value), "CNAE deve ter 7 dígitos.");

export const garimparInputSchema = z.object({
  campanhaId: z.string().trim().min(1, "campanhaId é obrigatório."),
  fonte: z.enum(["GOOGLE_MAPS", "RECEITA_FEDERAL"]),
  uf: ufInputSchema.optional(),
  cnae: cnaeInputSchema.optional(),
  cnpjs: z
    .array(cnpjInputSchema)
    .max(50, "Informe no máximo 50 CNPJs por execução.")
    .optional(),
});

export type GarimparInput = z.infer<typeof garimparInputSchema>;

/**
 * Corpo aceito por `/api/bc-core/prospeccao/disparar`. Sem `leadId`, o
 * handler processa o lote vencido no modo Cron/DB; com `leadId`, processa
 * apenas o job publicado pelo QStash.
 */
export const dispararInputSchema = z.object({
  leadId: z.string().trim().min(1, "leadId não pode ser vazio.").optional(),
});

export type DispararInput = z.infer<typeof dispararInputSchema>;

// ---------------------------------------------------------------------------
// Serper.dev — busca de locais (Maps)
// ---------------------------------------------------------------------------

export const serperMapsResponseSchema = z.object({
  places: z
    .array(
      z.object({
        title: z.string().optional(),
        phoneNumber: z.string().optional(),
        address: z.string().optional(),
        website: z.string().optional(),
      }),
    )
    .optional(),
});

// ---------------------------------------------------------------------------
// CNPJ.ws comercial — pesquisa por município/CNAE
// ---------------------------------------------------------------------------

const cnpjWsItemSchema = z.object({
  cnpj: z.string().optional(),
  estabelecimento: z
    .object({
      cnpj: z.string().optional(),
    })
    .optional(),
  empresa: z
    .object({
      cnpj: z.string().optional(),
    })
    .optional(),
});

export type CnpjWsItem = z.infer<typeof cnpjWsItemSchema>;

export const cnpjWsItemArraySchema = z.array(cnpjWsItemSchema);

export const cnpjWsPesquisaResponseSchema = z.object({
  data: z.array(cnpjWsItemSchema).optional(),
  results: z.array(cnpjWsItemSchema).optional(),
  empresas: z.array(cnpjWsItemSchema).optional(),
  items: z.array(cnpjWsItemSchema).optional(),
});

// ---------------------------------------------------------------------------
// BrasilAPI — consulta individual de CNPJ
// ---------------------------------------------------------------------------

export const brasilApiCnpjSchema = z.object({
  cnpj: z.string(),
  razao_social: z.string().nullable().optional(),
  nome_fantasia: z.string().nullable().optional(),
  descricao_situacao_cadastral: z.string().nullable().optional(),
  data_inicio_atividade: z.string().nullable().optional(),
  ddd_telefone_1: z.string().nullable().optional(),
  ddd_telefone_2: z.string().nullable().optional(),
  logradouro: z.string().nullable().optional(),
  numero: z.string().nullable().optional(),
  complemento: z.string().nullable().optional(),
  bairro: z.string().nullable().optional(),
  municipio: z.string().nullable().optional(),
  uf: z.string().nullable().optional(),
  cep: z.string().nullable().optional(),
});

export type BrasilApiCnpj = z.infer<typeof brasilApiCnpjSchema>;

// ---------------------------------------------------------------------------
// IBGE — municípios
// ---------------------------------------------------------------------------

const ibgeUfSchema = z.object({
  sigla: z.string(),
});

const ibgeMunicipioSchema = z.object({
  id: z.number(),
  nome: z.string(),
  microrregiao: z
    .object({
      mesorregiao: z.object({
        UF: ibgeUfSchema,
      }),
    })
    .optional(),
  "regiao-imediata": z
    .object({
      "regiao-intermediaria": z.object({
        UF: ibgeUfSchema,
      }),
    })
    .optional(),
});

export const ibgeMunicipiosResponseSchema = z.array(ibgeMunicipioSchema);

export type IbgeMunicipio = z.infer<typeof ibgeMunicipioSchema>;

// ---------------------------------------------------------------------------
// Gateway de WhatsApp — checagem de número
// ---------------------------------------------------------------------------

export const whatsappCheckResponseSchema = z.object({
  exists: z.boolean().optional(),
  numberExists: z.boolean().optional(),
  status: z.enum(["exists", "not_exists"]).optional(),
});
