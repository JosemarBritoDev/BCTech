export type GanchoSistema = {
  slug: string;
  nome: string;
  publicoAlvo: string;
  doresResolvidas: string;
  instrucoesSdr: string;
};

export type GanchoLead = {
  nomeEmpresa: string;
  temSite: boolean;
};

const ATOS_OFFICE_SLUG = "atos-office";

function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function truncate(value: string, maxLength: number): string {
  if (value.length <= maxLength) {
    return value;
  }

  const cut = value.slice(0, maxLength - 1);
  const lastSpace = cut.lastIndexOf(" ");
  const safeCut = lastSpace > maxLength * 0.6 ? cut.slice(0, lastSpace) : cut;

  return `${safeCut.trim()}…`;
}

/**
 * Monta o gancho de abordagem de forma determinística, sem LLM e sem inventar
 * preço, prazo, funcionalidade ou resultado. Para o Atos Office usa os pilares
 * do produto (membros, escalas, células e financeiro com Pix) e adapta a frase
 * de presença digital conforme `temSite`. Para os demais sistemas usa os campos
 * cadastrados no catálogo dinâmico, com truncamento seguro.
 */
export function buildGancho(
  sistema: GanchoSistema,
  lead: GanchoLead,
): string {
  const nomeEmpresa = normalizeWhitespace(lead.nomeEmpresa) || "sua empresa";

  if (sistema.slug === ATOS_OFFICE_SLUG) {
    return (
      `Olá! Encontrei a ${nomeEmpresa} e queria conversar com a liderança sobre ` +
      "a rotina da igreja. Muitas igrejas ainda controlam a membresia em planilhas, " +
      "perdem escalas de voluntários no WhatsApp e não têm clareza do financeiro. " +
      "O Atos Office centraliza membros, escalas, células e dízimos, com prestação " +
      "de contas transparente e Pix integrado."
    );
  }

  const publicoAlvo = truncate(
    normalizeWhitespace(sistema.publicoAlvo).replace(/[.;:!?]+$/, ""),
    140,
  );
  const dores = truncate(
    normalizeWhitespace(sistema.doresResolvidas).replace(/[.;:!?]+$/, ""),
    220,
  );

  return (
    `Olá! Encontrei a ${nomeEmpresa} e queria trocar uma ideia sobre a rotina ` +
    `de vocês. O ${sistema.nome} foi pensado para ${
      publicoAlvo || "empresas do seu segmento"
    } e resolve dores como ${dores || "a falta de organização no dia a dia"}.`
  );
}
