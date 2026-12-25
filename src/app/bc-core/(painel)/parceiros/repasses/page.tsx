import type { Metadata } from "next";
import Link from "next/link";
import {
  Banknote,
  CalendarClock,
  CheckCircle2,
  Clock,
  KeyRound,
  LockKeyhole,
  Wallet,
} from "lucide-react";

import { AdminDataError } from "@/components/admin/data-error";
import { AdminFlash } from "@/components/admin/admin-flash";
import { adminFieldClass } from "@/components/admin/form";
import { EmptyState } from "@/components/admin/empty-state";
import { PageHeader } from "@/components/admin/page-header";
import { Pagination } from "@/components/admin/pagination";
import { StatusBadge } from "@/components/status-badge";
import {
  ADMIN_PAGE_SIZE,
  readPageParam,
  readStringParam,
  totalPagesFor,
} from "@/lib/admin/helpers";
import { requireAdmin } from "@/lib/auth/session";
import { decimalParaNumero } from "@/lib/parceiros/numero";
import {
  CICLO_STATUS_META,
  competenciaLabel,
  PARCEIRO_STATUS_META,
} from "@/lib/parceiros/status";
import { requirePrismaClient } from "@/lib/prisma";
import { logServerError } from "@/lib/security/log";
import { formatCurrency, formatDate } from "@/lib/utils";
import { pagarRepasseAction } from "./actions";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Repasses Pix",
  description:
    "Conferência e baixa dos repasses de comissão por ciclo e parceiro do Programa de Parceiros BCTech.",
  robots: { index: false, follow: false },
};

type RepassesPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const STATUS_REPASSE = ["ABERTO", "FECHADO", "PAGO"] as const;

function formatarPercentual(value: number): string {
  return `${value.toLocaleString("pt-BR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}%`;
}

async function carregarRepasses(params: {
  cicloId?: string;
  status?: (typeof STATUS_REPASSE)[number];
  page: number;
}) {
  const prisma = requirePrismaClient();
  const where = {
    ...(params.cicloId ? { cicloId: params.cicloId } : {}),
    ...(params.status ? { status: params.status } : {}),
  };

  const [agregadoTotal, agregadoPagos, ciclos] = await Promise.all([
    prisma.repasseComissao.aggregate({
      where,
      _count: { _all: true },
      _sum: { valorComissao: true },
    }),
    prisma.repasseComissao.aggregate({
      where: { ...where, status: "PAGO" },
      _count: { _all: true },
      _sum: { valorComissao: true },
    }),
    prisma.fechamentoCiclo.findMany({
      orderBy: { mesReferencia: "desc" },
      take: 24,
      select: {
        id: true,
        mesReferencia: true,
        status: true,
      },
    }),
  ]);

  const total = agregadoTotal._count._all;
  const totalPages = totalPagesFor(total, ADMIN_PAGE_SIZE);
  const safePage = Math.min(Math.max(1, params.page), totalPages);

  const repasses = await prisma.repasseComissao.findMany({
    where,
    skip: (safePage - 1) * ADMIN_PAGE_SIZE,
    take: ADMIN_PAGE_SIZE,
    orderBy: [{ ciclo: { mesReferencia: "desc" } }, { valorComissao: "desc" }],
    select: {
      id: true,
      indicacoesAtivas: true,
      baseCalculo: true,
      percentualEfetivo: true,
      valorComissao: true,
      status: true,
      pagoEm: true,
      comprovanteRef: true,
      ciclo: {
        select: {
          id: true,
          mesReferencia: true,
          status: true,
          pagamentoEm: true,
        },
      },
      parceiro: {
        select: {
          id: true,
          nome: true,
          codigoRef: true,
          chavePix: true,
          status: true,
        },
      },
      produto: { select: { nome: true } },
    },
  });

  return {
    repasses,
    ciclos,
    total,
    totalPages,
    page: safePage,
    valorTotal: decimalParaNumero(agregadoTotal._sum.valorComissao),
    valorPago: decimalParaNumero(agregadoPagos._sum.valorComissao),
    quantidadePaga: agregadoPagos._count._all,
  };
}

export default async function AdminRepassesPage({
  searchParams,
}: RepassesPageProps) {
  await requireAdmin();
  const params = await searchParams;
  const ok = readStringParam(params.ok);
  const erro = readStringParam(params.erro);
  const cicloFiltro = readStringParam(params.ciclo) ?? "";
  const statusBruto = readStringParam(params.status);
  const statusFiltro = STATUS_REPASSE.find((valor) => valor === statusBruto);
  const page = readPageParam(params.page);

  let data: Awaited<ReturnType<typeof carregarRepasses>>;
  let erroCarga = false;

  try {
    data = await carregarRepasses({
      cicloId: cicloFiltro || undefined,
      status: statusFiltro,
      page,
    });
  } catch (error) {
    erroCarga = true;
    logServerError("[admin] Falha ao listar repasses:", error);
    data = {
      repasses: [],
      ciclos: [],
      total: 0,
      totalPages: 1,
      page: 1,
      valorTotal: 0,
      valorPago: 0,
      quantidadePaga: 0,
    };
  }

  if (erroCarga) {
    return <AdminDataError />;
  }

  const temFiltro = Boolean(cicloFiltro || statusFiltro);
  const valorAPagar = Math.max(0, data.valorTotal - data.valorPago);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Programa de parceiros"
        title="Repasses Pix"
        description="Confira os repasses consolidados por ciclo, parceiro e sistema. A baixa como pago exige o ciclo fechado, parceiro ativo e registra comprovante, data/hora e auditoria. O Pix é feito exclusivamente para a chave do titular do cadastro."
        actions={
          <Link
            href="/bc-core/parceiros/fechamento"
            className="inline-flex items-center gap-2 rounded-xl border border-zinc-800 px-4 py-2.5 text-sm font-medium text-zinc-300 transition-colors hover:border-brand/40 hover:text-zinc-100"
          >
            <CalendarClock className="size-4" aria-hidden="true" />
            Fechamento 25–24
          </Link>
        }
      />

      <AdminFlash ok={ok} erro={erro} />

      <section
        aria-label="Totais de repasses"
        className="grid gap-4 sm:grid-cols-3"
      >
        <article className="rounded-2xl border border-zinc-800 bg-surface p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-zinc-400">
              Total no filtro
            </p>
            <span className="grid size-8 place-items-center rounded-lg bg-brand/10 text-brand">
              <Wallet className="size-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold tracking-tight text-zinc-50">
            {formatCurrency(data.valorTotal)}
          </p>
          <p className="mt-1 text-[11px] text-zinc-500">
            {data.total} repasse{data.total === 1 ? "" : "s"} encontrado
            {data.total === 1 ? "" : "s"}
          </p>
        </article>

        <article className="rounded-2xl border border-zinc-800 bg-surface p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-zinc-400">Já pagos</p>
            <span className="grid size-8 place-items-center rounded-lg bg-accent/10 text-accent">
              <CheckCircle2 className="size-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold tracking-tight text-zinc-50">
            {formatCurrency(data.valorPago)}
          </p>
          <p className="mt-1 text-[11px] text-zinc-500">
            {data.quantidadePaga} repasse
            {data.quantidadePaga === 1 ? "" : "s"} com baixa
          </p>
        </article>

        <article className="rounded-2xl border border-zinc-800 bg-surface p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-zinc-400">
              Pendente de pagamento
            </p>
            <span className="grid size-8 place-items-center rounded-lg bg-amber-500/10 text-amber-700 dark:text-amber-300">
              <Clock className="size-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold tracking-tight text-zinc-50">
            {formatCurrency(valorAPagar)}
          </p>
          <p className="mt-1 text-[11px] text-zinc-500">
            Aguardando baixa via Pix
          </p>
        </article>
      </section>

      <form
        method="get"
        className="flex flex-wrap items-end gap-3 rounded-2xl border border-zinc-800 bg-surface p-4"
      >
        <div className="w-full space-y-1.5 sm:w-60">
          <label
            htmlFor="filtro-repasse-ciclo"
            className="text-xs font-medium text-zinc-400"
          >
            Ciclo
          </label>
          <select
            id="filtro-repasse-ciclo"
            name="ciclo"
            defaultValue={cicloFiltro}
            className={adminFieldClass}
          >
            <option value="">Todos os ciclos</option>
            {data.ciclos.map((ciclo) => (
              <option key={ciclo.id} value={ciclo.id}>
                {competenciaLabel(ciclo.mesReferencia)} ·{" "}
                {CICLO_STATUS_META[ciclo.status].label}
              </option>
            ))}
          </select>
        </div>

        <div className="w-full space-y-1.5 sm:w-48">
          <label
            htmlFor="filtro-repasse-status"
            className="text-xs font-medium text-zinc-400"
          >
            Status
          </label>
          <select
            id="filtro-repasse-status"
            name="status"
            defaultValue={statusFiltro ?? ""}
            className={adminFieldClass}
          >
            <option value="">Todos os status</option>
            {STATUS_REPASSE.map((valor) => (
              <option key={valor} value={valor}>
                {CICLO_STATUS_META[valor].label}
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand/90"
        >
          Filtrar
        </button>

        {temFiltro ? (
          <Link
            href="/bc-core/parceiros/repasses"
            className="inline-flex items-center rounded-xl border border-zinc-800 px-3 py-2.5 text-xs text-zinc-400 transition-colors hover:border-zinc-700 hover:text-zinc-100"
          >
            Limpar filtros
          </Link>
        ) : null}
      </form>

      {data.repasses.length === 0 ? (
        <EmptyState
          icon={Banknote}
          title={
            temFiltro
              ? "Nenhum repasse para estes filtros"
              : "Nenhum repasse gerado ainda"
          }
          description={
            temFiltro
              ? "Ajuste o ciclo ou o status para visualizar outros repasses do programa."
              : "Os repasses são criados ao gerar um ciclo na aba Fechamento 25–24, a partir das indicações ATIVAS de parceiros ativos com vínculo habilitado."
          }
          action={
            temFiltro ? (
              <Link
                href="/bc-core/parceiros/repasses"
                className="inline-flex items-center gap-2 rounded-xl border border-zinc-800 px-4 py-2.5 text-sm font-medium text-zinc-300 transition-colors hover:border-brand/40 hover:text-zinc-100"
              >
                Ver todos os repasses
              </Link>
            ) : (
              <Link
                href="/bc-core/parceiros/fechamento"
                className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand/90"
              >
                <CalendarClock className="size-4" aria-hidden="true" />
                Ir para o fechamento
              </Link>
            )
          }
        />
      ) : (
        <div className="space-y-4">
          {data.repasses.map((repasse) => {
            const statusMeta = CICLO_STATUS_META[repasse.status];
            const parceiroMeta =
              PARCEIRO_STATUS_META[repasse.parceiro.status];
            const pago = repasse.status === "PAGO";
            const cicloAberto = repasse.ciclo.status === "ABERTO";
            const parceiroInativo = repasse.parceiro.status !== "ATIVO";
            const bloqueadoParaBaixa = !pago && (cicloAberto || parceiroInativo);

            return (
              <article
                key={repasse.id}
                className="rounded-2xl border border-zinc-800 bg-surface p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold text-zinc-50">
                        {repasse.parceiro.nome}
                      </h2>
                      <StatusBadge
                        label={statusMeta.label}
                        tone={statusMeta.tone}
                      />
                      {repasse.parceiro.status !== "ATIVO" ? (
                        <StatusBadge
                          label={`Parceiro ${parceiroMeta.label.toLowerCase()}`}
                          tone={parceiroMeta.tone}
                        />
                      ) : null}
                    </div>
                    <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-400">
                      <span>{repasse.produto.nome}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        Competência{" "}
                        {competenciaLabel(repasse.ciclo.mesReferencia)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-[11px] text-zinc-500">
                        {repasse.parceiro.codigoRef}
                      </span>
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-[11px] uppercase tracking-wide text-zinc-500">
                      Comissão a pagar
                    </p>
                    <p className="text-xl font-bold text-zinc-50">
                      {formatCurrency(
                        decimalParaNumero(repasse.valorComissao),
                      )}
                    </p>
                  </div>
                </div>

                <dl className="mt-4 grid gap-3 rounded-xl border border-zinc-800 bg-background/40 p-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <dt className="text-zinc-500">Clientes ativos</dt>
                    <dd className="mt-0.5 font-medium text-zinc-200">
                      {repasse.indicacoesAtivas}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-zinc-500">Base de cálculo</dt>
                    <dd className="mt-0.5 font-medium text-zinc-200">
                      {formatCurrency(decimalParaNumero(repasse.baseCalculo))}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-zinc-500">Percentual efetivo</dt>
                    <dd className="mt-0.5 font-medium text-zinc-200">
                      {formatarPercentual(
                        decimalParaNumero(repasse.percentualEfetivo),
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="flex items-center gap-1 text-zinc-500">
                      <KeyRound className="size-3" aria-hidden="true" />
                      Chave Pix do titular
                    </dt>
                    <dd className="mt-0.5 break-all font-medium text-zinc-200">
                      {repasse.parceiro.chavePix}
                    </dd>
                  </div>
                </dl>

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-zinc-500">
                  <span className="inline-flex items-center gap-1">
                    <CalendarClock className="size-3.5" aria-hidden="true" />
                    Pagamento previsto em{" "}
                    {formatDate(repasse.ciclo.pagamentoEm)}
                  </span>
                  {pago && repasse.pagoEm ? (
                    <span className="inline-flex items-center gap-1 text-accent">
                      <CheckCircle2 className="size-3.5" aria-hidden="true" />
                      Pago em{" "}
                      {formatDate(repasse.pagoEm, {
                        dateStyle: "short",
                        timeStyle: "short",
                      })}
                    </span>
                  ) : null}
                  {repasse.comprovanteRef ? (
                    <span>
                      Comprovante:{" "}
                      <span className="font-medium text-zinc-300">
                        {repasse.comprovanteRef}
                      </span>
                    </span>
                  ) : null}
                </div>

                {pago ? null : (
                  <form
                    action={pagarRepasseAction}
                    className="mt-4 space-y-2.5 border-t border-zinc-800 pt-4"
                  >
                    <input type="hidden" name="id" value={repasse.id} />
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                      <div className="flex-1 space-y-1.5">
                        <label
                          htmlFor={`comprovante-${repasse.id}`}
                          className="text-[11px] font-medium text-zinc-400"
                        >
                          Referência do comprovante Pix (opcional)
                        </label>
                        <input
                          id={`comprovante-${repasse.id}`}
                          name="comprovanteRef"
                          type="text"
                          maxLength={200}
                          placeholder="ID da transação, E2E, comprovante etc."
                          disabled={bloqueadoParaBaixa}
                          className={`${adminFieldClass} py-2 text-xs`}
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={bloqueadoParaBaixa}
                        className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-accent/10 px-4 py-2.5 text-xs font-semibold text-accent transition-colors hover:bg-accent/20 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <CheckCircle2 className="size-3.5" aria-hidden="true" />
                        Marcar como pago
                      </button>
                    </div>
                    {bloqueadoParaBaixa ? (
                      <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-amber-700 dark:text-amber-300">
                        <LockKeyhole
                          className="mt-0.5 size-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        {cicloAberto
                          ? "O ciclo ainda está aberto. Feche o ciclo na aba Fechamento 25–24 para liberar a baixa."
                          : "O parceiro não está ATIVO. Regularize o status na aba Parceiros para liberar o pagamento."}
                      </p>
                    ) : (
                      <p className="text-[11px] leading-relaxed text-zinc-500">
                        Confirme a transferência Pix para a chave do titular
                        antes de dar baixa. A ação registra data/hora, seu
                        e-mail e a referência do comprovante na auditoria.
                      </p>
                    )}
                  </form>
                )}
              </article>
            );
          })}
        </div>
      )}

      {data.total > 0 ? (
        <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-surface">
          <Pagination
            basePath="/bc-core/parceiros/repasses"
            page={data.page}
            totalPages={data.totalPages}
            total={data.total}
            pageSize={ADMIN_PAGE_SIZE}
            params={params}
          />
        </div>
      ) : null}
    </div>
  );
}
