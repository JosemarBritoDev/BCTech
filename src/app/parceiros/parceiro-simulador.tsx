"use client";

import { useMemo, useState } from "react";
import {
  BadgePercent,
  Calculator,
  TrendingUp,
  UsersRound,
} from "lucide-react";

import {
  calcularComissaoEscalonada,
  rotuloFaixaDegrau,
} from "@/lib/parceiros/calc";
import type { ProdutoAfiliavelPublico } from "@/lib/parceiros/catalogo";
import { cn, formatCurrency } from "@/lib/utils";

function formatarPercentual(value: number): string {
  return `${value.toLocaleString("pt-BR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}%`;
}

type ParceiroSimuladorProps = {
  produtos: readonly ProdutoAfiliavelPublico[];
};

export function ParceiroSimulador({ produtos }: ParceiroSimuladorProps) {
  const [slugSelecionado, setSlugSelecionado] = useState(
    produtos[0]?.slug ?? "",
  );
  const [planoSlug, setPlanoSlug] = useState(
    produtos[0]?.planos[0]?.slug ?? "",
  );
  const [clientes, setClientes] = useState(3);

  const produto =
    produtos.find((item) => item.slug === slugSelecionado) ?? produtos[0];
  const plano =
    produto?.planos.find((item) => item.slug === planoSlug) ??
    produto?.planos[0] ??
    null;
  const ticketBase = plano?.valorMensal ?? produto?.ticketBase ?? 0;

  const resultado = useMemo(() => {
    if (!produto) {
      return null;
    }

    return calcularComissaoEscalonada(
      clientes,
      ticketBase,
      produto.degraus,
    );
  }, [clientes, produto, ticketBase]);

  const exemplo = useMemo(() => {
    if (!produto) {
      return null;
    }

    return calcularComissaoEscalonada(7, ticketBase, produto.degraus);
  }, [produto, ticketBase]);

  if (!produto || !resultado || !exemplo) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-800 bg-surface/60 p-6 text-sm text-zinc-400">
        Nenhum sistema afiliável ativo para simulação no momento. Fale com a
        equipe BCTech para conhecer as condições disponíveis.
      </div>
    );
  }

  const passosExemplo = exemplo.slices.filter((slice) => slice.clientes > 0);

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="rounded-3xl border border-zinc-800 bg-surface p-6 sm:p-8">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-brand">
            <Calculator className="size-4" aria-hidden="true" />
            Simulador de comissão
          </div>

          <div className="mt-6">
            <p className="text-xs font-medium text-zinc-400">
              Escolha o sistema
            </p>
            <div
              role="group"
              aria-label="Sistema afiliável para simulação"
              className="mt-2 flex flex-wrap gap-2"
            >
              {produtos.map((item) => {
                const ativo = item.slug === produto.slug;

                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={ativo}
                    onClick={() => {
                      setSlugSelecionado(item.slug);
                      setPlanoSlug(item.planos[0]?.slug ?? "");
                    }}
                    className={cn(
                      "inline-flex flex-col items-start rounded-xl border px-4 py-2.5 text-left text-sm transition-colors",
                      ativo
                        ? "border-brand bg-brand/10 text-zinc-50"
                        : "border-zinc-800 bg-background text-zinc-300 hover:border-brand/40 hover:text-zinc-50",
                    )}
                  >
                    <span className="font-semibold">{item.nome}</span>
                    <span className="mt-0.5 text-[11px] text-zinc-400">
                      {formatCurrency(item.ticketBase)}/mês · {item.segmento}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {produto.planos.length > 0 ? (
            <div className="mt-5">
              <label
                htmlFor="simulador-plano"
                className="text-xs font-medium text-zinc-400"
              >
                Plano mensal
              </label>
              <select
                id="simulador-plano"
                value={plano?.slug ?? ""}
                onChange={(event) => setPlanoSlug(event.target.value)}
                className="mt-2 w-full rounded-xl border border-zinc-800 bg-background px-3.5 py-2.5 text-sm text-zinc-100"
              >
                {produto.planos.map((item) => (
                  <option key={item.slug} value={item.slug}>
                    {item.nome} — {formatCurrency(item.valorMensal)}/mês
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div className="mt-7">
            <div className="flex items-end justify-between gap-4">
              <label
                htmlFor="simulador-clientes"
                className="text-xs font-medium text-zinc-400"
              >
                Clientes pagos e ativos indicados
              </label>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/30 bg-brand/10 px-3 py-1 text-sm font-semibold text-brand">
                <UsersRound className="size-4" aria-hidden="true" />
                {clientes} {clientes === 1 ? "cliente" : "clientes"}
              </span>
            </div>
            <input
              id="simulador-clientes"
              type="range"
              min={1}
              max={30}
              step={1}
              value={clientes}
              onChange={(event) => setClientes(Number(event.target.value))}
              className="mt-4 w-full accent-[var(--brand)]"
              aria-valuemin={1}
              aria-valuemax={30}
              aria-valuenow={clientes}
              aria-valuetext={`${clientes} ${clientes === 1 ? "cliente ativo" : "clientes ativos"}`}
            />
            <div className="mt-1 flex justify-between text-[11px] text-zinc-500">
              <span>1</span>
              <span>15</span>
              <span>30</span>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-zinc-400">
              Arraste para simular de 1 a 30 clientes ativos no{" "}
              <strong className="font-medium text-zinc-200">
                {produto.nome}
              </strong>
              . {plano ? `Plano ${plano.nome}: ` : "Ticket base de referência: "}
              {formatCurrency(ticketBase)} por mês.
            </p>
          </div>

          <dl className="mt-6 grid gap-3 border-t border-zinc-800 pt-5 text-xs sm:grid-cols-3">
            <div>
              <dt className="text-zinc-500">Vigência da comissão</dt>
              <dd className="mt-0.5 font-medium text-zinc-200">
                {produto.mesesVigencia} meses por cliente
              </dd>
            </div>
            <div>
              <dt className="text-zinc-500">Cookie de indicação</dt>
              <dd className="mt-0.5 font-medium text-zinc-200">
                {produto.diasCookie} dias
              </dd>
            </div>
            <div>
              <dt className="text-zinc-500">Regra de unidade</dt>
              <dd className="mt-0.5 font-medium text-zinc-200">
                {produto.regraUnidade}
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-3xl border border-zinc-800 bg-surface p-6 text-zinc-50 shadow-xl shadow-black/5 dark:border-brand/25 dark:bg-gradient-to-br dark:from-[#140a28] dark:via-[#0e0919] dark:to-[#0a0712] dark:text-white dark:shadow-violet-950/20 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand dark:text-violet-300">
            Sua estimativa recorrente
          </p>
          <p className="mt-3 text-sm text-zinc-400">
            Com {clientes} {clientes === 1 ? "cliente ativo" : "clientes ativos"}{" "}
            no {produto.nome}
          </p>
          <p className="mt-2 text-4xl font-extrabold tracking-tight text-zinc-50 dark:text-white sm:text-5xl">
            {formatCurrency(resultado.comissaoMensal)}
            <span className="ml-1 text-base font-medium text-zinc-400">
              /mês
            </span>
          </p>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-brand/20 bg-brand/5 p-4 dark:border-violet-400/20 dark:bg-violet-500/10">
              <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-brand dark:text-violet-200">
                <TrendingUp className="size-3.5" aria-hidden="true" />
                Ganho em 12 meses
              </p>
              <p className="mt-1.5 text-2xl font-bold text-zinc-50 dark:text-white">
                {formatCurrency(resultado.comissaoAnual)}
              </p>
            </div>
            <div className="rounded-2xl border border-zinc-800 bg-background/60 p-4 dark:border-white/10 dark:bg-white/5">
              <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-brand dark:text-violet-200">
                <BadgePercent className="size-3.5" aria-hidden="true" />
                Média ponderada
              </p>
              <p className="mt-1.5 text-2xl font-bold text-zinc-50 dark:text-white">
                {formatarPercentual(resultado.percentualEfetivo)}
              </p>
            </div>
          </div>

          <dl className="mt-5 space-y-2 text-sm">
            <div className="flex items-center justify-between gap-3 border-t border-zinc-800 pt-3 dark:border-white/10">
              <dt className="text-zinc-400">Base mensal indicada</dt>
              <dd className="font-semibold text-zinc-50 dark:text-white">
                {formatCurrency(resultado.baseMensal)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-zinc-400">Comissão no 1º mês</dt>
              <dd className="font-semibold text-zinc-50 dark:text-white">
                {formatCurrency(resultado.comissaoMensal)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-zinc-400">Comissão total em 12 meses</dt>
              <dd className="font-semibold text-brand dark:text-violet-200">
                {formatCurrency(resultado.comissaoAnual)}
              </dd>
            </div>
          </dl>

          <p className="mt-5 text-[11px] leading-relaxed text-zinc-400">
            Simulação estimada com base no ticket base cadastrado e nas faixas
            escalonadas do sistema. Não representa garantia de renda: somente
            clientes pagos, ativos e dentro da vigência geram comissão.
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <caption className="sr-only">
              Detalhamento da comissão por degrau no sistema {produto.nome}
            </caption>
            <thead className="border-b border-zinc-800 bg-surface-elevated/60 text-[11px] uppercase tracking-[0.12em] text-zinc-500">
              <tr>
                <th scope="col" className="px-5 py-3 font-medium">
                  Degrau
                </th>
                <th scope="col" className="px-5 py-3 font-medium">
                  Comissão
                </th>
                <th scope="col" className="px-5 py-3 font-medium">
                  Clientes na faixa
                </th>
                <th scope="col" className="px-5 py-3 font-medium">
                  Base mensal
                </th>
                <th scope="col" className="px-5 py-3 font-medium">
                  Comissão mensal
                </th>
                <th scope="col" className="px-5 py-3 font-medium">
                  Em 12 meses
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {resultado.slices.map((slice) => (
                <tr
                  key={`${slice.min}-${slice.max ?? "inf"}`}
                  className={slice.clientes > 0 ? "bg-brand/5" : undefined}
                >
                  <td className="px-5 py-3.5 font-medium text-zinc-100">
                    {rotuloFaixaDegrau({
                      min: slice.min,
                      max: slice.max,
                      percentual: slice.percentual,
                    })}
                  </td>
                  <td className="px-5 py-3.5 text-brand">
                    {formatarPercentual(slice.percentual)}
                  </td>
                  <td className="px-5 py-3.5 text-zinc-300">
                    {slice.clientes}
                  </td>
                  <td className="px-5 py-3.5 text-zinc-300">
                    {formatCurrency(slice.baseMensal)}
                  </td>
                  <td className="px-5 py-3.5 font-medium text-zinc-100">
                    {formatCurrency(slice.comissaoMensal)}
                  </td>
                  <td className="px-5 py-3.5 text-zinc-300">
                    {formatCurrency(slice.comissaoAnual)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t border-zinc-800 bg-surface-elevated/40 text-sm font-semibold text-zinc-100">
              <tr>
                <th scope="row" colSpan={2} className="px-5 py-3.5 text-left">
                  Total
                </th>
                <td className="px-5 py-3.5">{resultado.clientes}</td>
                <td className="px-5 py-3.5">
                  {formatCurrency(resultado.baseMensal)}
                </td>
                <td className="px-5 py-3.5">
                  {formatCurrency(resultado.comissaoMensal)}
                </td>
                <td className="px-5 py-3.5">
                  {formatCurrency(resultado.comissaoAnual)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <div className="rounded-2xl border border-zinc-800 bg-surface p-6">
        <h3 className="text-base font-semibold text-zinc-50">
          Guia rápido de cálculo
        </h3>
        <p className="mt-1 text-sm leading-relaxed text-zinc-400">
          Cada cliente ativo ocupa um degrau na ordem de ativação. O percentual
          do degrau vale somente para aquele cliente, mês a mês, dentro da
          vigência de {produto.mesesVigencia} meses. Veja um exemplo com 7
          clientes no {produto.nome}:
        </p>
        <div className="mt-4 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
          <ol className="space-y-2.5 text-sm text-zinc-300">
            {passosExemplo.map((slice) => (
              <li
                key={`${slice.min}-${slice.max ?? "inf"}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-background px-4 py-3"
              >
                <span>
                  <strong className="font-semibold text-zinc-100">
                    {slice.clientes}{" "}
                    {slice.clientes === 1 ? "cliente" : "clientes"}
                  </strong>{" "}
                  × {formatarPercentual(slice.percentual)} ×{" "}
                  {formatCurrency(produto.ticketBase)} ={" "}
                  <strong className="font-semibold text-zinc-100">
                    {formatCurrency(slice.comissaoMensal)}
                  </strong>
                </span>
                <span className="text-xs text-zinc-500">
                  {rotuloFaixaDegrau({
                    min: slice.min,
                    max: slice.max,
                    percentual: slice.percentual,
                  })}
                </span>
              </li>
            ))}
          </ol>
          <div className="flex flex-col justify-between rounded-xl border border-brand/25 bg-brand/5 p-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-zinc-400">
                Total do exemplo
              </p>
              <p className="mt-1.5 text-2xl font-bold text-zinc-50">
                {formatCurrency(exemplo.comissaoMensal)}
                <span className="text-sm font-medium text-zinc-400">/mês</span>
              </p>
              <p className="mt-1 text-xs text-zinc-400">
                Média ponderada de{" "}
                {formatarPercentual(exemplo.percentualEfetivo)} sobre{" "}
                {formatCurrency(exemplo.baseMensal)} de base mensal.
              </p>
            </div>
            <p className="mt-4 border-t border-brand/20 pt-3 text-sm font-semibold text-brand">
              Em 12 meses: {formatCurrency(exemplo.comissaoAnual)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
