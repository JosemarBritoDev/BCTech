import {
  calcularComissaoPorValores,
  ordenarIndicacoesPorAtivacao,
  parseDegraus,
} from "@/lib/parceiros/calc";
import { decimalParaNumero, type DecimalLike } from "@/lib/parceiros/numero";
import { adicionarMeses } from "@/lib/parceiros/periodo";

type Indicacao = {
  id: string;
  produtoId: string;
  status: string;
  valorMensal: DecimalLike;
  dataAtivacao: Date | null;
  dataFimVigencia: Date | null;
  createdAt: Date;
  produto: { degrausJson: unknown; mesesVigencia?: number };
};

type Vinculo = {
  produtoId: string;
  habilitado: boolean;
  comissaoCustom: DecimalLike;
};

export function calcularPrevisaoPortal(
  indicacoes: readonly Indicacao[],
  vinculos: readonly Vinculo[],
  agora: Date,
) {
  const grupos = new Map<string, Indicacao[]>();
  const vinculosAtivos = new Map(
    vinculos.filter((vinculo) => vinculo.habilitado).map((vinculo) => [
      vinculo.produtoId,
      vinculo,
    ]),
  );

  for (const indicacao of indicacoes) {
    const ativacao = indicacao.dataAtivacao;
    if (
      indicacao.status !== "ATIVO" ||
      !ativacao ||
      ativacao > agora ||
      adicionarMeses(ativacao, indicacao.produto.mesesVigencia ?? 12) <= agora ||
      (indicacao.dataFimVigencia && indicacao.dataFimVigencia < agora) ||
      !vinculosAtivos.has(indicacao.produtoId)
    ) {
      continue;
    }

    const grupo = grupos.get(indicacao.produtoId) ?? [];
    grupo.push(indicacao);
    grupos.set(indicacao.produtoId, grupo);
  }

  const comissoes = new Map<
    string,
    { percentual: number; comissaoMensal: number }
  >();
  let totalCentavos = 0;

  for (const [produtoId, grupo] of grupos) {
    grupo.sort(ordenarIndicacoesPorAtivacao);
    const vinculo = vinculosAtivos.get(produtoId);
    const resultado = calcularComissaoPorValores(
      grupo.map((indicacao) => decimalParaNumero(indicacao.valorMensal)),
      parseDegraus(grupo[0].produto.degrausJson),
      vinculo?.comissaoCustom == null
        ? null
        : decimalParaNumero(vinculo.comissaoCustom),
    );

    resultado.porCliente.forEach((comissao, indice) => {
      comissoes.set(grupo[indice].id, comissao);
      totalCentavos += Math.round(comissao.comissaoMensal * 100);
    });
  }

  return {
    comissoes,
    quantidade: comissoes.size,
    total: totalCentavos / 100,
  };
}
