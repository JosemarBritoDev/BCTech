"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Banknote,
  Boxes,
  CalendarClock,
  LayoutDashboard,
  ListChecks,
  UsersRound,
} from "lucide-react";

import { cn } from "@/lib/utils";

const tabs = [
  {
    label: "Visão geral",
    href: "/bc-core/parceiros",
    icon: LayoutDashboard,
    exact: true,
  },
  {
    label: "Sistemas",
    href: "/bc-core/parceiros/sistemas",
    icon: Boxes,
  },
  {
    label: "Parceiros",
    href: "/bc-core/parceiros/parceiros",
    icon: UsersRound,
  },
  {
    label: "Indicações e vendas",
    href: "/bc-core/parceiros/indicacoes",
    icon: ListChecks,
  },
  {
    label: "Fechamento 25–24",
    href: "/bc-core/parceiros/fechamento",
    icon: CalendarClock,
  },
  {
    label: "Repasses Pix",
    href: "/bc-core/parceiros/repasses",
    icon: Banknote,
  },
] as const;

export function ParceirosTabs() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Seções do programa de parceiros"
      className="overflow-x-auto rounded-2xl border border-zinc-800 bg-surface p-1.5"
    >
      <div className="flex min-w-max items-center gap-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active =
            "exact" in tab && tab.exact
              ? pathname === tab.href
              : pathname === tab.href || pathname.startsWith(`${tab.href}/`);

          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium transition-colors",
                active
                  ? "bg-brand/10 text-brand"
                  : "text-zinc-400 hover:bg-surface-elevated hover:text-zinc-100",
              )}
            >
              <Icon className="size-3.5" aria-hidden="true" />
              {tab.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
