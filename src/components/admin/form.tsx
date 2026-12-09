import type { ComponentType, ReactNode } from "react";

import { cn } from "@/lib/utils";

export const adminFieldClass =
  "w-full rounded-xl border border-zinc-800 bg-background px-3 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 transition-colors focus:border-brand/60 focus:outline-none focus:ring-2 focus:ring-brand/20 disabled:cursor-not-allowed disabled:opacity-60";

export const adminLabelClass = "text-xs font-medium text-zinc-400";

export const adminPanelClass =
  "rounded-2xl border border-zinc-800 bg-surface";

type FieldProps = {
  label: string;
  htmlFor: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
};

export function AdminField({
  label,
  htmlFor,
  hint,
  required,
  children,
  className,
}: FieldProps) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={htmlFor} className={adminLabelClass}>
        {label}
        {required ? <span className="ml-0.5 text-brand">*</span> : null}
      </label>
      {children}
      {hint ? <p className="text-[11px] text-zinc-500">{hint}</p> : null}
    </div>
  );
}

export function AdminFormError({ message }: { message: string | null }) {
  if (!message) {
    return null;
  }

  return (
    <p
      role="alert"
      className="rounded-xl border border-red-500/30 bg-red-500/5 px-3 py-2 text-xs font-medium leading-relaxed text-red-700 dark:border-red-400/30 dark:bg-red-400/5 dark:text-red-300"
    >
      {message}
    </p>
  );
}

type SubmitButtonProps = {
  pending: boolean;
  label: string;
  pendingLabel?: string;
  icon?: ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" | "false" }>;
  className?: string;
  variant?: "primary" | "secondary";
};

export function AdminSubmitButton({
  pending,
  label,
  pendingLabel = "Salvando...",
  icon: Icon,
  className,
  variant = "primary",
}: SubmitButtonProps) {
  return (
    <button
      type="submit"
      disabled={pending}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60",
        variant === "primary"
          ? "bg-brand text-white hover:bg-brand/90"
          : "border border-zinc-800 bg-surface/70 text-zinc-300 hover:border-zinc-700 hover:text-zinc-100",
        className,
      )}
    >
      {Icon ? <Icon className="size-4" aria-hidden="true" /> : null}
      {pending ? pendingLabel : label}
    </button>
  );
}
