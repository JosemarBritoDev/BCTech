import type { ReactNode } from "react";

import { AdminNav } from "@/components/admin/admin-nav";
import { AdminUserMenu } from "@/components/admin/admin-user-menu";
import { Brand } from "@/components/brand";

type AdminShellProps = {
  user: {
    name: string;
    email: string;
    initials: string;
  };
  children: ReactNode;
};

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

            <AdminUserMenu user={user} />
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
