import { z } from "zod";

/**
 * Motor puro do Programa de Parceiros.
 *
 * Sem acesso a banco ou APIs do servidor: o mesmo cálculo é usado na
 * simulação pública, no portal do parceiro e no fechamento de ciclo.
 * Os valores monetários são calculados em centavos inteiros para evitar
 * erros de ponto flutuante e só então convertidos para reais.
 */

export type DegrauComissao = {
  min: number;
  max: number | null;
  percentual: number;
};

export const DEGRAUS_PADRAO: DegrauComissao[] = [
  { min: 1, max: 5, percentual: 20 },
  { min: 6, max: 10, percentual: 30 },
  { min: 11, max: null, percentual: 40 },
];

export const degrauComissaoSchema = z.object({
  min: z
    .number({ error: "Cada degrau precisa de um número inicial." })
    .int("O início do degrau deve ser um número inteiro.")
    .min(1, "O degrau deve começar em 1 ou mais.")
    .max(100_000, "O início do degrau é alto demais."),
  max: z
    .number({ error: "Cada degrau precisa de um número final." })
    .int("O fim do degrau deve ser um número inteiro.")
    .min(1, "O fim do degrau deve ser 1 ou mais.")
    .max(100_000, "O fim do degrau é alto demais.")
    .nullable(),
  percentual: z
    .number({ error: "Informe o percentual do degrau." })
    .min(0, "O percentual não pode ser negativo.")
    .max(100, "O percentual não pode passar de 100%."),
});

export const degrausComissaoSchema = z
  .array(degrauComissaoSchema, {
    error: "Informe ao menos um degrau de comissão.",
  })
  .min(1, "Informe ao menos um degrau de comissão.")
  .max(12, "Informe no máximo 12 degraus de comissão.")
  .superRefine((degraus, ctx) => {
    const ordenados = [...degraus].sort((a, b) => a.min - b.min);

    if (ordenados[0]?.min !== 1) {
      ctx.addIssue({
        code: "custom",
        message: "O primeiro degrau deve começar em 1 cliente.",
      });
      return;
    }

    for (let indice = 0; indice < ordenados.length; indice += 1) {
      const atual = ordenados[indice];
      const proximo = ordenados[indice + 1];

      if (atual.max !== null && atual.max < atual.min) {
        ctx.addIssue({
          code: "custom",
          message: `No degrau que começa em ${atual.min}, o fim deve ser maior ou igual ao início.`,
        });
        return;
      }

      if (!proximo) {
        if (atual.max !== null) {
          ctx.addIssue({
            code: "custom",
            message:
              "O último degrau deve ser aberto (sem limite final) para cobrir todos os clientes.",
          });
          return;
        }
        continue;
      }

      if (atual.max === null) {
        ctx.addIssue({
          code: "custom",
          message: "Somente o último degrau pode ficar sem limite final.",
        });
        return;
      }

      if (proximo.min !== atual.max + 1) {
        ctx.addIssue({
          code: "custom",
          message:
            "Os degraus devem ser contínuos, sem sobreposição nem intervalos vazios.",
        });
        return;
      }
    }
  });

export function parseDegraus(value: unknown): DegrauComissao[] {
  let candidato = value;

  if (typeof value === "string") {
    try {
      candidato = JSON.parse(value) as unknown;
    } catch {
      return DEGRAUS_PADRAO.map((degrau) => ({ ...degrau }));
    }
  }

  const parsed = degrausComissaoSchema.safeParse(candidato);

  if (!parsed.success) {
    return DEGRAUS_PADRAO.map((degrau) => ({ ...degrau }));
  }

  return sanitizarDegraus(parsed.data);
}

export function sanitizarDegraus(degraus: DegrauComissao[]): DegrauComissao[] {
  return [...degraus]
    .sort((a, b) => a.min - b.min)
    .map((degrau) => ({
      min: degrau.min,
      max: degrau.max,
      percentual: degrau.percentual,
    }));
}

export function serializarDegraus(degraus: DegrauComissao[]): string {
  return JSON.stringify(sanitizarDegraus(degraus));
}

export function rotuloFaixaDegrau(degrau: DegrauComissao): string {
  if (degrau.max === null) {
    return `${degrau.min}º em diante`;
  }

  if (degrau.max === degrau.min) {
    return `${degrau.min}º`;
  }

  return `${degrau.min}º ao ${degrau.max}º`;
}

export function rotuloFaixaCurto(degrau: DegrauComissao): string {
  if (degrau.max === null) {
    return `${degrau.min}+`;
  }

  if (degrau.max === degrau.min) {
    return String(degrau.min);
  }

  return `${degrau.min}–${degrau.max}`;
}

export type SliceComissao = {
  min: number;
  max: number | null;
  percentual: number;
  clientes: number;
  baseMensal: number;
  comissaoMensal: number;
  comissaoAnual: number;
};

export type ResultadoComissao = {
  clientes: number;
  baseMensal: number;
  comissaoMensal: number;
  comissaoAnual: number;
  percentualEfetivo: number;
  slices: SliceComissao[];
  porCliente: Array<{ percentual: number; comissaoMensal: number }>;
};

export type ValorComissaoInput = number | string | null | undefined;

function paraNumeroSeguro(value: ValorComissaoInput): number {
  if (value === null || value === undefined || value === "") {
    return 0;
  }

  const numero = typeof value === "number" ? value : Number(value);

  return Number.isFinite(numero) ? numero : 0;
}

export function percentualCustomValido(
  value: ValorComissaoInput,
): number | null {
  const numero = paraNumeroSeguro(value);

  if (
    value === null ||
    value === undefined ||
    value === "" ||
    !Number.isFinite(numero) ||
    numero < 0 ||
    numero > 100
  ) {
    return null;
  }

  return numero;
}

function centavosParaReais(centavos: number): number {
  return Math.round(centavos) / 100;
}

type AcumuladorSlice = {
  degrau: DegrauComissao;
  percentual: number;
  clientes: number;
  baseCentavos: number;
  comissaoCentavos: number;
};

/**
 * Calcula a comissão recorrente de uma carteira de clientes ativos.
 *
 * Cada cliente ocupa um degrau pela ordem recebida (normalmente ordenada por
 * data de ativação). O percentual do degrau é aplicado sobre o valor mensal
 * daquele cliente. `comissaoCustom`, quando informada, substitui o percentual
 * de todos os degraus para aquele parceiro/produto.
 */
export function calcularComissaoPorValores(
  valoresMensais: readonly ValorComissaoInput[],
  degraus: readonly DegrauComissao[] = DEGRAUS_PADRAO,
  comissaoCustom?: ValorComissaoInput,
): ResultadoComissao {
  const degrausOrdenados = sanitizarDegraus([...degraus]);
  const custom = percentualCustomValido(comissaoCustom);
  const acumuladores: AcumuladorSlice[] = degrausOrdenados.map((degrau) => ({
    degrau,
    percentual: custom ?? degrau.percentual,
    clientes: 0,
    baseCentavos: 0,
    comissaoCentavos: 0,
  }));
  const porCliente: ResultadoComissao["porCliente"] = [];

  valoresMensais.forEach((valor, indice) => {
    const posicao = indice + 1;
    const valorCentavos = Math.max(
      0,
      Math.round(paraNumeroSeguro(valor) * 100),
    );
    const alvo =
      acumuladores.find(
        (item) =>
          posicao >= item.degrau.min &&
          (item.degrau.max === null || posicao <= item.degrau.max),
      ) ?? acumuladores[acumuladores.length - 1];

    if (!alvo) {
      return;
    }

    const comissaoCentavos = Math.round(
      (valorCentavos * alvo.percentual) / 100,
    );
    porCliente.push({
      percentual: alvo.percentual,
      comissaoMensal: centavosParaReais(comissaoCentavos),
    });
    alvo.clientes += 1;
    alvo.baseCentavos += valorCentavos;
    alvo.comissaoCentavos += comissaoCentavos;
  });

  const totalBaseCentavos = acumuladores.reduce(
    (total, item) => total + item.baseCentavos,
    0,
  );
  const totalComissaoCentavos = acumuladores.reduce(
    (total, item) => total + item.comissaoCentavos,
    0,
  );
  const slices: SliceComissao[] = acumuladores.map((item) => ({
    min: item.degrau.min,
    max: item.degrau.max,
    percentual: item.percentual,
    clientes: item.clientes,
    baseMensal: centavosParaReais(item.baseCentavos),
    comissaoMensal: centavosParaReais(item.comissaoCentavos),
    comissaoAnual: centavosParaReais(item.comissaoCentavos * 12),
  }));
  const comissaoMensal = centavosParaReais(totalComissaoCentavos);
  const baseMensal = centavosParaReais(totalBaseCentavos);

  return {
    clientes: valoresMensais.length,
    baseMensal,
    comissaoMensal,
    comissaoAnual: centavosParaReais(totalComissaoCentavos * 12),
    percentualEfetivo:
      totalBaseCentavos > 0
        ? Math.round((totalComissaoCentavos / totalBaseCentavos) * 10_000) /
          100
        : 0,
    slices,
    porCliente,
  };
}

export function ordenarIndicacoesPorAtivacao(
  a: { id: string; dataAtivacao: Date | null; createdAt: Date },
  b: { id: string; dataAtivacao: Date | null; createdAt: Date },
): number {
  return (
    (a.dataAtivacao ?? a.createdAt).getTime() -
      (b.dataAtivacao ?? b.createdAt).getTime() ||
    a.createdAt.getTime() - b.createdAt.getTime() ||
    a.id.localeCompare(b.id)
  );
}

export function calcularComissaoEscalonada(
  clientes: number,
  ticketMensal: number,
  degraus: readonly DegrauComissao[] = DEGRAUS_PADRAO,
  comissaoCustom?: ValorComissaoInput,
): ResultadoComissao {
  const total = Number.isFinite(clientes)
    ? Math.max(0, Math.floor(clientes))
    : 0;
  const ticket = Number.isFinite(ticketMensal)
    ? Math.max(0, ticketMensal)
    : 0;

  return calcularComissaoPorValores(
    Array.from({ length: total }, () => ticket),
    degraus,
    comissaoCustom,
  );
}
