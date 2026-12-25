import { z } from "zod";

import { PARCEIRO_CONTRATO_VERSAO } from "@/lib/parceiros/contrato";
import {
  degrausComissaoSchema,
  sanitizarDegraus,
  type DegrauComissao,
} from "@/lib/parceiros/calc";
import {
  codigoRefValido,
  isValidCpfCnpj,
  normalizarCodigoRef,
  normalizarDocumento,
  somenteDigitos,
} from "@/lib/parceiros/format";
import { parseValorMonetario } from "@/lib/parceiros/numero";
import { parseMesReferencia } from "@/lib/parceiros/periodo";

const idField = z
  .string({ error: "Registro inválido." })
  .trim()
  .min(1, "Registro inválido.")
  .max(64, "Registro inválido.");

function textoObrigatorio(label: string, min: number, max: number) {
  return z
    .string({ error: `${label} é obrigatório.` })
    .trim()
    .min(min, `${label} deve ter pelo menos ${min} caracteres.`)
    .max(max, `${label} deve ter no máximo ${max} caracteres.`);
}

function vazioParaNull(value: unknown) {
  if (typeof value === "string" && value.trim() === "") {
    return null;
  }

  return value;
}

const textoOpcional = (max: number, label: string) =>
  z.preprocess(
    vazioParaNull,
    z
      .string()
      .trim()
      .max(max, `${label} deve ter no máximo ${max} caracteres.`)
      .nullable(),
  );

const campoBooleano = z.preprocess(
  (value) => value === "on" || value === "true" || value === true,
  z.boolean(),
);

const campoInteiro = (
  label: string,
  min: number,
  max: number,
  fallback?: number,
) =>
  z.preprocess(
    (value) => {
      if (
        fallback !== undefined &&
        (value === undefined || value === null || value === "")
      ) {
        return fallback;
      }

      if (typeof value === "string" && value.trim() !== "") {
        return Number(value.trim());
      }

      return value;
    },
    z
      .number({ error: `Informe ${label}.` })
      .int(`${label} deve ser um número inteiro.`)
      .min(min, `${label} deve ser no mínimo ${min}.`)
      .max(max, `${label} deve ser no máximo ${max}.`),
  );

const campoMonetario = (label: string, min: number, max: number) =>
  z.preprocess(
    parseValorMonetario,
    z
      .number({ error: `Informe ${label}.` })
      .min(min, `${label} deve ser no mínimo ${min}.`)
      .max(max, `${label} é alto demais.`),
  );

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);

    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

const urlHttpField = z
  .string({ error: "Informe a URL de destino." })
  .trim()
  .min(10, "A URL de destino deve ter pelo menos 10 caracteres.")
  .max(500, "A URL de destino deve ter no máximo 500 caracteres.")
  .url("Informe uma URL válida, começando com http:// ou https://.")
  .refine(isHttpUrl, "Informe uma URL http:// ou https://.");

function parseDegrausJsonInput(value: string): DegrauComissao[] {
  const parsed: unknown = JSON.parse(value);
  const validado = degrausComissaoSchema.safeParse(parsed);

  if (!validado.success) {
    throw new Error(validado.error.issues[0]?.message ?? "Faixas inválidas.");
  }

  return sanitizarDegraus(validado.data);
}

const degrausJsonField = z
  .string({ error: "Informe as faixas de comissão em JSON." })
  .trim()
  .min(2, "Informe as faixas de comissão em JSON.")
  .superRefine((value, ctx) => {
    let parsed: unknown;

    try {
      parsed = JSON.parse(value) as unknown;
    } catch {
      ctx.addIssue({
        code: "custom",
        message:
          "As faixas de comissão devem estar em JSON válido. Ex.: [{\"min\":1,\"max\":5,\"percentual\":20},{\"min\":6,\"max\":10,\"percentual\":30},{\"min\":11,\"max\":null,\"percentual\":40}].",
      });
      return;
    }

    const validado = degrausComissaoSchema.safeParse(parsed);

    if (!validado.success) {
      ctx.addIssue({
        code: "custom",
        message:
          validado.error.issues[0]?.message ?? "Faixas de comissão inválidas.",
      });
    }
  })
  .transform((value) => parseDegrausJsonInput(value));

const dataOpcionalField = z.preprocess(
  vazioParaNull,
  z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Informe uma data válida no formato AAAA-MM-DD.")
    .transform((value) => new Date(`${value}T12:00:00.000Z`))
    .nullable(),
);

export const produtoAfiliavelSchema = z.object({
  nome: textoObrigatorio("O nome do sistema", 2, 120),
  slug: z
    .string({ error: "Informe o slug do sistema." })
    .trim()
    .toLowerCase()
    .min(3, "O slug deve ter pelo menos 3 caracteres.")
    .max(60, "O slug deve ter no máximo 60 caracteres.")
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Use apenas letras minúsculas, números e hífens (ex.: meu-sistema).",
    ),
  segmento: textoObrigatorio("O segmento", 2, 80),
  urlDestino: urlHttpField,
  ticketBaseDecimal: campoMonetario("o ticket base", 0.01, 1_000_000),
  ativo: campoBooleano,
  degrausJson: degrausJsonField,
  mesesVigencia: campoInteiro("a vigência em meses", 1, 60, 12),
  diasCookie: campoInteiro("o prazo do cookie em dias", 1, 365, 30),
  regraUnidade: textoObrigatorio("A regra de unidade", 3, 240),
});

export const produtoAfiliavelUpdateSchema = produtoAfiliavelSchema.extend({
  id: idField,
});

export const produtoAfiliavelIdSchema = z.object({ id: idField });

const documentoField = z
  .string({ error: "Informe seu CPF ou CNPJ." })
  .trim()
  .min(1, "Informe seu CPF ou CNPJ.")
  .transform(normalizarDocumento)
  .refine(isValidCpfCnpj, "Informe um CPF ou CNPJ válido.");

const whatsappField = z
  .string({ error: "Informe seu WhatsApp." })
  .trim()
  .transform(somenteDigitos)
  .refine(
    (value) => value.length >= 10 && value.length <= 13,
    "Informe um WhatsApp válido com DDD.",
  );

const codigoRefField = z
  .string({ error: "Informe o código desejado." })
  .trim()
  .transform(normalizarCodigoRef)
  .refine(
    codigoRefValido,
    "O código deve ter de 3 a 24 letras ou números, sem espaços ou símbolos.",
  );

export const parceiroRegistroSchema = z.object({
  nome: textoObrigatorio("Seu nome", 3, 120),
  email: z
    .string({ error: "Informe seu e-mail." })
    .trim()
    .toLowerCase()
    .max(254, "O e-mail é longo demais.")
    .email("Informe um e-mail válido."),
  cpfCnpj: documentoField,
  whatsapp: whatsappField,
  chavePix: textoObrigatorio("A chave Pix", 3, 200),
  codigoRef: codigoRefField,
  senha: z
    .string({ error: "Informe uma senha." })
    .min(8, "A senha deve ter entre 8 e 72 caracteres.")
    .max(72, "A senha deve ter entre 8 e 72 caracteres."),
  produtos: z
    .array(
      z
        .string({ error: "Selecione um sistema." })
        .trim()
        .min(1, "Selecione um sistema."),
    )
    .min(1, "Selecione ao menos um sistema que deseja divulgar.")
    .max(30, "Selecione no máximo 30 sistemas."),
  aceiteContrato: campoBooleano.refine(
    (value) => value,
    "É obrigatório aceitar o Contrato de Parceria vigente.",
  ),
  contratoVersao: z
    .string({ error: "A versão do contrato é obrigatória." })
    .trim()
    .refine(
      (value) => value === PARCEIRO_CONTRATO_VERSAO,
      "A versão do contrato está desatualizada. Recarregue a página e tente novamente.",
    ),
}).superRefine((data, ctx) => {
  const chave = somenteDigitos(data.chavePix);
  const documento = normalizarDocumento(data.cpfCnpj);
  const chavePareceCpfOuCnpj =
    (chave.length === 11 && /^[0-9]{11}$/.test(chave)) ||
    (chave.length === 14 && /^[0-9]{14}$/.test(chave));

  if (chavePareceCpfOuCnpj && chave !== documento) {
    ctx.addIssue({
      code: "custom",
      path: ["chavePix"],
      message:
        documento.length === 11
          ? "A chave Pix CPF deve corresponder ao CPF cadastrado do parceiro."
          : "A chave Pix CNPJ deve corresponder ao CNPJ cadastrado do parceiro.",
    });
  }
});

export const parceiroLoginSchema = z.object({
  identificador: z
    .string({ error: "Informe seu CPF/CNPJ ou e-mail." })
    .trim()
    .min(3, "Informe seu CPF/CNPJ ou e-mail.")
    .max(254, "Identificador inválido."),
  senha: z
    .string({ error: "Informe sua senha." })
    .min(1, "Informe sua senha.")
    .max(72, "Senha inválida."),
});

export const parceiroTrocarSenhaSchema = z
  .object({
    senhaAtual: z
      .string({ error: "Informe sua senha atual." })
      .min(1, "Informe sua senha atual.")
      .max(72, "Senha inválida."),
    novaSenha: z
      .string({ error: "Informe uma nova senha." })
      .min(8, "A nova senha deve ter entre 8 e 72 caracteres.")
      .max(72, "A nova senha deve ter entre 8 e 72 caracteres."),
    confirmarSenha: z
      .string({ error: "Confirme sua nova senha." })
      .min(8, "A confirmação deve ter entre 8 e 72 caracteres.")
      .max(72, "A confirmação deve ter entre 8 e 72 caracteres."),
  })
  .superRefine((data, ctx) => {
    if (data.novaSenha !== data.confirmarSenha) {
      ctx.addIssue({
        code: "custom",
        path: ["confirmarSenha"],
        message: "A confirmação deve ser igual à nova senha.",
      });
    }
  });

export const parceiroStatusSchema = z.enum(
  ["PENDENTE", "ATIVO", "BLOQUEADO"],
  { error: "Selecione um status válido." },
);

export const parceiroStatusUpdateSchema = z.object({
  id: idField,
  status: parceiroStatusSchema,
});

export const parceiroDadosAlteracaoSchema = z.object({
  id: idField,
  email: z
    .preprocess(
      vazioParaNull,
      z
        .string()
        .trim()
        .toLowerCase()
        .max(254)
        .email("Informe um e-mail válido.")
        .nullable(),
    )
    .optional(),
  cpfCnpj: z
    .preprocess(
      vazioParaNull,
      z
        .string()
        .trim()
        .transform(normalizarDocumento)
        .refine(isValidCpfCnpj, "Informe um CPF ou CNPJ válido.")
        .nullable(),
    )
    .optional(),
  chavePix: z
    .preprocess(
      vazioParaNull,
      z
        .string()
        .trim()
        .min(3, "A chave Pix deve ter pelo menos 3 caracteres.")
        .max(200, "A chave Pix deve ter no máximo 200 caracteres.")
        .nullable(),
    )
    .optional(),
});

export const vinculoProdutoSchema = z.object({
  produtoId: idField,
  habilitado: campoBooleano,
  comissaoCustom: z.preprocess(
    (value) => {
      if (typeof value === "string") {
        const limpo = value.trim();

        if (limpo === "") {
          return null;
        }

        return parseValorMonetario(limpo);
      }

      return value === undefined ? null : value;
    },
    z
      .number({ error: "Informe a comissão personalizada como número (ex.: 25 ou 25,5)." })
      .min(0, "A comissão personalizada não pode ser negativa.")
      .max(100, "A comissão personalizada não pode passar de 100%.")
      .nullable(),
  ),
});

export const parceiroVinculosSchema = z.object({
  parceiroId: idField,
  vinculos: z
    .array(vinculoProdutoSchema)
    .max(100, "Há vínculos demais nesta operação."),
});

export const indicacaoVendaStatusSchema = z.enum(
  ["CLIQUE", "LEAD", "TRIAL", "ATIVO", "ATRASADO", "ENCERRADO"],
  { error: "Selecione um status válido." },
);

export const indicacaoVendaOrigemSchema = z.enum(
  ["LINK", "CODIGO", "REVISAO_EXCEPCIONAL"],
  { error: "Selecione uma origem válida." },
);

export const indicacaoVendaSchema = z
  .object({
    id: z.string().trim().max(64).optional(),
    parceiroId: idField,
    produtoId: idField,
    clienteNome: textoObrigatorio("O nome do cliente", 2, 160),
    referenciaExterna: textoOpcional(200, "A referência externa"),
    planoNome: textoOpcional(120, "O plano"),
    addonsResumo: textoOpcional(500, "Os add-ons"),
    periodicidade: textoOpcional(40, "A periodicidade"),
    status: indicacaoVendaStatusSchema,
    valorMensal: campoMonetario("o valor mensal", 0, 9_999_999.99),
    dataAtivacao: dataOpcionalField,
    dataFimVigencia: dataOpcionalField,
    origem: indicacaoVendaOrigemSchema,
  })
  .superRefine((data, ctx) => {
    if (data.status === "ATIVO" && data.valorMensal <= 0) {
      ctx.addIssue({
        code: "custom",
        path: ["valorMensal"],
        message:
          "Para uma indicação ATIVA, informe um valor mensal maior que zero.",
      });
    }

    if (
      data.dataAtivacao &&
      data.dataFimVigencia &&
      data.dataFimVigencia < data.dataAtivacao
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["dataFimVigencia"],
        message: "A data de fim de vigência deve ser posterior à ativação.",
      });
    }
  });

export const indicacaoStatusUpdateSchema = z.object({
  id: idField,
  status: indicacaoVendaStatusSchema,
});

export const revisaoExcepcionalSchema = z.object({
  id: idField,
  motivo: textoObrigatorio("O motivo da revisão excepcional", 10, 500),
});

export const fechamentoGerarSchema = z.object({
  mesReferencia: z
    .string({ error: "Informe o mês de referência do ciclo." })
    .trim()
    .refine(
      (value) => parseMesReferencia(value) !== null,
      "Informe o mês de referência no formato AAAA-MM.",
    ),
});

export const fechamentoIdSchema = z.object({ id: idField });

export const repassePagarSchema = z.object({
  id: idField,
  comprovanteRef: textoOpcional(200, "A referência do comprovante"),
});

export const listaIdSchema = z.object({ id: idField });

export function formDataToObject(formData: FormData) {
  return Object.fromEntries(formData.entries());
}

export function firstValidationError(error: z.ZodError) {
  return error.issues[0]?.message ?? "Dados inválidos. Revise os campos.";
}
