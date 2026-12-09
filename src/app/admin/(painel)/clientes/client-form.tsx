"use client";

import { useActionState } from "react";
import { Save } from "lucide-react";

import {
  AdminField,
  AdminFormError,
  AdminSubmitButton,
  adminFieldClass,
} from "@/components/admin/form";
import type { ClientDetail } from "@/lib/admin/clients";
import type { ClientActionState } from "./actions";

const initialState: ClientActionState = { error: null };

type ClientFormProps = {
  action: (
    state: ClientActionState,
    formData: FormData,
  ) => Promise<ClientActionState>;
  client?: Pick<ClientDetail, "id" | "name" | "document">;
  submitLabel: string;
};

export function ClientForm({ action, client, submitLabel }: ClientFormProps) {
  const [state, formAction, isPending] = useActionState(action, initialState);

  return (
    <form action={formAction} className="space-y-5">
      {client ? <input type="hidden" name="id" value={client.id} /> : null}

      <AdminField label="Nome / razão social" htmlFor="client-name" required>
        <input
          id="client-name"
          name="name"
          type="text"
          required
          minLength={2}
          maxLength={120}
          defaultValue={client?.name ?? ""}
          disabled={isPending}
          placeholder="Ex.: Clínica Vida Plena"
          className={adminFieldClass}
        />
      </AdminField>

      <AdminField
        label="CPF / CNPJ"
        htmlFor="client-document"
        required
        hint="Documento único usado para identificar o cliente."
      >
        <input
          id="client-document"
          name="document"
          type="text"
          required
          minLength={3}
          maxLength={32}
          defaultValue={client?.document ?? ""}
          disabled={isPending}
          placeholder="00.000.000/0000-00"
          className={adminFieldClass}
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
