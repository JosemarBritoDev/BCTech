import { ProspeccaoError } from "./errors";
import { fetchWithTimeout, isAbortError } from "./http";
import {
  brasilApiCnpjSchema,
  cnpjWsItemArraySchema,
  cnpjWsPesquisaResponseSchema,
  ibgeMunicipiosResponseSchema,
  normalizarCnpj,
  type BrasilApiCnpj,
  type CnpjWsItem,
  type IbgeMunicipio,
} from "./schemas";

const IBGE_MUNICIPIOS_URL =
  "https://servicodados.ibge.gov.br/api/v1/localidades/municipios";
const BRASIL_API_CNPJ_URL = "https://brasilapi.com.br/api/cnpj/v1";
const CNPJ_WS_DEFAULT_URL = "https://comercial.cnpj.ws/v2/pesquisa";

const IBGE_TIMEOUT_MS = 15_000;
const BRASIL_API_TIMEOUT_MS = 10_000;
const CNPJ_WS_TIMEOUT_MS = 15_000;
const MAX_CNPJS_POR_BUSCA = 50;
const MAX_ENRIQUECIMENTO_POR_EXECUCAO = 20;
const CONCORRENCIA_ENRIQUECIMENTO = 5;
const DIAS_ABERTURA_PADRAO = 180;

export type ReceitaEmpresa = {
  cnpj: string;
  nomeEmpresa: string;
  telefoneBruto: string | null;
  endereco: string | null;
};

export type BuscarEmpresasReceitaInput = {
  cidade: string;
  uf?: string;
  cnae?: string;
  cnpjs?: string[];
  nichoBusca: string;
  limite: number;
};

export type BuscarEmpresasReceitaResult = {
  encontrados: number;
  empresas: ReceitaEmpresa[];
  ignorados: number;
};

function normalizarTexto(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .trim();
}

function getDiasAbertura(): number {
  const raw = process.env.PROSPECCAO_DIAS_ABERTURA?.trim();
  const parsed = raw ? Number.parseInt(raw, 10) : Number.NaN;

  if (!Number.isFinite(parsed) || parsed <= 0) {
    return DIAS_ABERTURA_PADRAO;
  }

  return Math.min(parsed, 3650);
}

function formatarDataLimite(dias: number, now = new Date()): string {
  const limit = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - dias),
  );

  return limit.toISOString().slice(0, 10);
}

function parseDataIso(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);

  if (!match) {
    return null;
  }

  const date = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])),
  );

  return Number.isNaN(date.getTime()) ? null : date;
}

function isDentroDaJanela(
  dataInicio: string,
  dias: number,
  now = new Date(),
): boolean {
  const date = parseDataIso(dataInicio);

  if (!date) {
    return false;
  }

  const cutoff = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - dias),
  );

  return date >= cutoff && date <= now;
}

function getUfMunicipio(municipio: IbgeMunicipio): string | null {
  return (
    municipio.microrregiao?.mesorregiao.UF.sigla ??
    municipio["regiao-imediata"]?.["regiao-intermediaria"].UF.sigla ??
    null
  );
}

async function resolverCidadeIbge(
  cidade: string,
  uf?: string,
): Promise<number> {
  let response: Response;

  try {
    response = await fetchWithTimeout(
      IBGE_MUNICIPIOS_URL,
      { headers: { Accept: "application/json" } },
      IBGE_TIMEOUT_MS,
    );
  } catch (error) {
    if (isAbortError(error)) {
      throw new ProspeccaoError(
        502,
        "IBGE_TIMEOUT",
        "Tempo esgotado ao consultar a base de municípios do IBGE.",
      );
    }

    throw new ProspeccaoError(
      502,
      "IBGE_REQUEST_FAILED",
      "Não foi possível consultar a base de municípios do IBGE.",
    );
  }

  if (!response.ok) {
    throw new ProspeccaoError(
      502,
      "IBGE_FAILURE",
      "Não foi possível consultar a base de municípios do IBGE.",
    );
  }

  let json: unknown;

  try {
    json = await response.json();
  } catch {
    throw new ProspeccaoError(
      502,
      "IBGE_INVALID_RESPONSE",
      "Resposta inválida da base de municípios do IBGE.",
    );
  }

  const parsed = ibgeMunicipiosResponseSchema.safeParse(json);

  if (!parsed.success) {
    throw new ProspeccaoError(
      502,
      "IBGE_INVALID_RESPONSE",
      "Resposta inválida da base de municípios do IBGE.",
    );
  }

  const alvo = normalizarTexto(cidade);
  const candidatos = parsed.data.filter((municipio) => {
    if (normalizarTexto(municipio.nome) !== alvo) {
      return false;
    }

    if (!uf) {
      return true;
    }

    return getUfMunicipio(municipio) === uf;
  });

  if (candidatos.length === 0) {
    throw new ProspeccaoError(
      422,
      "IBGE_CITY_NOT_FOUND",
      uf
        ? `Cidade não encontrada no IBGE para a UF informada.`
        : "Cidade não encontrada no IBGE. Verifique o nome ou informe a UF.",
    );
  }

  if (!uf && candidatos.length > 1) {
    throw new ProspeccaoError(
      422,
      "IBGE_CITY_AMBIGUOUS",
      "Cidade ambígua no IBGE. Informe a UF para desambiguar.",
    );
  }

  return candidatos[0].id;
}

const CNAE_POR_NICHO: ReadonlyArray<{ pattern: RegExp; cnae: string }> = [
  {
    pattern: /(IGREJA|MINISTERIO|RELIGIOS)/,
    cnae: "9491000",
  },
  {
    pattern: /(CLINICA|CONSULTORIO)/,
    cnae: "8630504",
  },
  {
    pattern: /(MATERIAL|MATERIAIS|CONSTRUCAO|DEPOSITO)/,
    cnae: "4744099",
  },
  {
    pattern: /(MODA|VESTUARIO|BOUTIQUE|CONFECCAO)/,
    cnae: "4781400",
  },
];

function mapearCnaePorNicho(nichoBusca: string): string | null {
  const normalizado = normalizarTexto(nichoBusca);

  for (const entry of CNAE_POR_NICHO) {
    if (entry.pattern.test(normalizado)) {
      return entry.cnae;
    }
  }

  return null;
}

function extrairItensCnpjWs(json: unknown): CnpjWsItem[] {
  if (Array.isArray(json)) {
    const parsed = cnpjWsItemArraySchema.safeParse(json);

    if (!parsed.success) {
      throw new ProspeccaoError(
        502,
        "CNPJ_WS_INVALID_RESPONSE",
        "Resposta inválida do provedor de dados da Receita.",
      );
    }

    return parsed.data;
  }

  const parsed = cnpjWsPesquisaResponseSchema.safeParse(json);

  if (!parsed.success) {
    throw new ProspeccaoError(
      502,
      "CNPJ_WS_INVALID_RESPONSE",
      "Resposta inválida do provedor de dados da Receita.",
    );
  }

  const items =
    parsed.data.data ??
    parsed.data.results ??
    parsed.data.empresas ??
    parsed.data.items;

  if (!items) {
    throw new ProspeccaoError(
      502,
      "CNPJ_WS_INVALID_RESPONSE",
      "Resposta inválida do provedor de dados da Receita.",
    );
  }

  return items;
}

function extrairCnpjItem(item: CnpjWsItem): string | null {
  const raw =
    item.cnpj ?? item.estabelecimento?.cnpj ?? item.empresa?.cnpj ?? null;

  return raw ? normalizarCnpj(raw) : null;
}

async function buscarCnpjsCnpjWs(input: {
  cidadeId: number;
  cnae: string;
  limite: number;
  diasAbertura: number;
  token: string;
}): Promise<string[]> {
  const baseUrl =
    process.env.CNPJ_WS_API_URL?.trim() || CNPJ_WS_DEFAULT_URL;

  let url: URL;

  try {
    url = new URL(baseUrl);
  } catch {
    throw new ProspeccaoError(
      503,
      "CNPJ_WS_CONFIG",
      "URL do CNPJ.ws inválida. Verifique CNPJ_WS_API_URL.",
    );
  }

  url.searchParams.set("atividade_principal_id", input.cnae);
  url.searchParams.set("cidade_id", String(input.cidadeId));
  url.searchParams.set("situacao_cadastral", "Ativa");
  url.searchParams.set(
    "data_inicio_atividade_de",
    formatarDataLimite(input.diasAbertura),
  );
  url.searchParams.set(
    "limite",
    String(Math.min(Math.max(input.limite, 1), MAX_CNPJS_POR_BUSCA)),
  );

  let response: Response;

  try {
    response = await fetchWithTimeout(
      url.toString(),
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          x_api_token: input.token,
        },
      },
      CNPJ_WS_TIMEOUT_MS,
    );
  } catch (error) {
    if (isAbortError(error)) {
      throw new ProspeccaoError(
        502,
        "CNPJ_WS_TIMEOUT",
        "Tempo esgotado ao consultar o provedor de dados da Receita.",
      );
    }

    throw new ProspeccaoError(
      502,
      "CNPJ_WS_REQUEST_FAILED",
      "Não foi possível consultar o provedor de dados da Receita.",
    );
  }

  if (response.status === 401 || response.status === 403) {
    throw new ProspeccaoError(
      502,
      "CNPJ_WS_AUTH_FAILED",
      "Falha de autenticação no provedor de dados da Receita. Verifique a configuração.",
    );
  }

  if (response.status === 429) {
    throw new ProspeccaoError(
      429,
      "CNPJ_WS_RATE_LIMIT",
      "Limite de uso do provedor de dados da Receita atingido. Tente novamente mais tarde.",
    );
  }

  if (!response.ok) {
    throw new ProspeccaoError(
      502,
      "CNPJ_WS_FAILURE",
      "Não foi possível consultar o provedor de dados da Receita.",
    );
  }

  let json: unknown;

  try {
    json = await response.json();
  } catch {
    throw new ProspeccaoError(
      502,
      "CNPJ_WS_INVALID_RESPONSE",
      "Resposta inválida do provedor de dados da Receita.",
    );
  }

  const vistos = new Set<string>();
  const cnpjs: string[] = [];

  for (const item of extrairItensCnpjWs(json)) {
    const cnpj = extrairCnpjItem(item);

    if (!cnpj || vistos.has(cnpj)) {
      continue;
    }

    vistos.add(cnpj);
    cnpjs.push(cnpj);
  }

  return cnpjs;
}

function montarEndereco(data: BrasilApiCnpj): string | null {
  const partes = [
    data.logradouro,
    data.numero,
    data.complemento,
    data.bairro,
    data.municipio,
    data.uf,
    data.cep,
  ]
    .map((parte) => parte?.trim())
    .filter((parte): parte is string => Boolean(parte));

  return partes.length > 0 ? partes.join(", ") : null;
}

/**
 * Enriquece um CNPJ pela BrasilAPI. Qualquer falha (404, 429, 5xx, timeout,
 * payload inválido, situação inativa ou fora da janela) retorna `null` para
 * que o lote continue e o CNPJ seja contabilizado como ignorado.
 */
async function enriquecerCnpj(
  cnpj: string,
  diasAbertura: number,
): Promise<ReceitaEmpresa | null> {
  let response: Response;

  try {
    response = await fetchWithTimeout(
      `${BRASIL_API_CNPJ_URL}/${cnpj}`,
      { headers: { Accept: "application/json" } },
      BRASIL_API_TIMEOUT_MS,
    );
  } catch {
    return null;
  }

  if (!response.ok) {
    return null;
  }

  let json: unknown;

  try {
    json = await response.json();
  } catch {
    return null;
  }

  const parsed = brasilApiCnpjSchema.safeParse(json);

  if (!parsed.success) {
    return null;
  }

  const data = parsed.data;

  if (
    normalizarTexto(data.descricao_situacao_cadastral ?? "") !== "ATIVA" ||
    !data.data_inicio_atividade ||
    !isDentroDaJanela(data.data_inicio_atividade, diasAbertura)
  ) {
    return null;
  }

  const nomeEmpresa =
    data.nome_fantasia?.trim() || data.razao_social?.trim() || null;

  if (!nomeEmpresa) {
    return null;
  }

  const telefoneBruto =
    data.ddd_telefone_1?.trim() || data.ddd_telefone_2?.trim() || null;

  return {
    cnpj: normalizarCnpj(data.cnpj) ?? cnpj,
    nomeEmpresa,
    telefoneBruto,
    endereco: montarEndereco(data),
  };
}

async function enriquecerEmLote(
  cnpjs: string[],
  diasAbertura: number,
): Promise<Array<ReceitaEmpresa | null>> {
  const resultados: Array<ReceitaEmpresa | null> = new Array<
    ReceitaEmpresa | null
  >(cnpjs.length).fill(null);

  let index = 0;

  async function worker(): Promise<void> {
    while (index < cnpjs.length) {
      const current = index;
      index += 1;
      resultados[current] = await enriquecerCnpj(
        cnpjs[current],
        diasAbertura,
      );
    }
  }

  const workers = Math.min(CONCORRENCIA_ENRIQUECIMENTO, cnpjs.length);

  await Promise.all(Array.from({ length: workers }, () => worker()));

  return resultados;
}

function deduplicarCnpjs(cnpjs: string[]): string[] {
  const vistos = new Set<string>();
  const unicos: string[] = [];

  for (const raw of cnpjs) {
    const cnpj = normalizarCnpj(raw);

    if (!cnpj || vistos.has(cnpj)) {
      continue;
    }

    vistos.add(cnpj);
    unicos.push(cnpj);
  }

  return unicos;
}

/**
 * Busca empresas da Receita Federal.
 *
 * Com `CNPJ_WS_API_TOKEN`, usa a pesquisa comercial do CNPJ.ws por município e
 * CNAE e enriquece cada resultado pela BrasilAPI. Sem o token, aceita apenas
 * uma lista explícita de CNPJs, pois a BrasilAPI só consulta um CNPJ por vez e
 * não oferece busca por município/CNAE.
 */
export async function buscarEmpresasReceita(
  input: BuscarEmpresasReceitaInput,
): Promise<BuscarEmpresasReceitaResult> {
  const token = process.env.CNPJ_WS_API_TOKEN?.trim();
  const diasAbertura = getDiasAbertura();
  const limite = Math.min(
    Math.max(input.limite, 1),
    MAX_CNPJS_POR_BUSCA,
  );
  let cnpjs: string[];

  if (token) {
    const cidadeId = await resolverCidadeIbge(input.cidade, input.uf);
    const cnae = input.cnae ?? mapearCnaePorNicho(input.nichoBusca);

    if (!cnae) {
      throw new ProspeccaoError(
        422,
        "CNAE_REQUIRED",
        "Não foi possível inferir o CNAE do nicho da campanha. Informe cnae (7 dígitos) no corpo da requisição.",
      );
    }

    cnpjs = await buscarCnpjsCnpjWs({
      cidadeId,
      cnae,
      limite,
      diasAbertura,
      token,
    });
  } else {
    if (!input.cnpjs || input.cnpjs.length === 0) {
      throw new ProspeccaoError(
        422,
        "CNPJS_REQUIRED",
        "A BrasilAPI consulta apenas um CNPJ por vez e não faz busca por município/CNAE. Configure CNPJ_WS_API_TOKEN ou informe uma lista de cnpjs.",
      );
    }

    cnpjs = deduplicarCnpjs(input.cnpjs);
  }

  const encontrados = cnpjs.length;
  const paraEnriquecer = cnpjs.slice(0, MAX_ENRIQUECIMENTO_POR_EXECUCAO);
  const resultados = await enriquecerEmLote(paraEnriquecer, diasAbertura);
  const empresas: ReceitaEmpresa[] = [];
  let ignorados = 0;

  for (const empresa of resultados) {
    if (empresa) {
      empresas.push(empresa);
    } else {
      ignorados += 1;
    }
  }

  // CNPJs além do teto de enriquecimento por execução não são processados.
  ignorados += cnpjs.length - paraEnriquecer.length;

  return { encontrados, empresas, ignorados };
}
