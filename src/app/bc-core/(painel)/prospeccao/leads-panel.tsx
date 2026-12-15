"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Columns3,
  Eye,
  EyeOff,
  Flame,
  List,
  Radar,
  Search,
  SearchX,
  Trash2,
  X,
} from "lucide-react";

import { AdminFlash } from "@/components/admin/admin-flash";
import { ConfirmDialogButton } from "@/components/admin/confirm-dialog-button";
import { EmptyState } from "@/components/admin/empty-state";
import { Pagination } from "@/components/admin/pagination";
import type { StatusTone } from "@/components/status-badge";
import type { ProspeccaoLeadStatus } from "@/generated/prisma/enums";
import {
  buildProspeccaoHref,
  filtrarLeadsProspeccao,
  PROSPECCAO_LEAD_STATUS_OPTIONS,
  PROSPECCAO_STATUS_PARA_COLUNA,
  prospeccaoLeadStatusMeta,
  type ProspeccaoCampanhaFiltro,
  type ProspeccaoLeadListItem,
  type ProspeccaoSistemaFiltro,
} from "@/lib/admin/prospeccao-ui";
import { cn } from "@/lib/utils";
import { limparLeadsDescartadosAction } from "./actions";
import { KanbanBoard } from "./kanban-board";
import { LeadFunnel } from "./lead-funnel";

type Visualizacao = "kanban" | "lista";

type LeadsPanelProps = {
  leads: ProspeccaoLeadListItem[];
  total: number;
  page: number;
  totalPages: number;
  pageSize: number;
  sistemas: ProspeccaoSistemaFiltro[];
  campanhas: ProspeccaoCampanhaFiltro[];
  sistemaAtualId: string | null;
  campanhaAtualId: string | null;
  statusAtual: ProspeccaoLeadStatus | null;
  descartadosParaLimpar: number;
  flashLimpezaOk: string | null;
};

const LINK_ACAO_CLASS =
  "inline-flex min-h-11 items-center justify-center rounded-xl border border-zinc-800 px-4 py-2 text-sm text-zinc-300 transition-colors hover:border-brand/40 hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 motion-reduce:transition-none sm:min-h-10";

const CAMPO_CLASS =
  "min-h-11 w-full rounded-xl border border-zinc-800 bg-background px-3 py-2 text-sm text-zinc-100 transition-colors focus:border-brand/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none sm:min-h-10";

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
  campanhaId: string | null,
  campanhas: readonly ProspeccaoCampanhaFiltro[],
) {
  const campanhaAtual = campanhaId
    ? (campanhas.find((campanha) => campanha.id === campanhaId) ?? null)
    : null;
  const campanhaCompativel =
    campanhaAtual && (!sistemaId || campanhaAtual.sistemaId === sistemaId)
      ? campanhaAtual.id
      : null;

  return `${buildProspeccaoHref({
    sistema: sistemaId,
    campanha: campanhaCompativel,
    status,
  })}#leads`;
}

function filtroStatusHref(
  sistemaId: string | null,
  campanhaId: string | null,
  status: ProspeccaoLeadStatus | null,
) {
  return `${buildProspeccaoHref({
    sistema: sistemaId,
    campanha: campanhaId,
    status,
  })}#leads`;
}

function pluralLeads(total: number) {
  return total === 1 ? "lead" : "leads";
}

export function LeadsPanel({
  leads,
  total,
  page,
  totalPages,
  pageSize,
  sistemas,
  campanhas,
  sistemaAtualId,
  campanhaAtualId,
  statusAtual,
  descartadosParaLimpar,
  flashLimpezaOk,
}: LeadsPanelProps) {
  const router = useRouter();
  const [visualizacao, setVisualizacao] = useState<Visualizacao>("kanban");
  const [busca, setBusca] = useState("");
  const [mostrarDescartados, setMostrarDescartados] = useState(false);
  const buscaInputRef = useRef<HTMLInputElement>(null);
  const visualizacaoLabelId = useId();

  useEffect(() => {
    setBusca("");
  }, [sistemaAtualId, campanhaAtualId, statusAtual, page]);

  const campanhaAtual = campanhaAtualId
    ? (campanhas.find((campanha) => campanha.id === campanhaAtualId) ?? null)
    : null;
  const sistemaAtual = sistemaAtualId
    ? (sistemas.find((sistema) => sistema.id === sistemaAtualId) ?? null)
    : null;
  const campanhasDisponiveis = useMemo(
    () =>
      sistemaAtualId
        ? campanhas.filter(
            (campanha) => campanha.sistemaId === sistemaAtualId,
          )
        : campanhas,
    [campanhas, sistemaAtualId],
  );
  const gruposCampanha = useMemo(() => {
    const grupos = new Map<
      string,
      {
        sistemaId: string;
        sistemaNome: string;
        campanhas: ProspeccaoCampanhaFiltro[];
      }
    >();

    for (const campanha of campanhas) {
      const grupo = grupos.get(campanha.sistemaId);

      if (grupo) {
        grupo.campanhas.push(campanha);
      } else {
        grupos.set(campanha.sistemaId, {
          sistemaId: campanha.sistemaId,
          sistemaNome: campanha.sistemaNome,
          campanhas: [campanha],
        });
      }
    }

    return [...grupos.values()];
  }, [campanhas]);

  const leadsFiltrados = useMemo(
    () => filtrarLeadsProspeccao(leads, busca),
    [leads, busca],
  );
  const buscaAtiva = busca.trim().length > 0;
  const temFiltro = Boolean(sistemaAtualId || campanhaAtualId || statusAtual);
  const contagem = buscaAtiva
    ? `${leadsFiltrados.length} de ${leads.length} lead${leads.length === 1 ? "" : "s"} nesta página`
    : `${total} ${pluralLeads(total)} ${temFiltro ? "neste filtro" : "no funil"}`;
  const descartadosNaPagina = useMemo(
    () =>
      leadsFiltrados.filter(
        (lead) =>
          PROSPECCAO_STATUS_PARA_COLUNA[lead.status] ===
          "DESCARTADO_BLACKLIST",
      ).length,
    [leadsFiltrados],
  );
  const filtroStatusForcaDescartados =
    statusAtual === "DESCARTADO" || statusAtual === "BLACKLIST";
  const mostrarColunaDescartados =
    filtroStatusForcaDescartados || mostrarDescartados;
  const exibirToggleDescartados =
    visualizacao === "kanban" && statusAtual === null;
  const exibirLimpeza = statusAtual === null || statusAtual === "DESCARTADO";
  const escopoLimpeza = campanhaAtual
    ? `da campanha “${campanhaAtual.nome}”`
    : sistemaAtual
      ? `do sistema “${sistemaAtual.nome}”`
      : "de todos os sistemas e campanhas";
  const desabilitadoLimpeza = descartadosParaLimpar === 0 || buscaAtiva;
  const helperLimpeza = buscaAtiva
    ? "Limpe a busca rápida para habilitar a limpeza de descartados."
    : descartadosParaLimpar === 0
      ? "Nenhum lead descartado para limpar neste escopo."
      : `${descartadosParaLimpar} descartado${descartadosParaLimpar === 1 ? "" : "s"} ${escopoLimpeza} em todas as páginas. Blacklist preservada.`;
  const mensagemLimpeza = `Serão removidos definitivamente ${descartadosParaLimpar} ${pluralLeads(descartadosParaLimpar)} com status Descartado ${escopoLimpeza}, em todas as páginas. Blacklist e leads ativos ou quentes são preservados. Esta ação não pode ser desfeita.`;
  const confirmarLimpeza = `Limpar ${descartadosParaLimpar} descartado${descartadosParaLimpar === 1 ? "" : "s"}`;
  const ariaLimpar = buscaAtiva
    ? "Limpar descartados — limpe a busca rápida para continuar"
    : descartadosParaLimpar === 0
      ? "Limpar descartados — nenhum lead descartado no escopo atual"
      : `Limpar descartados — ${descartadosParaLimpar} ${pluralLeads(descartadosParaLimpar)} ${escopoLimpeza}`;
  const returnToLimpeza = buildProspeccaoHref({
    sistema: sistemaAtualId,
    campanha: campanhaAtualId,
    status: statusAtual,
  });

  function limparBusca() {
    setBusca("");
    buscaInputRef.current?.focus();
  }

  function escolherCampanha(valor: string) {
    const campanha = campanhas.find((item) => item.id === valor);
    const sistemaDestino = valor
      ? (campanha?.sistemaId ?? sistemaAtualId)
      : sistemaAtualId;

    setBusca("");
    router.push(
      `${buildProspeccaoHref({
        sistema: sistemaDestino,
        campanha: valor || null,
        status: statusAtual,
      })}#leads`,
    );
  }

  return (
    <section
      id="leads"
      aria-labelledby="prospeccao-leads-titulo"
      className="scroll-mt-24 space-y-4"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
            <Radar className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h2
              id="prospeccao-leads-titulo"
              className="text-balance text-base font-semibold text-zinc-100"
            >
              Leads
            </h2>
            <p className="mt-0.5 text-pretty text-xs text-zinc-400">
              Empresas garimpadas, conversa em andamento e propostas quentes.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:items-end">
          <span
            role="status"
            aria-live="polite"
            className="inline-flex w-fit items-center rounded-full border border-zinc-800 bg-surface px-3 py-1.5 text-xs text-zinc-400"
          >
            {contagem}
          </span>

          <div
            role="group"
            aria-labelledby={visualizacaoLabelId}
            className="inline-flex w-full items-center gap-1 rounded-xl border border-zinc-800 bg-surface p-1 sm:w-auto"
          >
            <span
              id={visualizacaoLabelId}
              className="pl-2 pr-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500"
            >
              Visualização:
            </span>
            <button
              type="button"
              aria-pressed={visualizacao === "kanban"}
              onClick={() => setVisualizacao("kanban")}
              className={cn(
                "inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 motion-reduce:transition-none sm:min-h-9 sm:flex-none",
                visualizacao === "kanban"
                  ? "border-brand/30 bg-brand/10 font-semibold text-brand"
                  : "border-transparent text-zinc-400 hover:bg-surface-elevated hover:text-zinc-100",
              )}
            >
              <Columns3 className="size-4" aria-hidden="true" />
              Kanban
            </button>
            <button
              type="button"
              aria-pressed={visualizacao === "lista"}
              onClick={() => setVisualizacao("lista")}
              className={cn(
                "inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 motion-reduce:transition-none sm:min-h-9 sm:flex-none",
                visualizacao === "lista"
                  ? "border-brand/30 bg-brand/10 font-semibold text-brand"
                  : "border-transparent text-zinc-400 hover:bg-surface-elevated hover:text-zinc-100",
              )}
            >
              <List className="size-4" aria-hidden="true" />
              Lista
            </button>
          </div>
        </div>
      </div>

      <AdminFlash ok={flashLimpezaOk} erro={null} />

      <div className="space-y-3 rounded-2xl border border-zinc-800 bg-surface p-4">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div
            role="group"
            aria-label="Filtrar leads por sistema"
            className="flex min-w-0 flex-1 flex-wrap items-center gap-2"
          >
            <span className="mr-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
              Sistema
            </span>
            <Link
              href={filtroSistemaHref(
                null,
                statusAtual,
                campanhaAtualId,
                campanhas,
              )}
              onClick={() => setBusca("")}
              aria-current={sistemaAtualId === null ? "page" : undefined}
              className={cn(
                "inline-flex min-h-11 items-center rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 motion-reduce:transition-none sm:min-h-9",
                sistemaAtualId === null
                  ? "border-brand/40 bg-brand/10 font-semibold text-brand"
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
                  href={filtroSistemaHref(
                    sistema.id,
                    statusAtual,
                    campanhaAtualId,
                    campanhas,
                  )}
                  onClick={() => setBusca("")}
                  aria-current={ativo ? "page" : undefined}
                  className={cn(
                    "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 motion-reduce:transition-none sm:min-h-9",
                    ativo
                      ? "border-brand/40 bg-brand/10 font-semibold text-brand"
                      : "border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-100",
                  )}
                >
                  {sistema.nome}
                  {!sistema.ativo ? (
                    <span className="text-[10px] text-zinc-500">
                      (inativo)
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </div>

          <div
            className={cn(
              "grid w-full gap-3 sm:grid-cols-2",
              campanhas.length > 0
                ? "xl:w-[34rem] xl:shrink-0"
                : "sm:grid-cols-1 xl:w-80 xl:shrink-0",
            )}
          >
            {campanhas.length > 0 ? (
              <div className="min-w-0">
                <label
                  htmlFor="prospeccao-leads-campanha"
                  className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500"
                >
                  Campanha
                </label>
                {campanhasDisponiveis.length === 0 ? (
                  <>
                    <select
                      id="prospeccao-leads-campanha"
                      defaultValue=""
                      disabled
                      aria-describedby="prospeccao-campanha-ajuda"
                      className={CAMPO_CLASS}
                    >
                      <option value="">Nenhuma campanha neste sistema</option>
                    </select>
                    <p
                      id="prospeccao-campanha-ajuda"
                      className="mt-1 text-[11px] text-zinc-400"
                    >
                      Crie uma campanha para este sistema no bloco de campanhas
                      abaixo.
                    </p>
                  </>
                ) : (
                  <select
                    id="prospeccao-leads-campanha"
                    value={campanhaAtualId ?? ""}
                    onChange={(event) => escolherCampanha(event.target.value)}
                    className={CAMPO_CLASS}
                  >
                    <option value="">Todas as campanhas</option>
                    {sistemaAtualId
                      ? campanhasDisponiveis.map((campanha) => (
                          <option key={campanha.id} value={campanha.id}>
                            {campanha.nome}
                          </option>
                        ))
                      : gruposCampanha.map((grupo) => (
                          <optgroup
                            key={grupo.sistemaId}
                            label={grupo.sistemaNome}
                          >
                            {grupo.campanhas.map((campanha) => (
                              <option key={campanha.id} value={campanha.id}>
                                {campanha.nome}
                              </option>
                            ))}
                          </optgroup>
                        ))}
                  </select>
                )}
              </div>
            ) : null}

            <div className="min-w-0">
              <label
                htmlFor="prospeccao-leads-busca"
                className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500"
              >
                Busca rápida
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-500"
                  aria-hidden="true"
                />
                <input
                  ref={buscaInputRef}
                  id="prospeccao-leads-busca"
                  type="search"
                  value={busca}
                  onChange={(event) => setBusca(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Escape" && busca) {
                      event.preventDefault();
                      limparBusca();
                    }
                  }}
                  placeholder="Empresa, cidade, nicho ou telefone"
                  autoComplete="off"
                  enterKeyHint="search"
                  className="min-h-11 w-full rounded-xl border border-zinc-800 bg-background py-2 pl-9 pr-12 text-sm text-zinc-100 placeholder:text-zinc-500 transition-colors focus:border-brand/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 motion-reduce:transition-none sm:min-h-10 [&::-webkit-search-cancel-button]:hidden"
                />
                {busca ? (
                  <button
                    type="button"
                    onClick={limparBusca}
                    aria-label="Limpar busca"
                    className="absolute right-0.5 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-lg text-zinc-400 transition-colors hover:bg-surface-elevated hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 motion-reduce:transition-none"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
              <p className="mt-1 text-[11px] text-zinc-400">
                Filtra apenas os leads desta página.
              </p>
            </div>
          </div>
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
            href={filtroStatusHref(
              sistemaAtualId,
              campanhaAtualId,
              null,
            )}
            onClick={() => setBusca("")}
            aria-current={statusAtual === null ? "page" : undefined}
            className={cn(
              "inline-flex min-h-11 items-center rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 motion-reduce:transition-none sm:min-h-9",
              statusAtual === null
                ? "border-brand/40 bg-brand/10 font-semibold text-brand"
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
                href={filtroStatusHref(
                  sistemaAtualId,
                  campanhaAtualId,
                  status,
                )}
                onClick={() => setBusca("")}
                aria-current={ativo ? "page" : undefined}
                title={meta.hint}
                className={cn(
                  "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 motion-reduce:transition-none sm:min-h-9",
                  ativo
                    ? "border-brand/40 bg-brand/10 font-semibold text-brand"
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

        {exibirToggleDescartados || exibirLimpeza ? (
          <div className="flex flex-col gap-3 border-t border-zinc-800/70 pt-3 lg:flex-row lg:items-center lg:justify-between">
            {exibirToggleDescartados ? (
              <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
                <button
                  type="button"
                  onClick={() => setMostrarDescartados((valor) => !valor)}
                  className={cn(
                    "inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 motion-reduce:transition-none sm:min-h-10 sm:w-auto",
                    mostrarDescartados
                      ? "border-brand/40 bg-brand/10 font-semibold text-brand"
                      : "border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-100",
                  )}
                >
                  {mostrarDescartados ? (
                    <EyeOff className="size-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <Eye className="size-3.5 shrink-0" aria-hidden="true" />
                  )}
                  {mostrarDescartados
                    ? `Ocultar descartados (${descartadosNaPagina})`
                    : `Mostrar descartados (${descartadosNaPagina})`}
                </button>
                <p className="text-[11px] text-zinc-400">
                  Coluna Descartado / Blacklist · leads visíveis nesta página.
                </p>
                <span
                  role="status"
                  aria-live="polite"
                  className="sr-only"
                >
                  {mostrarDescartados
                    ? `Coluna Descartado / Blacklist exibida. ${descartadosNaPagina} ${pluralLeads(descartadosNaPagina)}.`
                    : "Coluna Descartado / Blacklist oculta."}
                </span>
              </div>
            ) : null}

            {exibirLimpeza ? (
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3 lg:ml-auto">
                <p className="max-w-md text-[11px] leading-relaxed text-zinc-400 lg:text-right">
                  {helperLimpeza}
                </p>

                <form
                  id="form-limpar-descartados"
                  action={limparLeadsDescartadosAction}
                  className="hidden"
                >
                  <input
                    type="hidden"
                    name="campanhaId"
                    value={campanhaAtualId ?? ""}
                  />
                  <input
                    type="hidden"
                    name="sistemaId"
                    value={campanhaAtualId ? "" : (sistemaAtualId ?? "")}
                  />
                  <input
                    type="hidden"
                    name="returnTo"
                    value={returnToLimpeza}
                  />
                </form>

                <ConfirmDialogButton
                  triggerLabel={
                    <>
                      <Trash2 className="size-3.5 shrink-0" aria-hidden="true" />
                      Limpar descartados
                    </>
                  }
                  triggerClassName="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/5 px-3 py-2 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-500/10 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none dark:text-rose-300 dark:hover:text-rose-200 sm:min-h-10 sm:w-auto"
                  triggerAriaLabel={ariaLimpar}
                  title="Limpar leads descartados"
                  message={mensagemLimpeza}
                  confirmLabel={confirmarLimpeza}
                  formId="form-limpar-descartados"
                  disabled={desabilitadoLimpeza}
                />
              </div>
            ) : null}
          </div>
        ) : null}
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
              ? "Não há leads para o sistema, a campanha e o status selecionados. Ajuste os filtros para ver outras empresas."
              : "Crie uma campanha e execute a busca inicial para trazer empresas reais ao funil. Nenhum lead é exibido sem dados do banco."
          }
          action={
            temFiltro ? (
              <Link href="/bc-core/prospeccao#leads" className={LINK_ACAO_CLASS}>
                Limpar filtros
              </Link>
            ) : undefined
          }
        />
      ) : leadsFiltrados.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="Nenhum lead encontrado"
          description={`Não encontramos leads para “${busca.trim()}” nesta página. Tente outro termo ou limpe a busca.`}
          action={
            <button
              type="button"
              onClick={limparBusca}
              className={LINK_ACAO_CLASS}
            >
              Limpar busca
            </button>
          }
        />
      ) : (
        <div className="rounded-2xl border border-zinc-800 bg-surface">
          {visualizacao === "kanban" ? (
            <KanbanBoard
              leads={leadsFiltrados}
              sistemaAtualId={sistemaAtualId}
              campanhaAtualId={campanhaAtualId}
              statusAtual={statusAtual}
              page={page}
              mostrarDescartados={mostrarColunaDescartados}
            />
          ) : (
            <LeadFunnel
              leads={leadsFiltrados}
              sistemaAtualId={sistemaAtualId}
              campanhaAtualId={campanhaAtualId}
              statusAtual={statusAtual}
              page={page}
            />
          )}

          {buscaAtiva ? (
            <p className="border-t border-zinc-800/70 px-5 py-4 text-xs text-zinc-400">
              Busca rápida aplicada aos {leads.length} lead
              {leads.length === 1 ? "" : "s"} desta página. Limpe a busca para
              navegar entre páginas.
            </p>
          ) : (
            <Pagination
              basePath="/bc-core/prospeccao"
              page={page}
              totalPages={totalPages}
              total={total}
              pageSize={pageSize}
              params={{
                sistema: sistemaAtualId ?? undefined,
                campanha: campanhaAtualId ?? undefined,
                status: statusAtual ?? undefined,
              }}
            />
          )}
        </div>
      )}
    </section>
  );
}
