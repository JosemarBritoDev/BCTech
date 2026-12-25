import {
  calcularComissaoPorValores,
  parseDegraus,
  percentualCustomValido,
  type SliceComissao,
} from "@/lib/parceiros/calc";
import { decimalParaNumero } from "@/lib/parceiros/numero";
import { requirePrismaClient } from "@/lib/prisma";

export type PeriodoElegivel = {
  inicioEm: Date;
  fimEm: Date;
};

export type DetalhamentoRepasse = {
  degraus: SliceComissao[];
  indicacoes: Array<{
    id: string;
    valorMensal: number;
    dataAtivacao: string | null;
    dataFimVigencia: string | null;
  }>;
};

export type RepasseCalculado = {
  parceiroId: string;
  parceiroNome: string;
  parceiroCodigoRef: string;
  produtoId: string;
  produtoNome: string;
  indicacoesAtivas: number;
  baseCalculo: number;
  percentualEfetivo: number;
  valorComissao: number;
  detalhamento: DetalhamentoRepasse;
};

type IndicacaoBruta = {
  id: string;
  parceiroId: string;
  produtoId: string;
  valorMensal: unknown;
  dataAtivacao: Date | null;
  dataFimVigencia: Date | null;
  createdAt: Date;
  parceiro: {
    nome: string;
    codigoRef: string;
    status: string;
    produtos: Array<{
      produtoId: string;
      habilitado: boolean;
      comissaoCustom: unknown;
    }>;
  };
  produto: {
    id: string;
    nome: string;
    degrausJson: unknown;
  };
};

type Grupo = {
  parceiroId: string;
  parceiroNome: string;
  parceiroCodigoRef: string;
  produtoId: string;
  produtoNome: string;
  degrausJson: unknown;
  comissaoCustom: unknown;
  indicacoes: IndicacaoBruta[];
};

function ordenarIndicacoes(a: IndicacaoBruta, b: IndicacaoBruta): number {
  const dataA = (a.dataAtivacao ?? a.createdAt).getTime();
  const dataB = (b.dataAtivacao ?? b.createdAt).getTime();

  if (dataA !== dataB) {
    return dataA - dataB;
  }

  return a.createdAt.getTime() - b.createdAt.getTime();
}

function montarRepasses(grupos: Iterable<Grupo>): RepasseCalculado[] {
  const resultados: RepasseCalculado[] = [];

  for (const grupo of grupos) {
    const indicacoes = [...grupo.indicacoes].sort(ordenarIndicacoes);
    const degraus = parseDegraus(grupo.degrausJson);
    const custom = percentualCustomValido(
      grupo.comissaoCustom === null || grupo.comissaoCustom === undefined
        ? null
        : decimalParaNumero(grupo.comissaoCustom as { toString(): string }),
    );
    const valores = indicacoes.map((indicacao) =>
      decimalParaNumero(indicacao.valorMensal as { toString(): string }),
    );
    const resultado = calcularComissaoPorValores(valores, degraus, custom);

    if (resultado.clientes === 0) {
      continue;
    }

    resultados.push({
      parceiroId: grupo.parceiroId,
      parceiroNome: grupo.parceiroNome,
      parceiroCodigoRef: grupo.parceiroCodigoRef,
      produtoId: grupo.produtoId,
      produtoNome: grupo.produtoNome,
      indicacoesAtivas: resultado.clientes,
      baseCalculo: resultado.baseMensal,
      percentualEfetivo: resultado.percentualEfetivo,
      valorComissao: resultado.comissaoMensal,
      detalhamento: {
        degraus: resultado.slices,
        indicacoes: indicacoes.map((indicacao) => ({
          id: indicacao.id,
          valorMensal: decimalParaNumero(
            indicacao.valorMensal as { toString(): string },
          ),
          dataAtivacao: indicacao.dataAtivacao?.toISOString() ?? null,
          dataFimVigencia: indicacao.dataFimVigencia?.toISOString() ?? null,
        })),
      },
    });
  }

  return resultados.sort((a, b) => b.valorComissao - a.valorComissao);
}

const indicacaoSelect = {
  id: true,
  parceiroId: true,
  produtoId: true,
  valorMensal: true,
  dataAtivacao: true,
  dataFimVigencia: true,
  createdAt: true,
  parceiro: {
    select: {
      nome: true,
      codigoRef: true,
      status: true,
      produtos: {
        select: {
          produtoId: true,
          habilitado: true,
          comissaoCustom: true,
        },
      },
    },
  },
  produto: {
    select: {
      id: true,
      nome: true,
      degrausJson: true,
    },
  },
} as const;

function agruparIndicacoes(
  indicacoes: IndicacaoBruta[],
): RepasseCalculado[] {
  const grupos = new Map<string, Grupo>();

  for (const indicacao of indicacoes) {
    if (indicacao.parceiro.status !== "ATIVO") {
      continue;
    }

    const vinculo = indicacao.parceiro.produtos.find(
      (item) => item.produtoId === indicacao.produtoId,
    );

    if (!vinculo?.habilitado) {
      continue;
    }

    const chave = `${indicacao.parceiroId}:${indicacao.produtoId}`;
    const existente = grupos.get(chave);

    if (existente) {
      existente.indicacoes.push(indicacao);
      continue;
    }

    grupos.set(chave, {
      parceiroId: indicacao.parceiroId,
      parceiroNome: indicacao.parceiro.nome,
      parceiroCodigoRef: indicacao.parceiro.codigoRef,
      produtoId: indicacao.produtoId,
      produtoNome: indicacao.produto.nome,
      degrausJson: indicacao.produto.degrausJson,
      comissaoCustom: vinculo.comissaoCustom,
      indicacoes: [indicacao],
    });
  }

  return montarRepasses(grupos.values());
}

/**
 * Previsão mensal de repasses para indicações ATIVAS dentro da vigência na
 * data informada. Usada no dashboard administrativo.
 */
export async function calcularPrevisaoRepasses(
  now = new Date(),
): Promise<RepasseCalculado[]> {
  const prisma = requirePrismaClient();
  const indicacoes = await prisma.indicacaoVenda.findMany({
    where: {
      status: "ATIVO",
      OR: [
        { dataFimVigencia: null },
        { dataFimVigencia: { gte: now } },
      ],
      AND: [
        {
          OR: [
            { dataAtivacao: null },
            { dataAtivacao: { lte: now } },
          ],
        },
      ],
    },
    select: indicacaoSelect,
  });

  return agruparIndicacoes(indicacoes);
}

/**
 * Calcula os repasses de um ciclo 25→24: indicações ATIVAS com ativação até
 * o fim do ciclo e vigência cobrindo ao menos o início do período.
 */
export async function calcularRepassesDoCiclo(
  periodo: PeriodoElegivel,
): Promise<RepasseCalculado[]> {
  const prisma = requirePrismaClient();
  const indicacoes = await prisma.indicacaoVenda.findMany({
    where: {
      status: "ATIVO",
      AND: [
        {
          OR: [
            { dataAtivacao: { lte: periodo.fimEm } },
            { dataAtivacao: null, createdAt: { lte: periodo.fimEm } },
          ],
        },
        {
          OR: [
            { dataFimVigencia: null },
            { dataFimVigencia: { gte: periodo.inicioEm } },
          ],
        },
      ],
    },
    select: indicacaoSelect,
  });

  return agruparIndicacoes(indicacoes);
}

export function totalDosRepasses(repasses: readonly RepasseCalculado[]): number {
  return repasses.reduce((total, item) => total + item.valorComissao, 0);
}
