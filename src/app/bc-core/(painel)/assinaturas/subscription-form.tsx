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
import type { SubscriptionDetail } from "@/lib/admin/subscriptions";
import {
  SUBSCRIPTION_STATUS_OPTIONS,
  subscriptionStatusMeta,
} from "@/lib/admin/labels";
import {
  toDateInputValue,
} from "@/lib/admin/helpers";
import type { SubscriptionActionState } from "./actions";

const initialState: SubscriptionActionState = { error: null };

type SubscriptionFormProps = {
  action: (
    state: SubscriptionActionState,
    formData: FormData,
  ) => Promise<SubscriptionActionState>;
  clients: ClientOption[];
  products: ProductOption[];
  subscription?: SubscriptionDetail;
  defaultClientId?: string;
  submitLabel: string;
};

export function SubscriptionForm({
  action,
  clients,
  products,
  subscription,
  defaultClientId,
  submitLabel,
}: SubscriptionFormProps) {
  const [state, formAction, isPending] = useActionState(action, initialState);

  return (
    <form action={formAction} className="space-y-5">
      {subscription ? (
        <input type="hidden" name="id" value={subscription.id} />
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <AdminField label="Cliente" htmlFor="subscription-client" required>
          <select
            id="subscription-client"
            name="clientId"
            required
            defaultValue={subscription?.clientId ?? defaultClientId ?? ""}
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

        <AdminField label="Sistema" htmlFor="subscription-product" required>
          <select
            id="subscription-product"
            name="productId"
            required
            defaultValue={subscription?.productId ?? ""}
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
        <AdminField label="Plano" htmlFor="subscription-plan" required>
          <input
            id="subscription-plan"
            name="planName"
            type="text"
            required
            minLength={2}
            maxLength={80}
            defaultValue={subscription?.planName ?? ""}
            disabled={isPending}
            placeholder="Ex.: Growth"
            className={adminFieldClass}
          />
        </AdminField>

        <AdminField label="Valor mensal (R$)" htmlFor="subscription-amount" required>
          <input
            id="subscription-amount"
            name="amount"
            type="number"
            required
            min={0}
            max={9_999_999.99}
            step="0.01"
            defaultValue={
              subscription ? subscription.amount.toFixed(2) : ""
            }
            disabled={isPending}
            placeholder="0,00"
            className={adminFieldClass}
          />
        </AdminField>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <AdminField label="Status" htmlFor="subscription-status" required>
          <select
            id="subscription-status"
            name="status"
            defaultValue={subscription?.status ?? "ACTIVE"}
            disabled={isPending}
            className={adminFieldClass}
          >
            {SUBSCRIPTION_STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {subscriptionStatusMeta[status].label}
              </option>
            ))}
          </select>
        </AdminField>

        <AdminField
          label="Próximo vencimento"
          htmlFor="subscription-period-end"
          hint="Data do próximo ciclo."
        >
          <input
            id="subscription-period-end"
            name="currentPeriodEnd"
            type="date"
            defaultValue={toDateInputValue(subscription?.currentPeriodEnd)}
            disabled={isPending}
            className={adminFieldClass}
          />
        </AdminField>

        <AdminField
          label="Dia de vencimento"
          htmlFor="subscription-due-day"
          hint="Dia fixo mensal (1 a 31)."
        >
          <input
            id="subscription-due-day"
            name="dueDay"
            type="number"
            min={1}
            max={31}
            defaultValue={subscription?.dueDay ?? ""}
            disabled={isPending}
            placeholder="Ex.: 10"
            className={adminFieldClass}
          />
        </AdminField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <AdminField
          label="ID do cliente no Asaas"
          htmlFor="subscription-asaas-customer"
        >
          <input
            id="subscription-asaas-customer"
            name="asaasCustomerId"
            type="text"
            maxLength={120}
            defaultValue={subscription?.asaasCustomerId ?? ""}
            disabled={isPending}
            placeholder="cus_..."
            className={adminFieldClass}
          />
        </AdminField>

        <AdminField
          label="ID da assinatura no Asaas"
          htmlFor="subscription-asaas-subscription"
        >
          <input
            id="subscription-asaas-subscription"
            name="asaasSubscriptionId"
            type="text"
            maxLength={120}
            defaultValue={subscription?.asaasSubscriptionId ?? ""}
            disabled={isPending}
            placeholder="sub_..."
            className={adminFieldClass}
          />
        </AdminField>
      </div>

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
