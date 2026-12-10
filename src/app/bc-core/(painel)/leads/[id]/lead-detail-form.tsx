"use client";

import { useActionState } from "react";
import { MessageCircle, Save } from "lucide-react";

import {
  AdminField,
  AdminFormError,
  AdminSubmitButton,
  adminFieldClass,
} from "@/components/admin/form";
import type { LeadStatus } from "@/generated/prisma/enums";
import { LEAD_STATUS_OPTIONS } from "@/lib/admin/labels";
import { leadStatusMeta } from "@/lib/admin/labels";
import { updateLeadAction, type LeadActionState } from "../actions";

const initialState: LeadActionState = { error: null };

type LeadDetailFormProps = {
  leadId: string;
  defaultStatus: LeadStatus;
  defaultNotes: string | null;
  whatsappHref: string | null;
};

export function LeadDetailForm({
  leadId,
  defaultStatus,
  defaultNotes,
  whatsappHref,
}: LeadDetailFormProps) {
  const [state, formAction, isPending] = useActionState(
    updateLeadAction,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="id" value={leadId} />

      <AdminField label="Status do funil" htmlFor="lead-status" required>
        <select
          id="lead-status"
          name="status"
          defaultValue={defaultStatus}
          disabled={isPending}
          className={adminFieldClass}
        >
          {LEAD_STATUS_OPTIONS.map((status) => (
            <option key={status} value={status}>
              {leadStatusMeta[status].label}
            </option>
          ))}
        </select>
      </AdminField>

      <AdminField
        label="Observações internas"
        htmlFor="lead-notes"
        hint="Visível apenas para administradores. Não é enviado ao lead."
      >
        <textarea
          id="lead-notes"
          name="internalNotes"
          rows={6}
          maxLength={4000}
          defaultValue={defaultNotes ?? ""}
          disabled={isPending}
          placeholder="Registre o histórico do atendimento, próximos passos, objeções etc."
          className={`${adminFieldClass} resize-y`}
        />
      </AdminField>

      <AdminFormError message={state.error} />

      <div className="flex flex-wrap items-center gap-2">
        <AdminSubmitButton
          pending={isPending}
          label="Salvar alterações"
          pendingLabel="Salvando..."
          icon={Save}
        />
        {whatsappHref ? (
          <a
            href={whatsappHref}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-xl border border-accent/30 bg-accent/10 px-4 py-2.5 text-sm font-medium text-accent transition-colors hover:border-accent/50"
          >
            <MessageCircle className="size-4" aria-hidden="true" />
            Abrir WhatsApp do lead
          </a>
        ) : null}
      </div>
    </form>
  );
}
