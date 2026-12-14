import { randomInt } from "node:crypto";

import { ProspeccaoError } from "./errors";
import { fetchWithTimeout, isAbortError } from "./http";
import { serperMapsResponseSchema } from "./schemas";

const SERPER_MAPS_URL = "https://google.serper.dev/maps";
const SERPER_TIMEOUT_MS = 15_000;

export type SerperPlace = {
  nomeEmpresa: string | null;
  telefoneBruto: string | null;
  endereco: string | null;
  siteUrlBruto: string | null;
};

type BuscarGoogleMapsInput = {
  nichoBusca: string;
  cidade: string;
  paginas?: number;
};

export type BuscarGoogleMapsResultado = {
  places: SerperPlace[];
  paginasConsultadas: number;
};

function aguardar(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getSerperApiKey(): string {
  const apiKey = process.env.SERPER_API_KEY?.trim();

  if (!apiKey) {
    throw new ProspeccaoError(
      503,
      "SERPER_NOT_CONFIGURED",
      "Integração com o Serper.dev não configurada. Defina SERPER_API_KEY no servidor.",
    );
  }

  return apiKey;
}

/**
 * Busca empresas no Google Maps via Serper.dev. O endpoint `/maps` é usado em
 * vez de `/search` porque retorna telefone, endereço e site com confiabilidade.
 */
export async function buscarGoogleMaps(
  input: BuscarGoogleMapsInput,
): Promise<BuscarGoogleMapsResultado> {
  const apiKey = getSerperApiKey();
  const paginas = Math.min(Math.max(input.paginas ?? 1, 1), 3);
  const places: SerperPlace[] = [];
  let paginasConsultadas = 0;

  for (let pagina = 0; pagina < paginas; pagina += 1) {
    if (pagina > 0) {
      // Jitter evita padrão previsível entre páginas e reduz risco de 429.
      await aguardar(1200 * pagina + randomInt(0, 400));
    }

    let response: Response;

    try {
      response = await fetchWithTimeout(
        SERPER_MAPS_URL,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-API-KEY": apiKey,
          },
          body: JSON.stringify({
            q: `${input.nichoBusca} em ${input.cidade}`,
            gl: "br",
            hl: "pt-br",
            ...(pagina > 0 ? { page: pagina + 1 } : {}),
          }),
        },
        SERPER_TIMEOUT_MS,
      );
    } catch (error) {
      if (isAbortError(error)) {
        throw new ProspeccaoError(
          502,
          "SERPER_TIMEOUT",
          "Tempo esgotado ao consultar o provedor de busca. Tente novamente.",
        );
      }

      throw new ProspeccaoError(
        502,
        "SERPER_REQUEST_FAILED",
        "Falha ao consultar o provedor de busca. Tente novamente.",
      );
    }

    if (response.status === 401 || response.status === 403) {
      throw new ProspeccaoError(
        502,
        "SERPER_AUTH_FAILED",
        "Falha de autenticação no provedor de busca. Verifique a configuração.",
      );
    }

    if (response.status === 429) {
      if (paginasConsultadas > 0) {
        break;
      }

      throw new ProspeccaoError(
        429,
        "SERPER_RATE_LIMIT",
        "Limite de uso do provedor de busca atingido. Tente novamente mais tarde.",
      );
    }

    if (!response.ok) {
      if (paginasConsultadas > 0) {
        break;
      }

      throw new ProspeccaoError(
        502,
        "SERPER_FAILURE",
        "Não foi possível consultar o provedor de busca. Tente novamente.",
      );
    }

    let json: unknown;

    try {
      json = await response.json();
    } catch {
      if (paginasConsultadas > 0) break;
      throw new ProspeccaoError(
        502,
        "SERPER_INVALID_RESPONSE",
        "Resposta inválida do provedor de busca.",
      );
    }

    const parsed = serperMapsResponseSchema.safeParse(json);

    if (!parsed.success) {
      if (paginasConsultadas > 0) break;
      throw new ProspeccaoError(
        502,
        "SERPER_INVALID_RESPONSE",
        "Resposta inválida do provedor de busca.",
      );
    }

    const paginaPlaces = parsed.data.places ?? [];
    paginasConsultadas += 1;

    for (const place of paginaPlaces) {
      places.push({
        nomeEmpresa: place.title?.trim() || null,
        telefoneBruto: place.phoneNumber?.trim() || null,
        endereco: place.address?.trim() || null,
        siteUrlBruto: place.website?.trim() || null,
      });
    }

    if (paginaPlaces.length === 0) {
      break;
    }
  }

  return { places, paginasConsultadas };
}
