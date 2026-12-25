import type { Metadata } from "next";
import Link from "next/link";
import { Boxes, Pencil, Plus } from "lucide-react";

import { AdminDataError } from "@/components/admin/data-error";
import { AdminFlash } from "@/components/admin/admin-flash";
import { EmptyState } from "@/components/admin/empty-state";
import { PageHeader } from "@/components/admin/page-header";
import { StatusBadge } from "@/components/status-badge";
import { readStringParam } from "@/lib/admin/helpers";
import { requireAdmin } from "@/lib/auth/session";
import { rotuloFaixaCurto } from "@/lib/parceiros/calc";
import {
  listarTodosProdutosAfiliaveis,
  type ProdutoAfiliavelDetalhe,
} from "@/lib/parceiros/catalogo";
import { logServerError } from "@/lib/security/log";
import { formatCurrency, formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sistemas afiliáveis",
  description: "Catálogo dinâmico de sistemas do Programa de Parceiros.",
  robots: { index: false, follow: false },
};

type SistemasPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

type ProdutoLista = ProdutoAfiliavelDetalhe & {
  totalParceiros: number;
  totalIndicacoes: number;
};

export default async function AdminSistemasAfiliablesPage({
  searchParams,
}: SistemasPageProps) {
  await requireAdmin();
  const params = await searchParams;
  const ok = readStringParam(params.ok);
  const erro = readStringParam(params.erro);

  let produtos: ProdutoLista[] = [];
  let erroCarga = false;

  try {
    produtos = await listarTodosProdutosAfiliaveis();
  } catch (error) {
    erroCarga = true;
    logServerError("[admin] Falha ao listar sistemas afiliáveis:", error);
  }

  if (erroCarga) {
    return <AdminDataError />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Programa de parceiros"
        title="Sistemas afiliáveis"
        description="Cadastre novos sistemas sem alterar código. Os sistemas ativos aparecem automaticamente na página pública /parceiros, nas faixas, no simulador e no cadastro de parceiros."
        actions={
          <Link
            href="/bc-core/parceiros/sistemas/novo"
            className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand/90"
          >
            <Plus className="size-4" aria-hidden="true" />
            Novo sistema
          </Link>
        }
      />

      <AdminFlash ok={ok} erro={erro} />

      {produtos.length === 0 ? (
        <EmptyState
          icon={Boxes}
          title="Nenhum sistema afiliável cadastrado"
          description="Cadastre o primeiro sistema para exibir as faixas de comissão e permitir indicações de parceiros."
          action={
            <Link
              href="/bc-core/parceiros/sistemas/novo"
              className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand/90"
            >
              <Plus className="size-4" aria-hidden="true" />
              Cadastrar sistema
            </Link>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left text-sm">
              <caption className="sr-only">
                Sistemas afiliáveis cadastrados no programa de parceiros
              </caption>
              <thead className="border-b border-zinc-800 bg-surface-elevated/60 text-[11px] uppercase tracking-[0.12em] text-zinc-500">
                <tr>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Sistema
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Ticket base
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Faixas
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Regras
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Uso
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Status
                  </th>
                  <th scope="col" className="px-5 py-3 text-right font-medium">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {produtos.map((produto) => (
                  <tr
                    key={produto.id}
                    className="transition-colors hover:bg-surface-elevated/40"
                  >
                    <td className="px-5 py-4">
                      <Link
                        href={`/bc-core/parceiros/sistemas/${produto.id}`}
                        className="font-medium text-zinc-100 transition-colors hover:text-brand"
                      >
                        {produto.nome}
                      </Link>
                      <p className="mt-0.5 font-mono text-[11px] text-zinc-500">
                        {produto.slug}
                      </p>
                      <p className="mt-0.5 text-xs text-zinc-400">
                        {produto.segmento}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-medium text-zinc-100">
                        {formatCurrency(produto.ticketBase)}
                      </p>
                      <a
                        href={produto.urlDestino}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-0.5 block max-w-[180px] truncate text-[11px] text-zinc-500 transition-colors hover:text-brand"
                        title={produto.urlDestino}
                      >
                        {produto.urlDestino}
                      </a>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap gap-1">
                        {produto.degraus.map((degrau) => (
                          <span
                            key={`${degrau.min}-${degrau.max ?? "inf"}`}
                            className="inline-flex items-center gap-1 rounded-full border border-zinc-800 px-2 py-0.5 text-[11px] text-zinc-300"
                          >
                            {rotuloFaixaCurto(degrau)}
                            <span className="text-brand">
                              {degrau.percentual}%
                            </span>
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-xs text-zinc-400">
                      <p>{produto.mesesVigencia} meses de vigência</p>
                      <p className="mt-0.5">
                        Cookie de {produto.diasCookie} dias
                      </p>
                      <p className="mt-0.5 max-w-[200px] text-zinc-500">
                        {produto.regraUnidade}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-xs text-zinc-400">
                      <p>{produto.totalParceiros} vínculo(s)</p>
                      <p className="mt-0.5">
                        {produto.totalIndicacoes} indicação(ões)
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge
                        label={produto.ativo ? "Ativo" : "Inativo"}
                        tone={produto.ativo ? "accent" : "zinc"}
                      />
                      <p className="mt-1.5 text-[11px] text-zinc-500">
                        {formatDate(produto.updatedAt)}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end">
                        <Link
                          href={`/bc-core/parceiros/sistemas/${produto.id}`}
                          aria-label={`Editar ${produto.nome}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:border-brand/40 hover:text-brand"
                        >
                          <Pencil className="size-3.5" aria-hidden="true" />
                          Editar
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
