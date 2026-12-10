import Link from "next/link";
import { ArrowRight, Cloud, Layers, ShieldCheck } from "lucide-react";

const deliverySteps = [
  {
    title: "Entendimento da rotina do seu negócio",
    description:
      "Mapeamos o dia a dia, os gargalos e o que precisa funcionar desde o primeiro dia.",
  },
  {
    title: "Configuração e implantação acompanhada",
    description:
      "Ajustamos o sistema, organizamos os dados e treinamos a equipe lado a lado.",
  },
  {
    title: "Suporte humano próximo no dia a dia",
    description:
      "Depois da entrega, você fala direto com quem conhece a sua operação.",
  },
] as const;

const valueBlocks = [
  {
    icon: Cloud,
    title: "100% em nuvem",
    description: "Acesse do computador, tablet ou celular, sem instalar nada.",
  },
  {
    icon: Layers,
    title: "Sistemas prontos e sob medida",
    description:
      "Plataformas especializadas ou um projeto desenhado para a sua operação.",
  },
] as const;

/**
 * Card comercial da hero focado na jornada de implantação da BritosCode.Tech.
 * A apresentação detalhada dos sistemas fica na seção "Nossos sistemas".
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
          <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-brand">
            <span className="h-px w-5 bg-brand/60" aria-hidden="true" />
            Como trabalhamos
          </span>
          <span className="text-[11px] font-medium text-zinc-400">
            Jornada de implantação
          </span>
        </div>

        <div className="p-5 sm:p-6">
          <h2 className="text-balance text-2xl font-semibold tracking-tight text-zinc-50 sm:text-[1.7rem] sm:leading-snug">
            Do diagnóstico à operação rodando sem dor de cabeça
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-zinc-400">
            Três etapas simples, com acompanhamento de perto em cada uma delas.
          </p>

          <ol className="relative mt-6 space-y-5 before:absolute before:bottom-3 before:left-4 before:top-3 before:w-px before:bg-gradient-to-b before:from-brand/50 before:via-brand/20 before:to-transparent">
            {deliverySteps.map((step, index) => (
              <li key={step.title} className="relative flex gap-3.5">
                <span className="relative z-10 grid size-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand to-fuchsia-400 text-[11px] font-semibold text-zinc-950 ring-4 ring-surface">
                  {index + 1}
                </span>
                <div className="pt-0.5">
                  <p className="text-sm font-medium leading-snug text-zinc-100">
                    {step.title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                    {step.description}
                  </p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
            {valueBlocks.map((block) => {
              const Icon = block.icon;

              return (
                <div
                  key={block.title}
                  className="rounded-2xl border border-zinc-800 bg-surface-elevated/40 p-3.5"
                >
                  <span className="grid size-8 place-items-center rounded-lg border border-brand/20 bg-brand/10 text-brand">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <p className="mt-2.5 text-xs font-semibold text-zinc-100">
                    {block.title}
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">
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
            <span className="inline-flex items-center gap-1.5 text-[11px] text-zinc-400">
              <ShieldCheck className="size-3.5 text-accent" aria-hidden="true" />
              Implantação acompanhada
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
