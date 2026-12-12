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

function ensurePeriod(value: string): string {
  return /[.!?]$/.test(value) ? value : `${value}.`;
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
    const presencaDigital = lead.temSite
      ? ""
      : " Também ajuda a igreja a fortalecer a presença digital.";

    return (
      `Olá! Encontrei a ${nomeEmpresa} e quero apresentar o Atos Office: ` +
      "um sistema para organizar membros, escalas de voluntários, células e o " +
      "financeiro da igreja, com relatórios transparentes e Pix integrado." +
      presencaDigital
    );
  }

  const publicoAlvo = ensurePeriod(
    truncate(normalizeWhitespace(sistema.publicoAlvo), 140) ||
      "empresas do seu segmento",
  );
  const dores = ensurePeriod(
    truncate(normalizeWhitespace(sistema.doresResolvidas), 220),
  );
  const convite = /demonstra[cç][aã]o/i.test(sistema.instrucoesSdr)
    ? " Se fizer sentido, posso agendar uma demonstração."
    : "";

  return (
    `Olá! Encontrei a ${nomeEmpresa} e quero apresentar o sistema ${sistema.nome}, ` +
    `feito para ${publicoAlvo} ${dores}${convite}`
  );
}
