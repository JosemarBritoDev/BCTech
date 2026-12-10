import Link from "next/link";
import {
  ArrowRight,
  Cloud,
  Layers,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

const deliverySteps = [
  "Entendimento da rotina do seu negócio",
  "Configuração e implantação acompanhada",
  "Suporte humano próximo no dia a dia",
] as const;

const valueBlocks = [
  {
    icon: Cloud,
    title: "100% em nuvem",
    description: "Acesse do computador ou celular.",
  },
  {
    icon: Layers,
    title: "Sistemas especializados",
    description: "Por segmento, sem recursos inúteis.",
  },
] as const;

/**
 * Card comercial da hero focado na operação da BritosCode Tecnologia.
 * A apresentação detalhada dos quatro sistemas fica na seção "Nossos sistemas".
 */
export function HeroOperationCard() {
  return (
    <div className="relative">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-6 -z-10 rounded-[2.5rem] bg-[radial-gradient(ellipse_at_center,rgba(168,85,247,0.2),transparent_70%)] blur-2xl"
      />

      <div className="overflow-hidden rounded-3xl border border-zinc-800 bg-surface shadow-[0_30px_90px_-45px_rgba(88,28,135,0.55)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 bg-surface-elevated/60 px-4 py-3 sm:px-5">
          <span className="inline-flex items-center gap-2 rounded-full border border-accent/25 bg-accent/10 px-2.5 py-1 text-[11px] font-medium text-accent">
            <span
              className="size-1.5 rounded-full bg-accent"
              aria-hidden="true"
            />
            Operação assistida • BritosCode Tecnologia
          </span>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-zinc-500">
            <Sparkles className="size-3" aria-hidden="true" />
            BCTech
          </span>
        </div>

        <div className="p-5 sm:p-6">
          <h2 className="text-balance text-2xl font-semibold tracking-tight text-zinc-50 sm:text-[1.7rem] sm:leading-snug">
            Do diagnóstico à operação rodando sem dor de cabeça
          </h2>

          <ol className="mt-5 space-y-2.5">
            {deliverySteps.map((step, index) => (
              <li
                key={step}
                className="flex items-center gap-3 rounded-xl border border-zinc-800 bg-background/60 px-3 py-2.5"
              >
                <span className="grid size-6 shrink-0 place-items-center rounded-full border border-brand/25 bg-brand/10 text-[11px] font-semibold text-brand">
                  {index + 1}
                </span>
                <span className="text-sm text-zinc-300">{step}</span>
              </li>
            ))}
          </ol>

          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {valueBlocks.map((block) => {
              const Icon = block.icon;

              return (
                <div
                  key={block.title}
                  className="rounded-xl border border-zinc-800 bg-surface-elevated/50 p-3"
                >
                  <span className="grid size-8 place-items-center rounded-lg border border-accent/25 bg-accent/10 text-accent">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <p className="mt-2 text-xs font-semibold text-zinc-100">
                    {block.title}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-400">
                    {block.description}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800/70 pt-4">
            <Link
              href="#contato"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand transition-colors hover:text-fuchsia-300"
            >
              Agendar conversa rápida
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <span className="inline-flex items-center gap-1.5 text-[11px] text-zinc-500">
              <ShieldCheck className="size-3.5 text-accent" aria-hidden="true" />
              Implantação acompanhada
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
