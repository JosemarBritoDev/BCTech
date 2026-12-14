import type { Metadata } from "next";
import Link from "next/link";
import {
  Archive,
  ArchiveRestore,
  Building2,
  Eye,
  Pencil,
  Plus,
} from "lucide-react";

import { AdminFlash } from "@/components/admin/admin-flash";
import { ConfirmDialogButton } from "@/components/admin/confirm-dialog-button";
import { AdminDataError } from "@/components/admin/data-error";
import { EmptyState } from "@/components/admin/empty-state";
import { PageHeader } from "@/components/admin/page-header";
import { Pagination } from "@/components/admin/pagination";
import { StatusBadge } from "@/components/status-badge";
import { clientBillingStatusMeta } from "@/lib/admin/labels";
import { readPageParam, readStringParam } from "@/lib/admin/helpers";
import {
  getClientsPage,
  type ClientFilter,
  type ClientsPage,
} from "@/lib/admin/clients";
import { cn, formatCurrency } from "@/lib/utils";
import { setClientArchivedAction } from "./actions";
import { logServerError } from "@/lib/security/log";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Clientes",
  description: "Carteira de clientes da BCTech.",
  robots: { index: false, follow: false },
};

type ClientsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const filters: { value: ClientFilter; label: string }[] = [
  { value: "active", label: "Ativos" },
  { value: "archived", label: "Arquivados" },
  { value: "all", label: "Todos" },
];

function parseFilter(value: string | undefined): ClientFilter {
  return filters.find((filter) => filter.value === value)?.value ?? "active";
}

export default async function AdminClientsPage({
  searchParams,
}: ClientsPageProps) {
  const params = await searchParams;
  const filter = parseFilter(readStringParam(params.filter));
  const page = readPageParam(params.page);
  const ok = readStringParam(params.ok);
  const erro = readStringParam(params.erro);

  let data: ClientsPage;

  try {
    data = await getClientsPage(filter, page);
  } catch (error) {
    logServerError("[admin] Falha ao listar clientes:", error);
    return <AdminDataError />;
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        eyebrow="Carteira"
        title="Clientes"
        description="Empresas que contratam os sistemas BCTech. Abra a ficha para ver assinaturas e chamados vinculados."
        actions={
          <Link
            href="/bc-core/clientes/novo"
            className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand/90"
          >
            <Plus className="size-4" aria-hidden="true" />
            Novo cliente
          </Link>
        }
      />

      <AdminFlash ok={ok} erro={erro} />

      <div className="flex flex-wrap items-center gap-2">
        {filters.map((option) => {
          const active = option.value === filter;

          return (
            <Link
              key={option.value}
              href={`/bc-core/clientes?filter=${option.value}`}
              aria-current={active ? "page" : undefined}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                active
                  ? "border-brand/40 bg-brand/10 text-brand"
                  : "border-zinc-800 bg-surface text-zinc-400 hover:border-zinc-700 hover:text-zinc-100",
              )}
            >
              {option.label}
            </Link>
          );
        })}
        <span className="ml-auto text-xs text-zinc-500">
          {data.total} cliente{data.total === 1 ? "" : "s"} nesta visão
        </span>
      </div>

      {data.items.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="Nenhum cliente nesta visão"
          description={
            filter === "archived"
              ? "Não há clientes arquivados no momento."
              : "Cadastre o primeiro cliente para vincular assinaturas e chamados."
          }
          action={
            filter !== "archived" ? (
              <Link
                href="/bc-core/clientes/novo"
                className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand/90"
              >
                <Plus className="size-4" aria-hidden="true" />
                Criar cliente
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1120px] text-left text-sm">
              <caption className="sr-only">
                Clientes cadastrados na BCTech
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
                    Chamados
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Status
                  </th>
                  <th scope="col" className="px-5 py-3 text-right font-medium">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {data.items.map((client) => {
                  const billing = clientBillingStatusMeta[client.billingStatus];

                  return (
                    <tr
                      key={client.id}
                      className="transition-colors hover:bg-surface-elevated/40"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-zinc-800 bg-surface-elevated text-xs font-semibold text-brand">
                            {client.name.slice(0, 2).toUpperCase()}
                          </span>
                          <div>
                            <Link
                              href={`/bc-core/clientes/${client.id}`}
                              className="font-medium text-zinc-100 transition-colors hover:text-brand"
                            >
                              {client.name}
                            </Link>
                            <p className="mt-0.5 text-xs text-zinc-500">
                              {client.document ??
                                client.email ??
                                "Sem documento"}
                              {client.archived ? " · arquivado" : ""}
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
                      <td className="px-5 py-4 text-zinc-300">
                        {client.openTickets}
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge
                          label={billing.label}
                          tone={billing.tone}
                        />
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/bc-core/clientes/${client.id}`}
                            aria-label={`Abrir ficha de ${client.name}`}
                            title="Ver ficha"
                            className="grid size-8 place-items-center rounded-lg border border-zinc-800 text-zinc-400 transition-colors hover:border-brand/40 hover:text-brand"
                          >
                            <Eye className="size-4" aria-hidden="true" />
                          </Link>
                          <Link
                            href={`/bc-core/clientes/${client.id}/editar`}
                            aria-label={`Editar ${client.name}`}
                            title="Editar"
                            className="grid size-8 place-items-center rounded-lg border border-zinc-800 text-zinc-400 transition-colors hover:border-brand/40 hover:text-brand"
                          >
                            <Pencil className="size-4" aria-hidden="true" />
                          </Link>

                          <form id={`form-arquivar-cliente-lista-${client.id}`} action={setClientArchivedAction}>
                            <input type="hidden" name="id" value={client.id} />
                            <input
                              type="hidden"
                              name="nextArchived"
                              value={String(!client.archived)}
                            />
                          </form>
                          <ConfirmDialogButton
                            formId={`form-arquivar-cliente-lista-${client.id}`}
                            title={client.archived ? "Restaurar cliente" : "Arquivar cliente"}
                            message={
                              client.archived
                                ? `Tem certeza que deseja restaurar o cliente ${client.name}?`
                                : `Tem certeza que deseja arquivar o cliente ${client.name}? As assinaturas e tickets continuam preservados.`
                            }
                            confirmLabel={client.archived ? "Restaurar" : "Arquivar"}
                            triggerAriaLabel={
                              client.archived
                                ? `Restaurar ${client.name}`
                                : `Arquivar ${client.name}`
                            }
                            triggerClassName="grid size-8 place-items-center rounded-lg border border-zinc-800 text-zinc-400 transition-colors hover:border-amber-500/40 hover:text-amber-700 dark:hover:text-amber-300"
                            triggerLabel={
                              client.archived ? (
                                <ArchiveRestore
                                  className="size-4"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Archive
                                  className="size-4"
                                  aria-hidden="true"
                                />
                              )
                            }
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <Pagination
            basePath="/bc-core/clientes"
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
