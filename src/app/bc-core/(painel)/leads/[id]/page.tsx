import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  CalendarClock,
  Mail,
  MessageCircle,
  Phone,
  Trash2,
} from "lucide-react";

import { AdminFlash } from "@/components/admin/admin-flash";
import { ConfirmDialogButton } from "@/components/admin/confirm-dialog-button";
import { PageHeader } from "@/components/admin/page-header";
import { LeadStatusBadge } from "@/components/admin/status-badges";
import {
  leadWhatsAppHref,
  readStringParam,
} from "@/lib/admin/helpers";
import { getLeadById } from "@/lib/admin/leads";
import { formatDate } from "@/lib/utils";
import { deleteLeadAction } from "../actions";
import { LeadDetailForm } from "./lead-detail-form";

export const dynamic = "force-dynamic";

type LeadDetailPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({
  params,
}: Pick<LeadDetailPageProps, "params">): Promise<Metadata> {
  const { id } = await params;
  const lead = await getLeadById(id);

  return {
    title: lead ? `Lead · ${lead.name}` : "Lead não encontrado",
    robots: { index: false, follow: false },
  };
}

export default async function AdminLeadDetailPage({
  params,
  searchParams,
}: LeadDetailPageProps) {
  const { id } = await params;
  const query = await searchParams;
  const lead = await getLeadById(id);

  if (!lead) {
    notFound();
  }

  const ok = readStringParam(query.ok);
  const erro = readStringParam(query.erro);
  const whatsapp = leadWhatsAppHref(lead.phone, lead.name);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        eyebrow="Lead"
        title={lead.name}
        description={`Recebido em ${formatDate(lead.createdAt, {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })}`}
        actions={
          <Link
            href="/bc-core/leads"
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 px-3 py-2 text-sm text-zinc-300 transition-colors hover:border-zinc-700 hover:text-zinc-100"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Voltar para leads
          </Link>
        }
      />

      <AdminFlash ok={ok} erro={erro} />

      <div className="grid gap-6 lg:grid-cols-[1fr_0.9fr]">
        <section className="space-y-4 rounded-2xl border border-zinc-800 bg-surface p-5">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-zinc-100">
              Dados do contato
            </h3>
            <LeadStatusBadge status={lead.status} />
          </div>

          <dl className="space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 size-4 shrink-0 text-zinc-500" aria-hidden="true" />
              <div>
                <dt className="text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                  E-mail
                </dt>
                <dd className="mt-1">
                  <a
                    href={`mailto:${lead.email}`}
                    className="text-zinc-300 transition-colors hover:text-brand"
                  >
                    {lead.email}
                  </a>
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Phone className="mt-0.5 size-4 shrink-0 text-zinc-500" aria-hidden="true" />
              <div>
                <dt className="text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                  WhatsApp
                </dt>
                <dd className="mt-1 text-zinc-300">
                  {lead.phone ?? "Não informado"}
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Building2 className="mt-0.5 size-4 shrink-0 text-zinc-500" aria-hidden="true" />
              <div>
                <dt className="text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                  Empresa / igreja
                </dt>
                <dd className="mt-1 text-zinc-300">
                  {lead.company ?? "Não informada"}
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <CalendarClock className="mt-0.5 size-4 shrink-0 text-zinc-500" aria-hidden="true" />
              <div>
                <dt className="text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                  Sistema de interesse
                </dt>
                <dd className="mt-1 text-zinc-300">
                  {lead.productName ?? "Ainda não definido"}
                </dd>
              </div>
            </div>
          </dl>

          <div className="border-t border-zinc-800/70 pt-4">
            <p className="text-[11px] uppercase tracking-[0.14em] text-zinc-500">
              Mensagem do lead
            </p>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-zinc-300">
              {lead.message ?? "Nenhuma mensagem enviada."}
            </p>
          </div>

          <div className="border-t border-zinc-800/70 pt-4">
            <p className="text-[11px] uppercase tracking-[0.14em] text-zinc-500">
              Última atualização
            </p>
            <p className="mt-1 text-sm text-zinc-400">
              {formatDate(lead.updatedAt, {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-zinc-800/70 pt-4">
            {whatsapp ? (
              <a
                href={whatsapp}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-accent/30 bg-accent/10 px-4 py-2.5 text-sm font-medium text-accent transition-colors hover:border-accent/50"
              >
                <MessageCircle className="size-4" aria-hidden="true" />
                Abrir WhatsApp
              </a>
            ) : null}

            <form id={`form-excluir-lead-${lead.id}`} action={deleteLeadAction}>
              <input type="hidden" name="id" value={lead.id} />
            </form>
            <ConfirmDialogButton
              formId={`form-excluir-lead-${lead.id}`}
              title="Excluir lead"
              message={`Tem certeza que deseja excluir o lead ${lead.name}? Esta ação não pode ser desfeita.`}
              confirmLabel="Excluir definitivamente"
              triggerClassName="inline-flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/5 px-4 py-2.5 text-sm font-medium text-red-700 transition-colors hover:border-red-500/50 dark:border-red-400/30 dark:bg-red-400/5 dark:text-red-300"
              triggerLabel={
                <>
                  <Trash2 className="size-4" aria-hidden="true" />
                  Excluir lead
                </>
              }
            />
          </div>
        </section>

        <section className="space-y-4 rounded-2xl border border-zinc-800 bg-surface p-5">
          <div>
            <h3 className="text-sm font-semibold text-zinc-100">
              Atendimento interno
            </h3>
            <p className="mt-1 text-xs text-zinc-500">
              Atualize o funil e registre o histórico. As observações não são
              visíveis para o lead.
            </p>
          </div>

          <LeadDetailForm
            leadId={lead.id}
            defaultStatus={lead.status}
            defaultNotes={lead.internalNotes}
            whatsappHref={whatsapp}
          />
        </section>
      </div>
    </div>
  );
}
