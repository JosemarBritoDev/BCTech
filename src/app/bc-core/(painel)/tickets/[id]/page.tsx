import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2 } from "lucide-react";

import { AdminFlash } from "@/components/admin/admin-flash";
import { PageHeader } from "@/components/admin/page-header";
import { readStringParam, toProtocol } from "@/lib/admin/helpers";
import { getClientOptions } from "@/lib/admin/clients";
import { getProductOptions } from "@/lib/admin/products";
import { getTicketById } from "@/lib/admin/tickets";
import {
  ticketPriorityMeta,
  ticketStatusMeta,
} from "@/lib/admin/labels";
import { formatDate } from "@/lib/utils";
import { resolveTicketAction, updateTicketAction } from "../actions";
import { TicketForm } from "../ticket-form";

export const dynamic = "force-dynamic";

type EditTicketPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({
  params,
}: Pick<EditTicketPageProps, "params">): Promise<Metadata> {
  const { id } = await params;
  const ticket = await getTicketById(id);

  return {
    title: ticket ? `Chamado · ${ticket.title}` : "Chamado não encontrado",
    robots: { index: false, follow: false },
  };
}

export default async function AdminEditTicketPage({
  params,
  searchParams,
}: EditTicketPageProps) {
  const { id } = await params;
  const query = await searchParams;
  const ticket = await getTicketById(id);

  if (!ticket) {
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
        eyebrow={`Chamado ${toProtocol(ticket.id)}`}
        title={ticket.title}
        description={`${ticket.clientName} · ${ticket.productName} · ${ticketStatusMeta[ticket.status].label} · prioridade ${ticketPriorityMeta[ticket.priority].label.toLowerCase()} · aberto em ${formatDate(
          ticket.createdAt,
          {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          },
        )}`}
        actions={
          <>
            <Link
              href="/bc-core/tickets"
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 px-3 py-2 text-sm text-zinc-300 transition-colors hover:border-zinc-700 hover:text-zinc-100"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Voltar
            </Link>
            {ticket.status !== "RESOLVED" ? (
              <form action={resolveTicketAction}>
                <input type="hidden" name="id" value={ticket.id} />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-accent/30 bg-accent/10 px-3 py-2 text-sm font-medium text-accent transition-colors hover:border-accent/50"
                >
                  <CheckCircle2 className="size-4" aria-hidden="true" />
                  Marcar como resolvido
                </button>
              </form>
            ) : null}
          </>
        }
      />

      <AdminFlash ok={ok} erro={erro} />

      <div className="rounded-2xl border border-zinc-800 bg-surface p-5 sm:p-6">
        <TicketForm
          action={updateTicketAction}
          clients={clients}
          products={products}
          ticket={ticket}
          submitLabel="Salvar chamado"
        />
      </div>
    </div>
  );
}
