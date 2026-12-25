import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, LockKeyhole, MessageCircle } from "lucide-react";

import { ProductIcon } from "@/components/product-icon";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { PRODUCTS } from "@/lib/products";
import { buildMetadata } from "@/lib/seo";
import { SITE, supportHref, whatsappHref } from "@/lib/site";

export const metadata: Metadata = buildMetadata({
  title: "Acesso rápido aos sistemas",
  description:
    "Entre no Atos Office, MatCom, BritosCode Health, BCModas ou MyCondo. Acesso rápido aos sistemas BCTech para clientes e equipes já cadastradas.",
  path: "/acesso",
  keywords: [
    "acesso Atos Office",
    "acesso MatCom",
    "acesso BritosCode Health",
    "acesso BCModas",
    "acesso MyCondo",
    "login sistemas BCTech",
  ],
});

const directWhatsappHref = whatsappHref(
  "Olá! Preciso de ajuda para acessar um sistema BCTech.",
);

export default function AccessPage() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />

      <main>
        <section className="relative overflow-hidden border-b border-zinc-800/60">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_55%_50%_at_50%_-10%,rgba(16,185,129,0.14),transparent)]"
          />
          <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-16 sm:px-6 lg:px-8 lg:pb-20 lg:pt-20">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs text-zinc-500 transition-colors hover:text-zinc-300"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              Voltar para o site
            </Link>

            <div className="mt-8 max-w-3xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3 py-1.5 text-xs font-medium text-accent">
                <LockKeyhole className="size-3.5" aria-hidden="true" />
                Área do cliente
              </span>
              <h1 className="mt-5 text-balance text-4xl font-semibold tracking-tight text-zinc-50 sm:text-5xl">
                Acesso rápido aos sistemas
              </h1>
              <p className="mt-4 max-w-2xl text-balance leading-relaxed text-zinc-400">
                Escolha o sistema que a sua equipe já utiliza. Os links abrem o
                ambiente oficial de cada produto em uma nova aba.
              </p>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid gap-5 md:grid-cols-2">
            {PRODUCTS.map((product) => (
              <article
                key={product.slug}
                className="group flex flex-col rounded-2xl border border-zinc-800 bg-surface p-6 transition-all duration-300 hover:-translate-y-1 hover:border-brand/50 hover:shadow-[0_24px_70px_-36px_rgba(168,85,247,0.65)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="grid size-11 place-items-center rounded-xl border border-zinc-800 bg-surface-elevated text-brand">
                    <ProductIcon slug={product.slug} className="size-5" />
                  </span>
                  <span className="rounded-full border border-zinc-800 bg-background/60 px-2.5 py-1 text-[11px] text-zinc-400">
                    {product.category}
                  </span>
                </div>

                <h2 className="mt-5 text-xl font-semibold tracking-tight text-zinc-50">
                  {product.name}
                </h2>
                <p className="mt-1 text-sm font-medium text-brand">
                  {product.tagline}
                </p>

                {product.demoUrl ? (
                  <a
                    href={product.demoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-auto inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand/90 sm:mt-6"
                  >
                    Entrar no sistema
                    <ArrowUpRight className="size-4" aria-hidden="true" />
                  </a>
                ) : (
                  <Link
                    href={`/sistemas/${product.slug}#contato`}
                    className="mt-auto inline-flex items-center justify-center gap-2 rounded-xl border border-brand/30 bg-brand/10 px-4 py-2.5 text-sm font-medium text-brand transition-colors hover:border-brand/50 hover:bg-brand/15 sm:mt-6"
                  >
                    <MessageCircle className="size-4" aria-hidden="true" />
                    Falar sobre o {product.name}
                  </Link>
                )}
              </article>
            ))}
          </div>

          <div className="mt-10 flex flex-col gap-4 rounded-2xl border border-zinc-800 bg-surface/60 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-zinc-100">
                Precisa de ajuda para entrar?
              </h2>
              <p className="mt-1 text-sm text-zinc-400">
                Fale com o suporte da {SITE.company} e informe qual sistema você
                está tentando acessar.
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              {directWhatsappHref ? (
                <a
                  href={directWhatsappHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-4 py-2.5 text-sm font-medium text-accent transition-colors hover:border-accent/50"
                >
                  <MessageCircle className="size-4" aria-hidden="true" />
                  WhatsApp · {SITE.whatsappDisplay}
                </a>
              ) : null}
              <a
                href={supportHref("Ajuda para acessar um sistema BCTech")}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-zinc-700 px-4 py-2.5 text-sm font-medium text-zinc-300 transition-colors hover:border-brand/50 hover:text-brand"
              >
                {SITE.supportEmail}
              </a>
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-zinc-600">
            Ainda não é cliente?{" "}
            <Link href="/#contato" className="text-zinc-400 hover:text-brand">
              Solicite uma demonstração
            </Link>
            .
          </p>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
