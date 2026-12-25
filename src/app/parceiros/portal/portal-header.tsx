"use client";

import { useActionState, useState, type FormEvent } from "react";
import { KeyRound, LogOut, X } from "lucide-react";

import {
  alterarSenhaParceiroAction,
  sairParceiroAction,
} from "@/app/parceiros/actions";
import type { ParceiroFormState } from "@/app/parceiros/actions";
import { ThemeToggle } from "@/components/theme-toggle";

const initialState: ParceiroFormState = {
  status: "idle",
  message: null,
};

const inputClass =
  "w-full rounded-xl border border-zinc-800 bg-background px-3 py-2.5 text-sm text-zinc-100 outline-none transition-colors placeholder:text-zinc-600 focus:border-brand";

function PasswordDialog({ onClose }: { onClose: () => void }) {
  const [state, formAction, pending] = useActionState(
    alterarSenhaParceiroAction,
    initialState,
  );

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-black/60 p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="change-password-title"
        className="w-full max-w-md rounded-2xl border border-zinc-800 bg-surface p-5 shadow-2xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="change-password-title"
              className="text-lg font-semibold text-zinc-50"
            >
              Trocar senha
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              Confirme sua senha atual para cadastrar uma nova.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar troca de senha"
            className="grid size-9 shrink-0 place-items-center rounded-full border border-zinc-800 text-zinc-400 transition-colors hover:text-zinc-100"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <form action={formAction} className="mt-5 space-y-4">
          <label className="grid gap-1.5 text-xs font-medium text-zinc-400">
            Senha atual
            <input
              name="senhaAtual"
              type="password"
              autoComplete="current-password"
              required
              maxLength={72}
              className={inputClass}
            />
          </label>
          <label className="grid gap-1.5 text-xs font-medium text-zinc-400">
            Nova senha
            <input
              name="novaSenha"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              maxLength={72}
              className={inputClass}
            />
          </label>
          <label className="grid gap-1.5 text-xs font-medium text-zinc-400">
            Confirmar nova senha
            <input
              name="confirmarSenha"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              maxLength={72}
              className={inputClass}
            />
          </label>

          {state.message ? (
            <p
              role={state.status === "error" ? "alert" : "status"}
              className={
                state.status === "error"
                  ? "text-sm text-red-600 dark:text-red-300"
                  : "text-sm text-emerald-700 dark:text-emerald-300"
              }
            >
              {state.message}
            </p>
          ) : null}

          <div className="flex flex-wrap justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-zinc-800 px-4 py-2.5 text-sm font-medium text-zinc-300 transition-colors hover:text-zinc-50"
            >
              Fechar
            </button>
            <button
              type="submit"
              disabled={pending}
              className="rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand/90 disabled:cursor-wait disabled:opacity-60"
            >
              {pending ? "Salvando..." : "Salvar nova senha"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export function PortalHeader({ nome }: { nome?: string }) {
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);

  function confirmarSaida(event: FormEvent<HTMLFormElement>) {
    if (!window.confirm("Deseja realmente sair?")) {
      event.preventDefault();
    }
  }

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-zinc-800/80 bg-background/95 backdrop-blur-xl">
        <div className="mx-auto flex min-h-16 max-w-6xl items-center gap-3 px-4 py-2 sm:px-6 lg:px-8">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[10px] font-medium uppercase tracking-[0.14em] text-zinc-500">
              Portal do parceiro
            </p>
            <p className="truncate text-sm font-semibold text-zinc-100">
              {nome ?? "Parceiro"}
            </p>
          </div>
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setPasswordDialogOpen(true)}
            aria-label="Trocar senha"
            title="Trocar senha"
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-zinc-800 px-3 text-xs font-medium text-zinc-300 transition-colors hover:border-brand/40 hover:text-brand"
          >
            <KeyRound className="size-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Trocar senha</span>
          </button>
          <form action={sairParceiroAction} onSubmit={confirmarSaida}>
            <button
              type="submit"
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-zinc-800 px-3 text-xs font-medium text-zinc-300 transition-colors hover:border-brand/40 hover:text-zinc-50"
            >
              <LogOut className="size-3.5" aria-hidden="true" />
              Sair
            </button>
          </form>
        </div>
      </header>
      {passwordDialogOpen ? (
        <PasswordDialog onClose={() => setPasswordDialogOpen(false)} />
      ) : null}
    </>
  );
}
