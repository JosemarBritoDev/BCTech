import type { ComponentType, ReactNode } from "react";

type EmptyStateProps = {
  icon: ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" | "false" }>;
  title: string;
  description: string;
  action?: ReactNode;
};

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-start gap-4 rounded-2xl border border-dashed border-zinc-800 bg-surface/60 p-6">
      <span className="grid size-11 place-items-center rounded-full bg-surface-elevated text-zinc-500">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <div>
        <h3 className="text-sm font-semibold text-zinc-100">{title}</h3>
        <p className="mt-1 max-w-xl text-sm text-zinc-400">{description}</p>
      </div>
      {action}
    </div>
  );
}
