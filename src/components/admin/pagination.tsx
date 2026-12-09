import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { buildPageHref } from "@/lib/admin/helpers";
import { cn } from "@/lib/utils";

type PaginationProps = {
  basePath: string;
  page: number;
  totalPages: number;
  total: number;
  pageSize: number;
  params?: Record<string, string | string[] | undefined>;
};

export function Pagination({
  basePath,
  page,
  totalPages,
  total,
  pageSize,
  params = {},
}: PaginationProps) {
  const firstItem = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const lastItem = Math.min(page * pageSize, total);
  const previousHref = buildPageHref(basePath, params, page - 1);
  const nextHref = buildPageHref(basePath, params, page + 1);

  return (
    <div className="flex flex-col gap-3 border-t border-zinc-800/70 px-5 py-4 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between">
      <span>
        {total === 0
          ? "Nenhum registro"
          : `Mostrando ${firstItem}–${lastItem} de ${total} registro${total === 1 ? "" : "s"}`}
      </span>

      {totalPages > 1 ? (
        <nav aria-label="Paginação" className="flex items-center gap-2">
          <Link
            href={previousHref}
            aria-disabled={page <= 1}
            tabIndex={page <= 1 ? -1 : undefined}
            className={cn(
              "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 transition-colors",
              page <= 1
                ? "pointer-events-none border-zinc-800/60 text-zinc-600"
                : "border-zinc-800 text-zinc-300 hover:border-brand/40 hover:text-brand",
            )}
          >
            <ChevronLeft className="size-3.5" aria-hidden="true" />
            Anterior
          </Link>
          <span className="px-1 text-zinc-400">
            {page} / {totalPages}
          </span>
          <Link
            href={nextHref}
            aria-disabled={page >= totalPages}
            tabIndex={page >= totalPages ? -1 : undefined}
            className={cn(
              "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 transition-colors",
              page >= totalPages
                ? "pointer-events-none border-zinc-800/60 text-zinc-600"
                : "border-zinc-800 text-zinc-300 hover:border-brand/40 hover:text-brand",
            )}
          >
            Próxima
            <ChevronRight className="size-3.5" aria-hidden="true" />
          </Link>
        </nav>
      ) : null}
    </div>
  );
}
