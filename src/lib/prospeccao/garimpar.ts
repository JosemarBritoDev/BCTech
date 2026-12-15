import { requirePrismaClient } from "@/lib/prisma";

import { garantirSistemaNoEscopoProspeccao } from "./escopo";
import { ProspeccaoError } from "./errors";
import { buildGancho } from "./gancho";
import { normalizePhone } from "./phone";
import { buscarEmpresasReceita } from "./receita";
import { startOfTodaySaoPaulo } from "./schedule";
import type { GarimparInput } from "./schemas";
import { buscarGoogleMaps } from "./serper";
import {
  isWhatsAppGatewayConfigured,
  validarTelefonesNoGateway,
} from "./whatsapp";

const MAX_LEADS_POR_EXECUCAO = 60;
const PAGINAS_GARIMPO = 3;

export type GarimparIgnorados = {
  semTelefone: number;
  telefoneInvalido: number;
  duplicados: number;
  blacklist: number;
  gateway: number;
  gatewayFalhaTecnica: number;
  limiteDiario: number;
  enriquecimento: number;
};

export type GarimparLeadResumo = {
  id: string;
  nomeEmpresa: string;
  telefone: string;
};

export type GarimparResultado = {
  ok: true;
  fonte: GarimparInput["fonte"];
  campanha: { id: string; nome: string };
  sistema: { id: string; nome: string; slug: string };
  encontrados: number;
  paginasConsultadas: number;
  salvos: number;
  ignorados: GarimparIgnorados;
  gatewayValidado: boolean;
  leads: GarimparLeadResumo[];
  motivo?: string;
};

type CandidatoBruto = {
  nomeEmpresa: string | null;
  telefoneBruto: string | null;
  endereco: string | null;
  siteUrlBruto: string | null;
};

type Candidato = {
  nomeEmpresa: string;
  telefone: string;
  endereco: string | null;
  siteUrl: string | null;
  temSite: boolean;
};

function criarIgnorados(): GarimparIgnorados {
  return {
    semTelefone: 0,
    telefoneInvalido: 0,
    duplicados: 0,
    blacklist: 0,
    gateway: 0,
    gatewayFalhaTecnica: 0,
    limiteDiario: 0,
    enriquecimento: 0,
  };
}

function normalizarSiteUrl(raw: string | null): string | null {
  if (!raw) {
    return null;
  }

  try {
    const url = new URL(raw.trim());

    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return null;
    }

    return url.toString();
  } catch {
    return null;
  }
}

/**
 * Garimpa leads para uma campanha, grava apenas números válidos e devolve um
 * resumo operacional. Não atualiza leads existentes: duplicados são ignorados.
 */
export async function garimparProspeccao(
  input: GarimparInput,
): Promise<GarimparResultado> {
  const prisma = requirePrismaClient();

  const campanha = await prisma.prospeccaoCampanha.findUnique({
    where: { id: input.campanhaId },
    include: { sistema: true },
  });

  if (!campanha) {
    throw new ProspeccaoError(
      404,
      "CAMPANHA_NOT_FOUND",
      "Campanha não encontrada.",
    );
  }

  garantirSistemaNoEscopoProspeccao(campanha.sistema);

  if (campanha.status !== "ATIVA") {
    throw new ProspeccaoError(
      409,
      "CAMPANHA_INATIVA",
      "A campanha não está ativa.",
    );
  }

  const ignorados = criarIgnorados();
  const inicioDoDia = startOfTodaySaoPaulo();
  const leadsHoje = await prisma.prospeccaoLead.count({
    where: {
      campanhaId: campanha.id,
      criadoEm: { gte: inicioDoDia },
    },
  });
  const restante = Math.max(0, campanha.limiteDiario - leadsHoje);

  const resumoBase = {
    ok: true as const,
    fonte: input.fonte,
    campanha: { id: campanha.id, nome: campanha.nome },
    sistema: {
      id: campanha.sistema.id,
      nome: campanha.sistema.nome,
      slug: campanha.sistema.slug,
    },
    encontrados: 0,
    paginasConsultadas: 0,
    salvos: 0,
    ignorados,
    gatewayValidado: false,
    leads: [] as GarimparLeadResumo[],
  };

  if (restante <= 0) {
    return {
      ...resumoBase,
      motivo: `Limite diário da campanha atingido (${leadsHoje}/${campanha.limiteDiario}).`,
    };
  }

  const limiteExecucao = Math.min(restante, MAX_LEADS_POR_EXECUCAO);
  let encontrados = 0;
  let brutos: CandidatoBruto[] = [];

  if (input.fonte === "GOOGLE_MAPS") {
    const resultadoBusca = await buscarGoogleMaps({
      nichoBusca: campanha.nichoBusca,
      cidade: campanha.cidade,
      paginas: PAGINAS_GARIMPO,
    });

    resumoBase.paginasConsultadas = resultadoBusca.paginasConsultadas;
    encontrados = resultadoBusca.places.length;
    brutos = resultadoBusca.places.map((place) => ({
      nomeEmpresa: place.nomeEmpresa,
      telefoneBruto: place.telefoneBruto,
      endereco: place.endereco,
      siteUrlBruto: place.siteUrlBruto,
    }));
  } else {
    const receita = await buscarEmpresasReceita({
      cidade: campanha.cidade,
      uf: input.uf,
      cnae: input.cnae,
      cnpjs: input.cnpjs,
      nichoBusca: campanha.nichoBusca,
      limite: Math.min(restante, MAX_LEADS_POR_EXECUCAO),
    });

    encontrados = receita.encontrados;
    ignorados.enriquecimento += receita.ignorados;
    brutos = receita.empresas.map((empresa) => ({
      nomeEmpresa: empresa.nomeEmpresa,
      telefoneBruto: empresa.telefoneBruto,
      endereco: empresa.endereco,
      siteUrlBruto: null,
    }));
  }

  const vistosNoLote = new Set<string>();
  const candidatos: Candidato[] = [];

  for (const bruto of brutos) {
    const nomeEmpresa = bruto.nomeEmpresa?.trim();

    if (!nomeEmpresa) {
      continue;
    }

    if (!bruto.telefoneBruto) {
      ignorados.semTelefone += 1;
      continue;
    }

    const telefone = normalizePhone(bruto.telefoneBruto);

    if (!telefone) {
      ignorados.telefoneInvalido += 1;
      continue;
    }

    if (vistosNoLote.has(telefone)) {
      ignorados.duplicados += 1;
      continue;
    }

    vistosNoLote.add(telefone);

    const siteUrl = normalizarSiteUrl(bruto.siteUrlBruto);

    candidatos.push({
      nomeEmpresa,
      telefone,
      endereco: bruto.endereco?.trim() || null,
      siteUrl,
      temSite: Boolean(siteUrl),
    });
  }

  const telefones = candidatos.map((candidato) => candidato.telefone);

  const blacklist =
    telefones.length > 0
      ? await prisma.prospeccaoBlacklist.findMany({
          where: { telefone: { in: telefones } },
          select: { telefone: true },
        })
      : [];
  const existentes =
    telefones.length > 0
      ? await prisma.prospeccaoLead.findMany({
          where: { telefone: { in: telefones } },
          select: { telefone: true },
        })
      : [];

  const blacklistSet = new Set(blacklist.map((item) => item.telefone));
  const existentesSet = new Set(existentes.map((item) => item.telefone));
  const disponiveis: Candidato[] = [];

  for (const candidato of candidatos) {
    if (blacklistSet.has(candidato.telefone)) {
      ignorados.blacklist += 1;
      continue;
    }

    if (existentesSet.has(candidato.telefone)) {
      ignorados.duplicados += 1;
      continue;
    }

    disponiveis.push(candidato);
  }

  const processar = disponiveis.slice(0, limiteExecucao);

  if (restante <= MAX_LEADS_POR_EXECUCAO) {
    ignorados.limiteDiario += disponiveis.length - processar.length;
  }

  let gatewayValidado = false;
  let aprovados = processar;

  if (processar.length > 0 && isWhatsAppGatewayConfigured()) {
    gatewayValidado = true;

    try {
      const validos = await validarTelefonesNoGateway(
        processar.map((candidato) => candidato.telefone),
      );

      aprovados = processar.filter((candidato) =>
        validos.has(candidato.telefone),
      );
      ignorados.gateway += processar.length - aprovados.length;
    } catch {
      // Falha técnica no gateway não descarta números válidos: os candidatos
      // seguem para a fila e a falha é destacada no resumo operacional.
      ignorados.gatewayFalhaTecnica += processar.length;
    }
  }

  const data = aprovados.map((candidato) => ({
    campanhaId: campanha.id,
    nomeEmpresa: candidato.nomeEmpresa,
    telefone: candidato.telefone,
    endereco: candidato.endereco,
    temSite: candidato.temSite,
    siteUrl: candidato.siteUrl,
    origem: input.fonte,
    ganchoAbordagem: buildGancho(campanha.sistema, {
      nomeEmpresa: candidato.nomeEmpresa,
      temSite: candidato.temSite,
    }),
    status: "NA_FILA" as const,
    modoAtendimento: "IA" as const,
  }));

  let salvos = 0;

  if (data.length > 0) {
    const created = await prisma.prospeccaoLead.createMany({
      data,
      skipDuplicates: true,
    });
    salvos = created.count;
  }

  const telefonesAprovados = aprovados.map((candidato) => candidato.telefone);
  const leads =
    telefonesAprovados.length > 0
      ? await prisma.prospeccaoLead.findMany({
          where: { telefone: { in: telefonesAprovados } },
          select: { id: true, nomeEmpresa: true, telefone: true },
          orderBy: { criadoEm: "asc" },
        })
      : [];

  return {
    ...resumoBase,
    encontrados,
    salvos,
    gatewayValidado,
    leads,
  };
}
