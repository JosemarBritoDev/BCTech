"use client";

import { Pencil, Trash2 } from "lucide-react";

import { ConfirmDialogButton } from "@/components/admin/confirm-dialog-button";
import type { ProspeccaoLeadListItem } from "./lead-funnel";
import {
  atualizarJanelaComercialAction,
  excluirLeadProspeccaoAction,
  moverLeadKanbanAction,
} from "./actions";

const COLUNAS = [
  { status: "NA_FILA", titulo: "Na fila / Agendado" },
  { status: "AGENDADO", titulo: "Agendado" },
  { status: "ABORDADO", titulo: "Abordado" },
  { status: "EM_CONVERSA", titulo: "Em conversa" },
  { status: "QUENTE_PROPOSTA", titulo: "Quente para proposta" },
  { status: "DESCARTADO", titulo: "Descartado / Sem interesse" },
] as const;

const INPUT_CLASS =
  "w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-brand focus:outline-none";

const DIAS = [
  { value: 1, label: "Seg" },
  { value: 2, label: "Ter" },
  { value: 3, label: "Qua" },
  { value: 4, label: "Qui" },
  { value: 5, label: "Sex" },
  { value: 6, label: "Sáb" },
  { value: 7, label: "Dom" },
] as const;

type Janela = {
  activeWeekdays: readonly number[];
  startTime: string;
  endTime: string;
};

type KanbanBoardProps = {
  leads: ProspeccaoLeadListItem[];
  janela: Janela;
};

function telefoneWaMe(telefone: string): string {
  return `https://wa.me/${telefone.replace(/\D/g, "")}`;
}

export function KanbanBoard({ leads, janela }: KanbanBoardProps) {
  const janelaFormId = "janela-comercial-form";

  return (
    <section id="kanban" className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
      <div>
        <h2 className="text-base font-semibold text-zinc-100">Quadro Kanban de leads</h2>
        <p className="mt-1 text-xs text-zinc-400">
          O webhook move os cards automaticamente conforme a conversa. Ações manuais ficam em cada card.
        </p>
      </div>

      <form id={janelaFormId} action={atualizarJanelaComercialAction} className="grid gap-2 rounded-xl border border-zinc-800 bg-background/50 p-3 sm:grid-cols-[1.6fr_1fr_1fr_auto]">
        <fieldset className="flex flex-wrap gap-2">
          <legend className="mb-1 text-[11px] font-medium text-zinc-400">Dias ativos</legend>
          {DIAS.map((dia) => (
            <label key={dia.value} className="flex items-center gap-1 text-xs text-zinc-300">
              <input
                type="checkbox"
                name="activeWeekdays"
                value={dia.value}
                defaultChecked={janela.activeWeekdays.includes(dia.value)}
                className="size-3.5 accent-[var(--brand)]"
              />
              {dia.label}
            </label>
          ))}
        </fieldset>
        <label className="text-[11px] text-zinc-400">
          Início (BRT)
          <input name="startTime" type="time" defaultValue={janela.startTime} className={INPUT_CLASS} />
        </label>
        <label className="text-[11px] text-zinc-400">
          Fim (BRT)
          <input name="endTime" type="time" defaultValue={janela.endTime} className={INPUT_CLASS} />
        </label>
        <button type="submit" className="self-end rounded-lg bg-brand px-3 py-2 text-xs font-semibold text-white hover:bg-brand/90">
          Salvar janela
        </button>
      </form>

      <div className="flex gap-3 overflow-x-auto pb-2">
        {COLUNAS.map((coluna) => {
          const cards = leads.filter((lead) => lead.status === coluna.status);

          return (
            <article
              key={coluna.status}
              className="min-h-48 w-64 shrink-0 rounded-xl border border-zinc-800 bg-background/40 p-3 sm:w-72"
            >
              <header className="mb-3 flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-zinc-200">{coluna.titulo}</h3>
                <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-[10px] text-zinc-400">
                  {cards.length}
                </span>
              </header>

              <div className="space-y-2">
                {cards.length ? cards.map((lead) => {
                  const deleteFormId = `kanban-delete-${lead.id}`;

                  return (
                    <div key={lead.id} className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-3">
                      <p className="text-sm font-medium text-zinc-100">{lead.nomeEmpresa}</p>
                      <p className="mt-0.5 text-[11px] text-zinc-500">{lead.campanha.sistema.nome}</p>

                      <form action={moverLeadKanbanAction} className="mt-2">
                        <input type="hidden" name="leadId" value={lead.id} />
                        <select
                          name="status"
                          defaultValue={lead.status}
                          onChange={(event) => event.currentTarget.form?.requestSubmit()}
                          className={INPUT_CLASS}
                          aria-label={`Mover ${lead.nomeEmpresa} de etapa`}
                        >
                          {COLUNAS.map((item) => (
                            <option key={item.status} value={item.status}>{item.titulo}</option>
                          ))}
                        </select>
                      </form>

                      <div className="mt-2 flex items-center gap-2 text-[11px]">
                        <a
                          href={telefoneWaMe(lead.telefone)}
                          target="_blank"
                          rel="noreferrer"
                          className="text-emerald-400 hover:text-emerald-300"
                        >
                          Abrir WhatsApp
                        </a>
                        <a
                          href={`/bc-core/prospeccao?lead=${lead.id}`}
                          className="inline-flex items-center gap-1 text-zinc-300 hover:text-brand"
                        >
                          <Pencil className="size-3" aria-hidden="true" />
                          Editar
                        </a>
                        <form id={deleteFormId} action={excluirLeadProspeccaoAction}>
                          <input type="hidden" name="leadId" value={lead.id} />
                        </form>
                        <ConfirmDialogButton
                          triggerLabel={<Trash2 className="size-3" aria-hidden="true" />}
                          triggerClassName="text-rose-400 hover:text-rose-300"
                          title="Excluir lead"
                          message={`Tem certeza que deseja excluir o lead "${lead.nomeEmpresa}" e todo o histórico de mensagens? Esta ação não pode ser desfeita.`}
                          formId={deleteFormId}
                        />
                      </div>
                    </div>
                  );
                }) : (
                  <p className="text-[11px] text-zinc-600">Nenhum lead nesta etapa.</p>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
