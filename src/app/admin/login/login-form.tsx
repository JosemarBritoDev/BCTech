"use client";

import { useActionState } from "react";
import { Loader2, LockKeyhole } from "lucide-react";

import { loginAction, type LoginState } from "./actions";

const initialState: LoginState = { error: null };

const fieldClassName =
  "w-full rounded-xl border border-zinc-800 bg-background px-3 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 transition-colors focus:border-brand/60 focus:outline-none focus:ring-2 focus:ring-brand/20 disabled:cursor-not-allowed disabled:opacity-60";

type LoginFormProps = {
  disabled: boolean;
  configError: string | null;
};

export function LoginForm({ disabled, configError }: LoginFormProps) {
  const [state, formAction, isPending] = useActionState(
    loginAction,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="admin-email" className="text-xs font-medium text-zinc-400">
          E-mail
        </label>
        <input
          id="admin-email"
          name="email"
          type="email"
          required
          autoComplete="username"
          placeholder="admin@britoscode.tech"
          disabled={disabled || isPending}
          className={fieldClassName}
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="admin-password"
          className="text-xs font-medium text-zinc-400"
        >
          Senha
        </label>
        <input
          id="admin-password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          placeholder="Sua senha administrativa"
          disabled={disabled || isPending}
          className={fieldClassName}
        />
      </div>

      {configError || state.error ? (
        <p
          role="alert"
          className="rounded-xl border border-red-500/30 bg-red-500/5 px-3 py-2 text-xs font-medium text-red-700 dark:border-red-400/30 dark:bg-red-400/5 dark:text-red-300"
        >
          {configError ?? state.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={disabled || isPending}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand/90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <LockKeyhole className="size-4" aria-hidden="true" />
        )}
        {isPending ? "Entrando..." : "Entrar no painel"}
      </button>
    </form>
  );
}
