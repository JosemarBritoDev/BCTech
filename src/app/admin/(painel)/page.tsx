import type { Metadata } from "next";
import {
  Activity,
  Building2,
  CircleAlert,
  CircleCheck,
  CircleDollarSign,
  Database,
  LifeBuoy,
  Ticket,
  Users,
  Wallet,
} from "lucide-react";

import {
  getAdminSnapshot,
  type AdminBillingStatus,
  type AdminTicketPriority,
  type AdminTicketStatus,
} from "@/lib/admin/queries";
import { StatusBadge, type StatusTone } from "@/components/status-badge";
import { cn, formatCurrency, formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Visão do negócio",
  description:
    "Receita, clientes e chamados do ecossistema BCTech em tempo real.",
  robots: { index: false, follow: false },
};

const billingStatusMeta: Record<
  AdminBillingStatus,
  { label: string; tone: StatusTone }
> = {
  ACTIVE: { label: "Ativo", tone: "accent" },
  OVERDUE: { label: "Inadimplente", tone: "red" },
  INACTIVE: { label: "Inativo", tone: "zinc" },
  CANCELLED: { label: "Cancelado", tone: "zinc" },
  NONE: { label: "Sem assinatura", tone: "zinc" },
};

const ticketStatusMeta: Record<
  AdminTicketStatus,
  { label: string; tone: StatusTone }
> = {
  OPEN: { label: "Aberto", tone: "amber" },
  IN_PROGRESS: { label: "Em andamento", tone: "brand" },
  RESOLVED: { label: "Resolvido", tone: "accent" },
};

const priorityMeta: Record<
  AdminTicketPriority,
  { label: string; tone: StatusTone }
> = {
  LOW: { label: "Baixa", tone: "zinc" },
  MEDIUM: { label: "Média", tone: "brand" },
  HIGH: { label: "Alta", tone: "red" },
};

function getInitials(name: string) {
  return name
    .split(" ")
    .slice(0, 2)
    .map((word) => word[0])
    .join("");
}

function AdminLoadError() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-start gap-4 rounded-2xl border border-red-500/30 bg-red-500/5 p-6 dark:border-red-400/30 dark:bg-red-400/5">
      <span className="grid size-11 place-items-center rounded-full bg-red-500/10 text-red-700 dark:bg-red-400/10 dark:text-red-300">
        <CircleAlert className="size-6" aria-hidden="true" />
      </span>
      <div>
        <h2 className="text-lg font-semibold text-zinc-100">
          Não foi possível carregar o painel
        </h2>
        <p className="mt-1 text-sm text-zinc-400">
          O banco de dados não respondeu. Verifique a variável{" "}
          <code className="rounded bg-zinc-900 px-1 py-0.5 text-xs text-zinc-300">
            DATABASE_URL
          </code>{" "}
          e a disponibilidade do PostgreSQL. Nenhum dado de demonstração é
          exibido.
        </p>
      </div>
    </div>
  );
}

export default async function AdminPage() {
  let snapshot;

  try {
    snapshot = await getAdminSnapshot();
  } catch (error) {
    console.error("[admin] Falha ao carregar o painel:", error);
    return <AdminLoadError />;
  }

  const { metrics, clients, tickets } = snapshot;

  const averageTicket =
    metrics.activeSubscriptions > 0
      ? metrics.mrrTotal / metrics.activeSubscriptions
      : 0;

  const metricCards = [
    {
      label: "MRR Total",
      value: formatCurrency(metrics.mrrTotal, {
        maximumFractionDigits: 0,
      }),
      change: `${metrics.activeSubscriptions} assinaturas ativas`,
      hint: "receita recorrente mensal",
      icon: CircleDollarSign,
      alert: false,
    },
    {
      label: "Clientes ativos",
      value: String(metrics.activeClients),
      change: `${metrics.totalClients} no total`,
      hint:
        metrics.overdueClients > 0
          ? `${metrics.overdueClients} inadimplentes`
          : "nenhuma inadimplência",
      icon: Users,
      alert: metrics.overdueClients > 0,
    },
    {
      label: "Assinaturas ativas",
      value: String(metrics.activeSubscriptions),
      change:
        metrics.activeSubscriptions > 0
          ? `ticket médio ${formatCurrency(averageTicket, {
              maximumFractionDigits: 0,
            })}`
          : "sem contratos ativos",
      hint: "contratos em operação",
      icon: Wallet,
      alert: false,
    },
    {
      label: "Chamados abertos",
      value: String(metrics.openTickets),
      change: `${metrics.highPriorityTickets} de alta prioridade`,
      hint: "suporte em andamento",
      icon: Ticket,
      alert: metrics.highPriorityTickets > 0,
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <section
        id="visao"
        className="flex scroll-mt-28 flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"
      >
        <div>
          <p className="text-sm text-brand">Centro de comando</p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-50 sm:text-3xl">
            Visão do negócio
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            Receita, clientes e saúde operacional do ecossistema em tempo real.
          </p>
        </div>
        <span className="inline-flex w-fit items-center gap-2 rounded-full border border-zinc-800 bg-surface px-3 py-1.5 text-xs text-zinc-400">
          <Database className="size-3.5 text-accent" aria-hidden="true" />
          Dados reais do PostgreSQL
        </span>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metricCards.map((metric) => {
          const Icon = metric.icon;

          return (
            <article
              key={metric.label}
              className="group rounded-2xl border border-zinc-800 bg-surface p-5 transition-colors hover:border-brand/40"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="grid size-10 place-items-center rounded-xl border border-zinc-800 bg-surface-elevated text-brand">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium",
                    metric.alert
                      ? "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-300"
                      : "border-accent/30 bg-accent/10 text-accent",
                  )}
                >
                  {metric.alert ? (
                    <CircleAlert className="size-3" aria-hidden="true" />
                  ) : (
                    <CircleCheck className="size-3" aria-hidden="true" />
                  )}
                  {metric.change}
                </span>
              </div>
              <p className="mt-4 text-xs font-medium uppercase tracking-[0.16em] text-zinc-500">
                {metric.label}
              </p>
              <p className="mt-1 text-2xl font-semibold tracking-tight text-zinc-50">
                {metric.value}
              </p>
              <p className="mt-1 text-xs text-zinc-500">{metric.hint}</p>
            </article>
          );
        })}
      </section>

      <section id="clientes" className="scroll-mt-28">
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-zinc-100">
              Clientes
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              Contratos ativos, planos e sistemas por cliente.
            </p>
          </div>
          <span className="inline-flex w-fit items-center gap-1.5 text-sm text-zinc-500">
            <Building2 className="size-4" aria-hidden="true" />
            {metrics.totalClients} clientes cadastrados
          </span>
        </div>

        <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <caption className="sr-only">
                Clientes e contratos do ecossistema BCTech
              </caption>
              <thead className="border-b border-zinc-800 bg-surface-elevated/60 text-xs uppercase tracking-[0.14em] text-zinc-500">
                <tr>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Cliente
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Sistemas
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Plano
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    MRR
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {clients.map((client) => {
                  const meta = billingStatusMeta[client.status];

                  return (
                    <tr
                      key={client.id}
                      className="transition-colors hover:bg-surface-elevated/40"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-zinc-800 bg-surface-elevated text-xs font-semibold text-brand">
                            {getInitials(client.name)}
                          </span>
                          <div>
                            <p className="font-medium text-zinc-100">
                              {client.name}
                            </p>
                            <p className="text-xs text-zinc-500">
                              {client.document}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-1.5">
                          {client.products.length > 0 ? (
                            client.products.map((product) => (
                              <span
                                key={product}
                                className="rounded-md border border-zinc-800 bg-background/60 px-2 py-0.5 text-[11px] text-zinc-300"
                              >
                                {product}
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-zinc-500">
                              Nenhum sistema
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-4 text-zinc-300">
                        {client.plan}
                      </td>
                      <td className="px-5 py-4 font-medium text-zinc-100">
                        {formatCurrency(client.mrr, {
                          maximumFractionDigits: 0,
                        })}
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge label={meta.label} tone={meta.tone} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {clients.length === 0 ? (
            <p className="px-5 py-6 text-sm text-zinc-500">
              Nenhum cliente cadastrado. Execute o seed do banco para começar.
            </p>
          ) : (
            <div className="flex flex-col gap-2 border-t border-zinc-800/70 px-5 py-4 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between">
              <span>
                Mostrando {clients.length} de {metrics.totalClients} clientes
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Wallet className="size-3.5 text-accent" aria-hidden="true" />
                Ticket médio:{" "}
                {formatCurrency(averageTicket, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </span>
            </div>
          )}
        </div>
      </section>

      <section id="chamados" className="scroll-mt-28">
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-zinc-100">
              Chamados recentes
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              Últimos atendimentos registrados na tabela de suporte.
            </p>
          </div>
          <span className="inline-flex w-fit items-center gap-1.5 text-sm text-zinc-500">
            <LifeBuoy className="size-4" aria-hidden="true" />
            {metrics.openTickets} abertos · {metrics.highPriorityTickets} de
            alta prioridade
          </span>
        </div>

        <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <caption className="sr-only">
                Chamados de suporte recentes
              </caption>
              <thead className="border-b border-zinc-800 bg-surface-elevated/60 text-xs uppercase tracking-[0.14em] text-zinc-500">
                <tr>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Protocolo
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Chamado
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Aberto em
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Prioridade
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {tickets.map((ticket) => (
                  <tr
                    key={ticket.id}
                    className="transition-colors hover:bg-surface-elevated/40"
                  >
                    <td className="px-5 py-4 font-mono text-xs text-zinc-400">
                      {ticket.protocol}
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-medium text-zinc-100">
                        {ticket.title}
                      </p>
                      <p className="mt-0.5 text-xs text-zinc-500">
                        {ticket.clientName} · {ticket.productName}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-xs text-zinc-400">
                      {formatDate(ticket.createdAt, {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge
                        label={priorityMeta[ticket.priority].label}
                        tone={priorityMeta[ticket.priority].tone}
                      />
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge
                        label={ticketStatusMeta[ticket.status].label}
                        tone={ticketStatusMeta[ticket.status].tone}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {tickets.length === 0 ? (
            <p className="px-5 py-6 text-sm text-zinc-500">
              Nenhum chamado registrado até agora.
            </p>
          ) : (
            <div className="flex items-center gap-2 border-t border-zinc-800/70 px-5 py-4 text-xs text-zinc-500">
              <Activity className="size-3.5 text-accent" aria-hidden="true" />
              Exibindo os {tickets.length} chamados mais recentes.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
