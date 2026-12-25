"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

import { cn } from "@/lib/utils";

type CopyLinkButtonProps = {
  value: string;
  label?: string;
  copiedLabel?: string;
  ariaLabel?: string;
  className?: string;
};

export function CopyLinkButton({
  value,
  label = "Copiar",
  copiedLabel = "Copiado!",
  ariaLabel,
  className,
}: CopyLinkButtonProps) {
  const [copiado, setCopiado] = useState(false);
  const [falhou, setFalhou] = useState(false);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(value);
      setCopiado(true);
      setFalhou(false);
    } catch {
      setCopiado(false);
      setFalhou(true);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={copiar}
        aria-label={ariaLabel ?? label}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:border-brand/40 hover:text-zinc-50",
          className,
        )}
      >
        {copiado ? (
          <Check className="size-3.5 text-accent" aria-hidden="true" />
        ) : (
          <Copy className="size-3.5" aria-hidden="true" />
        )}
        {copiado ? copiedLabel : label}
      </button>
      <span role="status" aria-live="polite" className="sr-only">
        {copiado
          ? "Link copiado para a área de transferência."
          : falhou
            ? "Não foi possível copiar automaticamente. Selecione o link e copie manualmente."
            : ""}
      </span>
    </>
  );
}
