"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { ArrowRight, CircleCheck, Sparkles } from "lucide-react";

import { ProductIcon } from "@/components/product-icon";
import { PRODUCTS, type ProductSlug } from "@/lib/products";
import { cn } from "@/lib/utils";

/**
 * Prévia comercial do ecossistema BCTech usada na hero.
 * Mantém apenas informação de negócio: segmento, benefício e recursos.
 */
export function EcosystemPreview() {
  const [activeSlug, setActiveSlug] = useState<ProductSlug>(PRODUCTS[0].slug);
  const active =
    PRODUCTS.find((product) => product.slug === activeSlug) ?? PRODUCTS[0];
  const benefit = active.benefits[0];
  const panelId = useId();

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") {
      return;
    }

    event.preventDefault();

    const currentIndex = PRODUCTS.findIndex(
      (product) => product.slug === activeSlug,
    );
    const offset = event.key === "ArrowRight" ? 1 : -1;
    const nextIndex =
      (currentIndex + offset + PRODUCTS.length) % PRODUCTS.length;
    const nextSlug = PRODUCTS[nextIndex].slug;

    setActiveSlug(nextSlug);
    document.getElementById(`${panelId}-tab-${nextSlug}`)?.focus();
  }

  return (
    <div className="relative">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-6 -z-10 rounded-[2.5rem] bg-[radial-gradient(ellipse_at_center,rgba(168,85,247,0.2),transparent_70%)] blur-2xl"
      />

      <div className="overflow-hidden rounded-3xl border border-zinc-800 bg-surface shadow-[0_30px_90px_-45px_rgba(88,28,135,0.55)]">
        <div className="flex items-center justify-between gap-3 border-b border-zinc-800 bg-surface-elevated/60 px-4 py-3">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="size-2 rounded-full bg-zinc-700" />
            <span className="size-2 rounded-full bg-zinc-700" />
            <span className="size-2 rounded-full bg-zinc-700" />
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-zinc-500">
            <span className="size-1.5 rounded-full bg-accent" />
            Visão geral BCTech
          </span>
        </div>

        <div className="p-4 sm:p-5">
          <div
            role="tablist"
            aria-label="Sistemas BCTech"
            className="grid grid-cols-2 gap-2"
            onKeyDown={handleKeyDown}
          >
            {PRODUCTS.map((product) => {
              const selected = product.slug === active.slug;

              return (
                <button
                  key={product.slug}
                  id={`${panelId}-tab-${product.slug}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={panelId}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setActiveSlug(product.slug)}
                  className={cn(
                    "flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-medium transition-colors",
                    selected
                      ? "border-brand/50 bg-brand/10 text-zinc-50"
                      : "border-zinc-800 bg-background/60 text-zinc-500 hover:border-zinc-600 hover:text-zinc-300",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-7 shrink-0 place-items-center rounded-lg border",
                      selected
                        ? "border-brand/30 bg-brand/15 text-brand"
                        : "border-zinc-800 bg-surface text-zinc-500",
                    )}
                  >
                    <ProductIcon slug={product.slug} className="size-3.5" />
                  </span>
                  <span className="truncate">{product.name}</span>
                </button>
              );
            })}
          </div>

          <div
            key={active.slug}
            id={panelId}
            role="tabpanel"
            aria-labelledby={`${panelId}-tab-${active.slug}`}
            className="animate-panel-enter mt-4 rounded-2xl border border-zinc-800 bg-background/70 p-4 sm:p-5"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/25 bg-brand/10 px-2.5 py-1 text-[11px] font-medium text-brand">
                <Sparkles className="size-3" aria-hidden="true" />
                {active.category}
              </span>
              <span className="truncate text-[11px] text-zinc-500">
                {active.name}
              </span>
            </div>

            <h3 className="mt-4 text-xl font-semibold tracking-tight text-zinc-50">
              {active.tagline}
            </h3>

            <div className="mt-4 rounded-xl border border-accent/20 bg-accent/5 p-3.5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-accent">
                Principal benefício
              </p>
              <p className="mt-1 text-sm font-semibold text-zinc-100">
                {benefit.title}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                {benefit.description}
              </p>
            </div>

            <ul className="mt-4 space-y-2">
              {active.features.slice(0, 3).map((feature) => (
                <li
                  key={feature}
                  className="flex items-start gap-2 text-xs text-zinc-400"
                >
                  <CircleCheck
                    className="mt-0.5 size-3.5 shrink-0 text-accent"
                    aria-hidden="true"
                  />
                  {feature}
                </li>
              ))}
            </ul>

            <Link
              href={`/sistemas/${active.slug}`}
              className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-brand transition-colors hover:text-fuchsia-300"
            >
              Conhecer o {active.name}
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
