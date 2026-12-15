"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import { AlertTriangle, X } from "lucide-react";

import { cn } from "@/lib/utils";

type ConfirmDialogButtonProps = {
  triggerLabel: ReactNode;
  title: string;
  message: string;
  formId: string;
  confirmLabel?: string;
  className?: string;
  triggerClassName?: string;
  triggerAriaLabel?: string;
  disabled?: boolean;
};

/**
 * Botão que abre um diálogo acessível antes de submeter uma ação destrutiva.
 * Usado em todas as exclusões do painel para evitar clique direto no banco.
 */
export function ConfirmDialogButton({
  triggerLabel,
  title,
  message,
  formId,
  confirmLabel = "Excluir definitivamente",
  className,
  triggerClassName,
  triggerAriaLabel,
  disabled = false,
}: ConfirmDialogButtonProps) {
  const [open, setOpen] = useState(false);
  const reactId = useId();
  const titleId = `${reactId}-titulo`;
  const messageId = `${reactId}-mensagem`;
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const lastOverflowRef = useRef("");

  useEffect(() => {
    if (!open) return;
    lastOverflowRef.current = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    requestAnimationFrame(() => {
      panelRef.current?.querySelector<HTMLElement>("button")?.focus();
    });
    return () => {
      document.body.style.overflow = lastOverflowRef.current;
    };
  }, [open]);

  function openDialog() {
    setOpen(true);
  }

  function closeDialog() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  function dismissDialog() {
    setOpen(false);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      closeDialog();
      return;
    }

    if (event.key !== "Tab" || !panelRef.current) {
      return;
    }

    const focusables = Array.from(
      panelRef.current.querySelectorAll<HTMLElement>("button:not([disabled])"),
    );

    if (focusables.length === 0) {
      return;
    }

    const first = focusables[0];
    const last = focusables[focusables.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={openDialog}
        disabled={disabled}
        aria-label={triggerAriaLabel}
        className={triggerClassName}
      >
        {triggerLabel}
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onMouseDown={(event: MouseEvent<HTMLDivElement>) => {
            if (event.target === event.currentTarget) closeDialog();
          }}
        >
          <div
            ref={panelRef}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={messageId}
            tabIndex={-1}
            onKeyDown={handleKeyDown}
            className={cn(
              "w-full max-w-md rounded-t-2xl border border-rose-500/30 bg-surface p-5 shadow-2xl sm:rounded-2xl",
              className,
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="size-5 shrink-0 text-rose-400" aria-hidden="true" />
                <h2 id={titleId} className="text-base font-semibold text-zinc-100">
                  {title}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeDialog}
                aria-label="Fechar confirmação"
                className="grid size-11 shrink-0 place-items-center rounded-lg border border-zinc-800 text-zinc-400 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 sm:size-9"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            <p id={messageId} className="mt-3 text-sm leading-6 text-zinc-400">
              {message}
            </p>

            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeDialog}
                className="min-h-11 rounded-lg border border-zinc-800 px-3 py-2 text-xs text-zinc-300 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 sm:min-h-10"
              >
                Cancelar
              </button>
              <button
                type="submit"
                form={formId}
                onClick={dismissDialog}
                className="min-h-11 rounded-lg bg-rose-600 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 sm:min-h-10"
              >
                {confirmLabel}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
