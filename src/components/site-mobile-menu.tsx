"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";

import { ThemeToggle } from "@/components/theme-toggle";

const links = [
  { label: "Sistemas", href: "/#sistemas" },
  { label: "Como funciona", href: "/#como-funciona" },
  { label: "Parceiros", href: "/parceiros", emphasized: true },
  { label: "Acesso rápido", href: "/acesso" },
] as const;

export function SiteMobileMenu() {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        aria-label={open ? "Fechar menu" : "Abrir menu"}
        aria-expanded={open}
        aria-controls="site-mobile-menu"
        onClick={() => setOpen((previous) => !previous)}
        className="grid size-10 place-items-center rounded-full border border-zinc-800 bg-surface/70 text-zinc-300 transition-colors hover:border-brand/40 hover:text-brand"
      >
        {open ? (
          <X className="size-5" aria-hidden="true" />
        ) : (
          <Menu className="size-5" aria-hidden="true" />
        )}
      </button>

      {open ? (
        <nav
          id="site-mobile-menu"
          aria-label="Navegação principal"
          className="absolute left-1/2 top-full z-50 mt-3 w-64 -translate-x-1/2 rounded-2xl border border-zinc-800 bg-background p-2 shadow-xl"
        >
          {links.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              onClick={() => setOpen(false)}
              className={`block rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                "emphasized" in link && link.emphasized
                  ? "text-brand hover:bg-brand/10"
                  : "text-zinc-300 hover:bg-surface-elevated hover:text-zinc-50"
              }`}
            >
              {link.label}
            </Link>
          ))}
          <div className="mt-1 flex items-center justify-between border-t border-zinc-800 px-3 py-2.5">
            <span className="text-sm text-zinc-400">Tema claro/escuro</span>
            <ThemeToggle />
          </div>
        </nav>
      ) : null}
    </div>
  );
}
