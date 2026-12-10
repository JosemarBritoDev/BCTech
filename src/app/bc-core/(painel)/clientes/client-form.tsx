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
  client?: Pick<ClientDetail, "id" | "name" | "email" | "phone" | "document">;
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

      <div className="grid gap-4 sm:grid-cols-2">
        <AdminField
          label="E-mail"
          htmlFor="client-email"
          hint="Usado para localizar o cliente na sincronização com o Atos Office."
        >
          <input
            id="client-email"
            name="email"
            type="email"
            maxLength={254}
            defaultValue={client?.email ?? ""}
            disabled={isPending}
            placeholder="contato@empresa.com.br"
            className={adminFieldClass}
          />
        </AdminField>

        <AdminField label="Telefone" htmlFor="client-phone">
          <input
            id="client-phone"
            name="phone"
            type="tel"
            maxLength={40}
            defaultValue={client?.phone ?? ""}
            disabled={isPending}
            placeholder="(11) 99999-9999"
            className={adminFieldClass}
          />
        </AdminField>
      </div>

      <AdminField
        label="CPF / CNPJ"
        htmlFor="client-document"
        hint="Opcional. Documento único usado para identificar o cliente. Informe o documento ou o e-mail."
      >
        <input
          id="client-document"
          name="document"
          type="text"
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
