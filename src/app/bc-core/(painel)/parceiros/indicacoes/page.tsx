import type { Metadata } from "next";
import Link from "next/link";
import {
  BadgeCheck,
  CalendarDays,
  ChevronDown,
  ListChecks,
  Plus,
  ShieldAlert,
  UserRound,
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
import { formatCurrency, formatDate } from "@/lib/utils";
import { decimalParaNumero } from "@/lib/parceiros/numero";
import {
  INDICACAO_ORIGEM_LABELS,
  INDICACAO_STATUS_META,
  INDICACAO_STATUS_VALUES,
} from "@/lib/parceiros/status";
import { requirePrismaClient } from "@/lib/prisma";
import { logServerError } from "@/lib/security/log";
import {
  aprovarRevisaoExcepcionalAction,
  atualizarStatusIndicacaoAction,
  criarIndicacaoAction,
} from "./actions";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Indicações e vendas",
  description:
    "Funil de indicações e vendas do Programa de Parceiros BCTech com filtros por sistema e status.",
  robots: { index: false, follow: false },
};

type IndicacoesPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function formatarDataOpcional(data: Date | null): string {
  return data ? formatDate(data, { dateStyle: "short" }) : "—";
}

const statusAcaoBotaoClass =
  "inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-brand px-3.5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-brand/90";

async function carregarIndicacoes(params: {
  status?: (typeof INDICACAO_STATUS_VALUES)[number];
  produtoId?: string;
  parceiroId?: string;
  page: number;
}) {
  const prisma = requirePrismaClient();
  const where = {
    ...(params.status ? { status: params.status } : {}),
    ...(params.produtoId ? { produtoId: params.produtoId } : {}),
    ...(params.parceiroId ? { parceiroId: params.parceiroId } : {}),
  };
  const total = await prisma.indicacaoVenda.count({ where });
  const totalPages = totalPagesFor(total, ADMIN_PAGE_SIZE);
  const safePage = Math.min(Math.max(1, params.page), totalPages);

  const [indicacoes, parceiros, produtos] = await Promise.all([
    prisma.indicacaoVenda.findMany({
      where,
      skip: (safePage - 1) * ADMIN_PAGE_SIZE,
      take: ADMIN_PAGE_SIZE,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        clienteNome: true,
        referenciaExterna: true,
        planoNome: true,
        addonsResumo: true,
        periodicidade: true,
        status: true,
        valorMensal: true,
        dataAtivacao: true,
        dataFimVigencia: true,
        origem: true,
        revisaoMotivo: true,
        revisaoSolicitadaEm: true,
        revisaoSolicitadaPor: true,
        createdAt: true,
        parceiro: {
          select: { id: true, nome: true, codigoRef: true, status: true },
        },
        produto: { select: { id: true, nome: true } },
      },
    }),
    prisma.parceiro.findMany({
      select: { id: true, nome: true, codigoRef: true },
      orderBy: { nome: "asc" },
    }),
    prisma.produtoAfiliavel.findMany({
      select: { id: true, nome: true, ativo: true, ticketBaseDecimal: true },
      orderBy: { nome: "asc" },
    }),
  ]);

  return {
    indicacoes,
    parceiros,
    produtos,
    total,
    totalPages,
    page: safePage,
  };
}

export default async function AdminIndicacoesPage({
  searchParams,
}: IndicacoesPageProps) {
  await requireAdmin();
  const params = await searchParams;
  const ok = readStringParam(params.ok);
  const erro = readStringParam(params.erro);
  const statusBruto = readStringParam(params.status);
  const statusFiltro = INDICACAO_STATUS_VALUES.find(
    (valor) => valor === statusBruto,
  );
  const produtoFiltro = readStringParam(params.produto) ?? "";
  const parceiroFiltro = readStringParam(params.parceiro) ?? "";
  const page = readPageParam(params.page);

  let data: Awaited<ReturnType<typeof carregarIndicacoes>>;
  let erroCarga = false;

  try {
    data = await carregarIndicacoes({
      status: statusFiltro,
      produtoId: produtoFiltro || undefined,
      parceiroId: parceiroFiltro || undefined,
      page,
    });
  } catch (error) {
    erroCarga = true;
    logServerError("[admin] Falha ao listar indicações:", error);
    data = {
      indicacoes: [],
      parceiros: [],
      produtos: [],
      total: 0,
      totalPages: 1,
      page: 1,
    };
  }

  if (erroCarga) {
    return <AdminDataError />;
  }

  const temFiltro = Boolean(statusFiltro || produtoFiltro || parceiroFiltro);
  const hoje = new Date();
  const parceirosAtivos = data.parceiros.length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Programa de parceiros"
        title="Indicações e vendas"
        description="Acompanhe o funil de cada cliente indicado por sistema e parceiro. Somente indicações ATIVAS dentro da vigência entram na base de comissão do fechamento 25–24."
      />

      <AdminFlash ok={ok} erro={erro} />

      <details className="group rounded-2xl border border-zinc-800 bg-surface">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 text-sm font-semibold text-zinc-100 [&::-webkit-details-marker]:hidden">
          <span className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-lg bg-brand/10 text-brand">
              <Plus className="size-4" aria-hidden="true" />
            </span>
            Nova indicação ou venda
          </span>
          <span className="text-xs font-medium text-zinc-500 group-open:hidden">
            Abrir formulário
          </span>
          <span className="hidden text-xs font-medium text-zinc-500 group-open:inline">
            Fechar
          </span>
        </summary>

        <div className="border-t border-zinc-800 p-5">
          {parceirosAtivos === 0 ? (
            <p className="text-xs text-zinc-500">
              Cadastre um parceiro antes de registrar indicações.
            </p>
          ) : (
            <form action={criarIndicacaoAction} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="indicacao-parceiro"
                    className="text-xs font-medium text-zinc-400"
                  >
                    Parceiro <span className="text-brand">*</span>
                  </label>
                  <select
                    id="indicacao-parceiro"
                    name="parceiroId"
                    required
                    defaultValue=""
                    className={adminFieldClass}
                  >
                    <option value="" disabled>
                      Selecione o parceiro
                    </option>
                    {data.parceiros.map((parceiro) => (
                      <option key={parceiro.id} value={parceiro.id}>
                        {parceiro.nome} · {parceiro.codigoRef}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="indicacao-produto"
                    className="text-xs font-medium text-zinc-400"
                  >
                    Sistema <span className="text-brand">*</span>
                  </label>
                  <select
                    id="indicacao-produto"
                    name="produtoId"
                    required
                    defaultValue=""
                    className={adminFieldClass}
                  >
                    <option value="" disabled>
                      Selecione o sistema
                    </option>
                    {data.produtos.map((produto) => (
                      <option key={produto.id} value={produto.id}>
                        {produto.nome}
                        {produto.ativo ? "" : " (inativo na página pública)"}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="indicacao-cliente"
                    className="text-xs font-medium text-zinc-400"
                  >
                    Nome do cliente <span className="text-brand">*</span>
                  </label>
                  <input
                    id="indicacao-cliente"
                    name="clienteNome"
                    type="text"
                    required
                    minLength={2}
                    maxLength={160}
                    placeholder="Nome do cliente ou instituição"
                    className={adminFieldClass}
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="indicacao-referencia"
                    className="text-xs font-medium text-zinc-400"
                  >
                    Referência externa
                  </label>
                  <input
                    id="indicacao-referencia"
                    name="referenciaExterna"
                    type="text"
                    maxLength={200}
                    placeholder="ID do cliente no sistema, contrato etc."
                    className={adminFieldClass}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="indicacao-plano" className="text-xs font-medium text-zinc-400">
                    Plano
                  </label>
                  <input
                    id="indicacao-plano"
                    name="planoNome"
                    type="text"
                    maxLength={120}
                    placeholder="Ex.: Expansão"
                    className={adminFieldClass}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="indicacao-addons" className="text-xs font-medium text-zinc-400">
                    Add-ons
                  </label>
                  <input
                    id="indicacao-addons"
                    name="addonsResumo"
                    type="text"
                    maxLength={500}
                    placeholder="Ex.: módulo financeiro + 2 unidades"
                    className={adminFieldClass}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="indicacao-periodicidade" className="text-xs font-medium text-zinc-400">
                    Periodicidade
                  </label>
                  <input
                    id="indicacao-periodicidade"
                    name="periodicidade"
                    type="text"
                    maxLength={40}
                    placeholder="mensal, anual..."
                    className={adminFieldClass}
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="indicacao-status"
                    className="text-xs font-medium text-zinc-400"
                  >
                    Status no funil <span className="text-brand">*</span>
                  </label>
                  <select
                    id="indicacao-status"
                    name="status"
                    required
                    defaultValue="ATIVO"
                    className={adminFieldClass}
                  >
                    {INDICACAO_STATUS_VALUES.map((valor) => (
                      <option key={valor} value={valor}>
                        {INDICACAO_STATUS_META[valor].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="indicacao-valor"
                    className="text-xs font-medium text-zinc-400"
                  >
                    Valor mensal (R$) <span className="text-brand">*</span>
                  </label>
                  <input
                    id="indicacao-valor"
                    name="valorMensal"
                    type="text"
                    inputMode="decimal"
                    required
                    defaultValue="97,00"
                    placeholder="97,00"
                    className={adminFieldClass}
                  />
                  <p className="text-[11px] text-zinc-500">
                    Obrigatório maior que zero para indicações ATIVAS.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="indicacao-origem"
                    className="text-xs font-medium text-zinc-400"
                  >
                    Origem <span className="text-brand">*</span>
                  </label>
                  <select
                    id="indicacao-origem"
                    name="origem"
                    required
                    defaultValue="LINK"
                    className={adminFieldClass}
                  >
                    <option value="LINK">Link ?ref=</option>
                    <option value="CODIGO">Código informado no cadastro</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="indicacao-ativacao"
                    className="text-xs font-medium text-zinc-400"
                  >
                    Data de ativação
                  </label>
                  <input
                    id="indicacao-ativacao"
                    name="dataAtivacao"
                    type="date"
                    className={adminFieldClass}
                  />
                  <p className="text-[11px] text-zinc-500">
                    Em branco em indicação ATIVA = agora.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="indicacao-fim"
                    className="text-xs font-medium text-zinc-400"
                  >
                    Fim da vigência
                  </label>
                  <input
                    id="indicacao-fim"
                    name="dataFimVigencia"
                    type="date"
                    className={adminFieldClass}
                  />
                  <p className="text-[11px] text-zinc-500">
                    Em branco = ativação + vigência do sistema.
                  </p>
                </div>
              </div>

              <div className="flex justify-end">
                <button type="submit" className={statusAcaoBotaoClass}>
                  <Plus className="size-3.5" aria-hidden="true" />
                  Registrar indicação
                </button>
              </div>
            </form>
          )}
        </div>
      </details>

      <form
        method="get"
        className="flex flex-wrap items-end gap-3 rounded-2xl border border-zinc-800 bg-surface p-4"
      >
        <div className="w-full space-y-1.5 sm:w-48">
          <label
            htmlFor="filtro-indicacao-produto"
            className="text-xs font-medium text-zinc-400"
          >
            Sistema
          </label>
          <select
            id="filtro-indicacao-produto"
            name="produto"
            defaultValue={produtoFiltro}
            className={adminFieldClass}
          >
            <option value="">Todos os sistemas</option>
            {data.produtos.map((produto) => (
              <option key={produto.id} value={produto.id}>
                {produto.nome}
              </option>
            ))}
          </select>
        </div>

        <div className="w-full space-y-1.5 sm:w-48">
          <label
            htmlFor="filtro-indicacao-status"
            className="text-xs font-medium text-zinc-400"
          >
            Status
          </label>
          <select
            id="filtro-indicacao-status"
            name="status"
            defaultValue={statusFiltro ?? ""}
            className={adminFieldClass}
          >
            <option value="">Todos os status</option>
            {INDICACAO_STATUS_VALUES.map((valor) => (
              <option key={valor} value={valor}>
                {INDICACAO_STATUS_META[valor].label}
              </option>
            ))}
          </select>
        </div>

        <div className="w-full space-y-1.5 sm:w-56">
          <label
            htmlFor="filtro-indicacao-parceiro"
            className="text-xs font-medium text-zinc-400"
          >
            Parceiro
          </label>
          <select
            id="filtro-indicacao-parceiro"
            name="parceiro"
            defaultValue={parceiroFiltro}
            className={adminFieldClass}
          >
            <option value="">Todos os parceiros</option>
            {data.parceiros.map((parceiro) => (
              <option key={parceiro.id} value={parceiro.id}>
                {parceiro.nome} · {parceiro.codigoRef}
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
            href="/bc-core/parceiros/indicacoes"
            className="inline-flex items-center rounded-xl border border-zinc-800 px-3 py-2.5 text-xs text-zinc-400 transition-colors hover:border-zinc-700 hover:text-zinc-100"
          >
            Limpar filtros
          </Link>
        ) : null}

        <span className="ml-auto text-xs text-zinc-500">
          {data.total} indicaç{data.total === 1 ? "ão" : "ões"} encontrada
          {data.total === 1 ? "" : "s"}
        </span>
      </form>

      {data.indicacoes.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title={
            temFiltro
              ? "Nenhuma indicação para estes filtros"
              : "Nenhuma indicação registrada"
          }
          description={
            temFiltro
              ? "Ajuste os filtros de sistema, status ou parceiro para visualizar outras indicações e vendas."
              : "Registre a primeira indicação ou venda no formulário acima para acompanhar o funil e liberar a comissão no fechamento."
          }
          action={
            temFiltro ? (
              <Link
                href="/bc-core/parceiros/indicacoes"
                className="inline-flex items-center gap-2 rounded-xl border border-zinc-800 px-4 py-2.5 text-sm font-medium text-zinc-300 transition-colors hover:border-brand/40 hover:text-zinc-100"
              >
                Ver todas as indicações
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-4">
          {data.indicacoes.map((indicacao) => {
            const statusMeta = INDICACAO_STATUS_META[indicacao.status];
            const ativa = indicacao.status === "ATIVO";
            const dentroDoPrazoRevisao =
              hoje.getTime() - indicacao.createdAt.getTime() <=
              7 * 24 * 60 * 60 * 1000;

            return (
              <article
                key={indicacao.id}
                className="overflow-hidden rounded-2xl border border-zinc-800 bg-surface"
              >
                <details className="group">
                  <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 px-4 py-3.5 marker:hidden transition-colors hover:bg-surface-elevated sm:px-5">
                    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-2">
                      <h2 className="text-sm font-semibold text-zinc-50">
                        {indicacao.clienteNome}
                      </h2>
                      <StatusBadge
                        label={statusMeta.label}
                        tone={statusMeta.tone}
                      />
                      <span className="inline-flex items-center gap-1 text-xs text-zinc-400">
                        <BadgeCheck
                          className="size-3.5 text-brand"
                          aria-hidden="true"
                        />
                        {indicacao.produto.nome}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-zinc-400">
                        <UserRound
                          className="size-3.5 text-brand"
                          aria-hidden="true"
                        />
                        {indicacao.parceiro.nome}
                        <span className="font-mono text-[11px] text-zinc-500">
                          ({indicacao.parceiro.codigoRef})
                        </span>
                      </span>
                    </div>
                    <p className="shrink-0 text-right">
                      <span className="text-sm font-bold text-zinc-50">
                        {formatCurrency(
                          decimalParaNumero(indicacao.valorMensal),
                        )}
                        <span className="text-xs font-medium text-zinc-400">
                          /mês
                        </span>
                      </span>
                    </p>
                    <ChevronDown
                      className="size-4 shrink-0 text-zinc-500 transition-transform group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>

                  <div className="border-t border-zinc-800 p-4 sm:p-5">
                    <p className="mb-3 text-[11px] text-zinc-500">
                      Origem: {INDICACAO_ORIGEM_LABELS[indicacao.origem]}
                    </p>

                <dl className="grid gap-3 rounded-xl border border-zinc-800 bg-background/40 p-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <dt className="text-zinc-500">Plano</dt>
                    <dd className="mt-0.5 font-medium text-zinc-200">
                      {indicacao.planoNome || "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-zinc-500">Add-ons</dt>
                    <dd className="mt-0.5 font-medium text-zinc-200">
                      {indicacao.addonsResumo || "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-zinc-500">Periodicidade</dt>
                    <dd className="mt-0.5 font-medium text-zinc-200">
                      {indicacao.periodicidade || "mensal"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-zinc-500">Ativação</dt>
                    <dd className="mt-0.5 inline-flex items-center gap-1 font-medium text-zinc-200">
                      <CalendarDays
                        className="size-3.5 text-zinc-500"
                        aria-hidden="true"
                      />
                      {formatarDataOpcional(indicacao.dataAtivacao)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-zinc-500">Fim da vigência</dt>
                    <dd className="mt-0.5 font-medium text-zinc-200">
                      {formatarDataOpcional(indicacao.dataFimVigencia)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-zinc-500">Referência externa</dt>
                    <dd className="mt-0.5 break-all font-medium text-zinc-200">
                      {indicacao.referenciaExterna || "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-zinc-500">Registrada em</dt>
                    <dd className="mt-0.5 font-medium text-zinc-200">
                      {formatDate(indicacao.createdAt, {
                        dateStyle: "short",
                        timeStyle: "short",
                      })}
                    </dd>
                  </div>
                </dl>

                {indicacao.revisaoMotivo ? (
                  <div className="mt-3 rounded-xl border border-brand/25 bg-brand/5 px-4 py-3 text-xs text-zinc-300">
                    <p className="flex items-center gap-1.5 font-semibold text-brand">
                      <ShieldAlert className="size-3.5" aria-hidden="true" />
                      Revisão excepcional aprovada
                    </p>
                    <p className="mt-1 leading-relaxed text-zinc-400">
                      {indicacao.revisaoMotivo}
                    </p>
                    {indicacao.revisaoSolicitadaEm ? (
                      <p className="mt-1 text-[11px] text-zinc-500">
                        Registrada em{" "}
                        {formatDate(indicacao.revisaoSolicitadaEm, {
                          dateStyle: "short",
                          timeStyle: "short",
                        })}
                        {indicacao.revisaoSolicitadaPor
                          ? ` por ${indicacao.revisaoSolicitadaPor}`
                          : ""}
                      </p>
                    ) : null}
                  </div>
                ) : null}

                <div className="mt-4 flex flex-col gap-3 border-t border-zinc-800 pt-4 lg:flex-row lg:items-end lg:justify-between">
                  <form
                    action={atualizarStatusIndicacaoAction}
                    className="flex flex-wrap items-end gap-2.5"
                  >
                    <input type="hidden" name="id" value={indicacao.id} />
                    <div className="space-y-1.5">
                      <label
                        htmlFor={`status-${indicacao.id}`}
                        className="text-[11px] font-medium text-zinc-500"
                      >
                        Status no funil
                      </label>
                      <select
                        id={`status-${indicacao.id}`}
                        name="status"
                        defaultValue={indicacao.status}
                        className={`${adminFieldClass} w-44 py-2 text-xs`}
                      >
                        {INDICACAO_STATUS_VALUES.map((valor) => (
                          <option key={valor} value={valor}>
                            {INDICACAO_STATUS_META[valor].label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 px-3.5 py-2.5 text-xs font-semibold text-zinc-300 transition-colors hover:border-brand/40 hover:text-zinc-50"
                    >
                      Atualizar status
                    </button>
                  </form>

                  {!ativa ? (
                    <details className="w-full rounded-xl border border-zinc-800 bg-background/40 lg:max-w-md">
                      <summary className="cursor-pointer px-4 py-2.5 text-xs font-medium text-brand">
                        Revisão excepcional (7 dias)
                      </summary>
                      <form
                        action={aprovarRevisaoExcepcionalAction}
                        className="space-y-2.5 border-t border-zinc-800 p-4"
                      >
                        <input
                          type="hidden"
                          name="id"
                          value={indicacao.id}
                        />
                        <label
                          htmlFor={`revisao-${indicacao.id}`}
                          className="block text-[11px] font-medium text-zinc-400"
                        >
                          Motivo e prova objetiva da indicação{" "}
                          <span className="text-brand">*</span>
                        </label>
                        <textarea
                          id={`revisao-${indicacao.id}`}
                          name="motivo"
                          rows={3}
                          required
                          minLength={10}
                          maxLength={500}
                          placeholder="Descreva a prova objetiva e o motivo da exceção (mínimo 10 caracteres)"
                          className={`${adminFieldClass} text-xs`}
                        />
                        {dentroDoPrazoRevisao ? (
                          <p className="text-[11px] leading-relaxed text-zinc-500">
                            Ao aprovar, a indicação passa a ATIVO com origem
                            REVISAO_EXCEPCIONAL. A decisão fica registrada na
                            auditoria com seu e-mail.
                          </p>
                        ) : (
                          <p className="text-[11px] leading-relaxed text-amber-700 dark:text-amber-300">
                            O prazo de 7 dias corridos após o cadastro do
                            cliente expirou. A ação será recusada pela regra do
                            programa.
                          </p>
                        )}
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand/90"
                        >
                          <ShieldAlert className="size-3.5" aria-hidden="true" />
                          Aprovar revisão excepcional
                        </button>
                      </form>
                    </details>
                  ) : (
                    <p className="text-[11px] text-zinc-500">
                      Indicação ativa: entra no cálculo do fechamento enquanto
                      houver valor mensal e vigência válidos.
                    </p>
                  )}
                </div>
                  </div>
                </details>
              </article>
            );
          })}
        </div>
      )}

      {data.total > 0 ? (
        <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-surface">
          <Pagination
            basePath="/bc-core/parceiros/indicacoes"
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
