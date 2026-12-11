import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";

import { AdminFlash } from "@/components/admin/admin-flash";
import { PageHeader } from "@/components/admin/page-header";
import { readStringParam } from "@/lib/admin/helpers";
import { getProductById } from "@/lib/admin/products";
import { formatDate } from "@/lib/utils";
import { updateProductAction } from "../actions";
import { ProductForm } from "../product-form";

export const dynamic = "force-dynamic";

type EditProductPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({
  params,
}: Pick<EditProductPageProps, "params">): Promise<Metadata> {
  const { id } = await params;
  const product = await getProductById(id);

  return {
    title: product ? `Editar · ${product.name}` : "Sistema não encontrado",
    robots: { index: false, follow: false },
  };
}

export default async function AdminEditProductPage({
  params,
  searchParams,
}: EditProductPageProps) {
  const { id } = await params;
  const query = await searchParams;
  const product = await getProductById(id);

  if (!product) {
    notFound();
  }

  const ok = readStringParam(query.ok);
  const erro = readStringParam(query.erro);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        eyebrow="Vitrine"
        title={product.name}
        description={`/sistemas/${product.slug} · atualizado em ${formatDate(
          product.updatedAt,
          { dateStyle: "short", timeStyle: "short" },
        )}`}
        actions={
          <>
            <Link
              href="/bc-core/produtos"
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 px-3 py-2 text-sm text-zinc-300 transition-colors hover:border-zinc-700 hover:text-zinc-100"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Voltar
            </Link>
            {product.published ? (
              <a
                href={`/sistemas/${product.slug}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-accent/30 bg-accent/10 px-3 py-2 text-sm font-medium text-accent transition-colors hover:border-accent/50"
              >
                <ExternalLink className="size-4" aria-hidden="true" />
                Ver na vitrine
              </a>
            ) : null}
          </>
        }
      />

      <AdminFlash ok={ok} erro={erro} />

      <div className="rounded-2xl border border-zinc-800 bg-surface p-5 sm:p-6">
        <ProductForm
          action={updateProductAction}
          product={product}
          submitLabel="Salvar sistema"
        />
      </div>
    </div>
  );
}
