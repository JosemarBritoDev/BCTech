import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { AdminFlash } from "@/components/admin/admin-flash";
import { PageHeader } from "@/components/admin/page-header";
import { readStringParam } from "@/lib/admin/helpers";
import { getClientById } from "@/lib/admin/clients";
import { updateClientAction } from "../../actions";
import { ClientForm } from "../../client-form";

export const dynamic = "force-dynamic";

type EditClientPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({
  params,
}: Pick<EditClientPageProps, "params">): Promise<Metadata> {
  const { id } = await params;
  const client = await getClientById(id);

  return {
    title: client ? `Editar · ${client.name}` : "Cliente não encontrado",
    robots: { index: false, follow: false },
  };
}

export default async function AdminEditClientPage({
  params,
  searchParams,
}: EditClientPageProps) {
  const { id } = await params;
  const query = await searchParams;
  const client = await getClientById(id);

  if (!client) {
    notFound();
  }

  const ok = readStringParam(query.ok);
  const erro = readStringParam(query.erro);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        eyebrow="Carteira"
        title={`Editar ${client.name}`}
        description="Atualize os dados cadastrais do cliente."
        actions={
          <Link
            href={`/bc-core/clientes/${client.id}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 px-3 py-2 text-sm text-zinc-300 transition-colors hover:border-zinc-700 hover:text-zinc-100"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Voltar para a ficha
          </Link>
        }
      />

      <AdminFlash ok={ok} erro={erro} />

      <div className="rounded-2xl border border-zinc-800 bg-surface p-5 sm:p-6">
        <ClientForm
          action={updateClientAction}
          client={client}
          submitLabel="Salvar cliente"
        />
      </div>
    </div>
  );
}
