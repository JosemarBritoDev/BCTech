import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  CreditCard,
  LifeBuoy,
  Pencil,
  Plus,
  Ticket,
  Wallet,
} from "lucide-react";

import { AdminFlash } from "@/components/admin/admin-flash";
import { ConfirmDialogButton } from "@/components/admin/confirm-dialog-button";
import { EmptyState } from "@/components/admin/empty-state";
import { PageHeader } from "@/components/admin/page-header";
import {
  SubscriptionStatusBadge,
  TicketPriorityBadge,
  TicketStatusBadge,
} from "@/components/admin/status-badges";
import { StatusBadge } from "@/components/status-badge";
import {
  clientBillingStatusMeta,
  type BillingStatus,
} from "@/lib/admin/labels";
import {
  readStringParam,
  toProtocol,
} from "@/lib/admin/helpers";
import { getClientById } from "@/lib/admin/clients";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { setClientArchivedAction } from "../actions";

export const dynamic = "force-dynamic";

type ClientDetailPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({
  params,
}: Pick<ClientDetailPageProps, "params">): Promise<Metadata> {
  const { id } = await params;
  const client = await getClientById(id);

  return {
    title: client ? `Cliente · ${client.name}` : "Cliente não encontrado",
    robots: { index: false, follow: false },
  };
}

function deriveBillingStatus(
  subscriptions: {
    status: "TRIAL" | "ACTIVE" | "INACTIVE" | "PAST_DUE" | "CANCELED";
  }[],
): BillingStatus {
  if (
    subscriptions.some((subscription) => subscription.status === "PAST_DUE")
  ) {
    return "PAST_DUE";
  }

  if (subscriptions.some((subscription) => subscription.status === "ACTIVE")) {
    return "ACTIVE";
  }

  if (subscriptions.some((subscription) => subscription.status === "TRIAL")) {
    return "TRIAL";
  }

  if (subscriptions.some((subscription) => subscription.status === "CANCELED")) {
    return "CANCELED";
  }

  return subscriptions.length > 0 ? "INACTIVE" : "NONE";
}

export default async function AdminClientDetailPage({
  params,
  searchParams,
}: ClientDetailPageProps) {
  const { id } = await params;
  const query = await searchParams;
  const client = await getClientById(id);

  if (!client) {
    notFound();
  }

  const ok = readStringParam(query.ok);
  const erro = readStringParam(query.erro);
  const activeSubscriptions = client.subscriptions.filter(
    (subscription) => subscription.status === "ACTIVE",
  );
  const mrr = activeSubscriptions.reduce(
    (total, subscription) => total + subscription.amount,
    0,
  );
  const billing = clientBillingStatusMeta[
    deriveBillingStatus(client.subscriptions)
  ];
  const openTickets = client.tickets.filter(
    (ticket) => ticket.status !== "RESOLVED",
  ).length;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        eyebrow="Ficha do cliente"
        title={client.name}
        description={`${client.document ?? "Sem CPF/CNPJ"} · ${
          client.email ?? "Sem e-mail"
        }${client.phone ? ` · ${client.phone}` : ""} · cadastrado em ${formatDate(
          client.createdAt,
          { day: "2-digit", month: "2-digit", year: "numeric" },
        )}`}
        actions={
          <>
            <Link
              href="/bc-core/clientes"
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 px-3 py-2 text-sm text-zinc-300 transition-colors hover:border-zinc-700 hover:text-zinc-100"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Voltar
            </Link>
            <Link
              href={`/bc-core/clientes/${client.id}/editar`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-brand/30 bg-brand/10 px-3 py-2 text-sm font-medium text-brand transition-colors hover:border-brand/50"
            >
              <Pencil className="size-4" aria-hidden="true" />
              Editar
            </Link>
            <form id={`form-arquivar-cliente-${client.id}`} action={setClientArchivedAction}>
              <input type="hidden" name="id" value={client.id} />
              <input
                type="hidden"
                name="nextArchived"
                value={String(!client.archived)}
              />
            </form>
            <ConfirmDialogButton
              formId={`form-arquivar-cliente-${client.id}`}
              title={client.archived ? "Restaurar cliente" : "Arquivar cliente"}
              message={
                client.archived
                  ? `Tem certeza que deseja restaurar o cliente ${client.name}?`
                  : `Tem certeza que deseja arquivar o cliente ${client.name}? As assinaturas e tickets continuam preservados.`
              }
              confirmLabel={client.archived ? "Restaurar" : "Arquivar"}
              triggerClassName="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 px-3 py-2 text-sm text-zinc-300 transition-colors hover:border-amber-500/40 hover:text-amber-700 dark:hover:text-amber-300"
              triggerLabel={
                <>
                  {client.archived ? (
                    <ArchiveRestore className="size-4" aria-hidden="true" />
                  ) : (
                    <Archive className="size-4" aria-hidden="true" />
                  )}
                  {client.archived ? "Restaurar" : "Arquivar"}
                </>
              }
            />
          </>
        }
      />

      <AdminFlash ok={ok} erro={erro} />

      {client.archived ? (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-700 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-300">
          Este cliente está arquivado. Os vínculos de assinaturas e chamados
          permanecem preservados, mas ele não aparece na visão padrão da
          carteira.
        </div>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <article className="rounded-2xl border border-zinc-800 bg-surface p-5">
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-zinc-500">
            Status
          </p>
          <div className="mt-3">
            <StatusBadge label={billing.label} tone={billing.tone} />
          </div>
        </article>
        <article className="rounded-2xl border border-zinc-800 bg-surface p-5">
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-zinc-500">
            MRR
          </p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-zinc-50">
            {formatCurrency(mrr, { maximumFractionDigits: 0 })}
          </p>
        </article>
        <article className="rounded-2xl border border-zinc-800 bg-surface p-5">
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-zinc-500">
            Assinaturas
          </p>
          <p className="mt-2 flex items-baseline gap-2 text-2xl font-semibold tracking-tight text-zinc-50">
            {client.subscriptions.length}
            <span className="text-xs font-normal text-zinc-500">
              {activeSubscriptions.length} ativa
              {activeSubscriptions.length === 1 ? "" : "s"}
            </span>
          </p>
        </article>
        <article className="rounded-2xl border border-zinc-800 bg-surface p-5">
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-zinc-500">
            Chamados abertos
          </p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-zinc-50">
            {openTickets}
          </p>
        </article>
      </section>

      <section className="overflow-hidden rounded-2xl border border-zinc-800 bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/70 px-5 py-4">
          <div>
            <h3 className="text-sm font-semibold text-zinc-100">
              Assinaturas vinculadas
            </h3>
            <p className="mt-0.5 text-xs text-zinc-500">
              Contratos e ciclos de cobrança deste cliente.
            </p>
          </div>
          <Link
            href={`/bc-core/assinaturas/nova?clientId=${client.id}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-brand/30 bg-brand/10 px-3 py-1.5 text-xs font-medium text-brand transition-colors hover:border-brand/50"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            Nova assinatura
          </Link>
        </div>

        {client.subscriptions.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={CreditCard}
              title="Nenhuma assinatura"
              description="Este cliente ainda não possui contrato vinculado a um sistema."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <caption className="sr-only">
                Assinaturas do cliente {client.name}
              </caption>
              <thead className="border-b border-zinc-800 bg-surface-elevated/60 text-xs uppercase tracking-[0.14em] text-zinc-500">
                <tr>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Sistema / plano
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
                  <th scope="col" className="px-5 py-3 text-right font-medium">
                    Ação
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {client.subscriptions.map((subscription) => (
                  <tr
                    key={subscription.id}
                    className="transition-colors hover:bg-surface-elevated/40"
                  >
                    <td className="px-5 py-4">
                      <p className="font-medium text-zinc-100">
                        {subscription.productName}
                      </p>
                      <p className="mt-0.5 text-xs text-zinc-500">
                        {subscription.planName}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-zinc-300">
                      {formatCurrency(subscription.amount, {
                        minimumFractionDigits: 2,
                      })}
                    </td>
                    <td className="px-5 py-4">
                      <SubscriptionStatusBadge
                        status={subscription.status}
                      />
                    </td>
                    <td className="px-5 py-4 text-xs text-zinc-400">
                      {subscription.currentPeriodEnd
                        ? formatDate(subscription.currentPeriodEnd)
                        : "Sem data"}
                      {subscription.dueDay
                        ? ` · dia ${subscription.dueDay}`
                        : ""}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Link
                        href={`/bc-core/assinaturas/${subscription.id}`}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-brand transition-colors hover:text-fuchsia-300"
                      >
                        <Pencil className="size-3.5" aria-hidden="true" />
                        Editar
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="overflow-hidden rounded-2xl border border-zinc-800 bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/70 px-5 py-4">
          <div>
            <h3 className="text-sm font-semibold text-zinc-100">
              Chamados vinculados
            </h3>
            <p className="mt-0.5 text-xs text-zinc-500">
              Histórico de suporte deste cliente.
            </p>
          </div>
          <Link
            href={`/bc-core/tickets/novo?clientId=${client.id}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-brand/30 bg-brand/10 px-3 py-1.5 text-xs font-medium text-brand transition-colors hover:border-brand/50"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            Novo chamado
          </Link>
        </div>

        {client.tickets.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={LifeBuoy}
              title="Nenhum chamado"
              description="Este cliente ainda não abriu chamados de suporte."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <caption className="sr-only">
                Chamados do cliente {client.name}
              </caption>
              <thead className="border-b border-zinc-800 bg-surface-elevated/60 text-xs uppercase tracking-[0.14em] text-zinc-500">
                <tr>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Protocolo / chamado
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Prioridade
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Status
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Aberto em
                  </th>
                  <th scope="col" className="px-5 py-3 text-right font-medium">
                    Ação
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {client.tickets.map((ticket) => (
                  <tr
                    key={ticket.id}
                    className={cn(
                      "transition-colors hover:bg-surface-elevated/40",
                      ticket.status === "RESOLVED" && "opacity-70",
                    )}
                  >
                    <td className="px-5 py-4">
                      <p className="font-medium text-zinc-100">
                        {ticket.title}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-zinc-500">
                        {toProtocol(ticket.id)} · {ticket.productName}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <TicketPriorityBadge priority={ticket.priority} />
                    </td>
                    <td className="px-5 py-4">
                      <TicketStatusBadge status={ticket.status} />
                    </td>
                    <td className="px-5 py-4 text-xs text-zinc-400">
                      {formatDate(ticket.createdAt)}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Link
                        href={`/bc-core/tickets/${ticket.id}`}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-brand transition-colors hover:text-fuchsia-300"
                      >
                        <Ticket className="size-3.5" aria-hidden="true" />
                        Editar
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="flex items-center gap-2 text-xs text-zinc-500">
        <Wallet className="size-3.5 text-accent" aria-hidden="true" />
        Receita recorrente calculada apenas com assinaturas ativas.
      </div>
    </div>
  );
}
