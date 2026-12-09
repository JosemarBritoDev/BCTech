import { StatusBadge } from "@/components/status-badge";
import type {
  LeadStatus,
  ProductStatus,
  SubscriptionStatus,
  TicketPriority,
  TicketStatus,
} from "@/generated/prisma/enums";
import {
  leadStatusMeta,
  productStatusMeta,
  subscriptionStatusMeta,
  ticketPriorityMeta,
  ticketStatusMeta,
} from "@/lib/admin/labels";

export function LeadStatusBadge({ status }: { status: LeadStatus }) {
  const meta = leadStatusMeta[status];

  return <StatusBadge label={meta.label} tone={meta.tone} />;
}

export function ProductStatusBadge({ status }: { status: ProductStatus }) {
  const meta = productStatusMeta[status];

  return <StatusBadge label={meta.label} tone={meta.tone} />;
}

export function SubscriptionStatusBadge({
  status,
}: {
  status: SubscriptionStatus;
}) {
  const meta = subscriptionStatusMeta[status];

  return <StatusBadge label={meta.label} tone={meta.tone} />;
}

export function TicketStatusBadge({ status }: { status: TicketStatus }) {
  const meta = ticketStatusMeta[status];

  return <StatusBadge label={meta.label} tone={meta.tone} />;
}

export function TicketPriorityBadge({
  priority,
}: {
  priority: TicketPriority;
}) {
  const meta = ticketPriorityMeta[priority];

  return <StatusBadge label={meta.label} tone={meta.tone} />;
}

export function PublishedBadge({ published }: { published: boolean }) {
  return (
    <StatusBadge
      label={published ? "Publicado" : "Rascunho"}
      tone={published ? "accent" : "zinc"}
    />
  );
}
