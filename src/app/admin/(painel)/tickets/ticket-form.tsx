"use client";

import { useActionState } from "react";
import { Save } from "lucide-react";

import {
  AdminField,
  AdminFormError,
  AdminSubmitButton,
  adminFieldClass,
} from "@/components/admin/form";
import type { ClientOption } from "@/lib/admin/clients";
import type { ProductOption } from "@/lib/admin/products";
import type { TicketDetail } from "@/lib/admin/tickets";
import {
  TICKET_PRIORITY_OPTIONS,
  TICKET_STATUS_OPTIONS,
  ticketPriorityMeta,
  ticketStatusMeta,
} from "@/lib/admin/labels";
import type { TicketActionState } from "./actions";

const initialState: TicketActionState = { error: null };

type TicketFormProps = {
  action: (
    state: TicketActionState,
    formData: FormData,
  ) => Promise<TicketActionState>;
  clients: ClientOption[];
  products: ProductOption[];
  ticket?: TicketDetail;
  defaultClientId?: string;
  submitLabel: string;
};

export function TicketForm({
  action,
  clients,
  products,
  ticket,
  defaultClientId,
  submitLabel,
}: TicketFormProps) {
  const [state, formAction, isPending] = useActionState(action, initialState);

  return (
    <form action={formAction} className="space-y-5">
      {ticket ? <input type="hidden" name="id" value={ticket.id} /> : null}

      <AdminField label="Título" htmlFor="ticket-title" required>
        <input
          id="ticket-title"
          name="title"
          type="text"
          required
          minLength={3}
          maxLength={160}
          defaultValue={ticket?.title ?? ""}
          disabled={isPending}
          placeholder="Resumo objetivo do problema"
          className={adminFieldClass}
        />
      </AdminField>

      <div className="grid gap-4 sm:grid-cols-2">
        <AdminField label="Cliente" htmlFor="ticket-client" required>
          <select
            id="ticket-client"
            name="clientId"
            required
            defaultValue={ticket?.clientId ?? defaultClientId ?? ""}
            disabled={isPending}
            className={adminFieldClass}
          >
            <option value="">Selecione o cliente</option>
            {clients.map((client) => (
              <option key={client.id} value={client.id}>
                {client.name}
                {client.archived ? " (arquivado)" : ""} ·{" "}
                {client.document ?? client.email ?? "sem documento"}
              </option>
            ))}
          </select>
        </AdminField>

        <AdminField label="Sistema" htmlFor="ticket-product" required>
          <select
            id="ticket-product"
            name="productId"
            required
            defaultValue={ticket?.productId ?? ""}
            disabled={isPending}
            className={adminFieldClass}
          >
            <option value="">Selecione o sistema</option>
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.name}
                {product.published ? "" : " (rascunho)"}
              </option>
            ))}
          </select>
        </AdminField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <AdminField label="Status" htmlFor="ticket-status" required>
          <select
            id="ticket-status"
            name="status"
            defaultValue={ticket?.status ?? "OPEN"}
            disabled={isPending}
            className={adminFieldClass}
          >
            {TICKET_STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {ticketStatusMeta[status].label}
              </option>
            ))}
          </select>
        </AdminField>

        <AdminField label="Prioridade" htmlFor="ticket-priority" required>
          <select
            id="ticket-priority"
            name="priority"
            defaultValue={ticket?.priority ?? "MEDIUM"}
            disabled={isPending}
            className={adminFieldClass}
          >
            {TICKET_PRIORITY_OPTIONS.map((priority) => (
              <option key={priority} value={priority}>
                {ticketPriorityMeta[priority].label}
              </option>
            ))}
          </select>
        </AdminField>
      </div>

      <AdminField label="Descrição" htmlFor="ticket-description" required>
        <textarea
          id="ticket-description"
          name="description"
          rows={7}
          required
          minLength={5}
          maxLength={4000}
          defaultValue={ticket?.description ?? ""}
          disabled={isPending}
          placeholder="Detalhe o problema, o impacto e o que já foi verificado."
          className={`${adminFieldClass} resize-y`}
        />
      </AdminField>

      <AdminFormError message={state.error} />

      <AdminSubmitButton
        pending={isPending}
        label={submitLabel}
        pendingLabel="Salvando..."
        icon={Save}
      />
    </form>
  );
}
