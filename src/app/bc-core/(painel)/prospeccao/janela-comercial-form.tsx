import { CalendarClock, ChevronDown } from "lucide-react";

import {
  janelaComoTexto,
  type JanelaComercial,
} from "@/lib/prospeccao/janela-comercial";
import { atualizarJanelaComercialAction } from "./actions";

const INPUT_CLASS =
  "min-h-11 w-full rounded-xl border border-zinc-800 bg-background px-3 py-2 text-sm text-zinc-100 transition-colors focus:border-brand/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 motion-reduce:transition-none sm:min-h-10";

const DIAS = [
  { value: 1, label: "Seg" },
  { value: 2, label: "Ter" },
  { value: 3, label: "Qua" },
  { value: 4, label: "Qui" },
  { value: 5, label: "Sex" },
  { value: 6, label: "Sáb" },
  { value: 7, label: "Dom" },
] as const;

type JanelaComercialFormProps = {
  janela: JanelaComercial;
};

export function JanelaComercialForm({ janela }: JanelaComercialFormProps) {
  return (
    <details
      id="janela-comercial"
      className="group rounded-2xl border border-zinc-800 bg-surface"
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 outline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 [&::-webkit-details-marker]:hidden">
        <span className="flex min-w-0 items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
            <CalendarClock className="size-5" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-zinc-100">
              Janela comercial
            </span>
            <span className="mt-0.5 block text-pretty text-xs text-zinc-400">
              {janelaComoTexto(janela)}
            </span>
          </span>
        </span>
        <ChevronDown
          className="size-4 shrink-0 text-zinc-400 transition-transform group-open:rotate-180 motion-reduce:transition-none"
          aria-hidden="true"
        />
      </summary>

      <form
        action={atualizarJanelaComercialAction}
        className="grid gap-3 border-t border-zinc-800 p-4 sm:grid-cols-[1.6fr_1fr_1fr_auto]"
      >
        <fieldset className="flex flex-wrap gap-2">
          <legend className="mb-1 text-[11px] font-medium text-zinc-400">
            Dias ativos
          </legend>
          {DIAS.map((dia) => (
            <label
              key={dia.value}
              className="flex min-h-11 items-center gap-1.5 text-xs text-zinc-300 sm:min-h-9"
            >
              <input
                type="checkbox"
                name="activeWeekdays"
                value={dia.value}
                defaultChecked={janela.activeWeekdays.includes(dia.value)}
                className="size-4 accent-[var(--brand)]"
              />
              {dia.label}
            </label>
          ))}
        </fieldset>

        <label className="text-[11px] text-zinc-400">
          Início (BRT)
          <input
            name="startTime"
            type="time"
            defaultValue={janela.startTime}
            className={INPUT_CLASS}
          />
        </label>

        <label className="text-[11px] text-zinc-400">
          Fim (BRT)
          <input
            name="endTime"
            type="time"
            defaultValue={janela.endTime}
            className={INPUT_CLASS}
          />
        </label>

        <button
          type="submit"
          className="min-h-11 self-end rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 motion-reduce:transition-none sm:min-h-10"
        >
          Salvar janela
        </button>
      </form>
    </details>
  );
}
