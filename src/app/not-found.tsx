import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "Página não encontrada",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />

      <main className="mx-auto flex max-w-3xl flex-col items-start px-4 py-24 sm:px-6 lg:px-8">
        <span className="font-mono text-xs uppercase tracking-[0.22em] text-brand">
          Erro 404
        </span>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight text-zinc-50 sm:text-5xl">
          Esta página não existe.
        </h1>
        <p className="mt-4 max-w-xl leading-relaxed text-zinc-400">
          O endereço pode ter mudado ou o link está incorreto. Volte para a
          página inicial ou fale com a equipe BCTech.
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-brand px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand/90"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Voltar para o início
          </Link>
          <Link
            href="/#contato"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-zinc-700 px-6 py-3 text-sm font-semibold text-zinc-200 transition-colors hover:border-brand/50 hover:text-brand"
          >
            Falar com a equipe
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
