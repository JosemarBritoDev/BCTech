import type { StatusTone } from "@/components/status-badge";
import type {
  CicloStatus,
  IndicacaoVendaOrigem,
  IndicacaoVendaStatus,
  ParceiroStatus,
} from "@/generated/prisma/enums";

export const PARCEIRO_STATUS_META: Record<
  ParceiroStatus,
  { label: string; tone: StatusTone }
> = {
  PENDENTE: { label: "Pendente", tone: "amber" },
  ATIVO: { label: "Ativo", tone: "accent" },
  BLOQUEADO: { label: "Bloqueado", tone: "red" },
};

export const INDICACAO_STATUS_META: Record<
  IndicacaoVendaStatus,
  { label: string; tone: StatusTone }
> = {
  CLIQUE: { label: "Clique", tone: "zinc" },
  LEAD: { label: "Lead", tone: "zinc" },
  TRIAL: { label: "Teste", tone: "brand" },
  ATIVO: { label: "Ativo", tone: "accent" },
  ATRASADO: { label: "Atrasado", tone: "amber" },
  ENCERRADO: { label: "Encerrado", tone: "zinc" },
};

export const INDICACAO_ORIGEM_LABELS: Record<IndicacaoVendaOrigem, string> = {
  LINK: "Link ?ref=",
  CODIGO: "Código no cadastro",
  REVISAO_EXCEPCIONAL: "Revisão excepcional",
};

export const CICLO_STATUS_META: Record<
  CicloStatus,
  { label: string; tone: StatusTone }
> = {
  ABERTO: { label: "Aberto", tone: "brand" },
  FECHADO: { label: "Fechado", tone: "amber" },
  PAGO: { label: "Pago", tone: "accent" },
};

export const PARCEIRO_STATUS_VALUES = [
  "PENDENTE",
  "ATIVO",
  "BLOQUEADO",
] as const;

export const INDICACAO_STATUS_VALUES = [
  "CLIQUE",
  "LEAD",
  "TRIAL",
  "ATIVO",
  "ATRASADO",
  "ENCERRADO",
] as const;

export const INDICACAO_ORIGEM_VALUES = [
  "LINK",
  "CODIGO",
  "REVISAO_EXCEPCIONAL",
] as const;

export function competenciaLabel(mesReferencia: string): string {
  const [ano, mes] = mesReferencia.split("-");

  if (!ano || !mes) {
    return mesReferencia;
  }

  return `${mes}/${ano}`;
}
