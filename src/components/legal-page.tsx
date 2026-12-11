import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  FileText,
  Mail,
  ShieldCheck,
} from "lucide-react";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { SITE } from "@/lib/site";

export type LegalSection = {
  id: string;
  heading: string;
  paragraphs?: readonly string[];
  items?: readonly string[];
  note?: string;
};

export type LegalContact = {
  label: string;
  email: string;
  description: string;
};

export type LegalRelatedLink = {
  label: string;
  href: string;
  description: string;
};

type LegalPageProps = {
  path: string;
  eyebrow: string;
  title: string;
  description: string;
  sections: readonly LegalSection[];
  contacts: readonly LegalContact[];
  relatedLinks: readonly LegalRelatedLink[];
  updatedAt?: string;
  dateModified?: string;
};

function TableOfContents({
  sections,
}: {
  sections: readonly LegalSection[];
}) {
  return (
    <ol className="space-y-1">
      {sections.map((section, index) => (
        <li key={section.id}>
          <a
            href={`#${section.id}`}
            className="group flex min-h-9 items-start gap-2.5 rounded-lg px-2 py-1.5 text-sm leading-snug text-zinc-400 transition-colors duration-200 hover:bg-surface-elevated hover:text-zinc-100"
          >
            <span
              aria-hidden="true"
              className="pt-0.5 font-mono text-[11px] tabular-nums text-zinc-400 transition-colors duration-200 group-hover:text-brand"
            >
              {String(index + 1).padStart(2, "0")}
            </span>
            <span className="text-pretty">{section.heading}</span>
          </a>
        </li>
      ))}
    </ol>
  );
}

/**
 * Estrutura editorial compartilhada por Termos de Uso, Política de
 * Privacidade e Portal LGPD.
 */
export function LegalPage({
  path,
  eyebrow,
  title,
  description,
  sections,
  contacts,
  relatedLinks,
  updatedAt = "Dezembro de 2026",
  dateModified = "2026-12-10",
}: LegalPageProps) {
  const pageUrl = `${SITE.url}${path}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: title,
        description,
        inLanguage: "pt-BR",
        dateModified,
        isPartOf: {
          "@id": `${SITE.url}/#website`,
        },
        publisher: {
          "@type": "Organization",
          name: SITE.company,
          url: SITE.url,
          email: SITE.privacyEmail,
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
            name: title,
            item: pageUrl,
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
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_55%_at_50%_-10%,var(--brand),transparent)] opacity-[0.16]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-grid-pattern [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,black,transparent)]"
          />

          <div className="relative mx-auto max-w-6xl px-4 pb-12 pt-10 sm:px-6 lg:px-8 lg:pb-16 lg:pt-14">
            <nav aria-label="Você está aqui">
              <ol className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-400">
                <li>
                  <Link
                    href="/"
                    className="rounded-sm transition-colors duration-200 hover:text-zinc-100"
                  >
                    Início
                  </Link>
                </li>
                <li aria-hidden="true">
                  <ChevronRight className="size-3.5" />
                </li>
                <li aria-current="page" className="text-zinc-300">
                  {eyebrow}
                </li>
              </ol>
            </nav>

            <div className="mt-8 max-w-3xl">
              <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-brand">
                <ShieldCheck className="size-3.5" aria-hidden="true" />
                {eyebrow}
              </span>
              <h1 className="mt-5 text-balance text-4xl font-semibold tracking-tight text-zinc-50 sm:text-5xl">
                {title}
              </h1>
              <p className="mt-4 max-w-2xl text-pretty text-lg leading-relaxed text-zinc-400">
                {description}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2.5 text-xs text-zinc-400">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="size-3.5" aria-hidden="true" />
                  Atualizado em{" "}
                  <time dateTime={dateModified}>{updatedAt}</time>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <FileText className="size-3.5" aria-hidden="true" />
                  Documento público
                </span>
                <span className="font-medium text-zinc-300">
                  {SITE.company}
                </span>
              </div>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="lg:grid lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-12 xl:gap-16">
            <aside className="lg:sticky lg:top-24 lg:self-start">
              <details className="group rounded-2xl border border-zinc-800 bg-surface p-4 lg:hidden">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-lg px-1 text-sm font-semibold text-zinc-100 marker:hidden focus-visible:outline-offset-4">
                  Índice do documento
                  <span className="inline-flex items-center gap-2 text-xs font-normal text-zinc-400">
                    {sections.length} tópicos
                    <ChevronDown
                      className="size-4 shrink-0 text-zinc-400 transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none"
                      aria-hidden="true"
                    />
                  </span>
                </summary>
                <div className="mt-3 border-t border-zinc-800/70 pt-3">
                  <TableOfContents sections={sections} />
                </div>
              </details>

              <nav
                aria-labelledby="indice-documento"
                className="hidden rounded-2xl border border-zinc-800 bg-surface p-5 lg:block lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto lg:overscroll-contain"
              >
                <p
                  id="indice-documento"
                  className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-zinc-400"
                >
                  Neste documento
                </p>
                <TableOfContents sections={sections} />
              </nav>
            </aside>

            <article className="mt-10 max-w-[60ch] lg:mt-0">
              {sections.map((section, index) => (
                <section
                  key={section.id}
                  id={section.id}
                  aria-labelledby={`${section.id}-titulo`}
                  className="scroll-mt-24 border-t border-zinc-800/70 py-8 first:border-t-0 first:pt-0 last:pb-0 sm:py-10"
                >
                  <div className="flex items-baseline gap-3">
                    <span
                      className="font-mono text-xs text-brand"
                      aria-hidden="true"
                    >
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <h2
                      id={`${section.id}-titulo`}
                      className="text-balance text-xl font-semibold tracking-tight text-zinc-50 sm:text-[1.375rem]"
                    >
                      {section.heading}
                    </h2>
                  </div>

                  {section.paragraphs?.map((paragraph) => (
                    <p
                      key={paragraph}
                      className="mt-4 text-pretty text-base leading-7 text-zinc-400"
                    >
                      {paragraph}
                    </p>
                  ))}

                  {section.items ? (
                    <ul className="mt-4 space-y-2.5">
                      {section.items.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2.5 text-[15px] leading-7 text-zinc-400"
                        >
                          <span
                            aria-hidden="true"
                            className="mt-[11px] size-1.5 shrink-0 rounded-full bg-brand"
                          />
                          <span className="text-pretty">{item}</span>
                        </li>
                      ))}
                    </ul>
                  ) : null}

                  {section.note ? (
                    <p className="mt-5 rounded-r-xl border-l-2 border-brand/50 bg-surface/60 px-4 py-3 text-sm leading-relaxed text-zinc-400 text-pretty">
                      {section.note}
                    </p>
                  ) : null}
                </section>
              ))}

              <section
                aria-labelledby="contato-documento"
                className="mt-12 rounded-2xl border border-brand/25 bg-brand/5 p-6 sm:p-7"
              >
                <div className="flex items-start gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-brand/25 bg-background/60 text-brand">
                    <Mail className="size-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h2
                      id="contato-documento"
                      className="text-balance text-lg font-semibold tracking-tight text-zinc-50"
                    >
                      Dúvidas sobre este documento?
                    </h2>
                    <p className="mt-1 max-w-prose text-pretty text-sm leading-relaxed text-zinc-400">
                      Fale com os canais oficiais da {SITE.company}. As
                      solicitações são registradas e encaminhadas ao time
                      responsável.
                    </p>
                  </div>
                </div>

                <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                  {contacts.map((contact) => (
                    <li key={contact.email}>
                      <a
                        href={`mailto:${contact.email}`}
                        className="group flex min-h-24 flex-col rounded-xl border border-zinc-800 bg-background/60 p-4 transition-colors duration-200 hover:border-brand/40 hover:bg-background"
                      >
                        <span className="text-xs font-semibold uppercase tracking-[0.14em] text-zinc-400">
                          {contact.label}
                        </span>
                        <span className="mt-2 break-words text-sm font-medium text-brand underline decoration-brand/30 underline-offset-2 transition-colors duration-200 group-hover:decoration-brand">
                          {contact.email}
                        </span>
                        <span className="mt-1 text-pretty text-xs leading-relaxed text-zinc-400">
                          {contact.description}
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              </section>

              <nav aria-labelledby="outros-documentos" className="mt-10">
                <h2
                  id="outros-documentos"
                  className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-400"
                >
                  Outros documentos
                </h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {relatedLinks.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      className="group flex min-h-20 items-start justify-between gap-3 rounded-xl border border-zinc-800 bg-surface p-4 transition-colors duration-200 hover:border-brand/40 hover:bg-surface-elevated/50"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-zinc-100">
                          {link.label}
                        </p>
                        <p className="mt-1 text-pretty text-xs leading-relaxed text-zinc-400">
                          {link.description}
                        </p>
                      </div>
                      <ArrowRight
                        className="mt-0.5 size-4 shrink-0 text-zinc-400 transition-colors duration-200 group-hover:text-brand"
                        aria-hidden="true"
                      />
                    </Link>
                  ))}
                </div>
              </nav>
            </article>
          </div>
        </div>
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
