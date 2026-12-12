"use client";

import { useCallback } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  Bot,
  Flame,
  LockKeyhole,
  MessageCircle,
  UserRound,
  X,
} from "lucide-react";

import { StatusBadge } from "@/components/status-badge";
import type {
  ProspeccaoLeadStatus,
  ProspeccaoMensagemAutor,
  ProspeccaoMensagemDirecao,
  ProspeccaoModoAtendimento,
} from "@/generated/prisma/enums";
import {
  formatarDataHora,
  formatarTelefone,
  PROSPECCAO_AUTOR_LABELS,
  prospeccaoLeadStatusMeta,
  whatsAppHref,
} from "@/lib/admin/prospeccao-ui";
import { cn } from "@/lib/utils";
import {
  assumirConversaAction,
  devolverParaIAAction,
} from "./actions";
import { useDialogBehavior } from "./modal";

export type LeadDrawerMensagem = {
  id: string;
  direcao: ProspeccaoMensagemDirecao;
  autor: ProspeccaoMensagemAutor;
  conteudo: string;
  criadoEm: string;
};

export type LeadDrawerData = {
  id: string;
  nomeEmpresa: string;
  telefone: string;
  endereco: string | null;
  siteUrl: string | null;
  ganchoAbordagem: string | null;
  status: ProspeccaoLeadStatus;
  modoAtendimento: ProspeccaoModoAtendimento;
  pausadoAte: string | null;
  pausadoAtivo: boolean;
  ultimaInteracao: string | null;
  campanha: {
    nome: string;
    cidade: string;
    nichoBusca: string;
    sistema: { id: string; nome: string; slug: string };
  };
  mensagens: LeadDrawerMensagem[];
};

type LeadDrawerProps = {
  lead: LeadDrawerData;
  returnTo: string;
  closeHref: string;
  erro: string | null;
};

export function LeadDrawer({
  lead,
  returnTo,
  closeHref,
  erro,
}: LeadDrawerProps) {
  const router = useRouter();
  const fechar = useCallback(() => {
    router.push(closeHref);
  }, [router, closeHref]);
  const panelRef = useDialogBehavior(true, fechar);

  const meta = prospeccaoLeadStatusMeta[lead.status];
  const whatsapp = whatsAppHref(lead.telefone);
  const bloqueado = lead.status === "BLACKLIST";
  const humano = lead.modoAtendimento === "HUMANO";

  return (
    <div
      className="fixed inset-0 z-50 flex bg-black/70 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          fechar();
        }
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="prospeccao-lead-titulo"
        tabIndex={-1}
        className="ml-auto flex h-dvh w-full flex-col border-l border-zinc-800 bg-surface text-zinc-100 shadow-2xl outline-none sm:max-w-xl"
      >
        <div className="shrink-0 border-b border-zinc-800 px-4 py-4 sm:px-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge label={meta.label} tone={meta.tone} />
                <StatusBadge
                  label={humano ? "Atendimento humano" : "SDR IA"}
                  tone={humano ? "amber" : "brand"}
                  withDot={false}
                />
                {lead.status === "QUENTE_PROPOSTA" ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-brand/30 bg-brand/10 px-2 py-1 text-[10px] font-medium text-brand">
                    <Flame className="size-3" aria-hidden="true" />
                    Quente para proposta
                  </span>
                ) : null}
              </div>
              <h2
                id="prospeccao-lead-titulo"
                className="mt-2 text-balance text-lg font-semibold text-zinc-50"
              >
                {lead.nomeEmpresa}
              </h2>
              <p className="mt-0.5 text-xs text-zinc-400">
                {lead.campanha.sistema.nome} · {lead.campanha.nome}
              </p>
              <p className="mt-1 text-[11px] text-zinc-500">
                {lead.campanha.cidade} — {lead.campanha.nichoBusca}
              </p>
            </div>

            <button
              type="button"
              onClick={fechar}
              aria-label="Fechar conversa"
              className="grid size-10 shrink-0 place-items-center rounded-xl border border-zinc-800 text-zinc-400 transition-colors hover:border-zinc-700 hover:text-zinc-100"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs">
            {whatsapp ? (
              <a
                href={whatsapp}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-zinc-800 px-2.5 text-zinc-300 transition-colors hover:border-accent/40 hover:text-accent"
              >
                <MessageCircle className="size-3.5" aria-hidden="true" />
                {formatarTelefone(lead.telefone)}
              </a>
            ) : (
              <span className="text-zinc-400">
                {formatarTelefone(lead.telefone)}
              </span>
            )}

            <span className="text-zinc-500">
              Última interação:{" "}
              <span className="text-zinc-300">
                {lead.ultimaInteracao
                  ? formatarDataHora(lead.ultimaInteracao)
                  : "Sem interação"}
              </span>
            </span>
          </div>

          {lead.ganchoAbordagem ? (
            <p className="mt-3 rounded-xl border border-zinc-800 bg-background/50 px-3 py-2 text-pretty text-xs leading-relaxed text-zinc-400">
              <span className="font-medium text-zinc-300">Gancho:</span>{" "}
              {lead.ganchoAbordagem}
            </p>
          ) : null}

          {lead.endereco || lead.siteUrl ? (
            <p className="mt-2 break-words text-[11px] text-zinc-500">
              {lead.endereco ? <span>{lead.endereco}</span> : null}
              {lead.endereco && lead.siteUrl ? " · " : null}
              {lead.siteUrl ? (
                <span className="text-zinc-400">{lead.siteUrl}</span>
              ) : null}
            </p>
          ) : null}
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-5">
          {erro ? (
            <p
              role="alert"
              className="rounded-xl border border-red-500/30 bg-red-500/5 px-3 py-2 text-xs text-red-700 dark:border-red-400/30 dark:bg-red-400/5 dark:text-red-300"
            >
              {erro}
            </p>
          ) : null}

          {bloqueado ? (
            <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-3">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-red-700 dark:text-red-300">
                <LockKeyhole className="size-3.5" aria-hidden="true" />
                Telefone na blacklist
              </p>
              <p className="mt-1 text-pretty text-[11px] leading-relaxed text-zinc-400">
                Nenhum envio será feito para este lead enquanto o telefone
                estiver bloqueado. A troca de modo de atendimento fica
                desabilitada.
              </p>
            </div>
          ) : humano ? (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
                <UserRound className="size-3.5" aria-hidden="true" />
                A IA está pausada para este lead
              </p>
              <p className="mt-1 text-pretty text-[11px] leading-relaxed text-zinc-400">
                O atendimento é humano. Ao devolver para a IA, o lead volta ao
                fluxo automático imediatamente.
              </p>
            </div>
          ) : null}

          {lead.pausadoAtivo && lead.pausadoAte ? (
            <p className="rounded-xl border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
              Pausado até {formatarDataHora(lead.pausadoAte)}.
            </p>
          ) : null}

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">
              Histórico da conversa
            </h3>

            {lead.mensagens.length === 0 ? (
              <p className="mt-3 rounded-xl border border-dashed border-zinc-800 bg-background/40 px-4 py-6 text-center text-xs text-zinc-500">
                Sem mensagens ainda.
              </p>
            ) : (
              <div className="mt-3 space-y-3">
                {lead.mensagens.map((mensagem) => {
                  const enviada = mensagem.direcao === "ENVIADA";
                  const autor =
                    mensagem.autor === "LEAD"
                      ? lead.nomeEmpresa
                      : PROSPECCAO_AUTOR_LABELS[mensagem.autor];
                  const ia = mensagem.autor === "IA";

                  return (
                    <div
                      key={mensagem.id}
                      className={cn(
                        "flex",
                        enviada ? "justify-end" : "justify-start",
                      )}
                    >
                      <div
                        className={cn(
                          "max-w-[88%] rounded-2xl border px-3 py-2 sm:max-w-[85%]",
                          enviada && ia
                            ? "border-brand/30 bg-brand/10"
                            : enviada
                              ? "border-zinc-700 bg-surface-elevated"
                              : "border-zinc-800 bg-background",
                        )}
                      >
                        <p className="flex flex-wrap items-center gap-1.5 text-[10px] uppercase tracking-wide text-zinc-500">
                          {enviada ? (
                            ia ? (
                              <Bot className="size-3" aria-hidden="true" />
                            ) : (
                              <UserRound
                                className="size-3"
                                aria-hidden="true"
                              />
                            )
                          ) : null}
                          <span>{autor}</span>
                          <span aria-hidden="true">·</span>
                          <time dateTime={mensagem.criadoEm}>
                            {formatarDataHora(mensagem.criadoEm)}
                          </time>
                        </p>
                        <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-zinc-200">
                          {mensagem.conteudo}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="shrink-0 border-t border-zinc-800 bg-surface-elevated/30 px-4 py-4 sm:px-5">
          {bloqueado ? (
            <div>
              <button
                type="button"
                disabled
                className="inline-flex min-h-11 w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-zinc-800 px-4 py-2.5 text-sm font-semibold text-zinc-500 opacity-60"
              >
                <LockKeyhole className="size-4" aria-hidden="true" />
                Envio bloqueado pela blacklist
              </button>
              <p className="mt-2 text-pretty text-[11px] text-zinc-500">
                Remova o telefone da blacklist antes de assumir ou devolver a
                conversa para a IA.
              </p>
            </div>
          ) : (
            <form
              action={
                humano ? devolverParaIAAction : assumirConversaAction
              }
            >
              <input type="hidden" name="leadId" value={lead.id} />
              <input type="hidden" name="returnTo" value={returnTo} />
              <ModoSubmitButton humano={humano} />
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

function ModoSubmitButton({ humano }: { humano: boolean }) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className={cn(
        "inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60",
        humano
          ? "border border-brand/40 bg-brand/10 text-brand hover:bg-brand/15"
          : "bg-brand text-white hover:bg-brand/90",
      )}
    >
      <ArrowLeftRight className="size-4" aria-hidden="true" />
      {pending
        ? "Atualizando..."
        : humano
          ? "Devolver para IA"
          : "Assumir conversa"}
    </button>
  );
}
