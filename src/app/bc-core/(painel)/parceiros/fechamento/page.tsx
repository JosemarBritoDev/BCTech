import type { Metadata } from "next";
import Link from "next/link";
import {
  Banknote,
  CalendarClock,
  CheckCircle2,
  CircleDollarSign,
  Clock,
  LockKeyhole,
  RefreshCw,
  Wallet,
} from "lucide-react";

import { AdminDataError } from "@/components/admin/data-error";
import { AdminFlash } from "@/components/admin/admin-flash";
import { adminFieldClass } from "@/components/admin/form";
import { PageHeader } from "@/components/admin/page-header";
import { StatusBadge } from "@/components/status-badge";
import { readStringParam } from "@/lib/admin/helpers";
import { requireAdmin } from "@/lib/auth/session";
import { rotuloFaixaDegrau } from "@/lib/parceiros/calc";
import { decimalParaNumero } from "@/lib/parceiros/numero";
import { cicloAtual, periodoDoMesReferencia } from "@/lib/parceiros/periodo";
import {
  CICLO_STATUS_META,
  competenciaLabel,
} from "@/lib/parceiros/status";
import { requirePrismaClient } from "@/lib/prisma";
import { logServerError } from "@/lib/security/log";
import { formatCurrency, formatDate } from "@/lib/utils";
import { fecharCicloAction, gerarFechamentoAction } from "./actions";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Fechamento de ciclo 25–24",
  description:
    "Geração e fechamento dos ciclos de comissão do Programa de Parceiros BCTech.",
  robots: { index: false, follow: false },
};

type FechamentoPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

type ResumoDegrau = {
  min: number;
  max: number | null;
  percentual: number;
  clientes: number;
  baseMensal: number;
  comissaoMensal: number;
};

function lerDetalhamento(value: unknown): ResumoDegrau[] {
  if (typeof value !== "object" || value === null || !("degraus" in value)) {
    return [];
  }

  const degraus = (value as { degraus?: unknown }).degraus;

  if (!Array.isArray(degraus)) {
    return [];
  }

  const resultado: ResumoDegrau[] = [];

  for (const item of degraus) {
    if (typeof item !== "object" || item === null) {
      continue;
    }

    const registro = item as Record<string, unknown>;
    const min = Number(registro.min);
    const percentual = Number(registro.percentual);
    const clientes = Number(registro.clientes);
    const baseMensal = Number(registro.baseMensal);
    const comissaoMensal = Number(registro.comissaoMensal);
    const maxBruto = registro.max;
    const max =
      maxBruto === null || maxBruto === undefined ? null : Number(maxBruto);

    if (
      !Number.isFinite(min) ||
      !Number.isFinite(percentual) ||
      !Number.isFinite(clientes) ||
      !Number.isFinite(baseMensal) ||
      !Number.isFinite(comissaoMensal)
    ) {
      continue;
    }

    resultado.push({
      min,
      max: max !== null && Number.isFinite(max) ? max : null,
      percentual,
      clientes,
      baseMensal,
      comissaoMensal,
    });
  }

  return resultado;
}

function formatarPercentual(value: number): string {
  return `${value.toLocaleString("pt-BR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}%`;
}

async function carregarCiclos() {
  const prisma = requirePrismaClient();

  return prisma.fechamentoCiclo.findMany({
    orderBy: { mesReferencia: "desc" },
    take: 24,
    include: {
      repasses: {
        orderBy: { valorComissao: "desc" },
        select: {
          id: true,
          parceiroId: true,
          indicacoesAtivas: true,
          baseCalculo: true,
          percentualEfetivo: true,
          valorComissao: true,
          status: true,
          detalhamentoJson: true,
          parceiro: {
            select: { nome: true, codigoRef: true, status: true },
          },
          produto: { select: { nome: true } },
        },
      },
    },
  });
}

export default async function AdminFechamentoPage({
  searchParams,
}: FechamentoPageProps) {
  await requireAdmin();
  const params = await searchParams;
  const ok = readStringParam(params.ok);
  const erro = readStringParam(params.erro);
  const mesParam = readStringParam(params.mes);
  const mesParamValido = mesParam ? periodoDoMesReferencia(mesParam) : null;

  let ciclos: Awaited<ReturnType<typeof carregarCiclos>> = [];
  let erroCarga = false;

  try {
    ciclos = await carregarCiclos();
  } catch (error) {
    erroCarga = true;
    logServerError("[admin] Falha ao carregar ciclos de fechamento:", error);
  }

  if (erroCarga) {
    return <AdminDataError />;
  }

  const cicloSelecionado = mesParamValido
    ? (ciclos.find((ciclo) => ciclo.mesReferencia === mesParamValido.mesReferencia) ??
      null)
    : (ciclos[0] ?? null);
  const mesFormulario =
    mesParamValido?.mesReferencia ??
    cicloSelecionado?.mesReferencia ??
    cicloAtual().mesReferencia;

  const totalBase = cicloSelecionado
    ? cicloSelecionado.repasses.reduce(
        (total, repasse) => total + decimalParaNumero(repasse.baseCalculo),
        0,
      )
    : 0;
  const totalComissao = cicloSelecionado
    ? cicloSelecionado.repasses.reduce(
        (total, repasse) => total + decimalParaNumero(repasse.valorComissao),
        0,
      )
    : 0;
  const parceirosDistintos = cicloSelecionado
    ? new Set(cicloSelecionado.repasses.map((repasse) => repasse.parceiroId))
        .size
    : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Programa de parceiros"
        title="Fechamento 25–24"
        description="O ciclo de apuração vai do dia 25 de um mês ao dia 24 do mês seguinte, com pagamento previsto no dia 10 do mês seguinte ao fechamento. O cálculo é escalonado por degraus, por parceiro e por sistema, e fica congelado no ciclo."
        actions={
          <Link
            href="/bc-core/parceiros/repasses"
            className="inline-flex items-center gap-2 rounded-xl border border-zinc-800 px-4 py-2.5 text-sm font-medium text-zinc-300 transition-colors hover:border-brand/40 hover:text-zinc-100"
          >
            <Banknote className="size-4" aria-hidden="true" />
            Repasses Pix
          </Link>
        }
      />

      <AdminFlash ok={ok} erro={erro} />

      <section className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="rounded-2xl border border-zinc-800 bg-surface p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
            <RefreshCw className="size-4 text-brand" aria-hidden="true" />
            Gerar ou recalcular ciclo
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-zinc-400">
            Escolha o mês do dia 24 (competência). O sistema recalcula os
            repasses de todos os parceiros ativos com indicações ATIVAS dentro
            da vigência e registra a ação na auditoria. Somente ciclos ABERTOS
            podem ser recalculados.
          </p>

          <form action={gerarFechamentoAction} className="mt-4 space-y-3">
            <div className="space-y-1.5">
              <label
                htmlFor="fechamento-mes"
                className="text-xs font-medium text-zinc-400"
              >
                Mês de referência (dia 24){" "}
                <span className="text-brand">*</span>
              </label>
              <input
                id="fechamento-mes"
                name="mesReferencia"
                type="month"
                required
                defaultValue={mesFormulario}
                className={adminFieldClass}
              />
              <p className="text-[11px] text-zinc-500">
                Ex.: 2026-12 apura de 25/11/2026 a 24/12/2026, com pagamento
                previsto em 10/01/2027.
              </p>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand/90"
            >
              <RefreshCw className="size-4" aria-hidden="true" />
              Gerar repasses do ciclo
            </button>
          </form>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-surface p-5">
          {cicloSelecionado ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
                    <CalendarClock
                      className="size-4 text-brand"
                      aria-hidden="true"
                    />
                    Competência{" "}
                    {competenciaLabel(cicloSelecionado.mesReferencia)}
                  </h2>
                  <p className="mt-1 text-xs text-zinc-400">
                    Apuração de {formatDate(cicloSelecionado.inicioEm)} a{" "}
                    {formatDate(cicloSelecionado.fimEm)} · pagamento previsto em{" "}
                    {formatDate(cicloSelecionado.pagamentoEm)}
                  </p>
                </div>
                <StatusBadge
                  label={CICLO_STATUS_META[cicloSelecionado.status].label}
                  tone={CICLO_STATUS_META[cicloSelecionado.status].tone}
                />
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-zinc-800 bg-background/40 p-3.5">
                  <p className="flex items-center gap-1.5 text-[11px] text-zinc-500">
                    <Wallet className="size-3.5" aria-hidden="true" />
                    Repasses gerados
                  </p>
                  <p className="mt-1 text-lg font-bold text-zinc-50">
                    {cicloSelecionado.repasses.length}
                  </p>
                  <p className="text-[11px] text-zinc-500">
                    {parceirosDistintos} parceiro
                    {parceirosDistintos === 1 ? "" : "s"}
                  </p>
                </div>
                <div className="rounded-xl border border-zinc-800 bg-background/40 p-3.5">
                  <p className="flex items-center gap-1.5 text-[11px] text-zinc-500">
                    <CircleDollarSign
                      className="size-3.5"
                      aria-hidden="true"
                    />
                    Base de cálculo
                  </p>
                  <p className="mt-1 text-lg font-bold text-zinc-50">
                    {formatCurrency(totalBase)}
                  </p>
                  <p className="text-[11px] text-zinc-500">Soma mensal ativa</p>
                </div>
                <div className="rounded-xl border border-zinc-800 bg-background/40 p-3.5">
                  <p className="flex items-center gap-1.5 text-[11px] text-zinc-500">
                    <Banknote className="size-3.5" aria-hidden="true" />
                    Comissão total
                  </p>
                  <p className="mt-1 text-lg font-bold text-brand">
                    {formatCurrency(totalComissao)}
                  </p>
                  <p className="text-[11px] text-zinc-500">
                    A pagar no ciclo
                  </p>
                </div>
              </div>

              {cicloSelecionado.status === "ABERTO" ? (
                <div className="mt-4 flex flex-col gap-3 border-t border-zinc-800 pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-zinc-500">
                    <LockKeyhole
                      className="mt-0.5 size-3.5 shrink-0 text-brand"
                      aria-hidden="true"
                    />
                    Ao fechar o ciclo, os repasses são congelados e liberados
                    para baixa na aba Repasses Pix.
                  </p>
                  {cicloSelecionado.repasses.length > 0 ? (
                    <form action={fecharCicloAction} className="shrink-0">
                      <input
                        type="hidden"
                        name="id"
                        value={cicloSelecionado.id}
                      />
                      <button
                        type="submit"
                        className="inline-flex items-center gap-2 rounded-xl bg-accent/10 px-4 py-2.5 text-xs font-semibold text-accent transition-colors hover:bg-accent/20"
                      >
                        <CheckCircle2 className="size-4" aria-hidden="true" />
                        Fechar ciclo
                      </button>
                    </form>
                  ) : (
                    <span className="rounded-xl border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-[11px] text-amber-700 dark:text-amber-300">
                      Sem repasses elegíveis neste ciclo
                    </span>
                  )}
                </div>
              ) : (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800 pt-4">
                  <p className="text-[11px] leading-relaxed text-zinc-500">
                    {cicloSelecionado.status === "FECHADO"
                      ? `Ciclo fechado${cicloSelecionado.fechadoEm ? ` em ${formatDate(cicloSelecionado.fechadoEm, { dateStyle: "short", timeStyle: "short" })}` : ""}${cicloSelecionado.fechadoPor ? ` por ${cicloSelecionado.fechadoPor}` : ""}.`
                      : `Ciclo pago${cicloSelecionado.fechadoEm ? ` · fechado em ${formatDate(cicloSelecionado.fechadoEm, { dateStyle: "short" })}` : ""}.`}
                  </p>
                  <Link
                    href={`/bc-core/parceiros/repasses?ciclo=${cicloSelecionado.id}`}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-zinc-800 px-3.5 py-2 text-xs font-semibold text-zinc-300 transition-colors hover:border-brand/40 hover:text-zinc-50"
                  >
                    <Banknote className="size-3.5" aria-hidden="true" />
                    Ver repasses do ciclo
                  </Link>
                </div>
              )}
            </>
          ) : (
            <div className="flex h-full flex-col items-start justify-center gap-2 py-4">
              <span className="grid size-10 place-items-center rounded-xl bg-brand/10 text-brand">
                <Clock className="size-5" aria-hidden="true" />
              </span>
              <h2 className="text-sm font-semibold text-zinc-100">
                {mesParamValido
                  ? `Nenhum ciclo gerado para ${competenciaLabel(mesParamValido.mesReferencia)}`
                  : "Nenhum ciclo de fechamento gerado ainda"}
              </h2>
              <p className="max-w-md text-xs leading-relaxed text-zinc-400">
                Use o formulário ao lado para gerar os repasses da competência
                desejada. O cálculo considera apenas parceiros ATIVOS, vínculos
                habilitados e indicações ATIVAS dentro da vigência.
              </p>
            </div>
          )}
        </div>
      </section>

      {cicloSelecionado ? (
        <section className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-zinc-100">
                Repasses calculados ·{" "}
                {competenciaLabel(cicloSelecionado.mesReferencia)}
              </h2>
              <p className="mt-0.5 text-xs text-zinc-400">
                Valores congelados no fechamento por parceiro e sistema, com
                detalhamento dos degraus aplicados.
              </p>
            </div>
          </div>

          {cicloSelecionado.repasses.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-800 bg-surface p-6 text-sm text-zinc-400">
              Nenhum repasse elegível neste ciclo. Confirme se há indicações
              ATIVAS com vínculo habilitado e vigência válida no período e, se
              necessário, recalcule o ciclo aberto.
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-surface">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[980px] text-left text-sm">
                  <caption className="sr-only">
                    Repasses calculados no ciclo de fechamento
                  </caption>
                  <thead className="border-b border-zinc-800 bg-surface-elevated/60 text-[11px] uppercase tracking-[0.12em] text-zinc-500">
                    <tr>
                      <th scope="col" className="px-5 py-3 font-medium">
                        Parceiro
                      </th>
                      <th scope="col" className="px-5 py-3 font-medium">
                        Sistema
                      </th>
                      <th scope="col" className="px-5 py-3 text-right font-medium">
                        Ativos
                      </th>
                      <th scope="col" className="px-5 py-3 text-right font-medium">
                        Base
                      </th>
                      <th scope="col" className="px-5 py-3 text-right font-medium">
                        % efetivo
                      </th>
                      <th scope="col" className="px-5 py-3 text-right font-medium">
                        Comissão
                      </th>
                      <th scope="col" className="px-5 py-3 font-medium">
                        Degraus
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/70">
                    {cicloSelecionado.repasses.map((repasse) => {
                      const degraus = lerDetalhamento(
                        repasse.detalhamentoJson,
                      ).filter((degrau) => degrau.clientes > 0);

                      return (
                        <tr
                          key={repasse.id}
                          className="align-top transition-colors hover:bg-surface-elevated/30"
                        >
                          <td className="px-5 py-3.5">
                            <p className="font-medium text-zinc-100">
                              {repasse.parceiro.nome}
                            </p>
                            <p className="mt-0.5 font-mono text-[11px] text-zinc-500">
                              {repasse.parceiro.codigoRef}
                            </p>
                          </td>
                          <td className="px-5 py-3.5 text-xs text-zinc-300">
                            {repasse.produto.nome}
                          </td>
                          <td className="px-5 py-3.5 text-right text-xs text-zinc-300">
                            {repasse.indicacoesAtivas}
                          </td>
                          <td className="px-5 py-3.5 text-right text-xs text-zinc-300">
                            {formatCurrency(
                              decimalParaNumero(repasse.baseCalculo),
                            )}
                          </td>
                          <td className="px-5 py-3.5 text-right text-xs text-zinc-300">
                            {formatarPercentual(
                              decimalParaNumero(repasse.percentualEfetivo),
                            )}
                          </td>
                          <td className="px-5 py-3.5 text-right text-xs font-semibold text-zinc-50">
                            {formatCurrency(
                              decimalParaNumero(repasse.valorComissao),
                            )}
                          </td>
                          <td className="px-5 py-3.5">
                            {degraus.length === 0 ? (
                              <span className="text-xs text-zinc-500">—</span>
                            ) : (
                              <ul className="space-y-1 text-[11px] text-zinc-400">
                                {degraus.map((degrau) => (
                                  <li key={`${degrau.min}-${degrau.max ?? "inf"}`}>
                                    {rotuloFaixaDegrau({
                                      min: degrau.min,
                                      max: degrau.max,
                                      percentual: degrau.percentual,
                                    })}
                                    : {degrau.clientes} ×{" "}
                                    {formatarPercentual(degrau.percentual)} ={" "}
                                    <span className="font-medium text-zinc-200">
                                      {formatCurrency(degrau.comissaoMensal)}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      ) : null}

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-zinc-100">
          Histórico de ciclos
        </h2>
        {ciclos.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-800 bg-surface p-6 text-sm text-zinc-400">
            Nenhum ciclo gerado. Os ciclos criados aparecem aqui para consulta e
            acompanhamento do fechamento.
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-surface">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-left text-sm">
                <caption className="sr-only">
                  Histórico de ciclos de fechamento
                </caption>
                <thead className="border-b border-zinc-800 bg-surface-elevated/60 text-[11px] uppercase tracking-[0.12em] text-zinc-500">
                  <tr>
                    <th scope="col" className="px-5 py-3 font-medium">
                      Competência
                    </th>
                    <th scope="col" className="px-5 py-3 font-medium">
                      Apuração
                    </th>
                    <th scope="col" className="px-5 py-3 font-medium">
                      Pagamento previsto
                    </th>
                    <th scope="col" className="px-5 py-3 text-right font-medium">
                      Repasses
                    </th>
                    <th scope="col" className="px-5 py-3 text-right font-medium">
                      Comissão
                    </th>
                    <th scope="col" className="px-5 py-3 font-medium">
                      Status
                    </th>
                    <th scope="col" className="px-5 py-3 text-right font-medium">
                      Detalhes
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70">
                  {ciclos.map((ciclo) => {
                    const selecionado =
                      ciclo.id === cicloSelecionado?.id;
                    const totalCiclo = ciclo.repasses.reduce(
                      (total, repasse) =>
                        total + decimalParaNumero(repasse.valorComissao),
                      0,
                    );

                    return (
                      <tr
                        key={ciclo.id}
                        className={
                          selecionado
                            ? "bg-brand/5"
                            : "transition-colors hover:bg-surface-elevated/30"
                        }
                      >
                        <td className="px-5 py-3.5 font-medium text-zinc-100">
                          {competenciaLabel(ciclo.mesReferencia)}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-zinc-400">
                          {formatDate(ciclo.inicioEm)} a{" "}
                          {formatDate(ciclo.fimEm)}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-zinc-400">
                          {formatDate(ciclo.pagamentoEm)}
                        </td>
                        <td className="px-5 py-3.5 text-right text-xs text-zinc-300">
                          {ciclo.repasses.length}
                        </td>
                        <td className="px-5 py-3.5 text-right text-xs font-semibold text-zinc-100">
                          {formatCurrency(totalCiclo)}
                        </td>
                        <td className="px-5 py-3.5">
                          <StatusBadge
                            label={CICLO_STATUS_META[ciclo.status].label}
                            tone={CICLO_STATUS_META[ciclo.status].tone}
                          />
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <Link
                            href={`/bc-core/parceiros/fechamento?mes=${encodeURIComponent(ciclo.mesReferencia)}`}
                            className="text-xs font-medium text-brand transition-colors hover:text-brand/80"
                          >
                            {selecionado ? "Selecionado" : "Abrir ciclo"}
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
