import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { PageHeader } from "@/components/admin/page-header";
import { readStringParam } from "@/lib/admin/helpers";
import { getClientOptions } from "@/lib/admin/clients";
import { getProductOptions } from "@/lib/admin/products";
import { createTicketAction } from "../actions";
import { TicketForm } from "../ticket-form";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Novo chamado",
  description: "Abertura de chamado de suporte BCTech.",
  robots: { index: false, follow: false },
};

type NewTicketPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function AdminNewTicketPage({
  searchParams,
}: NewTicketPageProps) {
  const params = await searchParams;
  const defaultClientId = readStringParam(params.clientId);
  const [clients, products] = await Promise.all([
    getClientOptions(),
    getProductOptions(),
  ]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        eyebrow="Suporte"
        title="Novo chamado"
        description="Registre a solicitação do cliente, defina a prioridade e acompanhe até a resolução."
        actions={
          <Link
            href="/bc-core/tickets"
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 px-3 py-2 text-sm text-zinc-300 transition-colors hover:border-zinc-700 hover:text-zinc-100"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Voltar
          </Link>
        }
      />

      <div className="rounded-2xl border border-zinc-800 bg-surface p-5 sm:p-6">
        <TicketForm
          action={createTicketAction}
          clients={clients}
          products={products}
          defaultClientId={defaultClientId}
          submitLabel="Criar chamado"
        />
      </div>
    </div>
  );
}
