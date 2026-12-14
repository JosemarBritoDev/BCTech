import type { Metadata } from "next";
import Link from "next/link";
import {
  Eye,
  Filter,
  MessageCircle,
  Trash2,
  UsersRound,
  X,
} from "lucide-react";

import { AdminFlash } from "@/components/admin/admin-flash";
import { ConfirmDialogButton } from "@/components/admin/confirm-dialog-button";
import { AdminDataError } from "@/components/admin/data-error";
import { EmptyState } from "@/components/admin/empty-state";
import { PageHeader } from "@/components/admin/page-header";
import { Pagination } from "@/components/admin/pagination";
import { LeadStatusBadge } from "@/components/admin/status-badges";
import { adminFieldClass, adminLabelClass } from "@/components/admin/form";
import {
  leadWhatsAppHref,
  readPageParam,
  readStringParam,
} from "@/lib/admin/helpers";
import { getLeadsPage, type LeadsPage } from "@/lib/admin/leads";
import { LEAD_STATUS_OPTIONS, leadStatusMeta } from "@/lib/admin/labels";
import type { LeadStatus } from "@/generated/prisma/enums";
import { formatDate } from "@/lib/utils";
import { deleteLeadAction } from "./actions";
import { logServerError } from "@/lib/security/log";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Leads",
  description: "Gestão do funil comercial da BCTech.",
  robots: { index: false, follow: false },
};

type LeadsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function parseStatus(value: string | undefined): LeadStatus | null {
  return (
    LEAD_STATUS_OPTIONS.find((status) => status === value) ?? null
  );
}

export default async function AdminLeadsPage({
  searchParams,
}: LeadsPageProps) {
  const params = await searchParams;
  const status = parseStatus(readStringParam(params.status));
  const page = readPageParam(params.page);
  const ok = readStringParam(params.ok);
  const erro = readStringParam(params.erro);

  let data: LeadsPage;

  try {
    data = await getLeadsPage(status, page);
  } catch (error) {
    logServerError("[admin] Falha ao listar leads:", error);
    return <AdminDataError />;
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        eyebrow="Comercial"
        title="Leads"
        description="Contatos recebidos pela vitrine, com status do funil, observações internas e acesso direto ao WhatsApp."
        actions={
          <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-surface px-3 py-1.5 text-xs text-zinc-400">
            <UsersRound className="size-3.5 text-brand" aria-hidden="true" />
            {data.total} lead{data.total === 1 ? "" : "s"}
          </span>
        }
      />

      <AdminFlash ok={ok} erro={erro} />

      <div className="rounded-2xl border border-zinc-800 bg-surface p-4">
        <form method="get" className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="w-full space-y-1.5 sm:max-w-xs">
            <label htmlFor="lead-filter-status" className={adminLabelClass}>
              Filtrar por status
            </label>
            <select
              id="lead-filter-status"
              name="status"
              defaultValue={status ?? ""}
              className={adminFieldClass}
            >
              <option value="">Todos os status</option>
              {LEAD_STATUS_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {leadStatusMeta[option].label}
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
            {status ? (
              <Link
                href="/bc-core/leads"
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 px-3 py-2.5 text-sm text-zinc-400 transition-colors hover:text-zinc-100"
              >
                <X className="size-4" aria-hidden="true" />
                Limpar
              </Link>
            ) : null}
          </div>
        </form>
      </div>

      {data.items.length === 0 ? (
        <EmptyState
          icon={UsersRound}
          title="Nenhum lead encontrado"
          description={
            status
              ? "Não há leads com o status selecionado. Ajuste o filtro para ver outros contatos."
              : "Os contatos enviados pela vitrine aparecerão aqui assim que forem recebidos."
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px] text-left text-sm">
              <caption className="sr-only">
                Leads recebidos pelo site da BCTech
              </caption>
              <thead className="border-b border-zinc-800 bg-surface-elevated/60 text-xs uppercase tracking-[0.14em] text-zinc-500">
                <tr>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Lead
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Contato
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Interesse
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Status
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Recebido
                  </th>
                  <th scope="col" className="px-5 py-3 text-right font-medium">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {data.items.map((lead) => {
                  const whatsapp = leadWhatsAppHref(lead.phone, lead.name);

                  return (
                    <tr
                      key={lead.id}
                      className="transition-colors hover:bg-surface-elevated/40"
                    >
                      <td className="px-5 py-4">
                        <Link
                          href={`/bc-core/leads/${lead.id}`}
                          className="font-medium text-zinc-100 transition-colors hover:text-brand"
                        >
                          {lead.name}
                        </Link>
                        <p className="mt-0.5 text-xs text-zinc-500">
                          {lead.email}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-sm text-zinc-300">
                          {lead.phone ?? "Sem telefone"}
                        </p>
                        <p className="mt-0.5 text-xs text-zinc-500">
                          {lead.company ?? "Pessoa física"}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-sm text-zinc-300">
                        {lead.productName ?? "Não informado"}
                      </td>
                      <td className="px-5 py-4">
                        <LeadStatusBadge status={lead.status} />
                      </td>
                      <td className="px-5 py-4 text-xs text-zinc-400">
                        {formatDate(lead.createdAt, {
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
                            href={`/bc-core/leads/${lead.id}`}
                            aria-label={`Ver detalhes de ${lead.name}`}
                            title="Ver detalhes"
                            className="grid size-8 place-items-center rounded-lg border border-zinc-800 text-zinc-400 transition-colors hover:border-brand/40 hover:text-brand"
                          >
                            <Eye className="size-4" aria-hidden="true" />
                          </Link>
                          {whatsapp ? (
                            <a
                              href={whatsapp}
                              target="_blank"
                              rel="noreferrer"
                              aria-label={`Abrir WhatsApp de ${lead.name}`}
                              title="Abrir WhatsApp"
                              className="grid size-8 place-items-center rounded-lg border border-zinc-800 text-zinc-400 transition-colors hover:border-accent/40 hover:text-accent"
                            >
                              <MessageCircle
                                className="size-4"
                                aria-hidden="true"
                              />
                            </a>
                          ) : null}
                          <form id={`form-excluir-lead-lista-${lead.id}`} action={deleteLeadAction}>
                            <input type="hidden" name="id" value={lead.id} />
                          </form>
                          <ConfirmDialogButton
                            formId={`form-excluir-lead-lista-${lead.id}`}
                            title="Excluir lead"
                            message={`Tem certeza que deseja excluir o lead ${lead.name}? Esta ação não pode ser desfeita.`}
                            confirmLabel="Excluir definitivamente"
                            triggerAriaLabel={`Excluir lead ${lead.name}`}
                            triggerClassName="grid size-8 place-items-center rounded-lg border border-zinc-800 text-zinc-400 transition-colors hover:border-red-500/40 hover:text-red-700 dark:hover:text-red-300"
                            triggerLabel={
                              <Trash2 className="size-4" aria-hidden="true" />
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
            basePath="/bc-core/leads"
            page={data.page}
            totalPages={data.totalPages}
            total={data.total}
            pageSize={data.pageSize}
            params={{ status: status ?? undefined }}
          />
        </div>
      )}
    </div>
  );
}
