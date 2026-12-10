import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { AdminFlash } from "@/components/admin/admin-flash";
import { PageHeader } from "@/components/admin/page-header";
import { readStringParam } from "@/lib/admin/helpers";
import { getClientOptions } from "@/lib/admin/clients";
import { getProductOptions } from "@/lib/admin/products";
import { getSubscriptionById } from "@/lib/admin/subscriptions";
import { subscriptionStatusMeta } from "@/lib/admin/labels";
import { formatCurrency } from "@/lib/utils";
import { updateSubscriptionAction } from "../actions";
import { SubscriptionForm } from "../subscription-form";

export const dynamic = "force-dynamic";

type EditSubscriptionPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({
  params,
}: Pick<EditSubscriptionPageProps, "params">): Promise<Metadata> {
  const { id } = await params;
  const subscription = await getSubscriptionById(id);

  return {
    title: subscription
      ? `Editar assinatura · ${subscription.clientName}`
      : "Assinatura não encontrada",
    robots: { index: false, follow: false },
  };
}

export default async function AdminEditSubscriptionPage({
  params,
  searchParams,
}: EditSubscriptionPageProps) {
  const { id } = await params;
  const query = await searchParams;
  const subscription = await getSubscriptionById(id);

  if (!subscription) {
    notFound();
  }

  const [clients, products] = await Promise.all([
    getClientOptions(),
    getProductOptions(),
  ]);

  const ok = readStringParam(query.ok);
  const erro = readStringParam(query.erro);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        eyebrow="Financeiro"
        title={`Assinatura · ${subscription.clientName}`}
        description={`${subscription.productName} · ${subscription.planName} · ${formatCurrency(
          subscription.amount,
          { minimumFractionDigits: 2 },
        )} · ${subscriptionStatusMeta[subscription.status].label}`}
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

      <AdminFlash ok={ok} erro={erro} />

      <div className="rounded-2xl border border-zinc-800 bg-surface p-5 sm:p-6">
        <SubscriptionForm
          action={updateSubscriptionAction}
          clients={clients}
          products={products}
          subscription={subscription}
          submitLabel="Salvar assinatura"
        />
      </div>
    </div>
  );
}
