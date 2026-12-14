"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Megaphone, Pencil, Trash2 } from "lucide-react";

import {
  atualizarCampanhaAction,
  excluirCampanhaAction,
  type ExcluirCampanhaActionState,
  type ProspeccaoSistemaActionState,
} from "./actions";
import { Modal } from "./modal";
import { ConfirmDialogButton } from "@/components/admin/confirm-dialog-button";

export type CampanhaPainel = {
  id: string;
  nome: string;
  nichoBusca: string;
  cidade: string;
  limiteDiario: number;
  status: "ATIVA" | "PAUSADA" | "CONCLUIDA";
  leadsCount: number;
  sistema: {
    id: string;
    nome: string;
  };
};

type CampaignsBarProps = {
  campanhas: CampanhaPainel[];
  sistemaAtualId: string | null;
};

const INITIAL_STATE: ProspeccaoSistemaActionState = { error: null };
const INITIAL_DELETE_STATE: ExcluirCampanhaActionState = {
  ok: false,
  error: null,
};

const STATUS_BADGE: Record<
  CampanhaPainel["status"],
  { label: string; className: string }
> = {
  ATIVA: {
    label: "Ativa",
    className: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  },
  PAUSADA: {
    label: "Pausada",
    className: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  },
  CONCLUIDA: {
    label: "Concluída",
    className: "border-zinc-700 bg-zinc-800/60 text-zinc-400",
  },
};

const INPUT_CLASS =
  "w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-brand focus:outline-none";

export function CampaignsBar({
  campanhas,
  sistemaAtualId,
}: CampaignsBarProps) {
  const router = useRouter();
  const [editando, setEditando] = useState<CampanhaPainel | null>(null);
  const [state, formAction, isPending] = useActionState(
    atualizarCampanhaAction,
    INITIAL_STATE,
  );
  const [deleteState, deleteFormAction, isDeleting] = useActionState(
    excluirCampanhaAction,
    INITIAL_DELETE_STATE,
  );

  const visiveis = sistemaAtualId
    ? campanhas.filter((c) => c.sistema.id === sistemaAtualId)
    : campanhas;

  useEffect(() => {
    if (state.ok) {
      setEditando(null);
      router.refresh();
    }
  }, [state.ok, router]);

  useEffect(() => {
    if (deleteState.ok) {
      router.refresh();
    }
  }, [deleteState, router]);

  return (
    <section className="space-y-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/50 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-xl border border-brand/30 bg-brand/10 text-brand">
            <Megaphone className="size-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-zinc-100">
              Campanhas cadastradas
            </h2>
            <p className="text-xs text-zinc-400">
              Gerencie status, limite diário, nicho ou exclua campanhas para
              recriar.
            </p>
          </div>
        </div>
        <span className="text-xs text-zinc-500">
          {visiveis.length} campanha{visiveis.length === 1 ? "" : "s"}
        </span>
      </div>

      {"error" in deleteState && deleteState.error ? (
        <p
          role="alert"
          className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200"
        >
          {deleteState.error}
        </p>
      ) : null}

      {visiveis.length === 0 ? (
        <p className="rounded-xl border border-dashed border-zinc-800 p-4 text-xs text-zinc-400">
          Nenhuma campanha neste filtro. Clique em{" "}
          <strong className="text-zinc-200">+ Nova campanha</strong> no topo
          para criar e disparar o garimpo.
        </p>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {visiveis.map((campanha) => {
            const badge = STATUS_BADGE[campanha.status];

            return (
              <div
                key={campanha.id}
                className="flex flex-col justify-between rounded-xl border border-zinc-800 bg-zinc-950/70 p-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold text-zinc-100">
                      {campanha.nome}
                    </h3>
                    <span
                      className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400">
                    Sistema:{" "}
                    <span className="text-zinc-200">
                      {campanha.sistema.nome}
                    </span>
                  </p>
                  <p className="text-xs text-zinc-400">
                    {campanha.cidade} · {campanha.nichoBusca}
                  </p>
                  <p className="text-[11px] text-zinc-500">
                    Limite: {campanha.limiteDiario}/dia ·{" "}
                    {campanha.leadsCount} lead
                    {campanha.leadsCount === 1 ? "" : "s"}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-zinc-800/80 pt-3">
                  <button
                    type="button"
                    onClick={() => setEditando(campanha)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-300 transition-colors hover:text-brand"
                  >
                    <Pencil className="size-3.5" aria-hidden="true" />
                    Editar
                  </button>

                  <form
                    id={`form-excluir-campanha-${campanha.id}`}
                    action={deleteFormAction}
                  >
                    <input type="hidden" name="id" value={campanha.id} />
                  </form>
                  <ConfirmDialogButton
                    formId={`form-excluir-campanha-${campanha.id}`}
                    title="Excluir campanha"
                    message={`Tem certeza que deseja excluir a campanha ${campanha.nome}? Esta ação não pode ser desfeita. Os leads e o histórico de mensagens vinculados a esta campanha também serão excluídos em cascata.`}
                    confirmLabel={isDeleting ? "Excluindo..." : "Excluir"}
                    disabled={isDeleting}
                    triggerClassName="inline-flex items-center gap-1.5 text-xs font-medium text-rose-400 transition-colors hover:text-rose-300 disabled:cursor-not-allowed disabled:opacity-60"
                    triggerLabel={
                      <>
                        <Trash2 className="size-3.5" aria-hidden="true" />
                        {isDeleting ? "Excluindo..." : "Excluir"}
                      </>
                    }
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(editando)}
        onClose={() => setEditando(null)}
        title="Editar campanha"
        description="Ajuste o status, limite diário ou critérios da campanha."
      >
        {editando ? (
          <form action={formAction} className="space-y-4">
            <input type="hidden" name="id" value={editando.id} />

            {state.error ? (
              <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                {state.error}
              </p>
            ) : null}

            <div className="space-y-1.5">
              <label
                htmlFor="edit-campanha-nome"
                className="block text-xs font-medium text-zinc-300"
              >
                Nome da campanha *
              </label>
              <input
                id="edit-campanha-nome"
                name="nome"
                defaultValue={editando.nome}
                required
                className={INPUT_CLASS}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="edit-campanha-nicho"
                  className="block text-xs font-medium text-zinc-300"
                >
                  Nicho de busca *
                </label>
                <input
                  id="edit-campanha-nicho"
                  name="nichoBusca"
                  defaultValue={editando.nichoBusca}
                  required
                  className={INPUT_CLASS}
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="edit-campanha-cidade"
                  className="block text-xs font-medium text-zinc-300"
                >
                  Cidade *
                </label>
                <input
                  id="edit-campanha-cidade"
                  name="cidade"
                  defaultValue={editando.cidade}
                  required
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="edit-campanha-limite"
                  className="block text-xs font-medium text-zinc-300"
                >
                  Limite diário (envios/dia) *
                </label>
                <input
                  id="edit-campanha-limite"
                  name="limiteDiario"
                  type="number"
                  min={1}
                  max={200}
                  defaultValue={editando.limiteDiario}
                  required
                  className={INPUT_CLASS}
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="edit-campanha-status"
                  className="block text-xs font-medium text-zinc-300"
                >
                  Status *
                </label>
                <select
                  id="edit-campanha-status"
                  name="status"
                  defaultValue={editando.status}
                  className={INPUT_CLASS}
                >
                  <option value="ATIVA">Ativa</option>
                  <option value="PAUSADA">Pausada</option>
                  <option value="CONCLUIDA">Concluída</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditando(null)}
                className="rounded-xl border border-zinc-800 px-3 py-2 text-xs text-zinc-300 hover:bg-zinc-800"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="rounded-xl bg-brand px-4 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {isPending ? "Salvando..." : "Salvar alterações"}
              </button>
            </div>
          </form>
        ) : null}
      </Modal>
    </section>
  );
}
