import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";

const navigation = [
  { label: "Sistemas", href: "/#sistemas" },
  { label: "Como funciona", href: "/#como-funciona" },
  { label: "Parceiros", href: "/parceiros" },
  { label: "Acesso rápido", href: "/acesso" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-zinc-800/80 bg-background/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Brand />

        <nav
          aria-label="Navegação principal"
          className="hidden items-center gap-1 md:flex"
        >
          {navigation.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="rounded-lg px-3 py-2 text-sm text-zinc-400 transition-colors hover:bg-zinc-900 hover:text-zinc-100"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/acesso"
            className="hidden rounded-full border border-zinc-800 px-3.5 py-2 text-sm font-medium text-zinc-300 transition-colors hover:border-zinc-600 hover:text-zinc-50 sm:inline-flex md:hidden"
          >
            Acesso
          </Link>
          <ThemeToggle />
          <Link
            href="/#contato"
            className="inline-flex items-center gap-1.5 rounded-full border border-brand/40 bg-brand/10 px-3.5 py-2 text-sm font-medium text-brand transition-colors hover:border-brand/70 hover:bg-brand/20 sm:gap-2 sm:px-4"
          >
            <span className="hidden sm:inline">Solicitar demonstração</span>
            <span className="sm:hidden">Demonstração</span>
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </header>
  );
}
