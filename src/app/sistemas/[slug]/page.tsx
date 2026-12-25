import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  CircleCheck,
  MessageCircle,
  Sparkles,
} from "lucide-react";

import { LeadForm } from "@/components/lead-form";
import { ProductIcon } from "@/components/product-icon";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import {
  getPublishedProductBySlug,
  getPublishedProducts,
} from "@/lib/catalog";
import { buildMetadata } from "@/lib/seo";
import { SITE } from "@/lib/site";
import { cn } from "@/lib/utils";

type ProductPageProps = {
  params: Promise<{ slug: string }>;
};

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getPublishedProductBySlug(slug);

  if (!product) {
    return {
      title: "Sistema não encontrado",
      robots: { index: false, follow: false },
    };
  }

  return buildMetadata({
    title: `${product.name} — ${product.tagline}`,
    description: product.commercial?.proposal ?? product.description,
    path: `/sistemas/${product.slug}`,
    keywords: [
      product.name,
      product.tagline,
      product.category,
      `sistema para ${product.category.toLowerCase()}`,
    ],
  });
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await getPublishedProductBySlug(slug);

  if (!product) {
    notFound();
  }

  const allProducts = await getPublishedProducts();
  const otherProducts = allProducts.filter(
    (item) => item.slug !== product.slug,
  );
  const commercial = product.commercial;
  const description = commercial?.proposal ?? product.description;
  const featureList =
    commercial && commercial.modules.length > 0
      ? commercial.modules.map((module) => module.title)
      : [...product.features];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        "@id": `${SITE.url}/sistemas/${product.slug}/#software`,
        name: product.name,
        description,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        inLanguage: "pt-BR",
        url: `${SITE.url}/sistemas/${product.slug}`,
        featureList,
        publisher: {
          "@type": "Organization",
          name: SITE.company,
          url: SITE.url,
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Início",
            item: SITE.url,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Sistemas",
            item: `${SITE.url}/#sistemas`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: product.name,
            item: `${SITE.url}/sistemas/${product.slug}`,
          },
        ],
      },
    ],
  };

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />

      <main>
        <section className="relative overflow-hidden border-b border-zinc-800/60">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_55%_at_25%_-10%,rgba(168,85,247,0.2),transparent)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-grid-pattern [mask-image:radial-gradient(ellipse_60%_50%_at_40%_0%,black,transparent)]"
          />

          <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-10 sm:px-6 lg:px-8 lg:pb-20 lg:pt-14">
            <nav aria-label="Você está aqui">
              <ol className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-500">
                <li>
                  <Link href="/" className="transition-colors hover:text-zinc-300">
                    Início
                  </Link>
                </li>
                <li aria-hidden="true">
                  <ChevronRight className="size-3.5" />
                </li>
                <li>
                  <Link
                    href="/#sistemas"
                    className="transition-colors hover:text-zinc-300"
                  >
                    Sistemas
                  </Link>
                </li>
                <li aria-hidden="true">
                  <ChevronRight className="size-3.5" />
                </li>
                <li aria-current="page" className="text-zinc-300">
                  {product.name}
                </li>
              </ol>
            </nav>

            <div className="mt-10 grid items-start gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-14">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/10 px-3 py-1.5 text-xs font-medium text-brand">
                  <Sparkles className="size-3.5" aria-hidden="true" />
                  {product.category}
                </span>

                <h1 className="mt-5 text-4xl font-semibold tracking-tight text-zinc-50 sm:text-5xl lg:text-6xl">
                  {product.name}
                </h1>
                <p className="mt-2 text-lg font-medium text-brand">
                  {product.tagline}
                </p>
                <p className="mt-5 max-w-2xl text-balance leading-relaxed text-zinc-400">
                  {commercial?.proposal ?? product.description}
                </p>

                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                  <Link
                    href="#contato"
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-brand px-6 py-3 text-sm font-semibold text-white shadow-[0_0_36px_-10px_rgba(168,85,247,0.9)] transition-colors hover:bg-brand/90"
                  >
                    Solicitar demonstração
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                  {product.demoUrl ? (
                    <a
                      href={product.demoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center gap-2 rounded-full border border-zinc-700 bg-surface/60 px-6 py-3 text-sm font-semibold text-zinc-200 transition-colors hover:border-accent/50 hover:text-accent"
                    >
                      Acessar sistema
                      <ArrowUpRight className="size-4" aria-hidden="true" />
                    </a>
                  ) : null}
                </div>

                <p className="mt-6 flex items-center gap-2 text-xs text-zinc-500">
                  <Check className="size-3.5 text-accent" aria-hidden="true" />
                  Indicado para {product.audience.toLowerCase()}
                </p>
              </div>

              <aside className="rounded-3xl border border-zinc-800 bg-surface p-6 shadow-[0_30px_90px_-50px_rgba(168,85,247,0.8)] sm:p-7">
                <div className="flex items-center gap-3">
                  <span className="grid size-12 place-items-center rounded-2xl border border-brand/25 bg-brand/10 text-brand">
                    <ProductIcon slug={product.slug} className="size-6" />
                  </span>
                  <div>
                    <p className="text-xs uppercase tracking-[0.16em] text-zinc-500">
                      Resumo do sistema
                    </p>
                    <p className="text-sm font-medium text-zinc-100">
                      {product.name}
                    </p>
                  </div>
                </div>

                <dl className="mt-6 space-y-4 border-t border-zinc-800 pt-5 text-sm">
                  <div>
                    <dt className="text-xs uppercase tracking-[0.14em] text-zinc-500">
                      Segmento
                    </dt>
                    <dd className="mt-1 text-zinc-300">{product.category}</dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-[0.14em] text-zinc-500">
                      Indicado para
                    </dt>
                    <dd className="mt-1 text-zinc-300">{product.audience}</dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-[0.14em] text-zinc-500">
                      Acesso
                    </dt>
                    <dd className="mt-1 text-zinc-300">
                      Pelo navegador, no computador ou celular
                    </dd>
                  </div>
                </dl>

                {product.demoUrl ? (
                  <a
                    href={product.demoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-accent/30 bg-accent/10 px-4 py-2.5 text-sm font-medium text-accent transition-colors hover:border-accent/50 hover:bg-accent/15"
                  >
                    Abrir ambiente do sistema
                    <ArrowUpRight className="size-4" aria-hidden="true" />
                  </a>
                ) : (
                  <Link
                    href="#contato"
                    className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-brand/30 bg-brand/10 px-4 py-2.5 text-sm font-medium text-brand transition-colors hover:border-brand/50 hover:bg-brand/15"
                  >
                    <MessageCircle className="size-4" aria-hidden="true" />
                    Falar sobre o {product.name}
                  </Link>
                )}
              </aside>
            </div>
          </div>
        </section>

        {product.benefits.length > 0 ? (
          <section className="border-b border-zinc-800/70 bg-surface/40">
            <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
              <div className="max-w-2xl">
                <span className="text-xs font-semibold uppercase tracking-[0.22em] text-brand">
                  Benefícios
                </span>
                <h2 className="mt-3 text-3xl font-semibold tracking-tight text-zinc-50 sm:text-4xl">
                  O que muda na sua rotina
                </h2>
                <p className="mt-3 text-zinc-400">
                  Menos tempo procurando informação e mais tempo cuidando do que
                  faz o seu negócio crescer.
                </p>
              </div>

              <div className="mt-10 grid gap-5 lg:grid-cols-3">
                {product.benefits.map((benefit, index) => (
                  <article
                    key={benefit.title}
                    className="rounded-2xl border border-zinc-800 bg-background/60 p-6"
                  >
                    <span className="font-mono text-xs text-zinc-600">
                      0{index + 1}
                    </span>
                    <h3 className="mt-3 text-lg font-semibold text-zinc-100">
                      {benefit.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                      {benefit.description}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          </section>
        ) : null}

        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14">
            <div>
              <span className="text-xs font-semibold uppercase tracking-[0.22em] text-brand">
                {commercial && commercial.modules.length > 0
                  ? "Módulos principais"
                  : "Recursos"}
              </span>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-zinc-50 sm:text-4xl">
                {commercial && commercial.modules.length > 0
                  ? commercial.modulesHeading
                  : "Tudo o que a sua equipe precisa"}
              </h2>
              <p className="mt-3 leading-relaxed text-zinc-400">
                {commercial && commercial.modules.length > 0
                  ? commercial.modulesDescription
                  : `O ${product.name} reúne as tarefas do dia a dia em um só lugar, com uma navegação simples para quem precisa resolver rápido.`}
              </p>
              <div className="mt-6 rounded-2xl border border-zinc-800 bg-surface p-5">
                <p className="text-xs uppercase tracking-[0.16em] text-zinc-500">
                  Para quem é
                </p>
                <p className="mt-2 text-sm leading-relaxed text-zinc-300">
                  {product.audience}
                </p>
              </div>
            </div>

            {commercial && commercial.modules.length > 0 ? (
              <ul className="grid gap-3 sm:grid-cols-2">
                {commercial.modules.map((module) => (
                  <li
                    key={module.title}
                    className="flex items-start gap-2.5 rounded-xl border border-zinc-800 bg-surface px-4 py-3.5 text-sm text-zinc-300"
                  >
                    <CircleCheck
                      className="mt-0.5 size-4 shrink-0 text-accent"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-medium text-zinc-100">
                        {module.title}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                        {module.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : product.features.length > 0 ? (
              <ul className="grid gap-3 sm:grid-cols-2">
                {product.features.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-start gap-2.5 rounded-xl border border-zinc-800 bg-surface px-4 py-3.5 text-sm text-zinc-300"
                  >
                    <CircleCheck
                      className="mt-0.5 size-4 shrink-0 text-accent"
                      aria-hidden="true"
                    />
                    {feature}
                  </li>
                ))}
              </ul>
            ) : (
              <div className="rounded-2xl border border-zinc-800 bg-surface p-6">
                <p className="text-sm leading-relaxed text-zinc-300">
                  {product.description}
                </p>
                <p className="mt-3 text-xs leading-relaxed text-zinc-500">
                  Fale com a equipe para conhecer os recursos disponíveis e
                  montar a melhor configuração para a sua operação.
                </p>
              </div>
            )}
          </div>
        </section>

        {commercial && commercial.plans.length > 0 ? (
          <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:px-8 lg:pb-20">
            <div className="max-w-2xl">
              <span className="text-xs font-semibold uppercase tracking-[0.22em] text-brand">
                Planos
              </span>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-zinc-50 sm:text-4xl">
                {commercial.plansHeading}
              </h2>
              <p className="mt-3 text-zinc-400">
                {commercial.plansDescription}
              </p>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              {commercial.plans.map((plan) => (
                <article
                  key={plan.name}
                  className={cn(
                    "relative flex flex-col rounded-2xl border p-5",
                    plan.highlight
                      ? "border-brand/50 bg-brand/5 shadow-[0_24px_70px_-40px_rgba(168,85,247,0.65)]"
                      : "border-zinc-800 bg-surface",
                  )}
                >
                  <div className="flex min-h-5 items-center">
                    {plan.badge ? (
                      <span className="inline-flex items-center rounded-full border border-brand/30 bg-brand/10 px-2.5 py-1 text-[11px] font-medium text-brand">
                        {plan.badge}
                      </span>
                    ) : null}
                  </div>
                  <h3 className="mt-2 text-base font-semibold tracking-tight text-zinc-100">
                    {plan.name}
                  </h3>
                  <p className="mt-3 flex flex-wrap items-baseline gap-1">
                    <span className="text-xl font-semibold tracking-tight text-zinc-50">
                      {plan.price}
                    </span>
                    {plan.period ? (
                      <span className="text-xs text-zinc-500">
                        {plan.period}
                      </span>
                    ) : null}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                    {plan.description}
                  </p>
                </article>
              ))}
            </div>

            {commercial.addons.length > 0 ? (
              <div className="mt-6 rounded-2xl border border-zinc-800 bg-surface p-6">
                <h3 className="text-lg font-semibold text-zinc-100">
                  {commercial.addonsHeading}
                </h3>
                <p className="mt-1 max-w-3xl text-sm leading-relaxed text-zinc-400">
                  {commercial.addonsDescription}
                </p>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {commercial.addons.map((addon) => (
                    <li
                      key={addon}
                      className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-background/60 px-3 py-1.5 text-xs font-medium text-zinc-300"
                    >
                      <Check className="size-3.5 text-accent" aria-hidden="true" />
                      {addon}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </section>
        ) : null}

        <section
          id="contato"
          className="scroll-mt-20 border-y border-zinc-800/70 bg-surface/40"
        >
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
            <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14">
              <div>
                <span className="text-xs font-semibold uppercase tracking-[0.22em] text-brand">
                  Demonstração
                </span>
                <h2 className="mt-3 text-3xl font-semibold tracking-tight text-zinc-50 sm:text-4xl">
                  Veja o {product.name} na prática
                </h2>
                <p className="mt-4 leading-relaxed text-zinc-400">
                  Preencha os dados e continue a conversa pelo WhatsApp. A
                  equipe BCTech mostra as telas do sistema e responde às dúvidas
                  da sua equipe.
                </p>
                <ul className="mt-6 space-y-3">
                  {[
                    "Demonstração focada no seu segmento",
                    "Conversa direta com quem implanta",
                    "Sem compromisso",
                  ].map((item) => (
                    <li
                      key={item}
                      className="flex items-center gap-2.5 text-sm text-zinc-300"
                    >
                      <span className="grid size-5 place-items-center rounded-full bg-accent/10 text-accent">
                        <Check className="size-3" aria-hidden="true" />
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/acesso"
                  className="mt-7 inline-flex items-center gap-2 text-sm text-zinc-400 transition-colors hover:text-brand"
                >
                  <ArrowLeft className="size-4" aria-hidden="true" />
                  Já é cliente? Ir para o acesso rápido
                </Link>
              </div>

              <div className="rounded-3xl border border-zinc-800 bg-background/70 p-6 sm:p-8">
                <h3 className="text-lg font-semibold tracking-tight text-zinc-50">
                  Solicitar demonstração
                </h3>
                <p className="mt-1 text-sm text-zinc-400">
                  O sistema de interesse já vem selecionado.
                </p>
                <LeadForm
                  className="mt-6"
                  fixedProduct={{
                    slug: product.slug,
                    name: product.name,
                  }}
                />
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="text-xs font-semibold uppercase tracking-[0.22em] text-brand">
                Outros sistemas
              </span>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-zinc-50 sm:text-3xl">
                Conheça também
              </h2>
            </div>
            <Link
              href="/#sistemas"
              className="inline-flex items-center gap-2 text-sm font-medium text-brand transition-colors hover:text-fuchsia-300"
            >
              Ver todos os sistemas
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {otherProducts.slice(0, 3).map((item) => (
              <Link
                key={item.slug}
                href={`/sistemas/${item.slug}`}
                className="group rounded-2xl border border-zinc-800 bg-surface p-5 transition-colors hover:border-brand/40"
              >
                <span className="grid size-10 place-items-center rounded-xl border border-zinc-800 bg-surface-elevated text-brand">
                  <ProductIcon slug={item.slug} className="size-5" />
                </span>
                <h3 className="mt-4 text-lg font-semibold text-zinc-100">
                  {item.name}
                </h3>
                <p className="mt-1 text-sm text-zinc-400">{item.tagline}</p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-brand">
                  Conhecer
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
    </div>
  );
}
