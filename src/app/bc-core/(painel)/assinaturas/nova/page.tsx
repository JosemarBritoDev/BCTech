import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { PageHeader } from "@/components/admin/page-header";
import { readStringParam } from "@/lib/admin/helpers";
import { getClientOptions } from "@/lib/admin/clients";
import { getProductOptions } from "@/lib/admin/products";
import { createSubscriptionAction } from "../actions";
import { SubscriptionForm } from "../subscription-form";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Nova assinatura",
  description: "Cadastro de contrato recorrente BCTech.",
  robots: { index: false, follow: false },
};

type NewSubscriptionPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function AdminNewSubscriptionPage({
  searchParams,
}: NewSubscriptionPageProps) {
  const params = await searchParams;
  const defaultClientId = readStringParam(params.clientId);
  const [clients, products] = await Promise.all([
    getClientOptions(),
    getProductOptions(),
  ]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        eyebrow="Financeiro"
        title="Nova assinatura"
        description="Vincule um cliente a um sistema, defina o plano, o valor e o ciclo de vencimento."
        actions={
          <Link
            href="/bc-core/assinaturas"
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 px-3 py-2 text-sm text-zinc-300 transition-colors hover:border-zinc-700 hover:text-zinc-100"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Voltar
          </Link>
        }
      />

      <div className="rounded-2xl border border-zinc-800 bg-surface p-5 sm:p-6">
        <SubscriptionForm
          action={createSubscriptionAction}
          clients={clients}
          products={products}
          defaultClientId={defaultClientId}
          submitLabel="Criar assinatura"
        />
      </div>
    </div>
  );
}
