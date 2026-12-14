"use client";

import { useState } from "react";
import { Check, Copy, Eye, EyeOff, Pencil } from "lucide-react";

import { ConfirmDialogButton } from "@/components/admin/confirm-dialog-button";

type CopyButtonProps = {
  text: string;
  label: string;
  className?: string;
};

export function CopyButton({ text, label, className }: CopyButtonProps) {
  const [feedback, setFeedback] = useState<"idle" | "copied" | "failed">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setFeedback("copied");
    } catch {
      setFeedback("failed");
    }
    window.setTimeout(() => setFeedback("idle"), 1800);
  }

  return (
    <button
      type="button"
      onClick={copy}
      className={className ?? "inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 px-2.5 py-1.5 text-xs text-zinc-300 hover:border-brand/50 hover:text-brand"}
    >
      {feedback === "copied" ? (
        <Check className="size-3.5" aria-hidden="true" />
      ) : (
        <Copy className="size-3.5" aria-hidden="true" />
      )}
      {feedback === "copied"
        ? "Copiado!"
        : feedback === "failed"
          ? "Falha ao copiar"
          : label}
    </button>
  );
}

type CredentialCardProps = {
  credential: {
    id: string;
    label: string;
    systemSlug: string;
    roleBadge: string;
    loginIdentifier: string;
    secretValue: string;
    loginUrl: string | null;
    notes: string | null;
  };
  systemLabel: string;
};

type CredentialCardActions = {
  updateAction: (formData: FormData) => void | Promise<void>;
  deleteAction: (formData: FormData) => void | Promise<void>;
  fieldClass: string;
  buttonClass: string;
  systemOptions: ReadonlyArray<{ value: string; label: string }>;
};

export function CredentialCard({
  credential,
  systemLabel,
  actions,
}: CredentialCardProps & { actions: CredentialCardActions }) {
  const [revealed, setRevealed] = useState(false);

  return (
    <article className="rounded-xl border border-zinc-800 bg-background/40 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-medium text-zinc-100">{credential.label}</h3>
          <p className="mt-1 text-xs text-zinc-500">
            {systemLabel} · {credential.roleBadge}
          </p>
        </div>
        {credential.loginUrl ? (
          <a
            href={credential.loginUrl}
            target="_blank"
            rel="noreferrer"
            className="text-xs text-brand hover:text-fuchsia-300"
          >
            Abrir sistema
          </a>
        ) : null}
      </div>
      <div className="mt-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="min-w-0 break-all font-mono text-xs text-zinc-300">
            {credential.loginIdentifier}
          </span>
          <CopyButton text={credential.loginIdentifier} label="Copiar Login/CPF" />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs text-zinc-300">
            {revealed ? credential.secretValue : "••••••••••••"}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setRevealed((value) => !value)}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 px-2.5 py-1.5 text-xs text-zinc-400 hover:text-zinc-100"
            >
              {revealed ? (
                <EyeOff className="size-3.5" aria-hidden="true" />
              ) : (
                <Eye className="size-3.5" aria-hidden="true" />
              )}
              {revealed ? "Ocultar" : "Revelar"}
            </button>
            <CopyButton text={credential.secretValue} label="Copiar Senha" />
          </div>
        </div>
      </div>
      {credential.notes ? (
        <p className="mt-3 whitespace-pre-wrap border-t border-zinc-800 pt-3 text-xs text-zinc-500">
          {credential.notes}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800 pt-3">
        <details className="text-xs">
          <summary className="inline-flex cursor-pointer items-center gap-1.5 text-zinc-300 hover:text-brand">
            <Pencil className="size-3.5" aria-hidden="true" />
            Editar
          </summary>
          <form
            action={actions.updateAction}
            className="mt-2 grid gap-2 rounded-xl border border-zinc-800 bg-background p-3 sm:grid-cols-2"
          >
            <input type="hidden" name="id" value={credential.id} />
            <input name="label" required defaultValue={credential.label} className={actions.fieldClass} />
            <select name="systemSlug" defaultValue={credential.systemSlug} className={actions.fieldClass}>
              {actions.systemOptions.map((system) => (
                <option key={system.value} value={system.value}>{system.label}</option>
              ))}
            </select>
            <input name="roleBadge" required defaultValue={credential.roleBadge} className={actions.fieldClass} />
            <input name="loginIdentifier" required defaultValue={credential.loginIdentifier} className={actions.fieldClass} />
            <input name="secretValue" type="password" placeholder="Deixe em branco para manter a senha" className={actions.fieldClass} />
            <input name="loginUrl" type="url" defaultValue={credential.loginUrl ?? ""} className={actions.fieldClass} />
            <textarea name="notes" rows={2} defaultValue={credential.notes ?? ""} className={`${actions.fieldClass} sm:col-span-2`} />
            <button className={`${actions.buttonClass} sm:col-span-2`}>Salvar credencial</button>
          </form>
        </details>

        <form id={`delete-credential-${credential.id}`} action={actions.deleteAction}>
          <input type="hidden" name="id" value={credential.id} />
        </form>
        <ConfirmDialogButton
          triggerLabel="Excluir credencial"
          triggerClassName="text-xs font-medium text-rose-400 hover:text-rose-300"
          title="Excluir credencial demo"
          message={`Tem certeza que deseja excluir a credencial "${credential.label}"? Esta ação não pode ser desfeita.`}
          formId={`delete-credential-${credential.id}`}
        />
      </div>
    </article>
  );
}
