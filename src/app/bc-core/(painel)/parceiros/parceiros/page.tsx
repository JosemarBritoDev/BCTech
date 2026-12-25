import type { Metadata } from "next";
import Link from "next/link";
import {
  Ban,
  Check,
  ChevronDown,
  Handshake,
  RefreshCw,
  Settings2,
  UsersRound,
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
import { mascararChavePix, mascararDocumento } from "@/lib/parceiros/format";
import { decimalParaNumero } from "@/lib/parceiros/numero";
import {
  INDICACAO_STATUS_META,
  PARCEIRO_STATUS_META,
  PARCEIRO_STATUS_VALUES,
} from "@/lib/parceiros/status";
import { requirePrismaClient } from "@/lib/prisma";
import { logServerError } from "@/lib/security/log";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  atualizarDadosParceiroAction,
  atualizarStatusParceiroAction,
  atualizarVinculosParceiroAction,
} from "./actions";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Parceiros",
  description:
    "Aprovação, bloqueio e vínculo de sistemas dos parceiros do programa.",
  robots: { index: false, follow: false },
};

type ParceirosAdminPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function iniciais(nome: string): string {
  return (
    nome
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((parte) => parte[0]?.toUpperCase() ?? "")
      .join("") || "P"
  );
}

function formatarComissao(valor: unknown): string {
  const numero = decimalParaNumero(
    valor as { toString(): string } | null | undefined,
  );

  return `${numero.toLocaleString("pt-BR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}%`;
}

async function carregarParceiros(params: {
  status?: "PENDENTE" | "ATIVO" | "BLOQUEADO";
  page: number;
}) {
  const prisma = requirePrismaClient();
  const where = params.status ? { status: params.status } : {};
  const total = await prisma.parceiro.count({ where });
  const totalPages = totalPagesFor(total, ADMIN_PAGE_SIZE);
  const safePage = Math.min(Math.max(1, params.page), totalPages);

  const [parceiros, produtos] = await Promise.all([
    prisma.parceiro.findMany({
      where,
      skip: (safePage - 1) * ADMIN_PAGE_SIZE,
      take: ADMIN_PAGE_SIZE,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        nome: true,
        email: true,
        cpfCnpj: true,
        whatsapp: true,
        chavePix: true,
        codigoRef: true,
        status: true,
        contratoVersao: true,
        contratoAceitoEm: true,
        contratoIp: true,
        createdAt: true,
        produtos: {
          where: { habilitado: true },
          select: {
            produtoId: true,
            comissaoCustom: true,
            produto: {
              select: {
                id: true,
                nome: true,
                ativo: true,
              },
            },
          },
        },
        _count: {
          select: { indicacoes: true },
        },
        indicacoes: {
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            clienteNome: true,
            planoNome: true,
            addonsResumo: true,
            periodicidade: true,
            status: true,
            valorMensal: true,
            dataAtivacao: true,
            dataFimVigencia: true,
            produto: { select: { nome: true } },
          },
        },
      },
    }),
    prisma.produtoAfiliavel.findMany({
      select: { id: true, nome: true, ativo: true },
      orderBy: { nome: "asc" },
    }),
  ]);

  return {
    parceiros,
    produtos,
    total,
    totalPages,
    page: safePage,
  };
}

export default async function AdminParceirosPage({
  searchParams,
}: ParceirosAdminPageProps) {
  await requireAdmin();
  const params = await searchParams;
  const ok = readStringParam(params.ok);
  const erro = readStringParam(params.erro);
  const statusBruto = readStringParam(params.status);
  const statusFiltro = PARCEIRO_STATUS_VALUES.find(
    (valor) => valor === statusBruto,
  );
  const page = readPageParam(params.page);

  let data: Awaited<ReturnType<typeof carregarParceiros>>;
  let erroCarga = false;

  try {
    data = await carregarParceiros({ status: statusFiltro, page });
  } catch (error) {
    erroCarga = true;
    data = { parceiros: [], produtos: [], total: 0, totalPages: 1, page: 1 };
    logServerError("[admin] Falha ao listar parceiros:", error);
  }

  if (erroCarga) {
    return <AdminDataError />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Programa de parceiros"
        title="Parceiros"
        description="Aprove cadastros pendentes, bloqueie ou reative contas e defina quais sistemas cada parceiro pode divulgar, com comissão padrão ou personalizada."
      />

      <AdminFlash ok={ok} erro={erro} />

      <form
        method="get"
        className="flex flex-wrap items-end gap-3 rounded-2xl border border-zinc-800 bg-surface p-4"
      >
        <div className="w-full space-y-1.5 sm:w-56">
          <label
            htmlFor="filtro-status-parceiro"
            className="text-xs font-medium text-zinc-400"
          >
            Status do parceiro
          </label>
          <select
            id="filtro-status-parceiro"
            name="status"
            defaultValue={statusFiltro ?? ""}
            className={adminFieldClass}
          >
            <option value="">Todos os status</option>
            {PARCEIRO_STATUS_VALUES.map((valor) => (
              <option key={valor} value={valor}>
                {PARCEIRO_STATUS_META[valor].label}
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
        {statusFiltro ? (
          <Link
            href="/bc-core/parceiros/parceiros"
            className="inline-flex items-center rounded-xl border border-zinc-800 px-3 py-2.5 text-xs text-zinc-400 transition-colors hover:border-zinc-700 hover:text-zinc-100"
          >
            Limpar filtro
          </Link>
        ) : null}
        <span className="ml-auto text-xs text-zinc-500">
          {data.total} parceiro{data.total === 1 ? "" : "s"} encontrado
          {data.total === 1 ? "" : "s"}
        </span>
      </form>

      {data.parceiros.length === 0 ? (
        <EmptyState
          icon={UsersRound}
          title={
            statusFiltro
              ? "Nenhum parceiro neste status"
              : "Nenhum parceiro cadastrado ainda"
          }
          description={
            statusFiltro
              ? "Ajuste o filtro de status para visualizar outros parceiros do programa."
              : "Os cadastros enviados pela página pública /parceiros aparecem aqui para análise e aprovação."
          }
          action={
            statusFiltro ? (
              <Link
                href="/bc-core/parceiros/parceiros"
                className="inline-flex items-center gap-2 rounded-xl border border-zinc-800 px-4 py-2.5 text-sm font-medium text-zinc-300 transition-colors hover:border-brand/40 hover:text-zinc-100"
              >
                Ver todos os parceiros
              </Link>
            ) : (
              <Link
                href="/parceiros"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand/90"
              >
                Abrir página pública
              </Link>
            )
          }
        />
      ) : (
        <div className="space-y-4">
          {data.parceiros.map((parceiro) => {
            const statusMeta = PARCEIRO_STATUS_META[parceiro.status];
            const vinculosAtivos = parceiro.produtos.filter(
              (vinculo) => vinculo.produto.ativo,
            );

            return (
              <article
                key={parceiro.id}
                className="overflow-hidden rounded-2xl border border-zinc-800 bg-surface"
              >
                <div className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:p-4">
                  <details className="group min-w-0 flex-1">
                    <summary className="flex cursor-pointer list-none items-center gap-3 marker:hidden">
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand/10 text-sm font-semibold text-brand">
                        {iniciais(parceiro.nome)}
                      </span>
                      <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="text-sm font-semibold text-zinc-50">
                          {parceiro.nome}
                        </span>
                        <StatusBadge
                          label={statusMeta.label}
                          tone={statusMeta.tone}
                        />
                        <span className="font-mono text-[11px] text-zinc-400">
                          ?ref={parceiro.codigoRef}
                        </span>
                        <span className="text-[11px] text-zinc-500">
                          {parceiro._count.indicacoes} indicaç
                          {parceiro._count.indicacoes === 1 ? "ão" : "ões"}
                        </span>
                      </span>
                      <ChevronDown
                        className="size-4 shrink-0 text-zinc-500 transition-transform group-open:rotate-180"
                        aria-hidden="true"
                      />
                    </summary>

                    <div className="mt-4 space-y-4 border-t border-zinc-800 pt-4">
                      <p className="text-[11px] text-zinc-500">
                        Cadastro em{" "}
                        {formatDate(parceiro.createdAt, { dateStyle: "short" })}
                      </p>

                      <dl className="grid gap-3 rounded-xl border border-zinc-800 bg-background/50 p-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
                        <div>
                          <dt className="text-zinc-500">E-mail</dt>
                          <dd className="mt-0.5 break-all font-medium text-zinc-200">
                            {parceiro.email}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-zinc-500">CPF / CNPJ</dt>
                          <dd className="mt-0.5 font-medium text-zinc-200">
                            {mascararDocumento(parceiro.cpfCnpj)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-zinc-500">WhatsApp</dt>
                          <dd className="mt-0.5 font-medium text-zinc-200">
                            {parceiro.whatsapp}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-zinc-500">Chave Pix</dt>
                          <dd className="mt-0.5 break-all font-medium text-zinc-200">
                            {mascararChavePix(parceiro.chavePix)}
                          </dd>
                        </div>
                        <div className="sm:col-span-2 lg:col-span-4">
                          <dt className="text-zinc-500">Aceite do contrato</dt>
                          <dd className="mt-0.5 font-medium text-zinc-200">
                            Versão {parceiro.contratoVersao}
                            {parceiro.contratoAceitoEm
                              ? ` · ${formatDate(parceiro.contratoAceitoEm, {
                                  dateStyle: "short",
                                  timeStyle: "short",
                                })}`
                              : ""}
                            {parceiro.contratoIp
                              ? ` · IP ${parceiro.contratoIp}`
                              : ""}
                          </dd>
                        </div>
                      </dl>

                      <details className="rounded-xl border border-zinc-800 bg-background/40">
                        <summary className="cursor-pointer px-4 py-3 text-xs font-semibold text-zinc-200">
                          Alterar dados sensíveis (revisão administrativa)
                        </summary>
                        <form
                          action={atualizarDadosParceiroAction}
                          className="grid gap-3 border-t border-zinc-800 p-4 sm:grid-cols-2"
                        >
                          <input type="hidden" name="id" value={parceiro.id} />
                          <label className="grid gap-1 text-xs text-zinc-400">
                            Novo e-mail
                            <input
                              name="email"
                              type="email"
                              placeholder="Preencha somente para alterar"
                              className={adminFieldClass}
                            />
                          </label>
                          <label className="grid gap-1 text-xs text-zinc-400">
                            Novo CPF/CNPJ
                            <input
                              name="cpfCnpj"
                              inputMode="numeric"
                              placeholder="Preencha somente para alterar"
                              className={adminFieldClass}
                            />
                          </label>
                          <label className="grid gap-1 text-xs text-zinc-400 sm:col-span-2">
                            Nova chave Pix
                            <input
                              name="chavePix"
                              placeholder="Preencha somente para alterar"
                              className={adminFieldClass}
                            />
                          </label>
                          <button
                            type="submit"
                            className="inline-flex w-fit items-center rounded-lg border border-brand/30 bg-brand/10 px-3 py-2 text-xs font-semibold text-brand"
                          >
                            Revisar e salvar alterações
                          </button>
                        </form>
                      </details>

                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
                          Sistemas vinculados e comissão
                        </span>
                        {vinculosAtivos.length === 0 ? (
                          <span className="text-xs text-zinc-500">
                            Nenhum sistema ativo vinculado
                          </span>
                        ) : (
                          vinculosAtivos.map((vinculo) => (
                            <span
                              key={vinculo.produtoId}
                              className="inline-flex items-center gap-1.5 rounded-full border border-brand/25 bg-brand/5 px-2.5 py-1 text-[11px] text-zinc-200"
                            >
                              {vinculo.produto.nome}
                              {vinculo.comissaoCustom !== null ? (
                                <span className="text-brand">
                                  {formatarComissao(vinculo.comissaoCustom)}
                                </span>
                              ) : null}
                            </span>
                          ))
                        )}
                      </div>

                      <details className="rounded-xl border border-zinc-800 bg-background/40">
                        <summary className="flex cursor-pointer items-center gap-2 px-4 py-3 text-xs font-medium text-brand">
                          <Settings2 className="size-3.5" aria-hidden="true" />
                          Vincular sistemas e comissão personalizada
                        </summary>
                        <form
                          action={atualizarVinculosParceiroAction}
                          className="space-y-4 border-t border-zinc-800 p-4"
                        >
                          <input
                            type="hidden"
                            name="parceiroId"
                            value={parceiro.id}
                          />
                          {data.produtos.length === 0 ? (
                            <p className="text-xs text-zinc-500">
                              Nenhum sistema afiliável cadastrado. Cadastre em
                              &quot;Sistemas&quot; antes de vincular.
                            </p>
                          ) : (
                            <div className="grid gap-2.5 sm:grid-cols-2">
                              {data.produtos.map((produto) => {
                                const vinculo = parceiro.produtos.find(
                                  (item) => item.produtoId === produto.id,
                                );

                                return (
                                  <div
                                    key={produto.id}
                                    className="rounded-xl border border-zinc-800 bg-surface p-3.5"
                                  >
                                    <label className="flex cursor-pointer items-start gap-2.5 text-sm text-zinc-200">
                                      <input
                                        type="checkbox"
                                        name={`habilitado_${produto.id}`}
                                        defaultChecked={Boolean(vinculo)}
                                        className="mt-0.5 size-4 accent-[var(--brand)]"
                                      />
                                      <span>
                                        <span className="font-medium">
                                          {produto.nome}
                                        </span>
                                        {!produto.ativo ? (
                                          <span className="ml-1.5 text-[11px] text-zinc-500">
                                            (inativo na página pública)
                                          </span>
                                        ) : null}
                                      </span>
                                    </label>
                                    <label
                                      htmlFor={`comissao_${parceiro.id}_${produto.id}`}
                                      className="mt-3 block text-[11px] font-medium text-zinc-500"
                                    >
                                      Comissão personalizada (%) — opcional
                                    </label>
                                    <input
                                      id={`comissao_${parceiro.id}_${produto.id}`}
                                      name={`comissao_${produto.id}`}
                                      type="text"
                                      inputMode="decimal"
                                      defaultValue={
                                        vinculo?.comissaoCustom !== null &&
                                        vinculo?.comissaoCustom !== undefined
                                          ? decimalParaNumero(
                                              vinculo.comissaoCustom,
                                            ).toLocaleString("pt-BR", {
                                              minimumFractionDigits: 0,
                                              maximumFractionDigits: 2,
                                            })
                                          : ""
                                      }
                                      placeholder="Deixe vazio para usar as faixas padrão"
                                      className={`${adminFieldClass} mt-1`}
                                    />
                                  </div>
                                );
                              })}
                            </div>
                          )}
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <p className="text-[11px] leading-relaxed text-zinc-500">
                              Desmarcar um sistema remove o vínculo do parceiro.
                              A comissão personalizada substitui todas as
                              faixas padrão daquele sistema para este parceiro.
                            </p>
                            <button
                              type="submit"
                              disabled={data.produtos.length === 0}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-brand/90 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              <Handshake
                                className="size-3.5"
                                aria-hidden="true"
                              />
                              Salvar vínculos
                            </button>
                          </div>
                        </form>
                      </details>

                      <section className="space-y-2">
                        <h3 className="text-xs font-semibold text-zinc-200">
                          Igrejas e clientes indicados
                        </h3>
                        {parceiro.indicacoes.length === 0 ? (
                          <p className="rounded-xl border border-zinc-800 bg-background/40 px-4 py-3 text-xs text-zinc-500">
                            Este parceiro ainda não tem indicações.
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {parceiro.indicacoes.map((indicacao) => {
                              const indicacaoStatus =
                                INDICACAO_STATUS_META[indicacao.status];

                              return (
                                <details
                                  key={indicacao.id}
                                  className="rounded-xl border border-zinc-800 bg-background/40"
                                >
                                  <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2 px-3 py-2.5">
                                    <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                                      <span className="text-xs font-medium text-zinc-200">
                                        {indicacao.clienteNome}
                                      </span>
                                      <span className="text-[11px] text-zinc-400">
                                        {indicacao.produto.nome}
                                      </span>
                                      <StatusBadge
                                        label={indicacaoStatus.label}
                                        tone={indicacaoStatus.tone}
                                      />
                                    </span>
                                    <span className="text-xs font-semibold text-zinc-200">
                                      {formatCurrency(
                                        decimalParaNumero(indicacao.valorMensal),
                                      )}
                                      <span className="font-normal text-zinc-500">
                                        /mês
                                      </span>
                                    </span>
                                  </summary>
                                  <dl className="grid gap-2 border-t border-zinc-800 px-3 py-3 text-[11px] sm:grid-cols-2 lg:grid-cols-4">
                                    <div>
                                      <dt className="text-zinc-500">Plano</dt>
                                      <dd className="mt-0.5 text-zinc-200">
                                        {indicacao.planoNome || "—"}
                                      </dd>
                                    </div>
                                    <div>
                                      <dt className="text-zinc-500">Add-ons</dt>
                                      <dd className="mt-0.5 text-zinc-200">
                                        {indicacao.addonsResumo || "—"}
                                      </dd>
                                    </div>
                                    <div>
                                      <dt className="text-zinc-500">
                                        Periodicidade
                                      </dt>
                                      <dd className="mt-0.5 text-zinc-200">
                                        {indicacao.periodicidade || "mensal"}
                                      </dd>
                                    </div>
                                    <div>
                                      <dt className="text-zinc-500">
                                        Vigência
                                      </dt>
                                      <dd className="mt-0.5 text-zinc-200">
                                        {indicacao.dataAtivacao
                                          ? formatDate(
                                              indicacao.dataAtivacao,
                                              { dateStyle: "short" },
                                            )
                                          : "—"}
                                        {" – "}
                                        {indicacao.dataFimVigencia
                                          ? formatDate(
                                              indicacao.dataFimVigencia,
                                              { dateStyle: "short" },
                                            )
                                          : "—"}
                                      </dd>
                                    </div>
                                  </dl>
                                </details>
                              );
                            })}
                          </div>
                        )}
                      </section>
                    </div>
                  </details>

                  <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
                    {parceiro.status === "PENDENTE" ? (
                      <form action={atualizarStatusParceiroAction}>
                        <input type="hidden" name="id" value={parceiro.id} />
                        <input type="hidden" name="status" value="ATIVO" />
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-accent/10 px-3 py-2 text-xs font-semibold text-accent transition-colors hover:bg-accent/20"
                        >
                          <Check className="size-3.5" aria-hidden="true" />
                          Aprovar parceiro
                        </button>
                      </form>
                    ) : null}

                    {parceiro.status === "ATIVO" ? (
                      <form action={atualizarStatusParceiroAction}>
                        <input type="hidden" name="id" value={parceiro.id} />
                        <input type="hidden" name="status" value="BLOQUEADO" />
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 px-3 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-500/10 dark:border-red-400/30 dark:text-red-300"
                        >
                          <Ban className="size-3.5" aria-hidden="true" />
                          Bloquear
                        </button>
                      </form>
                    ) : null}

                    {parceiro.status === "BLOQUEADO" ? (
                      <form action={atualizarStatusParceiroAction}>
                        <input type="hidden" name="id" value={parceiro.id} />
                        <input type="hidden" name="status" value="ATIVO" />
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-accent/30 bg-accent/10 px-3 py-2 text-xs font-semibold text-accent transition-colors hover:bg-accent/20"
                        >
                          <RefreshCw className="size-3.5" aria-hidden="true" />
                          Reativar
                        </button>
                      </form>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {data.total > 0 ? (
        <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-surface">
          <Pagination
            basePath="/bc-core/parceiros/parceiros"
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
