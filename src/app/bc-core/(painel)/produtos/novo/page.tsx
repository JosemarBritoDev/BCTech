import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { PageHeader } from "@/components/admin/page-header";
import { createProductAction } from "../actions";
import { ProductForm } from "../product-form";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Novo sistema",
  description: "Cadastro de um novo sistema na vitrine BCTech.",
  robots: { index: false, follow: false },
};

export default function AdminNewProductPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        eyebrow="Vitrine"
        title="Novo sistema"
        description="Preencha os dados comerciais. Ao publicar, a Home e a página do sistema são revalidadas automaticamente."
        actions={
          <Link
            href="/bc-core/produtos"
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 px-3 py-2 text-sm text-zinc-300 transition-colors hover:border-zinc-700 hover:text-zinc-100"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Voltar
          </Link>
        }
      />

      <div className="rounded-2xl border border-zinc-800 bg-surface p-5 sm:p-6">
        <ProductForm
          action={createProductAction}
          submitLabel="Criar sistema"
        />
      </div>
    </div>
  );
}
