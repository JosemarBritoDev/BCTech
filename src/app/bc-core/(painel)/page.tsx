import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  CircleAlert,
  CircleDollarSign,
  Database,
  LifeBuoy,
  MessageCircle,
  Ticket,
  Users,
  UsersRound,
} from "lucide-react";

import { EmptyState } from "@/components/admin/empty-state";
import { PageHeader } from "@/components/admin/page-header";
import {
  LeadStatusBadge,
  TicketPriorityBadge,
  TicketStatusBadge,
} from "@/components/admin/status-badges";
import { StatusBadge } from "@/components/status-badge";
import {
  getAdminDashboard,
  type AdminDashboard,
} from "@/lib/admin/dashboard";
import {
  formatDateUtc,
  leadWhatsAppHref,
  startOfTodayUtc,
} from "@/lib/admin/helpers";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { logServerError } from "@/lib/security/log";
import { promoteTicketToRoadmapAction } from "./escritorio/actions";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dashboard administrativo",
  description:
    "Leads, clientes, assinaturas e chamados da BCTech em tempo real.",
  robots: { index: false, follow: false },
};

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
          O banco de dados não respondeu. Verifique a configuração de conexão
          com o banco e a disponibilidade do PostgreSQL. Nenhum dado de
          demonstração é exibido.
        </p>
      </div>
    </div>
  );
}

function renewalHint(date: Date) {
  const today = startOfTodayUtc();
  const days = Math.round(
    (Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) -
      today.getTime()) /
      86_400_000,
  );

  if (days === 0) {
    return "Vence hoje";
  }

  if (days === 1) {
    return "Vence amanhã";
  }

  if (days > 1) {
    return `Em ${days} dias`;
  }

  return `Vencido há ${Math.abs(days)} dia${Math.abs(days) === 1 ? "" : "s"}`;
}

function ticketCategoryLabel(category: string) {
  switch (category) {
    case "BUG":
      return "Erro / Bug";
    case "IMPROVEMENT":
      return "Melhoria";
    case "FEATURE":
      return "Nova Funcionalidade";
    default:
      return "Suporte";
  }
}

function ticketSystemLabel(sourceSystem: string | null, productName: string) {
  switch (sourceSystem) {
    case "atosoffice":
    case "atos-office":
      return "Atos Office";
    case "bchealth":
    case "britoscode-health":
      return "BritosCode Health";
    case "bcmodas":
      return "BCModas";
    case "matcom":
      return "MatCom";
    case "bctech":
      return "BCTech";
    default:
      return productName;
  }
}

export default async function AdminDashboardPage() {
  let dashboard: AdminDashboard;

  try {
    dashboard = await getAdminDashboard();
  } catch (error) {
    logServerError("[admin] Falha ao carregar o dashboard:", error);
    return <AdminLoadError />;
  }

  const { metrics, recentLeads, upcomingRenewals, openTicketsList } = dashboard;

  const metricCards = [
    {
      label: "Leads novos",
      value: String(metrics.newLeads),
      change: `${metrics.totalLeads} no funil`,
      hint: "aguardando primeiro contato",
      icon: UsersRound,
      alert: false,
    },
    {
      label: "Clientes ativos",
      value: String(metrics.activeClients),
      change: `${metrics.totalClients} cadastrados`,
      hint: "com contrato em operação",
      icon: Users,
      alert: false,
    },
    {
      label: "MRR contratado",
      value: formatCurrency(metrics.mrrTotal, {
        maximumFractionDigits: 0,
      }),
      change: `${metrics.activeSubscriptions} assinaturas ativas`,
      hint: "receita recorrente mensal",
      icon: CircleDollarSign,
      alert: false,
    },
    {
      label: "Tickets abertos",
      value: String(metrics.openTickets),
      change: `${metrics.highPriorityTickets} de alta prioridade`,
      hint: "abertos ou em andamento",
      icon: Ticket,
      alert: metrics.highPriorityTickets > 0,
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <PageHeader
        eyebrow="Centro de comando"
        title="Dashboard"
        description="Leads, clientes, receita recorrente e suporte em uma visão operacional conectada ao PostgreSQL."
        actions={
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-zinc-800 bg-surface px-3 py-1.5 text-xs text-zinc-400">
            <Database className="size-3.5 text-accent" aria-hidden="true" />
            Dados reais do PostgreSQL
          </span>
        }
      />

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
                  ) : null}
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

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="overflow-hidden rounded-2xl border border-zinc-800 bg-surface">
          <div className="flex items-center justify-between gap-3 border-b border-zinc-800/70 px-5 py-4">
            <div>
              <h3 className="text-sm font-semibold text-zinc-100">
                Leads recentes
              </h3>
              <p className="mt-0.5 text-xs text-zinc-500">
                Últimos contatos recebidos pelo site.
              </p>
            </div>
            <Link
              href="/bc-core/leads"
              className="inline-flex items-center gap-1 text-xs font-medium text-brand transition-colors hover:text-fuchsia-300"
            >
              Ver todos
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>

          {recentLeads.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={UsersRound}
                title="Nenhum lead recebido"
                description="Os contatos enviados pelo formulário da vitrine aparecerão aqui."
              />
            </div>
          ) : (
            <ul className="divide-y divide-zinc-800/70">
              {recentLeads.map((lead) => {
                const whatsapp = leadWhatsAppHref(lead.phone, lead.name);

                return (
                  <li
                    key={lead.id}
                    className="flex items-start justify-between gap-3 px-5 py-4 transition-colors hover:bg-surface-elevated/40"
                  >
                    <div className="min-w-0">
                      <Link
                        href={`/bc-core/leads/${lead.id}`}
                        className="truncate text-sm font-medium text-zinc-100 transition-colors hover:text-brand"
                      >
                        {lead.name}
                      </Link>
                      <p className="mt-0.5 truncate text-xs text-zinc-500">
                        {lead.company ?? "Pessoa física"} · {lead.email}
                      </p>
                      <p className="mt-1 text-[11px] text-zinc-500">
                        {lead.productName ?? "Sistema não informado"} ·{" "}
                        {formatDate(lead.createdAt, {
                          day: "2-digit",
                          month: "2-digit",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-2">
                      <LeadStatusBadge status={lead.status} />
                      {whatsapp ? (
                        <a
                          href={whatsapp}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Abrir WhatsApp de ${lead.name}`}
                          title="Abrir WhatsApp"
                          className="inline-flex items-center gap-1 text-[11px] text-accent transition-colors hover:text-accent/80"
                        >
                          <MessageCircle className="size-3.5" aria-hidden="true" />
                          WhatsApp
                        </a>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="overflow-hidden rounded-2xl border border-zinc-800 bg-surface">
          <div className="flex items-center justify-between gap-3 border-b border-zinc-800/70 px-5 py-4">
            <div>
              <h3 className="text-sm font-semibold text-zinc-100">
                Próximos vencimentos
              </h3>
              <p className="mt-0.5 text-xs text-zinc-500">
                Assinaturas com renovação nos próximos 15 dias.
              </p>
            </div>
            <Link
              href="/bc-core/assinaturas?filter=upcoming"
              className="inline-flex items-center gap-1 text-xs font-medium text-brand transition-colors hover:text-fuchsia-300"
            >
              Ver agenda
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>

          {upcomingRenewals.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={CalendarClock}
                title="Nenhum vencimento próximo"
                description="As assinaturas com vencimento nos próximos 15 dias aparecerão aqui."
              />
            </div>
          ) : (
            <ul className="divide-y divide-zinc-800/70">
              {upcomingRenewals.map((renewal) => (
                <li
                  key={renewal.id}
                  className="flex items-start justify-between gap-3 px-5 py-4 transition-colors hover:bg-surface-elevated/40"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/bc-core/assinaturas/${renewal.id}`}
                      className="truncate text-sm font-medium text-zinc-100 transition-colors hover:text-brand"
                    >
                      {renewal.clientName}
                    </Link>
                    <p className="mt-0.5 truncate text-xs text-zinc-500">
                      {renewal.productName} · {renewal.planName}
                    </p>
                    <p className="mt-1 text-[11px] text-zinc-500">
                      {formatDateUtc(renewal.currentPeriodEnd)} ·{" "}
                      {renewal.dueDay
                        ? `dia ${renewal.dueDay}`
                        : "dia não definido"}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <span className="text-sm font-semibold text-zinc-100">
                      {formatCurrency(renewal.amount, {
                        minimumFractionDigits: 2,
                      })}
                    </span>
                    <StatusBadge
                      label={renewalHint(renewal.currentPeriodEnd)}
                      tone={
                        renewalHint(renewal.currentPeriodEnd).startsWith(
                          "Vencido",
                        )
                          ? "red"
                          : "amber"
                      }
                      withDot={false}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="overflow-hidden rounded-2xl border border-zinc-800 bg-surface">
        <div className="flex items-center justify-between gap-3 border-b border-zinc-800/70 px-5 py-4">
          <div>
            <h3 className="text-sm font-semibold text-zinc-100">
              Chamados abertos
            </h3>
            <p className="mt-0.5 text-xs text-zinc-500">
              Fila de suporte com prioridade e cliente responsável.
            </p>
          </div>
          <Link
            href="/bc-core/tickets?status=OPEN"
            className="inline-flex items-center gap-1 text-xs font-medium text-brand transition-colors hover:text-fuchsia-300"
          >
            Ver suporte
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>

        {openTicketsList.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={LifeBuoy}
              title="Nenhum chamado aberto"
              description="Quando um cliente abrir um ticket, ele aparecerá nesta fila."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1080px] text-left text-sm">
              <caption className="sr-only">
                Chamados abertos de clientes BCTech
              </caption>
              <thead className="border-b border-zinc-800 bg-surface-elevated/60 text-xs uppercase tracking-[0.14em] text-zinc-500">
                <tr>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Chamado
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Sistema / solicitante
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Categoria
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
                  <th scope="col" className="px-5 py-3 font-medium">
                    Roadmap
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {openTicketsList.map((ticket) => (
                  <tr
                    key={ticket.id}
                    className="transition-colors hover:bg-surface-elevated/40"
                  >
                    <td className="px-5 py-4">
                      <Link
                        href={`/bc-core/tickets/${ticket.id}`}
                        className="font-medium text-zinc-100 transition-colors hover:text-brand"
                      >
                        {ticket.title}
                      </Link>
                      <p className="mt-0.5 text-xs text-zinc-500">
                        {ticket.externalTicketId
                          ? `ID externo: ${ticket.externalTicketId}`
                          : ticket.productName}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-sm text-zinc-300">
                      <p>{ticketSystemLabel(ticket.sourceSystem, ticket.productName)}</p>
                      <p className="mt-1 text-xs text-zinc-500">
                        {ticket.reporterName ?? ticket.clientName}
                        {ticket.reporterContact ? ` · ${ticket.reporterContact}` : ""}
                      </p>
                      {ticket.pageUrl ? (
                        <a href={ticket.pageUrl} target="_blank" rel="noreferrer" className="mt-1 block max-w-56 truncate text-xs text-brand hover:underline">
                          {ticket.pageUrl}
                        </a>
                      ) : null}
                    </td>
                    <td className="px-5 py-4">
                      <span className="rounded-full border border-brand/30 bg-brand/10 px-2.5 py-1 text-xs text-brand">
                        {ticketCategoryLabel(ticket.category)}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <TicketPriorityBadge priority={ticket.priority} />
                    </td>
                    <td className="px-5 py-4">
                      <TicketStatusBadge status={ticket.status} />
                    </td>
                    <td className="px-5 py-4 text-xs text-zinc-400">
                      {formatDate(ticket.createdAt, {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                      })}
                    </td>
                    <td className="px-5 py-4">
                      {ticket.promotedToRoadmap ? (
                        <span className="text-xs text-accent">Promovido</span>
                      ) : (
                        <form action={promoteTicketToRoadmapAction}>
                          <input type="hidden" name="id" value={ticket.id} />
                          <button className="rounded-lg border border-brand/30 px-2.5 py-1.5 text-xs text-brand hover:bg-brand/10">
                            Promover para Roadmap
                          </button>
                        </form>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
