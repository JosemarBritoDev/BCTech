import { ProspeccaoError } from "./errors";

/**
 * Escopo comercial da prospecção B2B.
 *
 * Até segunda ordem, apenas o Atos Office pode receber garimpo, agendamento e
 * disparos do SDR. Os demais sistemas continuam no catálogo da plataforma e no
 * painel, mas ficam fora do motor de prospecção: mesmo que uma campanha antiga
 * continue ativa, nenhuma mensagem é gerada ou enviada para esses sistemas.
 */
export const SISTEMA_PROSPECCAO_PERMITIDO = "atos-office";

export function slugNoEscopoProspeccao(slug: string): boolean {
  return slug.trim().toLowerCase() === SISTEMA_PROSPECCAO_PERMITIDO;
}

export function sistemaNoEscopoProspeccao(sistema: {
  slug: string;
  ativo: boolean;
}): boolean {
  return sistema.ativo && slugNoEscopoProspeccao(sistema.slug);
}

/**
 * Lança um erro de domínio quando o sistema está fora do escopo comercial.
 * Usado nas entradas do motor (garimpo, geração de mensagens e ações do
 * painel) para falhar cedo, antes de qualquer custo de API ou envio.
 */
export function garantirSistemaNoEscopoProspeccao(sistema: {
  slug: string;
  nome?: string;
  ativo?: boolean;
}): void {
  if (sistema.ativo === false || !slugNoEscopoProspeccao(sistema.slug)) {
    throw new ProspeccaoError(
      409,
      "SISTEMA_FORA_DE_ESCOPO",
      `A prospecção está limitada ao Atos Office. O sistema ${
        sistema.nome?.trim() || sistema.slug
      } não pode receber novos contatos até ser reativado no escopo comercial.`,
    );
  }
}
