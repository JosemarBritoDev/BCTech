import Link from "next/link";
import { Mail, MessageCircle } from "lucide-react";

import { Brand } from "@/components/brand";
import { PRODUCTS } from "@/lib/products";
import {
  SITE,
  contactHref,
  supportHref,
  whatsappHref,
} from "@/lib/site";

const institutionalLinks = [
  { label: "Sobre a BritosCode.Tech", href: "/#sobre" },
  { label: "Sistemas e Soluções", href: "/#sistemas" },
  { label: "Programa de Parceiros", href: "/parceiros" },
  { label: "Solicitar Demonstração", href: "/#contato" },
  { label: "Termos de Uso", href: "/termos-de-uso" },
  { label: "Política de Privacidade", href: "/politica-de-privacidade" },
  { label: "LGPD e Dados Pessoais", href: "/lgpd" },
] as const;

const institutionalLinkClassName =
  "inline-flex min-h-10 items-center text-sm text-zinc-400 transition-colors duration-200 hover:text-brand";
const columnTitleClassName =
  "text-xs font-semibold uppercase tracking-[0.18em] text-zinc-400";
const contactRowClassName =
  "-mx-2 flex items-start gap-2.5 rounded-lg px-2 py-2 transition-colors duration-200 hover:bg-surface-elevated/60";
const contactIconClassName = "mt-0.5 size-4 shrink-0 text-brand";

const directWhatsappHref = whatsappHref(
  "Olá! Vim pelo site da BCTech e quero conhecer os sistemas.",
);

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer
      aria-labelledby="footer-heading"
      className="border-t border-zinc-800/80 bg-surface/40"
    >
      <h2 id="footer-heading" className="sr-only">
        Rodapé institucional da BCTech
      </h2>

      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-x-10 gap-y-10 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.2fr] lg:gap-x-12">
          <div className="md:col-span-2 lg:col-span-1">
            <Brand />
            <p className="mt-5 max-w-sm text-pretty text-sm leading-relaxed text-zinc-400">
              Ecossistema de sistemas de gestão prontos e soluções sob medida
              para simplificar a operação de empresas, clínicas, lojas e
              instituições.
            </p>
            <p className="mt-4 text-xs leading-relaxed text-zinc-400">
              Uma plataforma{" "}
              <span className="font-medium text-zinc-200">BCTech</span>{" "}
              <span aria-hidden="true">•</span> {SITE.company}
            </p>
          </div>

          <nav aria-labelledby="footer-sistemas">
            <h3 id="footer-sistemas" className={columnTitleClassName}>
              Sistemas
            </h3>
            <ul className="mt-4 space-y-1">
              {PRODUCTS.map((product) => (
                <li key={product.slug}>
                  <Link
                    href={`/sistemas/${product.slug}`}
                    className={institutionalLinkClassName}
                  >
                    {product.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-labelledby="footer-institucional">
            <h3 id="footer-institucional" className={columnTitleClassName}>
              Institucional
            </h3>
            <ul className="mt-4 space-y-1">
              {institutionalLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className={institutionalLinkClassName}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-labelledby="footer-canais">
            <h3 id="footer-canais" className={columnTitleClassName}>
              Canais oficiais
            </h3>
            <ul className="mt-4 space-y-1">
              <li>
                <a
                  href={contactHref("Contato pelo site BCTech")}
                  className={`group ${contactRowClassName}`}
                >
                  <Mail
                    className={contactIconClassName}
                    aria-hidden="true"
                  />
                  <span className="min-w-0">
                    <span className="block break-words text-sm text-zinc-300 transition-colors duration-200 group-hover:text-brand">
                      {SITE.contactEmail}
                    </span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-zinc-400">
                      Contato geral e comercial
                    </span>
                  </span>
                </a>
              </li>
              <li>
                <a
                  href={supportHref("Suporte pelo site BCTech")}
                  className={`group ${contactRowClassName}`}
                >
                  <Mail
                    className={contactIconClassName}
                    aria-hidden="true"
                  />
                  <span className="min-w-0">
                    <span className="block break-words text-sm text-zinc-300 transition-colors duration-200 group-hover:text-brand">
                      {SITE.supportEmail}
                    </span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-zinc-400">
                      Suporte técnico ao cliente
                    </span>
                  </span>
                </a>
              </li>
              <li>
                {directWhatsappHref ? (
                  <a
                    href={directWhatsappHref}
                    target="_blank"
                    rel="noreferrer"
                    className={`group ${contactRowClassName}`}
                  >
                    <MessageCircle
                      className={contactIconClassName}
                      aria-hidden="true"
                    />
                    <span className="min-w-0">
                      <span className="block text-sm text-zinc-300 transition-colors duration-200 group-hover:text-brand">
                        WhatsApp comercial
                      </span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-zinc-400">
                        Conversa direta com a equipe
                      </span>
                    </span>
                    <span className="sr-only"> (abre em nova aba)</span>
                  </a>
                ) : (
                  <Link
                    href="/#contato"
                    className={`group ${contactRowClassName}`}
                  >
                    <MessageCircle
                      className={contactIconClassName}
                      aria-hidden="true"
                    />
                    <span className="min-w-0">
                      <span className="block text-sm text-zinc-300 transition-colors duration-200 group-hover:text-brand">
                        Falar com a equipe
                      </span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-zinc-400">
                        Solicitar uma demonstração
                      </span>
                    </span>
                  </Link>
                )}
              </li>
            </ul>
          </nav>
        </div>
      </div>

      <div className="border-t border-zinc-800/80">
        <div className="mx-auto flex max-w-6xl flex-col gap-1.5 px-4 py-5 text-xs text-zinc-400 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6 lg:px-8">
          <p className="text-pretty">
            © {year} {SITE.company}. Todos os direitos reservados.
          </p>
          <p>
            Desenvolvido por{" "}
            <a
              href="https://britoscode.tech"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-brand underline decoration-brand/40 underline-offset-2 transition-colors duration-200 hover:decoration-brand"
            >
              BritosCode.Tech
              <span className="sr-only"> (abre em nova aba)</span>
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
