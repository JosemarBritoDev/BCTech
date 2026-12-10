import Link from "next/link";

import { Brand } from "@/components/brand";
import { PRODUCTS } from "@/lib/products";
import { SITE, supportHref, whatsappHref } from "@/lib/site";

const columns = [
  {
    title: "Sistemas",
    links: PRODUCTS.map((product) => ({
      label: product.name,
      href: `/sistemas/${product.slug}`,
      external: false,
    })),
  },
  {
    title: "BCTech",
    links: [
      { label: "Como funciona", href: "/#como-funciona", external: false },
      { label: "Solicitar demonstração", href: "/#contato", external: false },
      { label: "Acesso rápido", href: "/acesso", external: false },
    ],
  },
  {
    title: "Fale com a gente",
    links: [
      {
        label: `WhatsApp · ${SITE.whatsappDisplay}`,
        href:
          whatsappHref("Olá! Vim pelo site da BCTech e quero saber mais.") ??
          "/#contato",
        external: Boolean(whatsappHref()),
      },
      { label: SITE.email, href: `mailto:${SITE.email}`, external: true },
      { label: "Suporte", href: supportHref(), external: true },
    ],
  },
];

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-zinc-800/80 bg-surface/40">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-x-8 gap-y-10 sm:grid-cols-2 md:grid-cols-[1.5fr_repeat(3,1fr)]">
          <div className="space-y-4 sm:col-span-2 md:col-span-1 md:pr-4">
            <Brand />
            <p className="max-w-xs text-sm leading-relaxed text-zinc-400">
              Plataformas prontas para operar e sistemas personalizados, com
              implantação acompanhada e suporte próximo. Tecnologia feita para a
              rotina da sua empresa.
            </p>
            <p className="inline-flex items-center gap-2 rounded-full border border-brand/25 bg-brand/10 px-2.5 py-1 text-[11px] font-medium text-brand">
              <span className="size-1.5 rounded-full bg-brand" />
              Implantação acompanhada
            </p>
            <p className="max-w-sm text-xs leading-relaxed text-zinc-400">
              {SITE.signature}
            </p>
          </div>

          {columns.map((column) => (
            <div key={column.title}>
              <h3 className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-zinc-400">
                {column.title}
              </h3>
              <ul className="space-y-2.5">
                {column.links.map((link) => (
                  <li key={link.label}>
                    {link.external ? (
                      <a
                        href={link.href}
                        target={link.href.startsWith("http") ? "_blank" : undefined}
                        rel={link.href.startsWith("http") ? "noreferrer" : undefined}
                        className="text-sm text-zinc-400 transition-colors hover:text-brand"
                      >
                        {link.label}
                      </a>
                    ) : (
                      <Link
                        href={link.href}
                        className="text-sm text-zinc-400 transition-colors hover:text-brand"
                      >
                        {link.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-zinc-800/80 pt-6 text-xs text-zinc-400 sm:flex-row sm:items-center sm:justify-between">
          <p className="leading-relaxed">
            © {year} {SITE.name} · {SITE.company}. Todos os direitos reservados.
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Link href="/acesso" className="transition-colors hover:text-zinc-300">
              Acesso rápido
            </Link>
            <a
              href={`mailto:${SITE.email}?subject=Termos%20de%20uso`}
              className="transition-colors hover:text-zinc-300"
            >
              Termos de uso
            </a>
            <a
              href={`mailto:${SITE.email}?subject=Privacidade`}
              className="transition-colors hover:text-zinc-300"
            >
              Privacidade
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
