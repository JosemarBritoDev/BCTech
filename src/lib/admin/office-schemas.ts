import { z } from "zod";

/**
 * Constantes, rótulos e contratos do escritório operacional.
 *
 * Este módulo é puro (sem Prisma nem APIs do servidor) para poder ser
 * importado por componentes de cliente que montam selects e badges.
 */

// ---------------------------------------------------------------------------
// Sistemas do ecossistema
// ---------------------------------------------------------------------------

export const OFFICE_SYSTEMS = [
  { value: "bctech", label: "Geral / BCTech" },
  { value: "atosoffice", label: "Atos Office" },
  { value: "bchealth", label: "BritosCode Health" },
  { value: "bcmodas", label: "BCModas" },
  { value: "matcom", label: "MatCom" },
] as const;

export type OfficeSystem = (typeof OFFICE_SYSTEMS)[number]["value"];

export const OFFICE_SYSTEM_VALUES = OFFICE_SYSTEMS.map(
  (system) => system.value,
) as unknown as readonly [OfficeSystem, ...OfficeSystem[]];

export const officeSystemSchema = z.enum(OFFICE_SYSTEM_VALUES, {
  error: "Selecione um sistema válido.",
});

export function officeSystemLabel(slug: string | null | undefined): string {
  if (!slug) {
    return "Sem sistema";
  }

  const system = OFFICE_SYSTEMS.find((item) => item.value === slug);

  return system?.label ?? slug;
}

// ---------------------------------------------------------------------------
// Tarefas
// ---------------------------------------------------------------------------

export const OFFICE_TASK_PRIORITIES = [
  { value: "LOW", label: "Baixa" },
  { value: "NORMAL", label: "Normal" },
  { value: "HIGH", label: "Alta" },
  { value: "URGENT", label: "Urgente" },
] as const;

export type OfficeTaskPriority =
  (typeof OFFICE_TASK_PRIORITIES)[number]["value"];

export const OFFICE_TASK_PRIORITY_VALUES = OFFICE_TASK_PRIORITIES.map(
  (priority) => priority.value,
) as unknown as readonly [OfficeTaskPriority, ...OfficeTaskPriority[]];

export const OFFICE_TASK_PRIORITY_LABELS: Record<OfficeTaskPriority, string> = {
  LOW: "Baixa",
  NORMAL: "Normal",
  HIGH: "Alta",
  URGENT: "Urgente",
};

export const officeTaskPrioritySchema = z.enum(OFFICE_TASK_PRIORITY_VALUES, {
  error: "Selecione uma prioridade válida.",
});

export const OFFICE_TASK_CATEGORIES = [
  "Operacional",
  "Comercial",
  "Financeiro",
  "Suporte",
  "Desenvolvimento",
  "Outro",
] as const;

export type OfficeTaskCategory = (typeof OFFICE_TASK_CATEGORIES)[number];

export const OFFICE_TASK_CATEGORY_VALUES = OFFICE_TASK_CATEGORIES as unknown as
  readonly [OfficeTaskCategory, ...OfficeTaskCategory[]];

export const officeTaskCategorySchema = z.enum(OFFICE_TASK_CATEGORY_VALUES, {
  error: "Selecione uma categoria válida.",
});

// ---------------------------------------------------------------------------
// Notas
// ---------------------------------------------------------------------------

/** Categorias de nota reaproveitam os mesmos sistemas do escritório. */

// ---------------------------------------------------------------------------
// Modelos de mensagem
// ---------------------------------------------------------------------------

export const MESSAGE_CHANNELS = [
  { value: "WHATSAPP", label: "WhatsApp" },
  { value: "EMAIL", label: "E-mail" },
  { value: "COMMERCIAL", label: "Comercial" },
  { value: "SUPPORT", label: "Suporte" },
] as const;

export type MessageChannel = (typeof MESSAGE_CHANNELS)[number]["value"];

export const MESSAGE_CHANNEL_VALUES = MESSAGE_CHANNELS.map(
  (channel) => channel.value,
) as unknown as readonly [MessageChannel, ...MessageChannel[]];

export const MESSAGE_CHANNEL_LABELS: Record<MessageChannel, string> = {
  WHATSAPP: "WhatsApp",
  EMAIL: "E-mail",
  COMMERCIAL: "Comercial",
  SUPPORT: "Suporte",
};

export const messageChannelSchema = z.enum(MESSAGE_CHANNEL_VALUES, {
  error: "Selecione um canal válido.",
});

// ---------------------------------------------------------------------------
// Atalhos rápidos
// ---------------------------------------------------------------------------

export const SHORTCUT_GROUPS = [
  { value: "INFRASTRUCTURE", label: "Infraestrutura" },
  { value: "FINANCIAL", label: "Financeiro" },
  { value: "MARKETING", label: "Marketing" },
  { value: "DEVELOPMENT", label: "Desenvolvimento" },
] as const;

export type ShortcutGroup = (typeof SHORTCUT_GROUPS)[number]["value"];

export const SHORTCUT_GROUP_VALUES = SHORTCUT_GROUPS.map(
  (group) => group.value,
) as unknown as readonly [ShortcutGroup, ...ShortcutGroup[]];

export const SHORTCUT_GROUP_LABELS: Record<ShortcutGroup, string> = {
  INFRASTRUCTURE: "Infraestrutura",
  FINANCIAL: "Financeiro",
  MARKETING: "Marketing",
  DEVELOPMENT: "Desenvolvimento",
};

export const shortcutGroupSchema = z.enum(SHORTCUT_GROUP_VALUES, {
  error: "Selecione um grupo válido.",
});

// ---------------------------------------------------------------------------
// Roadmap
// ---------------------------------------------------------------------------

export const ROADMAP_STATUSES = [
  { value: "IDEA", label: "Ideia" },
  { value: "PLANNING", label: "Planejando" },
  { value: "IN_DEV", label: "Em Dev" },
  { value: "DEPLOYED", label: "Implantada" },
] as const;

export type RoadmapStatus = (typeof ROADMAP_STATUSES)[number]["value"];

export const ROADMAP_STATUS_VALUES = ROADMAP_STATUSES.map(
  (status) => status.value,
) as unknown as readonly [RoadmapStatus, ...RoadmapStatus[]];

export const ROADMAP_STATUS_LABELS: Record<RoadmapStatus, string> = {
  IDEA: "Ideia",
  PLANNING: "Planejando",
  IN_DEV: "Em Dev",
  DEPLOYED: "Implantada",
};

export const roadmapStatusSchema = z.enum(ROADMAP_STATUS_VALUES, {
  error: "Selecione um status válido.",
});

export const ROADMAP_PRIORITY_VALUES = ["NORMAL", "HIGH", "URGENT"] as const;

export const ROADMAP_PRIORITIES = [
  { value: ROADMAP_PRIORITY_VALUES[0], label: "Normal" },
  { value: ROADMAP_PRIORITY_VALUES[1], label: "Alta" },
  { value: ROADMAP_PRIORITY_VALUES[2], label: "Urgente" },
] as const;

export type RoadmapPriority = (typeof ROADMAP_PRIORITY_VALUES)[number];

export const ROADMAP_PRIORITY_LABELS: Record<RoadmapPriority, string> = {
  NORMAL: "Normal",
  HIGH: "Alta",
  URGENT: "Urgente",
};

export const roadmapPrioritySchema = z.enum(ROADMAP_PRIORITY_VALUES, {
  error: "Selecione uma prioridade válida.",
});

// ---------------------------------------------------------------------------
// Helpers de formulário
// ---------------------------------------------------------------------------

const idField = z
  .string({ error: "Registro inválido." })
  .trim()
  .min(1, "Registro inválido.")
  .max(64, "Registro inválido.");

const requiredText = (label: string, min: number, max: number) =>
  z
    .string({ error: `${label} é obrigatório.` })
    .trim()
    .min(min, `${label} deve ter pelo menos ${min} caracteres.`)
    .max(max, `${label} deve ter no máximo ${max} caracteres.`);

const optionalText = (max: number, label: string) =>
  z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() === "" ? null : value,
    z
      .string()
      .trim()
      .max(max, `${label} deve ter no máximo ${max} caracteres.`)
      .nullable(),
  );

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);

    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

const optionalUrl = z.preprocess(
  (value) =>
    typeof value === "string" && value.trim() === "" ? null : value,
  z
    .string()
    .trim()
    .max(500, "A URL deve ter no máximo 500 caracteres.")
    .refine(isHttpUrl, "Informe uma URL válida, começando com http:// ou https://.")
    .nullable(),
);

const requiredUrl = z
  .string({ error: "Informe a URL." })
  .trim()
  .max(500, "A URL deve ter no máximo 500 caracteres.")
  .refine(isHttpUrl, "Informe uma URL válida, começando com http:// ou https://.");

const optionalSystemSlug = z.preprocess(
  (value) =>
    typeof value === "string" && value.trim() === "" ? null : value,
  officeSystemSchema.nullable(),
);

const checkboxField = z.preprocess(
  (value) => value === "on" || value === "true" || value === true,
  z.boolean(),
);

const optionalBoolean = (fallback: boolean) =>
  z.preprocess((value) => {
    if (value === undefined || value === null || value === "") {
      return fallback;
    }

    return value === "on" || value === "true" || value === true;
  }, z.boolean());

// ---------------------------------------------------------------------------
// Schemas — Tarefas
// ---------------------------------------------------------------------------

export const officeTaskCreateSchema = z.object({
  title: requiredText("O título", 2, 160),
  priority: officeTaskPrioritySchema.default("NORMAL"),
  category: officeTaskCategorySchema.default("Operacional"),
  systemSlug: optionalSystemSlug,
});

export type OfficeTaskCreateInput = z.infer<typeof officeTaskCreateSchema>;

export const officeTaskUpdateSchema = officeTaskCreateSchema.extend({
  id: idField,
});

export type OfficeTaskUpdateInput = z.infer<typeof officeTaskUpdateSchema>;

// ---------------------------------------------------------------------------
// Schemas — Notas
// ---------------------------------------------------------------------------

export const officeNoteCreateSchema = z.object({
  title: requiredText("O título", 2, 160),
  content: requiredText("O conteúdo", 1, 10_000),
  pinned: optionalBoolean(false),
  systemSlug: optionalSystemSlug,
});

export type OfficeNoteCreateInput = z.infer<typeof officeNoteCreateSchema>;

export const officeNoteUpdateSchema = officeNoteCreateSchema.extend({
  id: idField,
});

export type OfficeNoteUpdateInput = z.infer<typeof officeNoteUpdateSchema>;

// ---------------------------------------------------------------------------
// Schemas — Credenciais de demonstração
// ---------------------------------------------------------------------------

export const demoCredentialCreateSchema = z.object({
  label: requiredText("O rótulo", 2, 120),
  systemSlug: officeSystemSchema,
  roleBadge: requiredText("O perfil de acesso", 1, 80),
  loginIdentifier: requiredText("O identificador de acesso", 1, 200),
  secretValue: requiredText("A senha", 1, 500),
  loginUrl: optionalUrl,
  notes: optionalText(1_000, "As observações"),
});

export type DemoCredentialCreateInput = z.infer<
  typeof demoCredentialCreateSchema
>;

// ---------------------------------------------------------------------------
// Schemas — Modelos de mensagem
// ---------------------------------------------------------------------------

export const messageTemplateCreateSchema = z.object({
  title: requiredText("O título", 2, 160),
  channel: messageChannelSchema,
  systemSlug: optionalSystemSlug,
  body: requiredText("O conteúdo", 1, 8_000),
});

export type MessageTemplateCreateInput = z.infer<
  typeof messageTemplateCreateSchema
>;

// ---------------------------------------------------------------------------
// Schemas — Atalhos rápidos
// ---------------------------------------------------------------------------

export const quickShortcutCreateSchema = z.object({
  name: requiredText("O nome", 2, 120),
  url: requiredUrl,
  group: shortcutGroupSchema,
});

export type QuickShortcutCreateInput = z.infer<
  typeof quickShortcutCreateSchema
>;

export const quickShortcutUpdateSchema = quickShortcutCreateSchema.extend({
  id: idField,
});

export type QuickShortcutUpdateInput = z.infer<
  typeof quickShortcutUpdateSchema
>;

// ---------------------------------------------------------------------------
// Schemas — Roadmap
// ---------------------------------------------------------------------------

export const roadmapItemCreateSchema = z.object({
  title: requiredText("O título", 2, 160),
  systemSlug: officeSystemSchema,
  moduleTag: requiredText("O módulo", 1, 80),
  priority: roadmapPrioritySchema.default("NORMAL"),
  status: roadmapStatusSchema.default("IDEA"),
  scopeDescription: requiredText("O escopo", 5, 4_000),
  sourceTicketId: z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() === "" ? null : value,
    z
      .string()
      .trim()
      .min(1, "Chamado de origem inválido.")
      .max(64, "Chamado de origem inválido.")
      .nullable(),
  ),
});

export type RoadmapItemCreateInput = z.infer<typeof roadmapItemCreateSchema>;

export const roadmapItemStatusUpdateSchema = z.object({
  id: idField,
  status: roadmapStatusSchema,
});

export type RoadmapItemStatusUpdateInput = z.infer<
  typeof roadmapItemStatusUpdateSchema
>;

// ---------------------------------------------------------------------------
// Serviços monitorados
// ---------------------------------------------------------------------------

export const HOSTING_PROVIDERS = [
  { value: "VERCEL", label: "Vercel" },
  { value: "ORACLE_CLOUD_VPS", label: "Oracle Cloud VPS" },
  { value: "RENDER", label: "Render" },
  { value: "SUPABASE", label: "Supabase" },
] as const;

export type HostingProviderValue = (typeof HOSTING_PROVIDERS)[number]["value"];

export const hostingProviderLabels: Record<HostingProviderValue, string> =
  Object.fromEntries(
    HOSTING_PROVIDERS.map(({ value, label }) => [value, label]),
  ) as Record<HostingProviderValue, string>;

const hostingProviderSchema = z.enum(
  HOSTING_PROVIDERS.map((provider) => provider.value) as [
    HostingProviderValue,
    ...HostingProviderValue[],
  ],
);

export const monitoredServiceCreateSchema = z.object({
  name: requiredText("O nome", 2, 120),
  systemSlug: officeSystemSchema,
  healthUrl: optionalUrl,
  adminUrl: optionalUrl,
  hostingProvider: hostingProviderSchema,
  active: optionalBoolean(true),
});

export const monitoredServiceUpdateSchema =
  monitoredServiceCreateSchema.extend({ id: idField });

export const monitoredServiceCheckSchema = z.object({
  id: idField,
});

// ---------------------------------------------------------------------------
// Schemas — identificadores simples
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Schemas — Implementações
// ---------------------------------------------------------------------------

export const officeImplementationStatusSchema = z.enum(
  ["planejada", "em_andamento", "concluida", "pausada"] as const,
  { error: "Selecione um status válido." },
);

export type OfficeImplementationStatus = z.infer<
  typeof officeImplementationStatusSchema
>;

export const OFFICE_IMPLEMENTATION_STATUS_LABELS: Record<
  OfficeImplementationStatus,
  string
> = {
  planejada: "Planejada",
  em_andamento: "Em andamento",
  concluida: "Concluída",
  pausada: "Pausada",
};

export const officeImplementationCreateSchema = z.object({
  title: requiredText("O título", 2, 160),
  description: optionalText(4000, "A descrição"),
  systemSlug: optionalSystemSlug,
  status: officeImplementationStatusSchema.default("planejada"),
  startedAt: optionalText(40, "A data de início"),
  finishedAt: optionalText(40, "A data de conclusão"),
});

export type OfficeImplementationCreateInput = z.infer<
  typeof officeImplementationCreateSchema
>;

export const officeImplementationUpdateSchema =
  officeImplementationCreateSchema.extend({
    id: idField,
  });

export type OfficeImplementationUpdateInput = z.infer<
  typeof officeImplementationUpdateSchema
>;

// ---------------------------------------------------------------------------
// Schemas — Credenciais demo (edição/exclusão)
// ---------------------------------------------------------------------------

export const demoCredentialUpdateSchema = demoCredentialCreateSchema
  .omit({ secretValue: true })
  .extend({
    id: idField,
    secretValue: z.preprocess(
      (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
      requiredText("A senha", 1, 500).optional(),
    ),
  });

export type DemoCredentialUpdateInput = z.infer<
  typeof demoCredentialUpdateSchema
>;

export const demoCredentialDeleteSchema = z.object({
  id: idField,
});

// ---------------------------------------------------------------------------
// Schemas — Financeiro
// ---------------------------------------------------------------------------

export const financialEntryKindSchema = z.enum(
  ["COST_SYSTEM", "COST_GENERAL", "REVENUE"] as const,
  { error: "Selecione um tipo válido." },
);

export type FinancialEntryKind = z.infer<typeof financialEntryKindSchema>;

export const FINANCIAL_ENTRY_KIND_LABELS: Record<FinancialEntryKind, string> = {
  COST_SYSTEM: "Custo por sistema",
  COST_GENERAL: "Custo geral",
  REVENUE: "Receita manual",
};

export const financialEntryCreateSchema = z
  .object({
    kind: financialEntryKindSchema,
    systemSlug: z.preprocess((v) => {
      if (typeof v !== "string" || v.trim() === "" || v === "none") return null;
      return v;
    }, officeSystemSchema.nullable()),
    description: requiredText("A descrição", 2, 200),
    amount: z
      .string({ error: "Informe o valor." })
      .trim()
      .min(1, "Informe o valor.")
      .refine(
        (v) => /^(?:\d{1,3}(?:\.\d{3})+|\d+)(?:[.,]\d{1,2})?$/.test(v),
        "Informe um valor válido (ex.: 150,00 ou 1.500,00).",
      )
      .transform((value) => {
        // Aceita os formatos pt-BR (1.500,00) e simples (1500.00),
        // normalizando para uma string decimal com duas casas.
        const normalizado = value.includes(",")
          ? value.replace(/\./g, "").replace(",", ".")
          : /^\d{1,3}(?:\.\d{3})+$/.test(value)
            ? value.replace(/\./g, "")
            : value;

        return Number(normalizado).toFixed(2);
      }),
    occurredAt: z
      .string({ error: "Informe a data." })
      .trim()
      .min(1, "Informe a data."),
    notes: optionalText(2000, "As observações"),
  })
  .superRefine((data, ctx) => {
    if (data.kind === "COST_SYSTEM" && !data.systemSlug) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Selecione o sistema para custo por sistema.",
        path: ["systemSlug"],
      });
    }
    if (data.kind !== "COST_SYSTEM" && data.systemSlug) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Sistema só é permitido para custo por sistema.",
        path: ["systemSlug"],
      });
    }
  });

export type FinancialEntryCreateInput = z.infer<
  typeof financialEntryCreateSchema
>;

export const financialEntryUpdateSchema = financialEntryCreateSchema.extend({
  id: idField,
});

export const financialEntryDeleteSchema = z.object({
  id: idField,
});

export const officeIdSchema = idField;

export type OfficeIdInput = z.infer<typeof officeIdSchema>;

export { checkboxField as officeCheckboxField, idField as officeIdField };
