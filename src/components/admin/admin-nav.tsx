"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Boxes,
  Building2,
  CreditCard,
  Handshake,
  Wallet,
  LayoutDashboard,
  LifeBuoy,
  MonitorCheck,
  BriefcaseBusiness,
  Radar,
  UsersRound,
} from "lucide-react";

import { cn } from "@/lib/utils";

const navItems = [
  { label: "Dashboard", href: "/bc-core", icon: LayoutDashboard },
  { label: "Meu Escritório", href: "/bc-core/escritorio", icon: BriefcaseBusiness },
  { label: "Monitoramento", href: "/bc-core/monitoramento", icon: MonitorCheck },
  { label: "Prospecção", href: "/bc-core/prospeccao", icon: Radar },
  { label: "Leads", href: "/bc-core/leads", icon: UsersRound },
  { label: "Clientes", href: "/bc-core/clientes", icon: Building2 },
  { label: "Produtos", href: "/bc-core/produtos", icon: Boxes },
  { label: "Parceiros", href: "/bc-core/parceiros", icon: Handshake },
  { label: "Assinaturas", href: "/bc-core/assinaturas", icon: CreditCard },
  { label: "Financeiro", href: "/bc-core/financeiro", icon: Wallet },
  { label: "Tickets", href: "/bc-core/tickets", icon: LifeBuoy },
] as const;

function isActive(pathname: string, href: string) {
  if (href === "/bc-core") {
    return pathname === "/bc-core";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

type AdminNavProps = {
  variant: "sidebar" | "mobile";
};

export function AdminNav({ variant }: AdminNavProps) {
  const pathname = usePathname();

  if (variant === "mobile") {
    return (
      <nav
        aria-label="Navegação do painel"
        className="flex gap-1.5 overflow-x-auto border-t border-zinc-800/60 px-4 pb-3 pt-2 lg:hidden"
      >
        {navItems.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition-colors",
                active
                  ? "border-brand/40 bg-brand/10 text-brand"
                  : "border-zinc-800 text-zinc-400 hover:text-zinc-100",
              )}
            >
              <Icon className="size-3.5" aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <nav
      aria-label="Navegação do painel"
      className="flex-1 space-y-1 overflow-y-auto p-3"
    >
      {navItems.map((item) => {
        const active = isActive(pathname, item.href);
        const Icon = item.icon;

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
              active
                ? "bg-brand/10 text-brand"
                : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100",
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
            <span className="flex-1">{item.label}</span>
            {active ? (
              <span
                className="size-1.5 rounded-full bg-brand"
                aria-hidden="true"
              />
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
