"use client";

import { useState } from "react";
import { Check, Copy, Eye, EyeOff } from "lucide-react";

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

export function CredentialCard({
  credential,
  systemLabel,
}: CredentialCardProps) {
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
    </article>
  );
}
