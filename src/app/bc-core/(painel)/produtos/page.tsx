import type { Metadata } from "next";
import Link from "next/link";
import {
  Boxes,
  ExternalLink,
  Pencil,
  Plus,
  Power,
} from "lucide-react";

import { AdminFlash } from "@/components/admin/admin-flash";
import { AdminDataError } from "@/components/admin/data-error";
import { EmptyState } from "@/components/admin/empty-state";
import { PageHeader } from "@/components/admin/page-header";
import { Pagination } from "@/components/admin/pagination";
import { ProductStatusBadge, PublishedBadge } from "@/components/admin/status-badges";
import { ProductIcon } from "@/components/product-icon";
import { readPageParam, readStringParam } from "@/lib/admin/helpers";
import { getProductsPage, type ProductsPage } from "@/lib/admin/products";
import { formatDate } from "@/lib/utils";
import { toggleProductPublishedAction } from "./actions";
import { logServerError } from "@/lib/security/log";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Produtos",
  description: "Catálogo de sistemas da vitrine BCTech.",
  robots: { index: false, follow: false },
};

type ProductsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function AdminProductsPage({
  searchParams,
}: ProductsPageProps) {
  const params = await searchParams;
  const page = readPageParam(params.page);
  const ok = readStringParam(params.ok);
  const erro = readStringParam(params.erro);

  let data: ProductsPage;

  try {
    data = await getProductsPage(page);
  } catch (error) {
    logServerError("[admin] Falha ao listar produtos:", error);
    return <AdminDataError />;
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        eyebrow="Vitrine"
        title="Produtos"
        description="Crie, edite e controle a publicação dos sistemas exibidos na Home e nas páginas públicas."
        actions={
          <Link
            href="/bc-core/produtos/novo"
            className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand/90"
          >
            <Plus className="size-4" aria-hidden="true" />
            Novo sistema
          </Link>
        }
      />

      <AdminFlash ok={ok} erro={erro} />

      {data.items.length === 0 ? (
        <EmptyState
          icon={Boxes}
          title="Nenhum sistema cadastrado"
          description="Cadastre o primeiro sistema para exibi-lo na vitrine pública."
          action={
            <Link
              href="/bc-core/produtos/novo"
              className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand/90"
            >
              <Plus className="size-4" aria-hidden="true" />
              Criar sistema
            </Link>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <caption className="sr-only">
                Sistemas cadastrados no catálogo BCTech
              </caption>
              <thead className="border-b border-zinc-800 bg-surface-elevated/60 text-xs uppercase tracking-[0.14em] text-zinc-500">
                <tr>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Sistema
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Estágio
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Vitrine
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Atualizado
                  </th>
                  <th scope="col" className="px-5 py-3 text-right font-medium">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {data.items.map((product) => (
                  <tr
                    key={product.id}
                    className="transition-colors hover:bg-surface-elevated/40"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-zinc-800 bg-surface-elevated text-brand">
                          <ProductIcon
                            slug={product.slug}
                            className="size-5"
                          />
                        </span>
                        <div className="min-w-0">
                          <Link
                            href={`/bc-core/produtos/${product.id}`}
                            className="font-medium text-zinc-100 transition-colors hover:text-brand"
                          >
                            {product.name}
                          </Link>
                          <p className="mt-0.5 font-mono text-[11px] text-zinc-500">
                            /sistemas/{product.slug}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <ProductStatusBadge status={product.status} />
                    </td>
                    <td className="px-5 py-4">
                      <PublishedBadge published={product.published} />
                    </td>
                    <td className="px-5 py-4 text-xs text-zinc-400">
                      {formatDate(product.updatedAt, {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                      })}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={`/bc-core/produtos/${product.id}`}
                          aria-label={`Editar ${product.name}`}
                          title="Editar"
                          className="grid size-8 place-items-center rounded-lg border border-zinc-800 text-zinc-400 transition-colors hover:border-brand/40 hover:text-brand"
                        >
                          <Pencil className="size-4" aria-hidden="true" />
                        </Link>

                        {product.published ? (
                          <a
                            href={`/sistemas/${product.slug}`}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`Ver ${product.name} na vitrine`}
                            title="Ver na vitrine"
                            className="grid size-8 place-items-center rounded-lg border border-zinc-800 text-zinc-400 transition-colors hover:border-accent/40 hover:text-accent"
                          >
                            <ExternalLink
                              className="size-4"
                              aria-hidden="true"
                            />
                          </a>
                        ) : null}

                        <form action={toggleProductPublishedAction}>
                          <input type="hidden" name="id" value={product.id} />
                          <input
                            type="hidden"
                            name="nextPublished"
                            value={String(!product.published)}
                          />
                          <button
                            type="submit"
                            aria-label={
                              product.published
                                ? `Despublicar ${product.name}`
                                : `Publicar ${product.name}`
                            }
                            title={
                              product.published
                                ? "Despublicar da vitrine"
                                : "Publicar na vitrine"
                            }
                            className="grid size-8 place-items-center rounded-lg border border-zinc-800 text-zinc-400 transition-colors hover:border-amber-500/40 hover:text-amber-700 dark:hover:text-amber-300"
                          >
                            <Power className="size-4" aria-hidden="true" />
                          </button>
                        </form>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            basePath="/bc-core/produtos"
            page={data.page}
            totalPages={data.totalPages}
            total={data.total}
            pageSize={data.pageSize}
          />
        </div>
      )}
    </div>
  );
}
