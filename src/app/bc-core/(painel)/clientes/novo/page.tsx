import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { PageHeader } from "@/components/admin/page-header";
import { createClientAction } from "../actions";
import { ClientForm } from "../client-form";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Novo cliente",
  description: "Cadastro de cliente BCTech.",
  robots: { index: false, follow: false },
};

export default function AdminNewClientPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        eyebrow="Carteira"
        title="Novo cliente"
        description="Cadastre a empresa para vincular assinaturas e chamados de suporte."
        actions={
          <Link
            href="/bc-core/clientes"
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 px-3 py-2 text-sm text-zinc-300 transition-colors hover:border-zinc-700 hover:text-zinc-100"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Voltar
          </Link>
        }
      />

      <div className="rounded-2xl border border-zinc-800 bg-surface p-5 sm:p-6">
        <ClientForm action={createClientAction} submitLabel="Criar cliente" />
      </div>
    </div>
  );
}
