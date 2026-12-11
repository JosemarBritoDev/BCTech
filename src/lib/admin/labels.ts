import type { StatusTone } from "@/components/status-badge";
import type {
  LeadStatus,
  ProductStatus,
  SubscriptionStatus,
  TicketPriority,
  TicketStatus,
} from "@/generated/prisma/enums";

export type StatusMeta = {
  label: string;
  tone: StatusTone;
};

export const leadStatusMeta: Record<LeadStatus, StatusMeta> = {
  NEW: { label: "Novo", tone: "brand" },
  CONTACTED: { label: "Contatado", tone: "amber" },
  QUALIFIED: { label: "Qualificado", tone: "accent" },
  CONVERTED: { label: "Convertido", tone: "accent" },
  LOST: { label: "Perdido", tone: "red" },
};

export const LEAD_STATUS_OPTIONS = [
  "NEW",
  "CONTACTED",
  "QUALIFIED",
  "CONVERTED",
  "LOST",
] as const satisfies readonly LeadStatus[];

export const productStatusMeta: Record<ProductStatus, StatusMeta> = {
  ACTIVE: { label: "Ativo", tone: "accent" },
  BETA: { label: "Beta", tone: "brand" },
  DEMO: { label: "Demonstração", tone: "amber" },
};

export const PRODUCT_STATUS_OPTIONS = [
  "ACTIVE",
  "BETA",
  "DEMO",
] as const satisfies readonly ProductStatus[];

export type BillingStatus =
  | "TRIAL"
  | "ACTIVE"
  | "PAST_DUE"
  | "INACTIVE"
  | "CANCELED"
  | "NONE";

export const clientBillingStatusMeta: Record<BillingStatus, StatusMeta> = {
  TRIAL: { label: "Em teste", tone: "amber" },
  ACTIVE: { label: "Ativo", tone: "accent" },
  PAST_DUE: { label: "Inadimplente", tone: "red" },
  INACTIVE: { label: "Inativo", tone: "zinc" },
  CANCELED: { label: "Cancelado", tone: "zinc" },
  NONE: { label: "Sem assinatura", tone: "zinc" },
};

export const subscriptionStatusMeta: Record<SubscriptionStatus, StatusMeta> = {
  TRIAL: { label: "Em teste", tone: "amber" },
  ACTIVE: { label: "Ativa", tone: "accent" },
  INACTIVE: { label: "Inativa", tone: "zinc" },
  PAST_DUE: { label: "Vencida", tone: "red" },
  CANCELED: { label: "Cancelada", tone: "zinc" },
};

export const SUBSCRIPTION_STATUS_OPTIONS = [
  "TRIAL",
  "ACTIVE",
  "INACTIVE",
  "PAST_DUE",
  "CANCELED",
] as const satisfies readonly SubscriptionStatus[];

export const ticketStatusMeta: Record<TicketStatus, StatusMeta> = {
  OPEN: { label: "Aberto", tone: "amber" },
  IN_PROGRESS: { label: "Em andamento", tone: "brand" },
  RESOLVED: { label: "Resolvido", tone: "accent" },
};

export const TICKET_STATUS_OPTIONS = [
  "OPEN",
  "IN_PROGRESS",
  "RESOLVED",
] as const satisfies readonly TicketStatus[];

export const ticketPriorityMeta: Record<TicketPriority, StatusMeta> = {
  LOW: { label: "Baixa", tone: "zinc" },
  MEDIUM: { label: "Média", tone: "brand" },
  HIGH: { label: "Alta", tone: "red" },
  URGENT: { label: "Urgente", tone: "red" },
};

export const TICKET_PRIORITY_OPTIONS = [
  "LOW",
  "MEDIUM",
  "HIGH",
  "URGENT",
] as const satisfies readonly TicketPriority[];
