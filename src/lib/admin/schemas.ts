import { z } from "zod";

import { isValidCpf, normalizeCpf } from "@/lib/cpf";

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

const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} deve ter no máximo ${max} caracteres.`)
    .transform((value) => value || null);

function emptyToNull(value: unknown) {
  if (typeof value === "string" && value.trim() === "") {
    return null;
  }

  return value;
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);

    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

const optionalUrl = z.preprocess(
  emptyToNull,
  z
    .string()
    .trim()
    .max(500, "A URL deve ter no máximo 500 caracteres.")
    .url("Informe uma URL válida, começando com http:// ou https://.")
    .refine(isHttpUrl, "Informe uma URL http:// ou https://.")
    .nullable(),
);

const optionalDate = z.preprocess(
  emptyToNull,
  z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Informe uma data válida.")
    .nullable(),
);

const optionalDocument = z.preprocess(
  emptyToNull,
  z
    .string({ error: "Informe um documento válido." })
    .trim()
    .min(3, "O documento deve ter pelo menos 3 caracteres.")
    .max(32, "O documento deve ter no máximo 32 caracteres.")
    .nullable(),
);

const optionalEmail = z.preprocess(
  emptyToNull,
  z
    .string({ error: "Informe um e-mail válido." })
    .trim()
    .max(254, "O e-mail deve ter no máximo 254 caracteres.")
    .email("Informe um e-mail válido.")
    .transform((value) => value.toLowerCase())
    .nullable(),
);

const optionalPhone = z.preprocess(
  emptyToNull,
  z
    .string()
    .trim()
    .max(40, "O telefone deve ter no máximo 40 caracteres.")
    .nullable(),
);

const optionalDay = z.preprocess(
  (value) => (value === "" || value === undefined ? null : value),
  z.coerce
    .number({ error: "Informe um dia de vencimento válido." })
    .int("O dia deve ser um número inteiro.")
    .min(1, "O dia deve estar entre 1 e 31.")
    .max(31, "O dia deve estar entre 1 e 31.")
    .nullable(),
);

const amountField = z.preprocess(
  (value) => {
    if (typeof value === "string") {
      return Number(value.replace(",", "."));
    }

    return value;
  },
  z
    .number({ error: "Informe um valor válido." })
    .min(0, "O valor não pode ser negativo.")
    .max(9_999_999.99, "O valor informado é muito alto."),
);

const publicationField = z.preprocess(
  (value) => value === "on" || value === "true" || value === true,
  z.boolean(),
);

const slugField = z
  .string({ error: "Informe o slug do sistema." })
  .trim()
  .min(3, "O slug deve ter pelo menos 3 caracteres.")
  .max(80, "O slug deve ter no máximo 80 caracteres.")
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Use apenas letras minúsculas, números e hífens (ex.: meu-sistema).",
  );

const cpfField = z
  .string({ error: "Informe o CPF." })
  .trim()
  .min(1, "Informe o CPF.")
  .transform(normalizeCpf)
  .refine(isValidCpf, "Informe um CPF válido.");

export const adminLoginSchema = z.object({
  cpf: cpfField,
  password: z
    .string({ error: "Informe a senha." })
    .min(1, "Informe a senha.")
    .max(200, "A senha informada é muito longa."),
});

export const leadStatusSchema = z.enum(
  ["NEW", "CONTACTED", "QUALIFIED", "CONVERTED", "LOST"],
  { error: "Selecione um status válido." },
);

export const productStatusSchema = z.enum(["ACTIVE", "BETA", "DEMO"], {
  error: "Selecione um estágio válido.",
});

export const subscriptionStatusSchema = z.enum(
  ["TRIAL", "ACTIVE", "INACTIVE", "PAST_DUE", "CANCELED"],
  { error: "Selecione um status válido." },
);

export const ticketStatusSchema = z.enum(
  ["OPEN", "IN_PROGRESS", "RESOLVED"],
  { error: "Selecione um status válido." },
);

export const ticketPrioritySchema = z.enum(
  ["LOW", "MEDIUM", "HIGH", "URGENT"],
  { error: "Selecione uma prioridade válida." },
);

export const leadUpdateSchema = z.object({
  id: idField,
  status: leadStatusSchema,
  internalNotes: optionalText(4000, "As observações internas"),
});

export const productSchema = z.object({
  name: requiredText("O nome", 2, 120),
  slug: slugField,
  description: requiredText("A descrição", 10, 2000),
  status: productStatusSchema,
  published: publicationField,
  demoUrl: optionalUrl,
  repositoryUrl: optionalUrl,
});

export const clientSchema = z
  .object({
    name: requiredText("O nome", 2, 120),
    email: optionalEmail,
    phone: optionalPhone,
    document: optionalDocument,
  })
  .refine((data) => Boolean(data.email || data.document), {
    message: "Informe o CPF/CNPJ ou o e-mail do cliente.",
    path: ["document"],
  });

export const subscriptionSchema = z.object({
  clientId: idField,
  productId: idField,
  planName: requiredText("O plano", 2, 80),
  amount: amountField,
  status: subscriptionStatusSchema,
  currentPeriodEnd: optionalDate,
  dueDay: optionalDay,
  asaasCustomerId: optionalText(120, "O ID do cliente no Asaas"),
  asaasSubscriptionId: optionalText(120, "O ID da assinatura no Asaas"),
});

export const subscriptionQuickUpdateSchema = z.object({
  id: idField,
  status: subscriptionStatusSchema,
  dueDay: optionalDay,
});

export const ticketSchema = z.object({
  clientId: idField,
  productId: idField,
  title: requiredText("O título", 3, 160),
  description: requiredText("A descrição", 5, 4000),
  status: ticketStatusSchema,
  priority: ticketPrioritySchema,
});

export function formDataToObject(formData: FormData) {
  return Object.fromEntries(formData.entries());
}

export function firstValidationError(error: z.ZodError) {
  return error.issues[0]?.message ?? "Dados inválidos. Revise os campos.";
}

export function parseDateOnly(value: string | null) {
  if (!value) {
    return null;
  }

  return new Date(`${value}T12:00:00.000Z`);
}
