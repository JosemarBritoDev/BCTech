import type { Metadata } from "next";
import { CircleDollarSign, Pencil, TrendingDown, TrendingUp, Wallet } from "lucide-react";

import { ConfirmDialogButton } from "@/components/admin/confirm-dialog-button";
import { PageHeader } from "@/components/admin/page-header";
import {
  FINANCIAL_ENTRY_KIND_LABELS,
  OFFICE_SYSTEMS,
  officeSystemLabel,
  type OfficeSystem,
} from "@/lib/admin/office-schemas";
import { requireAdmin } from "@/lib/auth/session";
import { requirePrismaClient } from "@/lib/prisma";
import {
  atualizarFinancialEntryAction,
  criarFinancialEntryAction,
  excluirFinancialEntryAction,
} from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Financeiro",
  description: "Custos por sistema, custos gerais, receitas e balanço líquido.",
  robots: { index: false, follow: false },
};

const fieldClass =
  "w-full rounded-lg border border-zinc-800 bg-background px-3 py-2 text-sm text-zinc-100 outline-none focus:border-brand/60";
const buttonClass =
  "inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand/90";
const subtleButtonClass =
  "inline-flex items-center justify-center gap-1.5 rounded-lg border border-zinc-800 px-2.5 py-1.5 text-xs text-zinc-400 transition-colors hover:border-brand/40 hover:text-zinc-100";
const cardClass = "rounded-2xl border border-zinc-800 bg-surface p-5";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function param(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

function toBRL(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

function dateInput(value: Date): string {
  return value.toISOString().slice(0, 10);
}

function dateLabel(value: Date): string {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short" }).format(value);
}

export default async function FinanceiroPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await requireAdmin();
  const params = await searchParams;
  const periodo = param(params.periodo);
  const sistemaFiltro = param(params.sistema);
  const prisma = requirePrismaClient();

  const where: {
    systemSlug?: OfficeSystem;
    occurredAt?: { gte: Date; lt: Date };
  } = {};

  if (OFFICE_SYSTEMS.some((system) => system.value === sistemaFiltro)) {
    where.systemSlug = sistemaFiltro as OfficeSystem;
  }

  if (/^\d{4}-\d{2}$/.test(periodo)) {
    const [ano, mes] = periodo.split("-").map(Number);
    where.occurredAt = {
      gte: new Date(Date.UTC(ano, mes - 1, 1)),
      lt: new Date(Date.UTC(ano, mes, 1)),
    };
  }

  const [entries, assinaturas] = await Promise.all([
    prisma.financialEntry.findMany({
      where,
      orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }],
    }),
    prisma.subscription.findMany({
      where: { status: "ACTIVE" },
      select: { amount: true, product: { select: { slug: true } } },
    }),
  ]);

  const custoSistema = entries
    .filter((entry) => entry.kind === "COST_SYSTEM")
    .reduce((total, entry) => total + Number(entry.amount), 0);
  const custoGeral = entries
    .filter((entry) => entry.kind === "COST_GENERAL")
    .reduce((total, entry) => total + Number(entry.amount), 0);
  const receitaManual = entries
    .filter((entry) => entry.kind === "REVENUE")
    .reduce((total, entry) => total + Number(entry.amount), 0);
  const mrr = assinaturas.reduce((total, item) => total + Number(item.amount), 0);
  const receitaTotal = receitaManual + mrr;
  const lucroLiquido = receitaTotal - custoSistema - custoGeral;

  const periodos = new Set(entries.map((entry) => dateInput(entry.occurredAt).slice(0, 7)));
  periodos.add(new Date().toISOString().slice(0, 7));

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <PageHeader
        eyebrow="Gestão"
        title="Financeiro e custos"
        description="Custo por sistema, despesas gerais, receitas e resultado líquido da BritosCode.Tech."
      />

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Custo por sistema", value: custoSistema, icon: TrendingDown },
          { label: "Custo geral", value: custoGeral, icon: Wallet },
          { label: "Receita total", value: receitaTotal, icon: TrendingUp },
          { label: "Lucro líquido final", value: lucroLiquido, icon: CircleDollarSign },
        ].map(({ label, value, icon: Icon }) => (
          <article key={label} className={cardClass}>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-zinc-400">{label}</p>
              <Icon className="size-4 text-brand" aria-hidden="true" />
            </div>
            <p className={`mt-2 text-2xl font-semibold ${value < 0 ? "text-rose-400" : "text-zinc-100"}`}>
              {toBRL(value)}
            </p>
          </article>
        ))}
      </section>

      <section className={cardClass}>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-semibold text-zinc-100">Balanço do período</h2>
            <p className="text-xs text-zinc-500">
              Receita manual + MRR de assinaturas ativas − custos por sistema − custos gerais.
            </p>
          </div>
          <form method="get" className="grid w-full gap-2 sm:w-auto sm:grid-cols-2">
            <select name="periodo" defaultValue={periodo} className={fieldClass}>
              <option value="">Todos os períodos</option>
              {[...periodos].sort().reverse().map((item) => (
                <option key={item} value={item}>
                  {item.slice(0, 4)}/{item.slice(5)}
                </option>
              ))}
            </select>
            <select name="sistema" defaultValue={sistemaFiltro} className={fieldClass}>
              <option value="">Todos os sistemas</option>
              {OFFICE_SYSTEMS.map((system) => (
                <option key={system.value} value={system.value}>{system.label}</option>
              ))}
            </select>
            <button className={`${subtleButtonClass} sm:col-span-2`}>Filtrar</button>
          </form>
        </div>

        <details className="mb-5 rounded-xl border border-zinc-800 p-3">
          <summary className="cursor-pointer text-sm font-medium text-brand">+ Novo lançamento</summary>
          <form action={criarFinancialEntryAction} className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            <select name="kind" className={fieldClass} defaultValue="COST_SYSTEM">
              {Object.entries(FINANCIAL_ENTRY_KIND_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
            <select name="systemSlug" className={fieldClass} defaultValue="bctech">
              {OFFICE_SYSTEMS.map((system) => (
                <option key={system.value} value={system.value}>{system.label}</option>
              ))}
            </select>
            <input name="description" required minLength={2} maxLength={200} placeholder="Descrição" className={fieldClass} />
            <input name="amount" required placeholder="Valor (ex.: 150,00)" className={fieldClass} />
            <input name="occurredAt" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} className={fieldClass} />
            <input name="notes" placeholder="Observações (opcional)" className={fieldClass} />
            <button className={`${buttonClass} sm:col-span-2 lg:col-span-3`}>Salvar lançamento</button>
          </form>
        </details>

        <div className="space-y-3">
          {entries.length ? entries.map((entry) => {
            const formId = `financial-entry-${entry.id}`;
            const dateValue = dateInput(entry.occurredAt);

            return (
              <article key={entry.id} className="rounded-xl border border-zinc-800 bg-background/40 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-medium text-zinc-100">{entry.description}</h3>
                    <p className="mt-1 text-xs text-zinc-500">
                      {FINANCIAL_ENTRY_KIND_LABELS[entry.kind]} · {officeSystemLabel(entry.systemSlug)} · {dateLabel(entry.occurredAt)}
                    </p>
                    {entry.notes ? <p className="mt-2 text-xs text-zinc-400">{entry.notes}</p> : null}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`font-semibold ${entry.kind === "REVENUE" ? "text-emerald-400" : "text-rose-300"}`}>
                      {toBRL(Number(entry.amount))}
                    </span>
                    <details className="text-xs">
                      <summary className={`${subtleButtonClass} cursor-pointer`}><Pencil className="size-3.5" aria-hidden="true" />Editar</summary>
                      <form action={atualizarFinancialEntryAction} className="mt-2 grid gap-2 rounded-xl border border-zinc-800 bg-background p-3 sm:grid-cols-2">
                        <input type="hidden" name="id" value={entry.id} />
                        <select name="kind" defaultValue={entry.kind} className={fieldClass}>
                          {Object.entries(FINANCIAL_ENTRY_KIND_LABELS).map(([value, label]) => (
                            <option key={value} value={value}>{label}</option>
                          ))}
                        </select>
                        <select name="systemSlug" defaultValue={entry.systemSlug ?? "bctech"} className={fieldClass}>
                          {OFFICE_SYSTEMS.map((system) => (
                            <option key={system.value} value={system.value}>{system.label}</option>
                          ))}
                        </select>
                        <input name="description" required defaultValue={entry.description} className={fieldClass} />
                        <input name="amount" required defaultValue={entry.amount.toString()} className={fieldClass} />
                        <input name="occurredAt" type="date" required defaultValue={dateValue} className={fieldClass} />
                        <input name="notes" defaultValue={entry.notes ?? ""} className={fieldClass} />
                        <button className={`${buttonClass} sm:col-span-2`}>Salvar alterações</button>
                      </form>
                    </details>
                    <form id={formId} action={excluirFinancialEntryAction}>
                      <input type="hidden" name="id" value={entry.id} />
                    </form>
                    <ConfirmDialogButton
                      triggerLabel="Excluir"
                      triggerClassName="text-xs font-medium text-rose-400 hover:text-rose-300"
                      title="Excluir lançamento"
                      message={`Tem certeza que deseja excluir o lançamento "${entry.description}"? Esta ação não pode ser desfeita.`}
                      formId={formId}
                    />
                  </div>
                </div>
              </article>
            );
          }) : (
            <p className="rounded-xl border border-dashed border-zinc-800 p-4 text-sm text-zinc-500">
              Nenhum lançamento no filtro selecionado.
            </p>
          )}
        </div>

        <p className="mt-5 text-xs text-zinc-500">
          MRR considerado no balanço: {toBRL(mrr)} em {assinaturas.length} assinatura{assinaturas.length === 1 ? "" : "s"} ativa{assinaturas.length === 1 ? "" : "s"}.
        </p>
      </section>
    </div>
  );
}
