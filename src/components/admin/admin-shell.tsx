import type { ReactNode } from "react";
import { ExternalLink, LogOut } from "lucide-react";
import Link from "next/link";

import { AdminNav } from "@/components/admin/admin-nav";
import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";

type AdminShellProps = {
  user: {
    name: string;
    email: string;
    initials: string;
  };
  children: ReactNode;
};

function LogoutButton({ compact = false }: { compact?: boolean }) {
  return (
    <form action="/admin/logout" method="post">
      <button
        type="submit"
        aria-label="Encerrar sessão"
        title="Sair do painel"
        className={
          compact
            ? "inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-surface/70 px-2.5 py-2 text-xs text-zinc-400 transition-colors hover:border-zinc-700 hover:text-zinc-100"
            : "inline-flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-800 bg-background/50 px-3 py-2 text-xs font-medium text-zinc-400 transition-colors hover:border-red-500/40 hover:text-red-700 dark:hover:text-red-300"
        }
      >
        <LogOut className="size-4" aria-hidden="true" />
        Sair
      </button>
    </form>
  );
}

export function AdminShell({ user, children }: AdminShellProps) {
  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-zinc-800/80 bg-surface/70 backdrop-blur-xl lg:flex">
        <div className="flex h-16 items-center border-b border-zinc-800/80 px-5">
          <Brand />
        </div>

        <div className="px-5 pt-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-500">
            Backoffice
          </p>
          <p className="mt-1 text-xs text-zinc-500">{user.email}</p>
        </div>

        <AdminNav variant="sidebar" />

        <div className="space-y-3 border-t border-zinc-800/80 p-3">
          <div className="flex items-center gap-3 rounded-xl bg-surface-elevated p-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand to-accent text-xs font-semibold text-white">
              {user.initials}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-zinc-100">
                {user.name}
              </p>
              <p className="truncate text-xs text-zinc-500">Administrador</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href="/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-zinc-800 bg-background/50 px-2.5 py-2 text-xs text-zinc-400 transition-colors hover:border-zinc-700 hover:text-zinc-100"
            >
              <ExternalLink className="size-3.5" aria-hidden="true" />
              Ver site
            </Link>
          </div>

          <LogoutButton />
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-background/85 backdrop-blur-xl">
          <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="lg:hidden">
              <Brand showTagline={false} />
            </div>
            <div className="hidden min-w-0 lg:block">
              <h1 className="truncate text-sm font-semibold text-zinc-100">
                Painel administrativo BCTech
              </h1>
              <p className="truncate text-xs text-zinc-500">
                Visão operacional conectada ao PostgreSQL
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="hidden rounded-full border border-brand/30 bg-brand/10 px-2.5 py-1 text-[11px] font-medium text-brand sm:inline-flex">
                Admin
              </span>
              <ThemeToggle />
              <div className="hidden lg:block">
                <LogoutButton compact />
              </div>
              <span className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-brand to-accent text-xs font-semibold text-white lg:hidden">
                {user.initials}
              </span>
            </div>
          </div>

          <AdminNav variant="mobile" />
        </header>

        <main id="top" className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
