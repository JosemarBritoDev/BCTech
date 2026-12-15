import Link from "next/link";
import { Eye, Flame, MessageCircle } from "lucide-react";

import { StatusBadge } from "@/components/status-badge";
import type { ProspeccaoLeadStatus } from "@/generated/prisma/enums";
import {
  buildProspeccaoHref,
  formatarDataHora,
  formatarTelefone,
  PROSPECCAO_MODO_LABELS,
  PROSPECCAO_ORIGEM_LABELS,
  prospeccaoLeadStatusMeta,
  whatsAppHref,
  type ProspeccaoLeadListItem,
} from "@/lib/admin/prospeccao-ui";
import { cn } from "@/lib/utils";

type LeadFunnelProps = {
  leads: ProspeccaoLeadListItem[];
  sistemaAtualId: string | null;
  campanhaAtualId: string | null;
  statusAtual: ProspeccaoLeadStatus | null;
  page: number;
};

export function LeadFunnel({
  leads,
  sistemaAtualId,
  campanhaAtualId,
  statusAtual,
  page,
}: LeadFunnelProps) {
  return (
    <>
      <div className="hidden overflow-hidden lg:block">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1080px] text-left text-sm">
            <caption className="sr-only">
              Leads da prospecção B2B com sistema, cidade, status, modo de
              atendimento e última interação
            </caption>
            <thead className="border-b border-zinc-800 bg-surface-elevated/60 text-[11px] uppercase tracking-wide text-zinc-500">
              <tr>
                <th scope="col" className="px-5 py-3 font-medium">
                  Empresa
                </th>
                <th scope="col" className="px-5 py-3 font-medium">
                  Contato
                </th>
                <th scope="col" className="px-5 py-3 font-medium">
                  Campanha
                </th>
                <th scope="col" className="px-5 py-3 font-medium">
                  Cidade / nicho
                </th>
                <th scope="col" className="px-5 py-3 font-medium">
                  Status
                </th>
                <th scope="col" className="px-5 py-3 font-medium">
                  Modo
                </th>
                <th scope="col" className="px-5 py-3 font-medium">
                  Última interação
                </th>
                <th scope="col" className="px-5 py-3 text-right font-medium">
                  Abrir
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {leads.map((lead) => {
                const meta = prospeccaoLeadStatusMeta[lead.status];
                const quente = lead.status === "QUENTE_PROPOSTA";
                const bloqueado = lead.status === "BLACKLIST";
                const href = buildProspeccaoHref({
                  sistema: sistemaAtualId,
                  campanha: campanhaAtualId,
                  status: statusAtual,
                  page,
                  lead: lead.id,
                });
                const whatsapp = whatsAppHref(lead.telefone);

                return (
                  <tr
                    key={lead.id}
                    className={cn(
                      "relative transition-colors hover:bg-surface-elevated/40",
                      quente && "bg-brand/[0.04]",
                      bloqueado && "bg-red-500/[0.03]",
                    )}
                  >
                    <td className="relative px-5 py-4">
                      <Link
                        href={href}
                        aria-label={`Abrir conversa de ${lead.nomeEmpresa}`}
                        className="font-medium text-zinc-100 outline-offset-4 after:absolute after:inset-0 after:content-[''] hover:text-brand focus-visible:text-brand"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          {lead.nomeEmpresa}
                          {quente ? (
                            <Flame
                              className="size-3.5 text-brand"
                              aria-hidden="true"
                            />
                          ) : null}
                        </span>
                      </Link>
                      <p className="mt-1 line-clamp-2 max-w-xs text-xs leading-relaxed text-zinc-500">
                        {lead.ganchoAbordagem ?? "Sem gancho registrado."}
                      </p>
                    </td>
                    <td className="relative z-10 px-5 py-4">
                      {whatsapp ? (
                        <a
                          href={whatsapp}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Abrir WhatsApp de ${lead.nomeEmpresa}`}
                          className="inline-flex items-center gap-1.5 rounded-md text-xs text-zinc-300 transition-colors hover:text-accent"
                        >
                          <MessageCircle
                            className="size-3.5"
                            aria-hidden="true"
                          />
                          {formatarTelefone(lead.telefone)}
                        </a>
                      ) : (
                        <span className="text-xs text-zinc-400">
                          {formatarTelefone(lead.telefone)}
                        </span>
                      )}
                      <p className="mt-0.5 text-[11px] text-zinc-500">
                        {PROSPECCAO_ORIGEM_LABELS[lead.origem]}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-xs font-medium text-zinc-200">
                        {lead.campanha.sistema.nome}
                      </p>
                      <p className="mt-0.5 text-[11px] text-zinc-500">
                        {lead.campanha.nome}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-xs text-zinc-300">
                        {lead.campanha.cidade}
                      </p>
                      <p
                        className="mt-0.5 max-w-44 truncate text-[11px] text-zinc-500"
                        title={lead.campanha.nichoBusca}
                      >
                        {lead.campanha.nichoBusca}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge label={meta.label} tone={meta.tone} />
                      {bloqueado ? (
                        <p className="mt-1 text-[10px] text-red-700 dark:text-red-300">
                          Sem envio
                        </p>
                      ) : null}
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge
                        label={PROSPECCAO_MODO_LABELS[lead.modoAtendimento]}
                        tone={lead.modoAtendimento === "IA" ? "brand" : "amber"}
                        withDot={false}
                      />
                    </td>
                    <td className="px-5 py-4 text-[11px] text-zinc-400">
                      {lead.ultimaInteracao
                        ? formatarDataHora(lead.ultimaInteracao)
                        : "Sem interação"}
                    </td>
                    <td className="relative z-10 px-5 py-4 text-right">
                      <Link
                        href={href}
                        aria-label={`Abrir conversa de ${lead.nomeEmpresa}`}
                        className="inline-grid size-9 place-items-center rounded-lg border border-zinc-800 text-zinc-400 transition-colors hover:border-brand/40 hover:text-brand"
                      >
                        <Eye className="size-4" aria-hidden="true" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="divide-y divide-zinc-800 lg:hidden">
        {leads.map((lead) => {
          const meta = prospeccaoLeadStatusMeta[lead.status];
          const quente = lead.status === "QUENTE_PROPOSTA";
          const bloqueado = lead.status === "BLACKLIST";
          const href = buildProspeccaoHref({
            sistema: sistemaAtualId,
            campanha: campanhaAtualId,
            status: statusAtual,
            page,
            lead: lead.id,
          });
          const whatsapp = whatsAppHref(lead.telefone);

          return (
            <article
              key={lead.id}
              className={cn(
                "relative p-4 transition-colors",
                quente && "bg-brand/[0.04]",
                bloqueado && "bg-red-500/[0.03]",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="min-w-0 text-sm font-semibold text-zinc-100">
                  <Link
                    href={href}
                    aria-label={`Abrir conversa de ${lead.nomeEmpresa}`}
                    className="inline-flex items-center gap-1.5 outline-offset-4 after:absolute after:inset-0 after:content-[''] hover:text-brand focus-visible:text-brand"
                  >
                    {lead.nomeEmpresa}
                    {quente ? (
                      <Flame
                        className="size-3.5 shrink-0 text-brand"
                        aria-hidden="true"
                      />
                    ) : null}
                  </Link>
                </h3>
                <StatusBadge label={meta.label} tone={meta.tone} />
              </div>

              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-zinc-500">
                {lead.ganchoAbordagem ?? "Sem gancho registrado."}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-zinc-400">
                {whatsapp ? (
                  <a
                    href={whatsapp}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Abrir WhatsApp de ${lead.nomeEmpresa}`}
                    className="relative z-10 inline-flex items-center gap-1.5 text-zinc-300 hover:text-accent"
                  >
                    <MessageCircle
                      className="size-3.5"
                      aria-hidden="true"
                    />
                    {formatarTelefone(lead.telefone)}
                  </a>
                ) : (
                  <span>{formatarTelefone(lead.telefone)}</span>
                )}
                <StatusBadge
                  label={PROSPECCAO_MODO_LABELS[lead.modoAtendimento]}
                  tone={lead.modoAtendimento === "IA" ? "brand" : "amber"}
                  withDot={false}
                />
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-zinc-500">
                <span className="font-medium text-zinc-300">
                  {lead.campanha.sistema.nome}
                </span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{lead.campanha.nome}</span>
                <span aria-hidden="true">·</span>
                <span className="truncate">
                  {lead.campanha.cidade} — {lead.campanha.nichoBusca}
                </span>
              </div>

              <p className="mt-2 text-[11px] text-zinc-500">
                Última interação:{" "}
                <span className="text-zinc-400">
                  {lead.ultimaInteracao
                    ? formatarDataHora(lead.ultimaInteracao)
                    : "Sem interação"}
                </span>
              </p>

              {bloqueado ? (
                <p className="mt-2 text-[11px] font-medium text-red-700 dark:text-red-300">
                  Lead na blacklist: nenhum envio será feito.
                </p>
              ) : null}
            </article>
          );
        })}
      </div>
    </>
  );
}
