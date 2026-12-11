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

function LogoutButton() {
  return (
    <form action="/bc-core/logout" method="post">
      <button
        type="submit"
        aria-label="Encerrar sessão"
        title="Sair do painel"
        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs text-zinc-400 transition-colors hover:text-red-600 dark:hover:text-red-300"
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
        </div>

        <AdminNav variant="sidebar" />
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-background/85 backdrop-blur-xl">
          <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="lg:hidden">
              <Brand />
            </div>
            <div className="hidden min-w-0 lg:block">
              <h1 className="truncate text-sm font-semibold text-zinc-100">
                Painel administrativo BCTech
              </h1>
              <p className="truncate text-xs text-zinc-500">
                Visão operacional conectada ao PostgreSQL
              </p>
            </div>

            <div className="flex items-center divide-x divide-zinc-800 rounded-xl border border-zinc-800 bg-surface/70">
              <div className="flex items-center gap-2 px-2.5 py-1.5 sm:px-3">
                <span className="grid size-7 place-items-center rounded-full bg-gradient-to-br from-brand to-accent text-[10px] font-semibold text-white">
                  {user.initials}
                </span>
                <span className="hidden text-xs font-medium text-zinc-300 sm:inline">
                  Administrador BCTech
                </span>
                <span className="text-xs font-medium text-zinc-300 sm:hidden">
                  Admin
                </span>
              </div>
              <Link
                href="/"
                target="_blank"
                rel="noreferrer"
                aria-label="Ver site em nova aba"
                title="Ver site"
                className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs text-zinc-400 transition-colors hover:text-zinc-100 sm:px-3"
              >
                <ExternalLink className="size-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Ver site</span>
              </Link>
              <div className="px-1.5">
                <ThemeToggle className="size-8 border-0 bg-transparent" />
              </div>
              <LogoutButton />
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
