import type { Metadata } from "next";
import Link from "next/link";
import { CreditCard, Pencil, Plus, Save } from "lucide-react";

import { AdminFlash } from "@/components/admin/admin-flash";
import { AdminDataError } from "@/components/admin/data-error";
import { EmptyState } from "@/components/admin/empty-state";
import { PageHeader } from "@/components/admin/page-header";
import { Pagination } from "@/components/admin/pagination";
import { SubscriptionStatusBadge } from "@/components/admin/status-badges";
import { adminFieldClass } from "@/components/admin/form";
import {
  formatDateUtc,
  readPageParam,
  readStringParam,
} from "@/lib/admin/helpers";
import {
  SUBSCRIPTION_FILTERS,
  getSubscriptionCounts,
  getSubscriptionsPage,
  type SubscriptionCounts,
  type SubscriptionFilter,
  type SubscriptionsPage,
} from "@/lib/admin/subscriptions";
import {
  SUBSCRIPTION_STATUS_OPTIONS,
  subscriptionStatusMeta,
} from "@/lib/admin/labels";
import { cn, formatCurrency } from "@/lib/utils";
import { quickUpdateSubscriptionAction } from "./actions";
import { logServerError } from "@/lib/security/log";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Assinaturas",
  description: "Contratos e vencimentos dos clientes BCTech.",
  robots: { index: false, follow: false },
};

type SubscriptionsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const filterLabels: Record<SubscriptionFilter, string> = {
  all: "Todas",
  overdue: "Vencidas",
  upcoming: "Próximas (15 dias)",
  active: "Ativas",
};

function parseFilter(value: string | undefined): SubscriptionFilter {
  return (
    SUBSCRIPTION_FILTERS.find((filter) => filter === value) ?? "all"
  );
}

export default async function AdminSubscriptionsPage({
  searchParams,
}: SubscriptionsPageProps) {
  const params = await searchParams;
  const filter = parseFilter(readStringParam(params.filter));
  const page = readPageParam(params.page);
  const ok = readStringParam(params.ok);
  const erro = readStringParam(params.erro);

  let data: SubscriptionsPage;
  let counts: SubscriptionCounts;

  try {
    [data, counts] = await Promise.all([
      getSubscriptionsPage(filter, page),
      getSubscriptionCounts(),
    ]);
  } catch (error) {
    logServerError("[admin] Falha ao listar assinaturas:", error);
    return <AdminDataError />;
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        eyebrow="Financeiro"
        title="Assinaturas"
        description="Contratos recorrentes, vencimentos e situação de cobrança de cada cliente."
        actions={
          <Link
            href="/bc-core/assinaturas/nova"
            className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand/90"
          >
            <Plus className="size-4" aria-hidden="true" />
            Nova assinatura
          </Link>
        }
      />

      <AdminFlash ok={ok} erro={erro} />

      <div className="flex flex-wrap items-center gap-2">
        {SUBSCRIPTION_FILTERS.map((option) => {
          const active = option === filter;

          return (
            <Link
              key={option}
              href={`/bc-core/assinaturas?filter=${option}`}
              aria-current={active ? "page" : undefined}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                active
                  ? "border-brand/40 bg-brand/10 text-brand"
                  : "border-zinc-800 bg-surface text-zinc-400 hover:border-zinc-700 hover:text-zinc-100",
              )}
            >
              {filterLabels[option]}
              <span className="ml-1.5 text-[10px] text-zinc-500">
                {counts[option]}
              </span>
            </Link>
          );
        })}
      </div>

      {data.items.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="Nenhuma assinatura nesta visão"
          description={
            filter === "overdue"
              ? "Não há contratos vencidos. Boa notícia para o financeiro."
              : filter === "upcoming"
                ? "Nenhum vencimento nos próximos 15 dias."
                : "Crie a primeira assinatura para começar a acompanhar a receita recorrente."
          }
          action={
            <Link
              href="/bc-core/assinaturas/nova"
              className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand/90"
            >
              <Plus className="size-4" aria-hidden="true" />
              Criar assinatura
            </Link>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1180px] text-left text-sm">
              <caption className="sr-only">
                Assinaturas dos clientes BCTech
              </caption>
              <thead className="border-b border-zinc-800 bg-surface-elevated/60 text-xs uppercase tracking-[0.14em] text-zinc-500">
                <tr>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Cliente / sistema
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Plano
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Valor
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Status
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Vencimento
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Atualização rápida
                  </th>
                  <th scope="col" className="px-5 py-3 text-right font-medium">
                    Editar
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {data.items.map((subscription) => (
                  <tr
                    key={subscription.id}
                    className="transition-colors hover:bg-surface-elevated/40"
                  >
                    <td className="px-5 py-4">
                      <Link
                        href={`/bc-core/clientes/${subscription.clientId}`}
                        className="font-medium text-zinc-100 transition-colors hover:text-brand"
                      >
                        {subscription.clientName}
                      </Link>
                      <p className="mt-0.5 text-xs text-zinc-500">
                        {subscription.productName}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-zinc-300">
                      {subscription.planName}
                    </td>
                    <td className="px-5 py-4 font-medium text-zinc-100">
                      {formatCurrency(subscription.amount, {
                        minimumFractionDigits: 2,
                      })}
                    </td>
                    <td className="px-5 py-4">
                      <SubscriptionStatusBadge status={subscription.status} />
                    </td>
                    <td className="px-5 py-4 text-xs text-zinc-400">
                      {subscription.currentPeriodEnd
                        ? formatDateUtc(subscription.currentPeriodEnd)
                        : "Sem data"}
                      {subscription.dueDay ? (
                        <p className="mt-0.5 text-[11px] text-zinc-500">
                          todo dia {subscription.dueDay}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-5 py-4">
                      <form
                        action={quickUpdateSubscriptionAction}
                        className="flex items-end gap-1.5"
                      >
                        <input
                          type="hidden"
                          name="id"
                          value={subscription.id}
                        />
                        <div className="space-y-1">
                          <label
                            htmlFor={`subscription-status-${subscription.id}`}
                            className="sr-only"
                          >
                            Status de {subscription.clientName}
                          </label>
                          <select
                            id={`subscription-status-${subscription.id}`}
                            name="status"
                            defaultValue={subscription.status}
                            className={`${adminFieldClass} min-w-32 px-2 py-1.5 text-xs`}
                          >
                            {SUBSCRIPTION_STATUS_OPTIONS.map((status) => (
                              <option key={status} value={status}>
                                {subscriptionStatusMeta[status].label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="space-y-1">
                          <label
                            htmlFor={`subscription-day-${subscription.id}`}
                            className="sr-only"
                          >
                            Dia de vencimento
                          </label>
                          <input
                            id={`subscription-day-${subscription.id}`}
                            name="dueDay"
                            type="number"
                            min={1}
                            max={31}
                            defaultValue={subscription.dueDay ?? ""}
                            placeholder="Dia"
                            aria-label={`Dia de vencimento de ${subscription.clientName}`}
                            className={`${adminFieldClass} w-20 px-2 py-1.5 text-xs`}
                          />
                        </div>
                        <button
                          type="submit"
                          aria-label={`Salvar status e dia de vencimento de ${subscription.clientName}`}
                          title="Salvar status e dia"
                          className="grid size-8 place-items-center rounded-lg border border-accent/30 bg-accent/10 text-accent transition-colors hover:border-accent/50"
                        >
                          <Save className="size-3.5" aria-hidden="true" />
                        </button>
                      </form>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Link
                        href={`/bc-core/assinaturas/${subscription.id}`}
                        aria-label={`Editar assinatura de ${subscription.clientName}`}
                        title="Editar assinatura"
                        className="inline-grid size-8 place-items-center rounded-lg border border-zinc-800 text-zinc-400 transition-colors hover:border-brand/40 hover:text-brand"
                      >
                        <Pencil className="size-4" aria-hidden="true" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            basePath="/bc-core/assinaturas"
            page={data.page}
            totalPages={data.totalPages}
            total={data.total}
            pageSize={data.pageSize}
            params={{ filter }}
          />
        </div>
      )}
    </div>
  );
}
