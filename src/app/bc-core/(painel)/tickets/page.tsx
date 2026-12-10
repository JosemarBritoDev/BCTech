import type { Metadata } from "next";
import Link from "next/link";
import {
  CheckCircle2,
  Filter,
  LifeBuoy,
  Pencil,
  Plus,
  X,
} from "lucide-react";

import { AdminFlash } from "@/components/admin/admin-flash";
import { AdminDataError } from "@/components/admin/data-error";
import { EmptyState } from "@/components/admin/empty-state";
import { PageHeader } from "@/components/admin/page-header";
import { Pagination } from "@/components/admin/pagination";
import {
  TicketPriorityBadge,
  TicketStatusBadge,
} from "@/components/admin/status-badges";
import {
  adminFieldClass,
  adminLabelClass,
} from "@/components/admin/form";
import {
  readPageParam,
  readStringParam,
  toProtocol,
} from "@/lib/admin/helpers";
import {
  TICKET_PRIORITY_OPTIONS,
  TICKET_STATUS_OPTIONS,
  ticketPriorityMeta,
  ticketStatusMeta,
} from "@/lib/admin/labels";
import {
  getTicketsPage,
  type TicketsPage,
} from "@/lib/admin/tickets";
import type {
  TicketPriority,
  TicketStatus,
} from "@/generated/prisma/enums";
import { formatDate } from "@/lib/utils";
import { resolveTicketAction } from "./actions";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tickets",
  description: "Suporte aos clientes BCTech.",
  robots: { index: false, follow: false },
};

type TicketsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function parseStatus(value: string | undefined): TicketStatus | null {
  return TICKET_STATUS_OPTIONS.find((status) => status === value) ?? null;
}

function parsePriority(value: string | undefined): TicketPriority | null {
  return (
    TICKET_PRIORITY_OPTIONS.find((priority) => priority === value) ?? null
  );
}

export default async function AdminTicketsPage({
  searchParams,
}: TicketsPageProps) {
  const params = await searchParams;
  const status = parseStatus(readStringParam(params.status));
  const priority = parsePriority(readStringParam(params.priority));
  const page = readPageParam(params.page);
  const ok = readStringParam(params.ok);
  const erro = readStringParam(params.erro);

  let data: TicketsPage;

  try {
    data = await getTicketsPage(status, priority, page);
  } catch (error) {
    console.error("[admin] Falha ao listar tickets:", error);
    return <AdminDataError />;
  }

  const hasFilters = Boolean(status || priority);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        eyebrow="Suporte"
        title="Tickets"
        description="Chamados de clientes, prioridade de atendimento e resolução."
        actions={
          <Link
            href="/bc-core/tickets/novo"
            className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand/90"
          >
            <Plus className="size-4" aria-hidden="true" />
            Novo chamado
          </Link>
        }
      />

      <AdminFlash ok={ok} erro={erro} />

      <div className="rounded-2xl border border-zinc-800 bg-surface p-4">
        <form method="get" className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="w-full space-y-1.5 sm:max-w-[220px]">
            <label htmlFor="ticket-filter-status" className={adminLabelClass}>
              Status
            </label>
            <select
              id="ticket-filter-status"
              name="status"
              defaultValue={status ?? ""}
              className={adminFieldClass}
            >
              <option value="">Todos</option>
              {TICKET_STATUS_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {ticketStatusMeta[option].label}
                </option>
              ))}
            </select>
          </div>

          <div className="w-full space-y-1.5 sm:max-w-[220px]">
            <label htmlFor="ticket-filter-priority" className={adminLabelClass}>
              Prioridade
            </label>
            <select
              id="ticket-filter-priority"
              name="priority"
              defaultValue={priority ?? ""}
              className={adminFieldClass}
            >
              <option value="">Todas</option>
              {TICKET_PRIORITY_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {ticketPriorityMeta[option].label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand/90"
            >
              <Filter className="size-4" aria-hidden="true" />
              Filtrar
            </button>
            {hasFilters ? (
              <Link
                href="/bc-core/tickets"
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 px-3 py-2.5 text-sm text-zinc-400 transition-colors hover:text-zinc-100"
              >
                <X className="size-4" aria-hidden="true" />
                Limpar
              </Link>
            ) : null}
          </div>

          <span className="text-xs text-zinc-500 sm:ml-auto sm:pb-2.5">
            {data.total} chamado{data.total === 1 ? "" : "s"}
          </span>
        </form>
      </div>

      {data.items.length === 0 ? (
        <EmptyState
          icon={LifeBuoy}
          title="Nenhum chamado encontrado"
          description={
            hasFilters
              ? "Não há chamados com os filtros selecionados. Ajuste os critérios para ver outros tickets."
              : "Os chamados de suporte aparecerão aqui assim que forem registrados."
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1040px] text-left text-sm">
              <caption className="sr-only">
                Chamados de suporte dos clientes BCTech
              </caption>
              <thead className="border-b border-zinc-800 bg-surface-elevated/60 text-xs uppercase tracking-[0.14em] text-zinc-500">
                <tr>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Protocolo / chamado
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Cliente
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
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {data.items.map((ticket) => (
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
                      <p className="mt-0.5 font-mono text-[11px] text-zinc-500">
                        {toProtocol(ticket.id)}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <Link
                        href={`/bc-core/clientes/${ticket.clientId}`}
                        className="text-sm text-zinc-300 transition-colors hover:text-brand"
                      >
                        {ticket.clientName}
                      </Link>
                      <p className="mt-0.5 text-xs text-zinc-500">
                        {ticket.productName}
                      </p>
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
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={`/bc-core/tickets/${ticket.id}`}
                          aria-label={`Editar chamado ${ticket.title}`}
                          title="Editar chamado"
                          className="grid size-8 place-items-center rounded-lg border border-zinc-800 text-zinc-400 transition-colors hover:border-brand/40 hover:text-brand"
                        >
                          <Pencil className="size-4" aria-hidden="true" />
                        </Link>

                        {ticket.status !== "RESOLVED" ? (
                          <form action={resolveTicketAction}>
                            <input
                              type="hidden"
                              name="id"
                              value={ticket.id}
                            />
                            <button
                              type="submit"
                              aria-label={`Marcar ${ticket.title} como resolvido`}
                              title="Marcar como resolvido"
                              className="grid size-8 place-items-center rounded-lg border border-accent/30 bg-accent/10 text-accent transition-colors hover:border-accent/50"
                            >
                              <CheckCircle2
                                className="size-4"
                                aria-hidden="true"
                              />
                            </button>
                          </form>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            basePath="/bc-core/tickets"
            page={data.page}
            totalPages={data.totalPages}
            total={data.total}
            pageSize={data.pageSize}
            params={{
              status: status ?? undefined,
              priority: priority ?? undefined,
            }}
          />
        </div>
      )}
    </div>
  );
}
