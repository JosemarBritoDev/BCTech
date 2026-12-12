import type { StatusTone } from "@/components/status-badge";
import type {
  ProspeccaoLeadStatus,
  ProspeccaoMensagemAutor,
  ProspeccaoModoAtendimento,
  ProspeccaoOrigem,
} from "@/generated/prisma/enums";
import { formatDate } from "@/lib/utils";

/**
 * Metadados de apresentação do módulo de prospecção. Este arquivo é seguro
 * para Client Components: importa apenas tipos do enum gerado e helpers puros.
 */
export type ProspeccaoLeadStatusMeta = {
  label: string;
  tone: StatusTone;
  hint: string;
};

export const PROSPECCAO_LEAD_STATUS_OPTIONS = [
  "NA_FILA",
  "AGENDADO",
  "ABORDADO",
  "EM_CONVERSA",
  "QUENTE_PROPOSTA",
  "DESCARTADO",
  "BLACKLIST",
] as const satisfies readonly ProspeccaoLeadStatus[];

export const prospeccaoLeadStatusMeta: Record<
  ProspeccaoLeadStatus,
  ProspeccaoLeadStatusMeta
> = {
  NA_FILA: {
    label: "Na fila",
    tone: "zinc",
    hint: "Aguardando agendamento ou primeiro contato.",
  },
  AGENDADO: {
    label: "Agendado",
    tone: "amber",
    hint: "Primeiro contato programado dentro da janela comercial.",
  },
  ABORDADO: {
    label: "Abordado",
    tone: "brand",
    hint: "Mensagem inicial enviada; aguardando resposta.",
  },
  EM_CONVERSA: {
    label: "Em conversa",
    tone: "accent",
    hint: "O lead respondeu e a conversa está em andamento.",
  },
  QUENTE_PROPOSTA: {
    label: "Quente para proposta",
    tone: "brand",
    hint: "O lead demonstrou intenção de proposta. O handoff é humano.",
  },
  DESCARTADO: {
    label: "Descartado",
    tone: "zinc",
    hint: "Sem fit ou sem retorno após as tentativas permitidas.",
  },
  BLACKLIST: {
    label: "Blacklist",
    tone: "red",
    hint: "Telefone bloqueado globalmente. Nenhum envio será feito.",
  },
};

export const PROSPECCAO_MODO_LABELS: Record<
  ProspeccaoModoAtendimento,
  string
> = {
  IA: "IA",
  HUMANO: "Humano",
};

export const PROSPECCAO_ORIGEM_LABELS: Record<ProspeccaoOrigem, string> = {
  GOOGLE_MAPS: "Google Maps",
  RECEITA_FEDERAL: "Receita Federal",
};

export const PROSPECCAO_AUTOR_LABELS: Record<
  ProspeccaoMensagemAutor,
  string
> = {
  IA: "IA",
  HUMANO: "Humano",
  LEAD: "Lead",
};

export function isProspeccaoLeadStatus(
  value: string | undefined,
): value is ProspeccaoLeadStatus {
  return PROSPECCAO_LEAD_STATUS_OPTIONS.some((status) => status === value);
}

/**
 * Formata o telefone persistido em E.164 sem "+" (`55DDDNUMERO`) para leitura
 * humana. Valores fora do padrão brasileiro são exibidos apenas com o "+".
 */
export function formatarTelefone(telefone: string): string {
  const digits = telefone.replace(/\D/g, "");

  if (!digits) {
    return "Telefone não informado";
  }

  if (digits.startsWith("55") && (digits.length === 12 || digits.length === 13)) {
    const local = digits.slice(2);
    const ddd = local.slice(0, 2);
    const numero = local.slice(2);
    const formatado =
      numero.length === 9
        ? `${numero.slice(0, 5)}-${numero.slice(5)}`
        : `${numero.slice(0, 4)}-${numero.slice(4)}`;

    return `+55 (${ddd}) ${formatado}`;
  }

  if (digits.length === 10 || digits.length === 11) {
    const ddd = digits.slice(0, 2);
    const numero = digits.slice(2);
    const formatado =
      numero.length === 9
        ? `${numero.slice(0, 5)}-${numero.slice(5)}`
        : `${numero.slice(0, 4)}-${numero.slice(4)}`;

    return `+55 (${ddd}) ${formatado}`;
  }

  return `+${digits}`;
}

/**
 * Link de WhatsApp para o telefone do lead. O wa.me exige DDI + DDD + número.
 * Retorna `null` quando não há dígitos suficientes para um número brasileiro.
 */
export function whatsAppHref(telefone: string): string | null {
  const digits = telefone.replace(/\D/g, "");

  if (digits.length < 10) {
    return null;
  }

  const internacional = digits.startsWith("55") ? digits : `55${digits}`;

  return `https://wa.me/${internacional}`;
}

export function formatarDataHora(valor: string | Date): string {
  return formatDate(valor, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatarHora(valor: string | Date): string {
  return formatDate(valor, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export type ProspeccaoHrefParams = {
  sistema?: string | null;
  status?: string | null;
  page?: number;
  lead?: string | null;
};

/**
 * Monta a URL da página de prospecção preservando apenas os filtros válidos.
 * `lead` só é incluído quando explicitamente solicitado (abertura do drawer).
 */
export function buildProspeccaoHref(params: ProspeccaoHrefParams = {}) {
  const search = new URLSearchParams();

  if (params.sistema) {
    search.set("sistema", params.sistema);
  }

  if (params.status) {
    search.set("status", params.status);
  }

  if (params.page && params.page > 1) {
    search.set("page", String(params.page));
  }

  if (params.lead) {
    search.set("lead", params.lead);
  }

  const query = search.toString();

  return query ? `/bc-core/prospeccao?${query}` : "/bc-core/prospeccao";
}
