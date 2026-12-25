import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarCheck,
  Check,
  ChevronDown,
  CircleCheck,
  Clock,
  Headset,
  Layers,
  Mail,
  MessageCircle,
  Rocket,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { HeroOperationCard } from "@/components/ecosystem-preview";
import { LeadForm } from "@/components/lead-form";
import { ProductIcon } from "@/components/product-icon";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import {
  getPublishedProducts,
  toCatalogProductOptions,
} from "@/lib/catalog";
import { buildMetadata } from "@/lib/seo";
import { SITE, contactHref, whatsappHref } from "@/lib/site";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildMetadata({
  title: "BCTech — Sistemas de gestão prontos e sob medida",
  description:
    "Plataformas prontas para operar e sistemas personalizados para a rotina da sua empresa. Conheça o Atos Office, MatCom, BritosCode Health, BCModas e MyCondo, com implantação acompanhada e suporte próximo da BritosCode.Tech.",
  path: "/",
  keywords: [
    "sistema de gestão",
    "sistema para igreja",
    "sistema para loja de materiais de construção",
    "sistema para clínica",
    "sistema para loja de moda",
    "sistema para condomínios",
    "sistema sob medida",
    "desenvolvimento de sistemas personalizados",
    "software de gestão",
    "BCTech",
    "BritosCode.Tech",
  ],
});

const steps = [
  {
    icon: MessageCircle,
    title: "Conversa sem compromisso",
    description:
      "Entendemos a rotina do seu negócio, os gargalos do dia a dia e indicamos o sistema que realmente faz sentido.",
  },
  {
    icon: Rocket,
    title: "Implantação acompanhada",
    description:
      "Configuramos o sistema, organizamos os dados e treinamos sua equipe para começar com segurança.",
  },
  {
    icon: Headset,
    title: "Suporte que continua",
    description:
      "Depois da entrega, você fala com pessoas que conhecem a sua operação e ajudam a evoluir o uso.",
  },
];

const heroHighlights = [
  { icon: CalendarCheck, label: "Implantação acompanhada" },
  { icon: Headset, label: "Suporte humano" },
  { icon: Layers, label: "Sistemas prontos e sob medida" },
] as const;

const reasons = [
  {
    icon: Layers,
    title: "Pronto ou sob medida",
    description:
      "Sistemas especializados para operações que já têm processos definidos e desenvolvimento sob medida para o que a sua empresa faz de diferente. O ponto de partida é a sua rotina, não uma lista fixa de segmentos.",
  },
  {
    icon: Clock,
    title: "Tecnologia que não atrapalha",
    description:
      "Interfaces simples, acessíveis pelo navegador e prontas para o dia a dia de quem está no balcão, no consultório ou na secretaria.",
  },
  {
    icon: Headset,
    title: "Gente do lado",
    description:
      "Atendimento direto com a equipe BritosCode.Tech, da primeira conversa ao suporte depois da implantação.",
  },
  {
    icon: ShieldCheck,
    title: "Informação organizada",
    description:
      "Dados centralizados e acessos por perfil para decisões mais claras, menos retrabalho e mais tranquilidade.",
  },
];

const faqs = [
  {
    question: "Preciso instalar algum programa?",
    answer:
      "Não. Os sistemas BCTech funcionam pelo navegador, no computador, tablet ou celular. Basta ter internet e um acesso liberado para a sua equipe.",
  },
  {
    question: "Vocês ajudam a migrar os dados que já tenho?",
    answer:
      "Sim. Na implantação, organizamos as informações que você já usa e acompanhamos a equipe para que a transição aconteça sem perder histórico.",
  },
  {
    question: "Como funciona o suporte?",
    answer:
      "O atendimento é direto com a equipe BritosCode.Tech. Você explica a necessidade, recebe orientação e acompanha a solução sem passar por triagens automáticas.",
  },
  {
    question: "Posso conhecer o sistema antes de contratar?",
    answer:
      "Sim. Agendamos uma demonstração para mostrar as telas, responder dúvidas e entender se o sistema combina com a sua operação.",
  },
];

const directWhatsappHref = whatsappHref(
  "Olá! Vim pelo site da BCTech e quero conhecer os sistemas.",
);

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE.url}/#organization`,
      name: SITE.name,
      legalName: SITE.company,
      alternateName: [SITE.companyShort, SITE.signature],
      url: SITE.url,
      email: SITE.email,
      telephone: `+${SITE.whatsappNumber}`,
      founder: {
        "@type": "Person",
        name: SITE.founder,
      },
      sameAs: [SITE.repositoryUrl],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE.url}/#website`,
      url: SITE.url,
      name: SITE.name,
      inLanguage: "pt-BR",
      publisher: {
        "@id": `${SITE.url}/#organization`,
      },
    },
    {
      "@type": "FAQPage",
      "@id": `${SITE.url}/#perguntas`,
      mainEntity: faqs.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: faq.answer,
        },
      })),
    },
  ],
};

const statDividers = [
  "",
  "border-l border-zinc-800/70",
  "border-t border-zinc-800/70 lg:border-l lg:border-t-0",
  "border-l border-t border-zinc-800/70 lg:border-t-0",
];

export default async function Home() {
  const products = await getPublishedProducts();
  const productOptions = toCatalogProductOptions(products);
  const stats = [
    { value: String(products.length), label: "sistemas especializados" },
    {
      value: String(new Set(products.map((product) => product.category)).size),
      label: "segmentos atendidos",
    },
    { value: "1 a 1", label: "implantação acompanhada" },
    { value: "Humano", label: "suporte próximo" },
  ];

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />

      <main>
        <section className="relative overflow-hidden border-b border-zinc-800/60">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_65%_55%_at_50%_-10%,rgba(168,85,247,0.22),transparent)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-grid-pattern [mask-image:radial-gradient(ellipse_65%_55%_at_50%_0%,black,transparent)]"
          />

          <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-16 sm:px-6 lg:px-8 lg:pb-20 lg:pt-24">
            <div className="grid items-center gap-12 lg:grid-cols-[1.02fr_0.98fr] lg:gap-10">
              <div className="flex max-w-xl flex-col items-start">
                <span className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/10 px-3 py-1.5 text-xs font-medium text-brand">
                  <Sparkles className="size-3.5" aria-hidden="true" />
                  Sistemas &amp; Sob Medida • {SITE.company}
                </span>

                <h1 className="mt-6 text-balance text-4xl font-semibold tracking-tight text-zinc-50 sm:text-5xl">
                  Sistemas de gestão{" "}
                  <span className="bg-gradient-to-r from-brand via-fuchsia-400 to-brand bg-clip-text text-transparent">
                    prontos e sob medida
                  </span>{" "}
                  para o seu negócio.
                </h1>

                <p className="mt-6 max-w-2xl text-balance text-lg leading-relaxed text-zinc-400">
                  Menos planilhas, mais tempo para o que importa. A{" "}
                  {SITE.company} reúne plataformas prontas para operar e
                  desenvolve sistemas personalizados para a rotina da sua
                  empresa, com implantação acompanhada e suporte direto.
                </p>

                <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                  <Link
                    href="#sistemas"
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-brand px-6 py-3 text-sm font-semibold text-white shadow-[0_0_36px_-10px_rgba(168,85,247,0.9)] transition-colors hover:bg-brand/90"
                  >
                    Conhecer os sistemas
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                  <a
                    href={directWhatsappHref ?? "#contato"}
                    target={directWhatsappHref ? "_blank" : undefined}
                    rel={directWhatsappHref ? "noreferrer" : undefined}
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-zinc-700 bg-surface/60 px-6 py-3 text-sm font-semibold text-zinc-200 transition-colors hover:border-brand/50 hover:text-zinc-50"
                  >
                    <MessageCircle className="size-4" aria-hidden="true" />
                    Falar com a equipe
                  </a>
                </div>

                <ul className="mt-8 grid w-full gap-2.5 sm:grid-cols-3">
                  {heroHighlights.map((highlight) => {
                    const Icon = highlight.icon;

                    return (
                      <li
                        key={highlight.label}
                        className="flex h-full items-center gap-2.5 rounded-2xl border border-zinc-800/80 bg-surface/60 px-3 py-2.5"
                      >
                        <span className="grid size-7 shrink-0 place-items-center rounded-full border border-brand/20 bg-brand/10 text-brand">
                          <Icon className="size-3.5" aria-hidden="true" />
                        </span>
                        <span className="text-xs font-medium leading-snug text-zinc-300">
                          {highlight.label}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <HeroOperationCard />
            </div>

            <dl className="mt-14 grid grid-cols-2 overflow-hidden rounded-2xl border border-zinc-800 bg-surface shadow-[0_20px_60px_-45px_rgba(24,24,27,0.45)] sm:mt-16 lg:grid-cols-4">
              {stats.map((stat, index) => (
                <div
                  key={stat.label}
                  className={cn("px-5 py-6 sm:px-6", statDividers[index])}
                >
                  <dt className="text-[11px] font-medium uppercase tracking-[0.16em] text-zinc-400">
                    {stat.label}
                  </dt>
                  <dd className="mt-2 text-2xl font-semibold tracking-tight text-zinc-100">
                    {stat.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section
          id="sistemas"
          className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6 lg:px-8 lg:py-24"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <span className="text-xs font-semibold uppercase tracking-[0.22em] text-brand">
                Nossos sistemas
              </span>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-zinc-50 sm:text-4xl">
                Sistemas prontos para operar hoje
              </h2>
              <p className="mt-3 text-zinc-400">
                Escolha o sistema que combina com a sua operação. Todos contam
                com demonstração guiada e implantação acompanhada pela equipe
                {" "}
                {SITE.company}. Se a sua rotina pede algo diferente, também
                desenvolvemos sob medida.
              </p>
            </div>
            <Link
              href="#contato"
              className="inline-flex items-center gap-2 text-sm font-medium text-brand transition-colors hover:text-fuchsia-300"
            >
              Não sei qual escolher
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {products.map((product) => (
              <article
                key={product.slug}
                className="group relative flex flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-surface p-6 transition-all duration-300 hover:-translate-y-1 hover:border-brand/50 hover:shadow-[0_24px_70px_-36px_rgba(168,85,247,0.65)]"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 -top-24 h-44 bg-brand/10 opacity-0 blur-3xl transition-opacity duration-300 group-hover:opacity-100"
                />

                <div className="relative flex items-start justify-between gap-3">
                  <span className="grid size-11 place-items-center rounded-xl border border-zinc-800 bg-surface-elevated text-brand">
                    <ProductIcon slug={product.slug} className="size-5" />
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/25 bg-accent/10 px-2.5 py-1 text-[11px] font-medium text-accent">
                    <span className="size-1.5 rounded-full bg-accent" />
                    {product.category}
                  </span>
                </div>

                <div className="relative mt-5">
                  <h3 className="text-xl font-semibold tracking-tight text-zinc-50">
                    {product.name}
                  </h3>
                  <p className="mt-1 text-sm font-medium text-brand">
                    {product.tagline}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-zinc-400">
                    {product.description}
                  </p>
                </div>

                {product.features.length > 0 ? (
                  <ul className="relative mt-5 space-y-2.5 border-t border-zinc-800/70 pt-5">
                    {product.features.slice(0, 3).map((feature) => (
                      <li
                        key={feature}
                        className="flex items-start gap-2 text-sm text-zinc-400"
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
                  <p className="relative mt-5 border-t border-zinc-800/70 pt-5 text-sm text-zinc-400">
                    {product.description}
                  </p>
                )}

                <div className="relative mt-auto flex flex-col gap-2 pt-6 sm:flex-row">
                  <Link
                    href={`/sistemas/${product.slug}`}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand/90"
                  >
                    Conhecer o sistema
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                  {product.demoUrl ? (
                    <a
                      href={product.demoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-700 px-4 py-2.5 text-sm font-medium text-zinc-300 transition-colors hover:border-accent/50 hover:text-accent"
                    >
                      Acessar
                      <ArrowUpRight className="size-4" aria-hidden="true" />
                    </a>
                  ) : null}
                </div>
              </article>
            ))}
            {products.length === 0 ? (
              <p className="rounded-2xl border border-zinc-800 bg-surface p-6 text-sm text-zinc-400 md:col-span-2">
                Nenhum sistema publicado no momento. Fale com a equipe para
                conhecer as soluções disponíveis.
              </p>
            ) : null}
          </div>
        </section>

        <section
          id="como-funciona"
          className="scroll-mt-20 border-y border-zinc-800/70 bg-surface/40"
        >
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
            <div className="max-w-2xl">
              <span className="text-xs font-semibold uppercase tracking-[0.22em] text-brand">
                Como funciona
              </span>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-zinc-50 sm:text-4xl">
                Do primeiro contato ao dia a dia da sua equipe
              </h2>
              <p className="mt-3 text-zinc-400">
                Você não recebe apenas um acesso. A gente acompanha a
                implantação e continua por perto depois que o sistema entra na
                rotina.
              </p>
            </div>

            <div className="mt-10 grid gap-5 lg:grid-cols-3">
              {steps.map((step, index) => {
                const Icon = step.icon;

                return (
                  <article
                    key={step.title}
                    className="group relative overflow-hidden rounded-2xl border border-zinc-800 bg-background/60 p-6 transition-colors hover:border-accent/40"
                  >
                    <div className="flex items-center justify-between">
                      <span className="grid size-11 place-items-center rounded-xl border border-accent/25 bg-accent/10 text-accent">
                        <Icon className="size-5" aria-hidden="true" />
                      </span>
                      <span className="font-mono text-xs text-zinc-500">
                        0{index + 1}
                      </span>
                    </div>
                    <h3 className="mt-5 text-lg font-semibold text-zinc-100">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                      {step.description}
                    </p>
                  </article>
                );
              })}
            </div>

            <div className="mt-10">
              <Link
                href="#contato"
                className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand/90"
              >
                Começar uma conversa
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        <section
          id="sobre"
          className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6 lg:px-8 lg:py-24"
        >
          <div className="max-w-2xl">
            <span className="text-xs font-semibold uppercase tracking-[0.22em] text-brand">
              Por que BCTech
            </span>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-zinc-50 sm:text-4xl">
              Tecnologia próxima, do tamanho do seu negócio
            </h2>
            <p className="mt-3 text-zinc-400">
              A BCTech é o ecossistema de sistemas da BritosCode.Tech, criado com
              uma ideia simples: ferramenta boa é a que a equipe consegue usar
              todos os dias.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {reasons.map((reason) => {
              const Icon = reason.icon;

              return (
                <article
                  key={reason.title}
                  className="flex gap-4 rounded-2xl border border-zinc-800 bg-surface p-6 transition-colors hover:border-brand/40"
                >
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-brand/25 bg-brand/10 text-brand">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-lg font-semibold text-zinc-100">
                      {reason.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                      {reason.description}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section
          id="perguntas"
          className="scroll-mt-20 border-y border-zinc-800/70 bg-surface/40"
        >
          <div className="mx-auto max-w-4xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
            <div className="max-w-2xl">
              <span className="text-xs font-semibold uppercase tracking-[0.22em] text-brand">
                Perguntas frequentes
              </span>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-zinc-50 sm:text-4xl">
                Ainda com dúvidas?
              </h2>
              <p className="mt-3 text-zinc-400">
                Separamos as respostas para as perguntas que mais aparecem antes
                da primeira conversa.
              </p>
            </div>

            <div className="mt-8 divide-y divide-zinc-800 rounded-2xl border border-zinc-800 bg-background/60">
              {faqs.map((faq) => (
                <details key={faq.question} className="group px-5 py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium text-zinc-100 marker:hidden">
                    {faq.question}
                    <ChevronDown
                      className="size-4 shrink-0 text-zinc-500 transition-transform group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>
                  <p className="mt-3 max-w-3xl text-sm leading-relaxed text-zinc-400">
                    {faq.answer}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section
          id="contato"
          className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6 lg:px-8 lg:py-24"
        >
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14">
            <div>
              <span className="text-xs font-semibold uppercase tracking-[0.22em] text-brand">
                Fale com a gente
              </span>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-zinc-50 sm:text-4xl">
                Vamos encontrar o sistema certo para você?
              </h2>
              <p className="mt-4 leading-relaxed text-zinc-400">
                Conte como funciona a sua operação. A equipe BCTech responde
                com uma recomendação honesta, uma demonstração sem compromisso
                e os próximos passos para começar.
              </p>

              <ul className="mt-7 space-y-3">
                {[
                  "Conversa rápida e sem compromisso",
                  "Demonstração focada na sua rotina",
                  "Implantação acompanhada de perto",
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

              <div className="mt-8 space-y-3 border-t border-zinc-800 pt-6 text-sm">
                {directWhatsappHref ? (
                  <a
                    href={directWhatsappHref}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 text-zinc-300 transition-colors hover:text-brand"
                  >
                    <MessageCircle className="size-4 text-accent" aria-hidden="true" />
                    WhatsApp · {SITE.whatsappDisplay}
                  </a>
                ) : null}
                <a
                  href={contactHref("Quero conhecer os sistemas BCTech")}
                  className="flex items-center gap-2 text-zinc-300 transition-colors hover:text-brand"
                >
                  <Mail className="size-4 text-accent" aria-hidden="true" />
                  {SITE.email}
                </a>
              </div>
            </div>

            <div className="rounded-3xl border border-zinc-800 bg-surface p-6 shadow-[0_30px_90px_-50px_rgba(168,85,247,0.8)] sm:p-8">
              <div className="mb-6">
                <h3 className="text-lg font-semibold tracking-tight text-zinc-50">
                  Solicitar demonstração
                </h3>
                <p className="mt-1 text-sm text-zinc-400">
                  Preencha os dados e continue a conversa pelo WhatsApp.
                </p>
              </div>
              <LeadForm productOptions={productOptions} />
            </div>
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
