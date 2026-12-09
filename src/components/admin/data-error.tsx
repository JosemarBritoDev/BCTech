import { CircleAlert } from "lucide-react";

type AdminDataErrorProps = {
  title?: string;
  description?: string;
};

export function AdminDataError({
  title = "Não foi possível carregar os dados",
  description = "O PostgreSQL não respondeu. Verifique a DATABASE_URL e a disponibilidade do banco. Nenhum dado de demonstração é exibido.",
}: AdminDataErrorProps) {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-start gap-4 rounded-2xl border border-red-500/30 bg-red-500/5 p-6 dark:border-red-400/30 dark:bg-red-400/5">
      <span className="grid size-11 place-items-center rounded-full bg-red-500/10 text-red-700 dark:bg-red-400/10 dark:text-red-300">
        <CircleAlert className="size-6" aria-hidden="true" />
      </span>
      <div>
        <h2 className="text-lg font-semibold text-zinc-100">{title}</h2>
        <p className="mt-1 text-sm text-zinc-400">{description}</p>
      </div>
    </div>
  );
}
