import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { PageHeader } from "@/components/admin/page-header";
import { requireAdmin } from "@/lib/auth/session";
import { criarProdutoAfiliavelAction } from "../actions";
import { ProdutoAfiliavelForm } from "../sistema-form";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Novo sistema afiliável",
  description: "Cadastro de um novo sistema no Programa de Parceiros.",
  robots: { index: false, follow: false },
};

export default async function NovoSistemaAfiliavelPage() {
  await requireAdmin();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        eyebrow="Programa de parceiros · Sistemas"
        title="Novo sistema afiliável"
        description="O sistema entra imediatamente na página pública /parceiros quando marcado como ativo, com as faixas de comissão e regras definidas abaixo."
        actions={
          <Link
            href="/bc-core/parceiros/sistemas"
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 px-3 py-2 text-sm text-zinc-300 transition-colors hover:border-zinc-700 hover:text-zinc-100"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Voltar
          </Link>
        }
      />

      <div className="rounded-2xl border border-zinc-800 bg-surface p-5 sm:p-6">
        <ProdutoAfiliavelForm
          action={criarProdutoAfiliavelAction}
          submitLabel="Cadastrar sistema"
        />
      </div>
    </div>
  );
}
