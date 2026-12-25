import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgePercent,
  Banknote,
  Boxes,
  CalendarClock,
  CheckCircle2,
  Clock,
  Handshake,
  ListChecks,
  ShieldCheck,
  UsersRound,
  Wallet,
} from "lucide-react";

import { AdminDataError } from "@/components/admin/data-error";
import { EmptyState } from "@/components/admin/empty-state";
import { PageHeader } from "@/components/admin/page-header";
import { StatusBadge } from "@/components/status-badge";
import { requireAdmin } from "@/lib/auth/session";
import {
  calcularPrevisaoRepasses,
  totalDosRepasses,
} from "@/lib/parceiros/fechamento";
import { decimalParaNumero } from "@/lib/parceiros/numero";
import { cicloAtual } from "@/lib/parceiros/periodo";
import {
  CICLO_STATUS_META,
  competenciaLabel,
  INDICACAO_STATUS_META,
} from "@/lib/parceiros/status";
import { requirePrismaClient } from "@/lib/prisma";
import { logServerError } from "@/lib/security/log";
import { formatCurrency, formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Programa de Parceiros · Visão geral",
  description:
    "KPIs e operação do Programa de Parceiros BCTech: parceiros ativos, clientes pagos, previsão de repasses, fechamento 25–24 e auditoria.",
  robots: { index: false, follow: false },
};

const atalhos = [
  {
    href: "/bc-core/parceiros/sistemas",
    title: "Sistemas afiliáveis",
    description:
      "Cadastre sistemas, faixas de comissão, ticket base, vigência e regra de unidade sem alterar código.",
    icon: Boxes,
  },
  {
    href: "/bc-core/parceiros/parceiros",
    title: "Parceiros",
    description:
      "Aprove cadastros pendentes, bloqueie ou reative contas e vincule os sistemas de cada parceiro.",
    icon: UsersRound,
  },
  {
    href: "/bc-core/parceiros/indicacoes",
    title: "Indicações e vendas",
    description:
      "Acompanhe o funil por sistema e status, registre vendas e decida revisões excepcionais auditadas.",
    icon: ListChecks,
  },
  {
    href: "/bc-core/parceiros/fechamento",
    title: "Fechamento 25–24",
    description:
      "Gere o ciclo escalonado por degraus e feche a competência para liberar os repasses Pix.",
    icon: CalendarClock,
  },
  {
    href: "/bc-core/parceiros/repasses",
    title: "Repasses Pix",
    description:
      "Confira os valores por parceiro e sistema e dê baixa com referência do comprovante.",
    icon: Banknote,
  },
] as const;

async function carregarDashboard() {
  const prisma = requirePrismaClient();
  const agora = new Date();
  const ciclo = cicloAtual(agora);

  const [
    parceirosAtivos,
    parceirosPendentes,
    parceirosBloqueados,
    totalParceiros,
    indicacoesAtivas,
    indicacoesFunil,
    previsao,
    cicloRegistro,
    ultimasIndicacoes,
    auditorias,
    totalSistemasAtivos,
  ] = await Promise.all([
    prisma.parceiro.count({ where: { status: "ATIVO" } }),
    prisma.parceiro.count({ where: { status: "PENDENTE" } }),
    prisma.parceiro.count({ where: { status: "BLOQUEADO" } }),
    prisma.parceiro.count(),
    prisma.indicacaoVenda.count({ where: { status: "ATIVO" } }),
    prisma.indicacaoVenda.count({
      where: { status: { in: ["CLIQUE", "LEAD", "TRIAL"] } },
    }),
    calcularPrevisaoRepasses(agora),
    prisma.fechamentoCiclo.findUnique({
      where: { mesReferencia: ciclo.mesReferencia },
      select: {
        id: true,
        status: true,
        fechadoEm: true,
      },
    }),
    prisma.indicacaoVenda.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        clienteNome: true,
        status: true,
        valorMensal: true,
        createdAt: true,
        parceiro: { select: { nome: true, codigoRef: true } },
        produto: { select: { nome: true } },
      },
    }),
    prisma.auditoriaParceiro.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      select: {
        id: true,
        entidade: true,
        acao: true,
        ator: true,
        createdAt: true,
        parceiro: { select: { nome: true } },
      },
    }),
    prisma.produtoAfiliavel.count({ where: { ativo: true } }),
  ]);

  const totalPrevisao = totalDosRepasses(previsao);
  const parceirosComRepasse = new Set(
    previsao.map((item) => item.parceiroId),
  ).size;

  return {
    agora,
    ciclo,
    parceirosAtivos,
    parceirosPendentes,
    parceirosBloqueados,
    totalParceiros,
    indicacoesAtivas,
    indicacoesFunil,
    previsao,
    totalPrevisao,
    parceirosComRepasse,
    cicloRegistro,
    ultimasIndicacoes,
    auditorias,
    totalSistemasAtivos,
  };
}

function RotuloAcaoAuditoria({ acao }: { acao: string }) {
  const rotulos: Record<string, string> = {
    STATUS_ALTERADO: "Status de parceiro alterado",
    VINCULOS_ATUALIZADOS: "Vínculos de sistemas atualizados",
    INDICACAO_CRIADA: "Indicação registrada",
    INDICACAO_STATUS_ALTERADO: "Status de indicação alterado",
    REVISAO_EXCEPCIONAL_APROVADA: "Revisão excepcional aprovada",
    FECHAMENTO_GERADO: "Ciclo de fechamento gerado",
    CICLO_FECHADO: "Ciclo de fechamento fechado",
    REPASSE_PAGO: "Repasse marcado como pago",
  };

  return <>{rotulos[acao] ?? acao}</>;
}

export default async function AdminParceirosDashboardPage() {
  await requireAdmin();

  let data: Awaited<ReturnType<typeof carregarDashboard>>;
  let erroCarga = false;

  try {
    data = await carregarDashboard();
  } catch (error) {
    erroCarga = true;
    logServerError("[admin] Falha ao carregar dashboard de parceiros:", error);
    data = {
      agora: new Date(),
      ciclo: cicloAtual(),
      parceirosAtivos: 0,
      parceirosPendentes: 0,
      parceirosBloqueados: 0,
      totalParceiros: 0,
      indicacoesAtivas: 0,
      indicacoesFunil: 0,
      previsao: [],
      totalPrevisao: 0,
      parceirosComRepasse: 0,
      cicloRegistro: null,
      ultimasIndicacoes: [],
      auditorias: [],
      totalSistemasAtivos: 0,
    };
  }

  if (erroCarga) {
    return <AdminDataError />;
  }

  const statusCiclo = CICLO_STATUS_META[data.cicloRegistro?.status ?? "ABERTO"];
  const competenciaAtual = competenciaLabel(data.ciclo.mesReferencia);

  const kpis = [
    {
      label: "Parceiros ativos",
      value: String(data.parceirosAtivos),
      helper: `${data.parceirosPendentes} pendente${data.parceirosPendentes === 1 ? "" : "s"} · ${data.parceirosBloqueados} bloqueado${data.parceirosBloqueados === 1 ? "" : "s"}`,
      icon: Handshake,
      href: "/bc-core/parceiros/parceiros",
    },
    {
      label: "Clientes pagos ativos",
      value: String(data.indicacoesAtivas),
      helper: `${data.indicacoesFunil} em funil (clique, lead ou teste)`,
      icon: UsersRound,
      href: "/bc-core/parceiros/indicacoes?status=ATIVO",
    },
    {
      label: "Previsão de repasse",
      value: formatCurrency(data.totalPrevisao),
      helper: `Mensal · pagamento previsto em ${formatDate(data.ciclo.pagamentoEm)}`,
      icon: Wallet,
      href: "/bc-core/parceiros/repasses",
    },
    {
      label: `Ciclo ${competenciaAtual}`,
      value: statusCiclo.label,
      helper: `${formatDate(data.ciclo.inicioEm)} a ${formatDate(data.ciclo.fimEm)}`,
      icon: CalendarClock,
      href: "/bc-core/parceiros/fechamento",
    },
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Programa de parceiros"
        title="Visão geral do programa"
        description="Acompanhe parceiros, clientes pagos e a previsão de repasses. O ciclo de apuração vai do dia 25 ao dia 24, com pagamento via Pix no dia 10 do mês seguinte."
        actions={
          <>
            <Link
              href="/bc-core/parceiros/parceiros?status=PENDENTE"
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-800 px-4 py-2.5 text-sm font-medium text-zinc-300 transition-colors hover:border-brand/40 hover:text-zinc-100"
            >
              <Clock className="size-4" aria-hidden="true" />
              Pendentes ({data.parceirosPendentes})
            </Link>
            <Link
              href="/bc-core/parceiros/fechamento"
              className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand/90"
            >
              <CalendarClock className="size-4" aria-hidden="true" />
              Abrir fechamento
            </Link>
          </>
        }
      />

      <section
        aria-label="Indicadores do programa"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {kpis.map((item) => {
          const Icon = item.icon;

          return (
            <Link
              key={item.label}
              href={item.href}
              className="group rounded-2xl border border-zinc-800 bg-surface p-5 transition-colors hover:border-brand/40"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-zinc-400">
                  {item.label}
                </p>
                <span className="grid size-8 place-items-center rounded-lg bg-brand/10 text-brand">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-zinc-50">
                {item.value}
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-zinc-500">
                {item.helper}
              </p>
            </Link>
          );
        })}
      </section>

      {data.parceirosPendentes > 0 ? (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-300">
              <Clock className="size-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold text-zinc-100">
                {data.parceirosPendentes} cadastro
                {data.parceirosPendentes === 1 ? "" : "s"} de parceiro aguardando
                análise
              </p>
              <p className="mt-0.5 text-xs text-zinc-400">
                Revise os dados, aprove ou bloqueie e vincule os sistemas
                solicitados para liberar o portal e os links com ?ref=.
              </p>
            </div>
          </div>
          <Link
            href="/bc-core/parceiros/parceiros?status=PENDENTE"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs font-semibold text-amber-800 transition-colors hover:bg-amber-500/20 dark:border-amber-400/30 dark:text-amber-200"
          >
            Analisar cadastros
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      ) : null}

      <section className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-2xl border border-zinc-800 bg-surface p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
                <BadgePercent className="size-4 text-brand" aria-hidden="true" />
                Previsão de repasses por parceiro
              </h2>
              <p className="mt-1 text-xs text-zinc-400">
                Cálculo escalonado por degraus sobre indicações ATIVAS dentro da
                vigência. {data.parceirosComRepasse} parceiro
                {data.parceirosComRepasse === 1 ? "" : "s"} com comissão
                estimada · total {formatCurrency(data.totalPrevisao)}/mês.
              </p>
            </div>
            <Link
              href="/bc-core/parceiros/repasses"
              className="text-xs font-medium text-brand transition-colors hover:text-brand/80"
            >
              Ver repasses
            </Link>
          </div>

          {data.previsao.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-zinc-800 bg-background/40 p-5 text-xs text-zinc-500">
              Nenhuma indicação ATIVA elegível no momento. Registre vendas em
              &quot;Indicações e vendas&quot; ou gere o fechamento do ciclo para
              consolidar valores.
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-sm">
                <caption className="sr-only">
                  Previsão de comissão mensal por parceiro e sistema
                </caption>
                <thead className="border-b border-zinc-800 text-[11px] uppercase tracking-[0.12em] text-zinc-500">
                  <tr>
                    <th scope="col" className="py-2 pr-4 font-medium">
                      Parceiro
                    </th>
                    <th scope="col" className="py-2 pr-4 font-medium">
                      Sistema
                    </th>
                    <th scope="col" className="py-2 pr-4 text-right font-medium">
                      Clientes
                    </th>
                    <th scope="col" className="py-2 pr-4 text-right font-medium">
                      Base
                    </th>
                    <th scope="col" className="py-2 text-right font-medium">
                      Comissão/mês
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70">
                  {data.previsao.slice(0, 6).map((item) => (
                    <tr key={`${item.parceiroId}:${item.produtoId}`}>
                      <td className="py-3 pr-4 text-xs text-zinc-300">
                        {item.parceiroNome}
                        <span className="ml-1 font-mono text-[10px] text-zinc-500">
                          {item.parceiroCodigoRef}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-xs text-zinc-300">
                        {item.produtoNome}
                      </td>
                      <td className="py-3 pr-4 text-right text-xs text-zinc-300">
                        {item.indicacoesAtivas}
                      </td>
                      <td className="py-3 pr-4 text-right text-xs text-zinc-300">
                        {formatCurrency(item.baseCalculo)}
                      </td>
                      <td className="py-3 text-right text-xs font-semibold text-zinc-100">
                        {formatCurrency(item.valorComissao)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-surface p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
            <ShieldCheck className="size-4 text-brand" aria-hidden="true" />
            Ciclo em andamento
          </h2>
          <div className="mt-4 rounded-xl border border-zinc-800 bg-background/40 p-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-semibold text-zinc-100">
                Competência {competenciaAtual}
              </span>
              <StatusBadge label={statusCiclo.label} tone={statusCiclo.tone} />
            </div>
            <dl className="mt-4 grid gap-2.5 text-xs">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-zinc-500">Início da apuração</dt>
                <dd className="font-medium text-zinc-200">
                  {formatDate(data.ciclo.inicioEm)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-zinc-500">Fim da apuração</dt>
                <dd className="font-medium text-zinc-200">
                  {formatDate(data.ciclo.fimEm)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-zinc-500">Pagamento previsto</dt>
                <dd className="font-medium text-zinc-200">
                  {formatDate(data.ciclo.pagamentoEm)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-zinc-500">Sistemas ativos no programa</dt>
                <dd className="font-medium text-zinc-200">
                  {data.totalSistemasAtivos}
                </dd>
              </div>
            </dl>
            {data.cicloRegistro?.fechadoEm ? (
              <p className="mt-3 flex items-center gap-1.5 border-t border-zinc-800 pt-3 text-[11px] text-zinc-500">
                <CheckCircle2 className="size-3.5 text-accent" aria-hidden="true" />
                Fechado em{" "}
                {formatDate(data.cicloRegistro.fechadoEm, {
                  dateStyle: "short",
                  timeStyle: "short",
                })}
              </p>
            ) : (
              <p className="mt-3 border-t border-zinc-800 pt-3 text-[11px] leading-relaxed text-zinc-500">
                O ciclo ainda não foi fechado. Gere os repasses na aba
                &quot;Fechamento 25–24&quot; ao final da apuração.
              </p>
            )}
          </div>
          <Link
            href="/bc-core/parceiros/fechamento"
            className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-brand transition-colors hover:text-brand/80"
          >
            Gerenciar fechamento
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section aria-label="Atalhos do programa" className="space-y-3">
        <h2 className="text-sm font-semibold text-zinc-100">
          Operação do programa
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {atalhos.map((atalho) => {
            const Icon = atalho.icon;

            return (
              <Link
                key={atalho.href}
                href={atalho.href}
                className="group flex items-start gap-3 rounded-2xl border border-zinc-800 bg-surface p-5 transition-colors hover:border-brand/40"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="flex items-center gap-1.5 text-sm font-semibold text-zinc-100 group-hover:text-brand">
                    {atalho.title}
                    <ArrowRight
                      className="size-3.5 opacity-0 transition-opacity group-hover:opacity-100"
                      aria-hidden="true"
                    />
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                    {atalho.description}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-zinc-800 bg-surface p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
              <ListChecks className="size-4 text-brand" aria-hidden="true" />
              Últimas indicações
            </h2>
            <Link
              href="/bc-core/parceiros/indicacoes"
              className="text-xs font-medium text-brand transition-colors hover:text-brand/80"
            >
              Ver todas
            </Link>
          </div>

          {data.ultimasIndicacoes.length === 0 ? (
            <EmptyState
              icon={ListChecks}
              title="Nenhuma indicação registrada"
              description="As indicações e vendas criadas pela equipe ou vinculadas a parceiros aparecem aqui."
            />
          ) : (
            <ul className="mt-4 divide-y divide-zinc-800/70">
              {data.ultimasIndicacoes.map((indicacao) => {
                const meta = INDICACAO_STATUS_META[indicacao.status];

                return (
                  <li
                    key={indicacao.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-zinc-100">
                        {indicacao.clienteNome}
                      </p>
                      <p className="mt-0.5 text-[11px] text-zinc-500">
                        {indicacao.produto.nome} ·{" "}
                        {indicacao.parceiro.nome} (
                        <span className="font-mono">
                          {indicacao.parceiro.codigoRef}
                        </span>
                        )
                      </p>
                    </div>
                    <div className="text-right">
                      <StatusBadge label={meta.label} tone={meta.tone} />
                      <p className="mt-1 text-[11px] text-zinc-500">
                        {formatCurrency(
                          decimalParaNumero(indicacao.valorMensal),
                        )}
                        /mês
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-surface p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
            <ShieldCheck className="size-4 text-brand" aria-hidden="true" />
            Auditoria recente
          </h2>
          <p className="mt-1 text-xs text-zinc-400">
            Registro das ações sensíveis executadas pela equipe no programa.
          </p>

          {data.auditorias.length === 0 ? (
            <p className="mt-4 rounded-xl border border-dashed border-zinc-800 bg-background/40 p-4 text-xs text-zinc-500">
              Nenhuma ação auditada ainda. Aprovações, bloqueios, revisões
              excepcionais, fechamentos e baixas de repasse são registrados
              aqui.
            </p>
          ) : (
            <ul className="mt-3 space-y-2.5">
              {data.auditorias.map((auditoria) => (
                <li
                  key={auditoria.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-zinc-800 bg-background/40 px-3 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-zinc-200">
                      <RotuloAcaoAuditoria acao={auditoria.acao} />
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-zinc-500">
                      {auditoria.parceiro?.nome
                        ? `${auditoria.parceiro.nome} · `
                        : ""}
                      {auditoria.entidade} · {auditoria.ator}
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] text-zinc-500">
                    {formatDate(auditoria.createdAt, {
                      dateStyle: "short",
                      timeStyle: "short",
                    })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
