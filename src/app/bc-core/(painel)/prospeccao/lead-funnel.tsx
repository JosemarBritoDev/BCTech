import Link from "next/link";
import { Eye, Flame, MessageCircle, Radar } from "lucide-react";

import { EmptyState } from "@/components/admin/empty-state";
import { Pagination } from "@/components/admin/pagination";
import { StatusBadge, type StatusTone } from "@/components/status-badge";
import type {
  ProspeccaoLeadStatus,
  ProspeccaoModoAtendimento,
  ProspeccaoOrigem,
} from "@/generated/prisma/enums";
import {
  buildProspeccaoHref,
  formatarDataHora,
  formatarTelefone,
  PROSPECCAO_LEAD_STATUS_OPTIONS,
  PROSPECCAO_MODO_LABELS,
  PROSPECCAO_ORIGEM_LABELS,
  prospeccaoLeadStatusMeta,
  whatsAppHref,
} from "@/lib/admin/prospeccao-ui";
import { cn } from "@/lib/utils";

export type ProspeccaoLeadListItem = {
  id: string;
  nomeEmpresa: string;
  telefone: string;
  endereco: string | null;
  siteUrl: string | null;
  temSite: boolean;
  origem: ProspeccaoOrigem;
  ganchoAbordagem: string | null;
  status: ProspeccaoLeadStatus;
  modoAtendimento: ProspeccaoModoAtendimento;
  ultimaInteracao: Date | null;
  criadoEm: Date;
  campanha: {
    id: string;
    nome: string;
    cidade: string;
    nichoBusca: string;
    sistema: { id: string; nome: string; slug: string };
  };
};

type SistemaFiltro = {
  id: string;
  nome: string;
  ativo: boolean;
};

type LeadFunnelProps = {
  leads: ProspeccaoLeadListItem[];
  total: number;
  page: number;
  totalPages: number;
  pageSize: number;
  sistemas: SistemaFiltro[];
  sistemaAtualId: string | null;
  statusAtual: ProspeccaoLeadStatus | null;
};

const toneDot: Record<StatusTone, string> = {
  accent: "bg-accent",
  brand: "bg-brand",
  amber: "bg-amber-400",
  red: "bg-red-400",
  zinc: "bg-zinc-500",
};

function filtroSistemaHref(
  sistemaId: string | null,
  status: ProspeccaoLeadStatus | null,
) {
  return `${buildProspeccaoHref({ sistema: sistemaId, status })}#leads`;
}

function filtroStatusHref(
  sistemaId: string | null,
  status: ProspeccaoLeadStatus | null,
) {
  return `${buildProspeccaoHref({ sistema: sistemaId, status })}#leads`;
}

export function LeadFunnel({
  leads,
  total,
  page,
  totalPages,
  pageSize,
  sistemas,
  sistemaAtualId,
  statusAtual,
}: LeadFunnelProps) {
  const temFiltro = Boolean(sistemaAtualId || statusAtual);

  return (
    <section
      id="leads"
      aria-labelledby="prospeccao-funil-titulo"
      className="scroll-mt-24 space-y-4"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
            <Radar className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h2
              id="prospeccao-funil-titulo"
              className="text-balance text-base font-semibold text-zinc-100"
            >
              Funil de leads
            </h2>
            <p className="mt-0.5 text-pretty text-xs text-zinc-400">
              Empresas garimpadas, status da conversa e acesso ao histórico do
              SDR.
            </p>
          </div>
        </div>
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-zinc-800 bg-surface px-3 py-1.5 text-xs text-zinc-400">
          {total} lead{total === 1 ? "" : "s"}
          {temFiltro ? " neste filtro" : " no funil"}
        </span>
      </div>

      <div className="space-y-3 rounded-2xl border border-zinc-800 bg-surface p-4">
        <div
          role="group"
          aria-label="Filtrar leads por sistema"
          className="flex flex-wrap items-center gap-2"
        >
          <span className="mr-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
            Sistema
          </span>
          <Link
            href={filtroSistemaHref(null, statusAtual)}
            aria-current={sistemaAtualId === null ? "page" : undefined}
            className={cn(
              "inline-flex min-h-8 items-center rounded-full border px-3 py-1 text-[11px] font-medium transition-colors",
              sistemaAtualId === null
                ? "border-brand/40 bg-brand/10 text-brand"
                : "border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-100",
            )}
          >
            Todos
          </Link>
          {sistemas.map((sistema) => {
            const ativo = sistema.id === sistemaAtualId;

            return (
              <Link
                key={sistema.id}
                href={filtroSistemaHref(sistema.id, statusAtual)}
                aria-current={ativo ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-8 items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium transition-colors",
                  ativo
                    ? "border-brand/40 bg-brand/10 text-brand"
                    : "border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-100",
                )}
              >
                {sistema.nome}
                {!sistema.ativo ? (
                  <span className="text-[10px] text-zinc-500">(inativo)</span>
                ) : null}
              </Link>
            );
          })}
        </div>

        <div
          role="group"
          aria-label="Filtrar leads por status"
          className="flex flex-wrap items-center gap-2 border-t border-zinc-800/70 pt-3"
        >
          <span className="mr-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
            Status
          </span>
          <Link
            href={filtroStatusHref(sistemaAtualId, null)}
            aria-current={statusAtual === null ? "page" : undefined}
            className={cn(
              "inline-flex min-h-8 items-center rounded-full border px-3 py-1 text-[11px] font-medium transition-colors",
              statusAtual === null
                ? "border-brand/40 bg-brand/10 text-brand"
                : "border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-100",
            )}
          >
            Todos
          </Link>
          {PROSPECCAO_LEAD_STATUS_OPTIONS.map((status) => {
            const meta = prospeccaoLeadStatusMeta[status];
            const ativo = status === statusAtual;

            return (
              <Link
                key={status}
                href={filtroStatusHref(sistemaAtualId, status)}
                aria-current={ativo ? "page" : undefined}
                title={meta.hint}
                className={cn(
                  "inline-flex min-h-8 items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium transition-colors",
                  ativo
                    ? "border-brand/40 bg-brand/10 text-brand"
                    : "border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-100",
                )}
              >
                <span
                  className={cn("size-1.5 rounded-full", toneDot[meta.tone])}
                  aria-hidden="true"
                />
                {status === "QUENTE_PROPOSTA" ? (
                  <Flame className="size-3 text-brand" aria-hidden="true" />
                ) : null}
                {meta.label}
              </Link>
            );
          })}
        </div>
      </div>

      {leads.length === 0 ? (
        <EmptyState
          icon={Radar}
          title={
            temFiltro
              ? "Nenhum lead neste filtro"
              : "O funil de prospecção está vazio"
          }
          description={
            temFiltro
              ? "Não há leads para o sistema e o status selecionados. Ajuste os filtros para ver outras empresas."
              : "Crie uma campanha e execute a busca inicial para trazer empresas reais ao funil. Nenhum lead é exibido sem dados do banco."
          }
          action={
            temFiltro ? (
              <Link
                href="/bc-core/prospeccao#leads"
                className="inline-flex min-h-10 items-center justify-center rounded-xl border border-zinc-800 px-4 py-2 text-sm text-zinc-300 transition-colors hover:border-brand/40 hover:text-brand"
              >
                Limpar filtros
              </Link>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-zinc-800 bg-surface lg:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1080px] text-left text-sm">
                <caption className="sr-only">
                  Leads da prospecção B2B com sistema, cidade, status, modo de
                  atendimento e última interação
                </caption>
                <thead className="border-b border-zinc-800 bg-surface-elevated/60 text-[11px] uppercase tracking-wide text-zinc-500">
                  <tr>
                    <th scope="col" className="px-5 py-3 font-medium">
                      Empresa
                    </th>
                    <th scope="col" className="px-5 py-3 font-medium">
                      Contato
                    </th>
                    <th scope="col" className="px-5 py-3 font-medium">
                      Campanha
                    </th>
                    <th scope="col" className="px-5 py-3 font-medium">
                      Cidade / nicho
                    </th>
                    <th scope="col" className="px-5 py-3 font-medium">
                      Status
                    </th>
                    <th scope="col" className="px-5 py-3 font-medium">
                      Modo
                    </th>
                    <th scope="col" className="px-5 py-3 font-medium">
                      Última interação
                    </th>
                    <th scope="col" className="px-5 py-3 text-right font-medium">
                      Abrir
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70">
                  {leads.map((lead) => {
                    const meta = prospeccaoLeadStatusMeta[lead.status];
                    const quente = lead.status === "QUENTE_PROPOSTA";
                    const bloqueado = lead.status === "BLACKLIST";
                    const href = buildProspeccaoHref({
                      sistema: sistemaAtualId,
                      status: statusAtual,
                      page,
                      lead: lead.id,
                    });
                    const whatsapp = whatsAppHref(lead.telefone);

                    return (
                      <tr
                        key={lead.id}
                        className={cn(
                          "relative transition-colors hover:bg-surface-elevated/40",
                          quente && "bg-brand/[0.04]",
                          bloqueado && "bg-red-500/[0.03]",
                        )}
                      >
                        <td className="relative px-5 py-4">
                          <Link
                            href={href}
                            aria-label={`Abrir conversa de ${lead.nomeEmpresa}`}
                            className="font-medium text-zinc-100 outline-offset-4 after:absolute after:inset-0 after:content-[''] hover:text-brand focus-visible:text-brand"
                          >
                            <span className="inline-flex items-center gap-1.5">
                              {lead.nomeEmpresa}
                              {quente ? (
                                <Flame
                                  className="size-3.5 text-brand"
                                  aria-hidden="true"
                                />
                              ) : null}
                            </span>
                          </Link>
                          <p className="mt-1 line-clamp-2 max-w-xs text-xs leading-relaxed text-zinc-500">
                            {lead.ganchoAbordagem ?? "Sem gancho registrado."}
                          </p>
                        </td>
                        <td className="relative z-10 px-5 py-4">
                          {whatsapp ? (
                            <a
                              href={whatsapp}
                              target="_blank"
                              rel="noreferrer"
                              aria-label={`Abrir WhatsApp de ${lead.nomeEmpresa}`}
                              className="inline-flex items-center gap-1.5 rounded-md text-xs text-zinc-300 transition-colors hover:text-accent"
                            >
                              <MessageCircle
                                className="size-3.5"
                                aria-hidden="true"
                              />
                              {formatarTelefone(lead.telefone)}
                            </a>
                          ) : (
                            <span className="text-xs text-zinc-400">
                              {formatarTelefone(lead.telefone)}
                            </span>
                          )}
                          <p className="mt-0.5 text-[11px] text-zinc-500">
                            {PROSPECCAO_ORIGEM_LABELS[lead.origem]}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          <p className="text-xs font-medium text-zinc-200">
                            {lead.campanha.sistema.nome}
                          </p>
                          <p className="mt-0.5 text-[11px] text-zinc-500">
                            {lead.campanha.nome}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          <p className="text-xs text-zinc-300">
                            {lead.campanha.cidade}
                          </p>
                          <p
                            className="mt-0.5 max-w-44 truncate text-[11px] text-zinc-500"
                            title={lead.campanha.nichoBusca}
                          >
                            {lead.campanha.nichoBusca}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge label={meta.label} tone={meta.tone} />
                          {bloqueado ? (
                            <p className="mt-1 text-[10px] text-red-700 dark:text-red-300">
                              Sem envio
                            </p>
                          ) : null}
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge
                            label={PROSPECCAO_MODO_LABELS[lead.modoAtendimento]}
                            tone={lead.modoAtendimento === "IA" ? "brand" : "amber"}
                            withDot={false}
                          />
                        </td>
                        <td className="px-5 py-4 text-[11px] text-zinc-400">
                          {lead.ultimaInteracao
                            ? formatarDataHora(lead.ultimaInteracao)
                            : "Sem interação"}
                        </td>
                        <td className="relative z-10 px-5 py-4 text-right">
                          <Link
                            href={href}
                            aria-label={`Abrir conversa de ${lead.nomeEmpresa}`}
                            className="inline-grid size-9 place-items-center rounded-lg border border-zinc-800 text-zinc-400 transition-colors hover:border-brand/40 hover:text-brand"
                          >
                            <Eye className="size-4" aria-hidden="true" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <Pagination
              basePath="/bc-core/prospeccao"
              page={page}
              totalPages={totalPages}
              total={total}
              pageSize={pageSize}
              params={{
                sistema: sistemaAtualId ?? undefined,
                status: statusAtual ?? undefined,
              }}
            />
          </div>

          <div className="divide-y divide-zinc-800 overflow-hidden rounded-2xl border border-zinc-800 bg-surface lg:hidden">
            {leads.map((lead) => {
              const meta = prospeccaoLeadStatusMeta[lead.status];
              const quente = lead.status === "QUENTE_PROPOSTA";
              const bloqueado = lead.status === "BLACKLIST";
              const href = buildProspeccaoHref({
                sistema: sistemaAtualId,
                status: statusAtual,
                page,
                lead: lead.id,
              });
              const whatsapp = whatsAppHref(lead.telefone);

              return (
                <article
                  key={lead.id}
                  className={cn(
                    "relative p-4 transition-colors",
                    quente && "bg-brand/[0.04]",
                    bloqueado && "bg-red-500/[0.03]",
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="min-w-0 text-sm font-semibold text-zinc-100">
                      <Link
                        href={href}
                        aria-label={`Abrir conversa de ${lead.nomeEmpresa}`}
                        className="inline-flex items-center gap-1.5 outline-offset-4 after:absolute after:inset-0 after:content-[''] hover:text-brand focus-visible:text-brand"
                      >
                        {lead.nomeEmpresa}
                        {quente ? (
                          <Flame
                            className="size-3.5 shrink-0 text-brand"
                            aria-hidden="true"
                          />
                        ) : null}
                      </Link>
                    </h3>
                    <StatusBadge label={meta.label} tone={meta.tone} />
                  </div>

                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-zinc-500">
                    {lead.ganchoAbordagem ?? "Sem gancho registrado."}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-zinc-400">
                    {whatsapp ? (
                      <a
                        href={whatsapp}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Abrir WhatsApp de ${lead.nomeEmpresa}`}
                        className="relative z-10 inline-flex items-center gap-1.5 text-zinc-300 hover:text-accent"
                      >
                        <MessageCircle
                          className="size-3.5"
                          aria-hidden="true"
                        />
                        {formatarTelefone(lead.telefone)}
                      </a>
                    ) : (
                      <span>{formatarTelefone(lead.telefone)}</span>
                    )}
                    <StatusBadge
                      label={PROSPECCAO_MODO_LABELS[lead.modoAtendimento]}
                      tone={lead.modoAtendimento === "IA" ? "brand" : "amber"}
                      withDot={false}
                    />
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-zinc-500">
                    <span className="font-medium text-zinc-300">
                      {lead.campanha.sistema.nome}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{lead.campanha.nome}</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">
                      {lead.campanha.cidade} — {lead.campanha.nichoBusca}
                    </span>
                  </div>

                  <p className="mt-2 text-[11px] text-zinc-500">
                    Última interação:{" "}
                    <span className="text-zinc-400">
                      {lead.ultimaInteracao
                        ? formatarDataHora(lead.ultimaInteracao)
                        : "Sem interação"}
                    </span>
                  </p>

                  {bloqueado ? (
                    <p className="mt-2 text-[11px] font-medium text-red-700 dark:text-red-300">
                      Lead na blacklist: nenhum envio será feito.
                    </p>
                  ) : null}
                </article>
              );
            })}

            <Pagination
              basePath="/bc-core/prospeccao"
              page={page}
              totalPages={totalPages}
              total={total}
              pageSize={pageSize}
              params={{
                sistema: sistemaAtualId ?? undefined,
                status: statusAtual ?? undefined,
              }}
            />
          </div>
        </>
      )}
    </section>
  );
}
