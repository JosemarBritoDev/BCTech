import { APP_TIME_ZONE } from "@/lib/utils";

/**
 * Regras puras de período do programa: ciclo de apuração do dia 25 ao dia 24
 * do mês seguinte e pagamento previsto para o dia 10 seguinte ao fechamento.
 * Datas são gravadas ao meio-dia UTC para não mudarem de dia no fuso BRT.
 */

export type PeriodoCiclo = {
  /** Mês do dia 24 no formato YYYY-MM. */
  mesReferencia: string;
  inicioEm: Date;
  fimEm: Date;
  pagamentoEm: Date;
};

export function formatarMesReferencia(ano: number, mes: number): string {
  return `${ano}-${String(mes).padStart(2, "0")}`;
}

export function parseMesReferencia(
  value: string,
): { ano: number; mes: number } | null {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(value.trim());

  if (!match) {
    return null;
  }

  const ano = Number(match[1]);
  const mes = Number(match[2]);

  if (!Number.isSafeInteger(ano) || ano < 2020 || ano > 2100) {
    return null;
  }

  return { ano, mes };
}

/**
 * Monta o ciclo cujo dia 24 cai em `mes`/`ano`.
 * Ex.: 2026-12 => 25/11/2026 a 24/12/2026, pagamento em 10/01/2027.
 */
export function periodoDoCiclo(ano: number, mes: number): PeriodoCiclo {
  return {
    mesReferencia: formatarMesReferencia(ano, mes),
    inicioEm: new Date(Date.UTC(ano, mes - 2, 25, 12, 0, 0, 0)),
    fimEm: new Date(Date.UTC(ano, mes - 1, 24, 12, 0, 0, 0)),
    pagamentoEm: new Date(Date.UTC(ano, mes, 10, 12, 0, 0, 0)),
  };
}

export function periodoDoMesReferencia(value: string): PeriodoCiclo | null {
  const parsed = parseMesReferencia(value);

  if (!parsed) {
    return null;
  }

  return periodoDoCiclo(parsed.ano, parsed.mes);
}

/**
 * Ciclo em andamento na data informada. A partir do dia 25 o ciclo já é o do
 * fechamento do mês seguinte, considerando o fuso de São Paulo.
 */
export function cicloAtual(now = new Date()): PeriodoCiclo {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: APP_TIME_ZONE,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(now);
  const anoLocal = Number(partes.find((parte) => parte.type === "year")?.value);
  const mesLocal = Number(partes.find((parte) => parte.type === "month")?.value);
  const diaLocal = Number(partes.find((parte) => parte.type === "day")?.value);
  let ano = anoLocal;
  let mes = mesLocal;

  if (diaLocal >= 25) {
    mes += 1;

    if (mes > 12) {
      mes = 1;
      ano += 1;
    }
  }

  return periodoDoCiclo(ano, mes);
}

export function adicionarMeses(data: Date, meses: number): Date {
  const resultado = new Date(data);
  const dia = resultado.getUTCDate();

  resultado.setUTCDate(1);
  resultado.setUTCMonth(resultado.getUTCMonth() + meses);

  const ultimoDiaDoMes = new Date(
    Date.UTC(resultado.getUTCFullYear(), resultado.getUTCMonth() + 1, 0),
  ).getUTCDate();

  resultado.setUTCDate(Math.min(dia, ultimoDiaDoMes));

  return resultado;
}
