"use client";

import { useActionState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  KeyRound,
  Loader2,
  LogIn,
  ShieldCheck,
} from "lucide-react";

import { loginParceiroAction, type ParceiroFormState } from "./actions";

const initialState: ParceiroFormState = { status: "idle", message: null };

const fieldClass =
  "w-full rounded-xl border border-zinc-800 bg-background px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 transition-colors focus:border-brand/60 focus:outline-none focus:ring-2 focus:ring-brand/20 disabled:cursor-not-allowed disabled:opacity-60";

const labelClass = "text-xs font-medium text-zinc-300";

export function ParceiroLoginForm() {
  const [state, formAction, isPending] = useActionState(
    loginParceiroAction,
    initialState,
  );

  return (
    <div className="mx-auto w-full max-w-md rounded-3xl border border-zinc-800 bg-surface p-6 shadow-xl shadow-black/5 sm:p-8">
      <div className="flex items-center gap-3">
        <span className="grid size-11 place-items-center rounded-xl bg-violet-600 text-white">
          <KeyRound className="size-5" aria-hidden="true" />
        </span>
        <div>
          <h1 className="text-lg font-semibold text-zinc-50">
            Já sou parceiro
          </h1>
          <p className="text-xs text-zinc-400">
            Acesse o portal do parceiro BCTech
          </p>
        </div>
      </div>

      <form action={formAction} className="mt-7 space-y-4">
        {state.status === "error" && state.message ? (
          <p
            role="alert"
            className="rounded-xl border border-red-500/30 bg-red-500/5 px-4 py-3 text-xs font-medium leading-relaxed text-red-700 dark:border-red-400/30 dark:bg-red-400/5 dark:text-red-300"
          >
            {state.message}
          </p>
        ) : null}

        <div className="space-y-1.5">
          <label htmlFor="parceiro-login-identificador" className={labelClass}>
            CPF/CNPJ ou e-mail <span className="text-brand">*</span>
          </label>
          <input
            id="parceiro-login-identificador"
            name="identificador"
            type="text"
            required
            minLength={3}
            maxLength={254}
            autoComplete="username"
            placeholder="Seu CPF/CNPJ ou e-mail cadastrado"
            disabled={isPending}
            className={fieldClass}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="parceiro-login-senha" className={labelClass}>
            Senha <span className="text-brand">*</span>
          </label>
          <input
            id="parceiro-login-senha"
            name="senha"
            type="password"
            required
            maxLength={72}
            autoComplete="current-password"
            placeholder="Sua senha cadastrada"
            disabled={isPending}
            className={fieldClass}
          />
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-900/20 transition-colors hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Entrando...
            </>
          ) : (
            <>
              <LogIn className="size-4" aria-hidden="true" />
              Acessar meu portal
            </>
          )}
        </button>
      </form>

      <div className="mt-6 space-y-3 border-t border-zinc-800 pt-5 text-xs text-zinc-400">
        <p>
          Ainda não é parceiro?{" "}
          <Link
            href="/parceiros#cadastro-parceiro"
            className="font-semibold text-brand transition-colors hover:text-brand/80"
          >
            Quero ser parceiro
          </Link>
        </p>
        <p className="flex items-start gap-2 leading-relaxed text-zinc-500">
          <ShieldCheck
            className="mt-0.5 size-3.5 shrink-0 text-brand"
            aria-hidden="true"
          />
          Cadastros pendentes podem acessar o portal para acompanhar a análise.
          Contas bloqueadas devem falar com o suporte.
        </p>
        <Link
          href="/parceiros"
          className="inline-flex items-center gap-1.5 font-medium text-zinc-300 transition-colors hover:text-brand"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Voltar para o programa de parceiros
        </Link>
      </div>
    </div>
  );
}
