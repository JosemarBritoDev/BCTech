import Link from "next/link";
import { MessageCircle } from "lucide-react";

import { Brand } from "@/components/brand";
import { SiteMobileMenu } from "@/components/site-mobile-menu";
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
      <div className="relative mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Brand />

        <div className="absolute left-1/2 -translate-x-1/2 md:hidden">
          <SiteMobileMenu />
        </div>

        <nav
          aria-label="Navegação principal"
          className="hidden items-center gap-1 md:flex"
        >
          {navigation.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className={`rounded-lg px-3 py-2 text-sm transition-colors ${
                item.label === "Parceiros"
                  ? "font-medium text-brand hover:bg-brand/10"
                  : "text-zinc-400 hover:bg-surface-elevated hover:text-zinc-100"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <div className="hidden md:block">
            <ThemeToggle />
          </div>
          <a
            href="https://wa.me/5511925191463"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Conversar com a BCTech pelo WhatsApp"
            className="grid size-10 shrink-0 place-items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-500 transition-colors hover:border-emerald-500/60 hover:bg-emerald-500/20"
          >
            <MessageCircle className="size-5" aria-hidden="true" />
          </a>
        </div>
      </div>
    </header>
  );
}
