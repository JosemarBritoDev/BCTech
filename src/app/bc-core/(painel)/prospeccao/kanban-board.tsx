"use client";

import { useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import {
  Clock,
  Flame,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Trash2,
} from "lucide-react";

import { ConfirmDialogButton } from "@/components/admin/confirm-dialog-button";
import { StatusBadge } from "@/components/status-badge";
import type { ProspeccaoLeadStatus } from "@/generated/prisma/enums";
import {
  buildProspeccaoHref,
  formatarDataHora,
  formatarTelefone,
  PROSPECCAO_KANBAN_COLUNAS,
  PROSPECCAO_KANBAN_ETAPAS,
  PROSPECCAO_MODO_LABELS,
  PROSPECCAO_STATUS_PARA_COLUNA,
  PROSPECCAO_STATUS_PARA_ETAPA,
  whatsAppHref,
  type ProspeccaoKanbanStatusMover,
  type ProspeccaoLeadListItem,
} from "@/lib/admin/prospeccao-ui";
import {
  excluirLeadProspeccaoAction,
  moverLeadKanbanAction,
} from "./actions";

type KanbanBoardProps = {
  leads: ProspeccaoLeadListItem[];
  sistemaAtualId: string | null;
  campanhaAtualId: string | null;
  statusAtual: ProspeccaoLeadStatus | null;
  page: number;
  mostrarDescartados: boolean;
};

export function KanbanBoard({
  leads,
  sistemaAtualId,
  campanhaAtualId,
  statusAtual,
  page,
  mostrarDescartados,
}: KanbanBoardProps) {
  const returnTo = buildProspeccaoHref({
    sistema: sistemaAtualId,
    campanha: campanhaAtualId,
    status: statusAtual,
    page,
  });
  const colunasVisiveis = PROSPECCAO_KANBAN_COLUNAS.filter(
    (coluna) => mostrarDescartados || coluna.id !== "DESCARTADO_BLACKLIST",
  );
  const somenteDescartadosOcultos =
    !mostrarDescartados &&
    leads.length > 0 &&
    leads.every(
      (lead) =>
        PROSPECCAO_STATUS_PARA_COLUNA[lead.status] === "DESCARTADO_BLACKLIST",
    );
  const boardRef = useRef<HTMLDivElement>(null);
  const descartadosVisiveisAnterior = useRef(mostrarDescartados);

  useEffect(() => {
    const acabouDeExibir =
      mostrarDescartados && !descartadosVisiveisAnterior.current;
    descartadosVisiveisAnterior.current = mostrarDescartados;

    if (!acabouDeExibir || !boardRef.current) {
      return;
    }

    const reduzirMovimento = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    boardRef.current.scrollTo({
      left: boardRef.current.scrollWidth,
      behavior: reduzirMovimento ? "auto" : "smooth",
    });
  }, [mostrarDescartados]);

  return (
    <div className="p-4">
      {somenteDescartadosOcultos ? (
        <p className="rounded-xl border border-dashed border-zinc-800 bg-background/40 px-4 py-6 text-center text-xs leading-relaxed text-zinc-400">
          {leads.length === 1
            ? "O lead desta página está em Descartado / Blacklist."
            : `Os ${leads.length} leads desta página estão em Descartado / Blacklist.`}{" "}
          Use “Mostrar descartados” na barra de filtros para exibi-los.
        </p>
      ) : (
        <div
          ref={boardRef}
          role="region"
          aria-label="Quadro Kanban de leads"
          tabIndex={0}
          className="flex snap-x snap-proximity gap-3 overflow-x-auto overscroll-x-contain rounded-xl pb-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
        >
          {colunasVisiveis.map((coluna) => {
            const cards = leads.filter(
              (lead) =>
                PROSPECCAO_STATUS_PARA_COLUNA[lead.status] === coluna.id,
            );
            const tituloId = `kanban-coluna-${coluna.id}`;

            return (
              <article
                key={coluna.id}
                aria-labelledby={tituloId}
                className="flex w-[84vw] max-w-72 shrink-0 snap-start flex-col rounded-xl border border-zinc-800 bg-background/40 p-3 sm:w-72"
              >
                <header className="mb-3 flex items-center justify-between gap-2 border-b border-zinc-800/70 pb-2">
                  <h3
                    id={tituloId}
                    className="flex min-w-0 items-center gap-1.5 text-xs font-semibold text-zinc-200"
                  >
                    {coluna.id === "QUENTE_PROPOSTA" ? (
                      <Flame
                        className="size-3.5 shrink-0 text-brand"
                        aria-hidden="true"
                      />
                    ) : null}
                    <span className="break-words">{coluna.titulo}</span>
                  </h3>
                  <span className="shrink-0 rounded-full border border-zinc-800 bg-zinc-900/70 px-2 py-0.5 text-[10px] font-medium text-zinc-400">
                    {cards.length}
                  </span>
                </header>

                <div className="space-y-2">
                  {cards.length > 0 ? (
                    cards.map((lead) => (
                      <KanbanCard
                        key={lead.id}
                        lead={lead}
                        returnTo={returnTo}
                        editarHref={buildProspeccaoHref({
                          sistema: sistemaAtualId,
                          campanha: campanhaAtualId,
                          status: statusAtual,
                          page,
                          lead: lead.id,
                        })}
                      />
                    ))
                  ) : (
                    <p className="rounded-lg border border-dashed border-zinc-800 px-3 py-4 text-center text-[11px] text-zinc-400">
                      {coluna.id === "DESCARTADO_BLACKLIST"
                        ? "Nenhum lead descartado nesta página."
                        : "Nenhum lead nesta etapa."}
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

type KanbanCardProps = {
  lead: ProspeccaoLeadListItem;
  returnTo: string;
  editarHref: string;
};

function KanbanCard({ lead, returnTo, editarHref }: KanbanCardProps) {
  const whatsapp = whatsAppHref(lead.telefone);
  const bloqueado = lead.status === "BLACKLIST";
  const deleteFormId = `kanban-delete-${lead.id}`;
  const statusSelectId = `kanban-status-${lead.id}`;
  const sistema = lead.campanha.sistema.nome;
  const localidade = lead.campanha.cidade;
  const nicho = lead.campanha.nichoBusca;

  return (
    <article className="rounded-xl border border-zinc-800 bg-surface p-3">
      <div className="flex items-start justify-between gap-2">
        <h4 className="min-w-0 text-sm font-semibold leading-snug text-zinc-100">
          <Link
            href={editarHref}
            title={lead.nomeEmpresa}
            aria-label={`Abrir conversa de ${lead.nomeEmpresa}`}
            className="line-clamp-2 break-words outline-offset-4 transition-colors hover:text-brand focus-visible:text-brand motion-reduce:transition-none"
          >
            {lead.nomeEmpresa}
          </Link>
        </h4>
        <span
          className="inline-flex max-w-[45%] shrink-0 items-center truncate rounded-full border border-zinc-700 bg-zinc-800/60 px-2 py-0.5 text-[10px] font-medium text-zinc-300"
          title={sistema}
        >
          {sistema}
        </span>
      </div>

      <div className="mt-2 space-y-1 text-[11px] leading-relaxed text-zinc-400">
        <p className="flex items-start gap-1.5">
          <Phone
            className="mt-0.5 size-3.5 shrink-0 text-zinc-500"
            aria-hidden="true"
          />
          {whatsapp ? (
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Abrir WhatsApp de ${lead.nomeEmpresa}`}
              className="break-all text-zinc-300 transition-colors hover:text-accent motion-reduce:transition-none"
            >
              {formatarTelefone(lead.telefone)}
            </a>
          ) : (
            <span className="break-all">
              {formatarTelefone(lead.telefone)}
            </span>
          )}
        </p>
        <p className="flex items-start gap-1.5">
          <MapPin
            className="mt-0.5 size-3.5 shrink-0 text-zinc-500"
            aria-hidden="true"
          />
          <span
            className="min-w-0 break-words"
            title={`${localidade} — ${nicho}`}
          >
            {localidade} <span aria-hidden="true">·</span>{" "}
            <span className="text-zinc-400">{nicho}</span>
          </span>
        </p>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1.5">
        <span className="sr-only">Modo de atendimento:</span>
        <StatusBadge
          label={PROSPECCAO_MODO_LABELS[lead.modoAtendimento]}
          tone={lead.modoAtendimento === "IA" ? "brand" : "amber"}
          withDot={false}
        />
        {bloqueado ? (
          <StatusBadge
            label="Blacklist · sem envio"
            tone="red"
            withDot={false}
          />
        ) : null}
        <span className="inline-flex items-center gap-1 text-[11px] text-zinc-400">
          <Clock
            className="size-3.5 shrink-0 text-zinc-500"
            aria-hidden="true"
          />
          <span className="sr-only">Última interação:</span>
          {lead.ultimaInteracao ? (
            <time dateTime={new Date(lead.ultimaInteracao).toISOString()}>
              {formatarDataHora(lead.ultimaInteracao)}
            </time>
          ) : (
            <span>Sem interação</span>
          )}
        </span>
      </div>

      <MoverEtapaForm
        key={`mover-${lead.id}-${lead.status}`}
        leadId={lead.id}
        nomeEmpresa={lead.nomeEmpresa}
        etapaAtual={PROSPECCAO_STATUS_PARA_ETAPA[lead.status]}
        bloqueado={bloqueado}
        returnTo={returnTo}
        selectId={statusSelectId}
      />

      <form
        id={deleteFormId}
        action={excluirLeadProspeccaoAction}
        className="hidden"
      >
        <input type="hidden" name="leadId" value={lead.id} />
        <input type="hidden" name="returnTo" value={returnTo} />
      </form>

      <div className="mt-2.5 grid grid-cols-2 gap-1.5">
        {whatsapp ? (
          <a
            href={whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Abrir WhatsApp de ${lead.nomeEmpresa} em nova aba`}
            className="col-span-2 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] font-medium text-emerald-700 transition-colors hover:bg-emerald-500/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 motion-reduce:transition-none dark:text-emerald-300 sm:min-h-10"
          >
            <MessageCircle className="size-3.5 shrink-0" aria-hidden="true" />
            Abrir WhatsApp
          </a>
        ) : (
          <span
            aria-disabled="true"
            title="Telefone inválido para abrir o WhatsApp"
            className="col-span-2 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-zinc-800 px-2.5 py-1.5 text-[11px] text-zinc-500 sm:min-h-10"
          >
            <MessageCircle className="size-3.5 shrink-0" aria-hidden="true" />
            WhatsApp indisponível
          </span>
        )}

        <Link
          href={editarHref}
          aria-label={`Editar lead ${lead.nomeEmpresa}`}
          className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-zinc-800 px-2.5 py-1.5 text-[11px] font-medium text-zinc-300 transition-colors hover:border-brand/40 hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 motion-reduce:transition-none sm:min-h-10"
        >
          <Pencil className="size-3.5 shrink-0" aria-hidden="true" />
          Editar
        </Link>

        <ConfirmDialogButton
          triggerLabel={
            <>
              <Trash2 className="size-3.5 shrink-0" aria-hidden="true" />
              Excluir
            </>
          }
          triggerClassName="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/5 px-2.5 py-1.5 text-[11px] font-medium text-rose-700 transition-colors hover:bg-rose-500/10 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 motion-reduce:transition-none dark:text-rose-300 dark:hover:text-rose-200 sm:min-h-10"
          triggerAriaLabel={`Excluir lead ${lead.nomeEmpresa}`}
          title="Excluir lead"
          message={`Tem certeza que deseja excluir o lead "${lead.nomeEmpresa}" e todo o histórico de mensagens? Esta ação não pode ser desfeita.`}
          formId={deleteFormId}
        />
      </div>
    </article>
  );
}

type MoverEtapaFormProps = {
  leadId: string;
  nomeEmpresa: string;
  etapaAtual: ProspeccaoKanbanStatusMover;
  bloqueado: boolean;
  returnTo: string;
  selectId: string;
};

function MoverEtapaForm({
  leadId,
  nomeEmpresa,
  etapaAtual,
  bloqueado,
  returnTo,
  selectId,
}: MoverEtapaFormProps) {
  return (
    <form action={moverLeadKanbanAction} className="mt-2.5 space-y-1">
      <input type="hidden" name="leadId" value={leadId} />
      <input type="hidden" name="returnTo" value={returnTo} />
      <label htmlFor={selectId} className="sr-only">
        Etapa de {nomeEmpresa}
      </label>
      <SelectEtapa
        id={selectId}
        etapaAtual={etapaAtual}
        bloqueado={bloqueado}
      />
      {bloqueado ? (
        <p className="text-[11px] leading-relaxed text-red-700 dark:text-red-300">
          Blacklist — nenhum envio será feito.
        </p>
      ) : null}
    </form>
  );
}

function SelectEtapa({
  id,
  etapaAtual,
  bloqueado,
}: {
  id: string;
  etapaAtual: ProspeccaoKanbanStatusMover;
  bloqueado: boolean;
}) {
  const { pending } = useFormStatus();

  return (
    <select
      id={id}
      name="status"
      defaultValue={etapaAtual}
      onChange={(event) => event.currentTarget.form?.requestSubmit()}
      disabled={pending || bloqueado}
      aria-busy={pending}
      className="min-h-11 w-full rounded-lg border border-zinc-800 bg-background px-2.5 py-2 text-xs text-zinc-100 transition-colors focus:border-brand/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none sm:min-h-10"
    >
      {PROSPECCAO_KANBAN_ETAPAS.map((etapa) => (
        <option key={etapa.status} value={etapa.status}>
          {etapa.label}
        </option>
      ))}
    </select>
  );
}
