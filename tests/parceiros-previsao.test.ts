import assert from "node:assert/strict";
import test from "node:test";

import { DEGRAUS_PADRAO } from "../src/lib/parceiros/calc";
import { cicloAtual } from "../src/lib/parceiros/periodo";
import { calcularPrevisaoPortal } from "../src/lib/parceiros/previsao-portal";

const agora = new Date("2026-12-25T15:00:00Z");
const vinculos = [
  { produtoId: "a", habilitado: true, comissaoCustom: null },
];

function indicacao(id: string, overrides: Record<string, unknown> = {}) {
  return {
    id,
    produtoId: "a",
    status: "ATIVO",
    valorMensal: 696.49,
    dataAtivacao: new Date("2026-02-01T12:00:00Z"),
    dataFimVigencia: new Date("2027-02-01T12:00:00Z"),
    createdAt: new Date("2026-02-01T12:00:00Z"),
    produto: { degrausJson: DEGRAUS_PADRAO },
    ...overrides,
  };
}

test("ordena as elegíveis por ativação e desempata por id antes de aplicar os degraus", () => {
  const indicacoes = Array.from({ length: 11 }, (_, i) =>
    indicacao(String(i + 1).padStart(2, "0")),
  ).reverse();
  const resultado = calcularPrevisaoPortal(indicacoes, vinculos, agora);

  assert.equal(resultado.quantidade, 11);
  assert.deepEqual(resultado.comissoes.get("05"), {
    percentual: 20,
    comissaoMensal: 139.3,
  });
  assert.deepEqual(resultado.comissoes.get("06"), {
    percentual: 30,
    comissaoMensal: 208.95,
  });
  assert.deepEqual(resultado.comissoes.get("11"), {
    percentual: 40,
    comissaoMensal: 278.6,
  });
  assert.equal(resultado.total, 2019.85);
});

test("a ordem de ativação prevalece sobre a data de cadastro", () => {
  const anteriores = Array.from({ length: 5 }, (_, i) =>
    indicacao(`anterior-${i}`, {
      dataAtivacao: new Date("2026-01-01T12:00:00Z"),
      createdAt: new Date("2026-03-01T12:00:00Z"),
    }),
  );
  const posterior = indicacao("posterior", {
    createdAt: new Date("2025-12-01T12:00:00Z"),
  });
  const resultado = calcularPrevisaoPortal([posterior, ...anteriores], vinculos, agora);
  assert.equal(resultado.comissoes.get("posterior")?.percentual, 30);
});

test("exclui indicações sem vigência atual, inativas e sem vínculo habilitado", () => {
  const resultado = calcularPrevisaoPortal(
    [
      indicacao("valida", { dataFimVigencia: null }),
      indicacao("inativa", { status: "ENCERRADO" }),
      indicacao("pendente", { status: "LEAD" }),
      indicacao("futura", { dataAtivacao: new Date("2026-12-26T00:00:00Z") }),
      indicacao("sem-ativacao", { dataAtivacao: null }),
      indicacao("vencida", { dataFimVigencia: new Date("2026-12-24T00:00:00Z") }),
      indicacao("12-meses", {
        dataAtivacao: new Date("2025-12-25T15:00:00Z"),
        dataFimVigencia: null,
      }),
      indicacao("desabilitada", { produtoId: "b" }),
    ],
    vinculos,
    agora,
  );
  assert.deepEqual([...resultado.comissoes.keys()], ["valida"]);
  assert.equal(resultado.total, 139.3);
  const vazia = calcularPrevisaoPortal([], vinculos, agora);
  assert.equal(vazia.quantidade, 0);
  assert.equal(vazia.total, 0);
});

test("usa vigência configurada por produto e mantém 12 meses como fallback", () => {
  const resultado = calcularPrevisaoPortal(
    [
      indicacao("vigencia-customizada", {
        dataAtivacao: new Date("2026-05-25T15:00:00Z"),
        dataFimVigencia: null,
        produto: {
          degrausJson: DEGRAUS_PADRAO,
          mesesVigencia: 6,
        },
      }),
      indicacao("vigencia-padrao", {
        dataAtivacao: new Date("2025-12-26T15:00:00Z"),
        dataFimVigencia: null,
      }),
    ],
    vinculos,
    agora,
  );

  assert.deepEqual([...resultado.comissoes.keys()], ["vigencia-padrao"]);
});

test("respeita percentuais personalizados e separa as faixas por sistema", () => {
  const resultado = calcularPrevisaoPortal(
    [
      indicacao("a1"),
      indicacao("b1", { produtoId: "b" }),
    ],
    [
      ...vinculos,
      { produtoId: "b", habilitado: true, comissaoCustom: 15 },
    ],
    agora,
  );
  assert.equal(resultado.comissoes.get("a1")?.percentual, 20);
  assert.equal(resultado.comissoes.get("b1")?.percentual, 15);
  assert.equal(resultado.total, 243.77);
});

test("define o ciclo no fuso de São Paulo e atravessa o ano", () => {
  const antes = cicloAtual(new Date("2026-12-25T02:59:59Z"));
  const depois = cicloAtual(new Date("2026-12-25T03:00:00Z"));
  assert.equal(antes.mesReferencia, "2026-12");
  assert.equal(depois.mesReferencia, "2027-01");
  assert.equal(depois.inicioEm.toISOString(), "2026-12-25T12:00:00.000Z");
  assert.equal(depois.fimEm.toISOString(), "2027-01-24T12:00:00.000Z");
  assert.equal(depois.pagamentoEm.toISOString(), "2027-02-10T12:00:00.000Z");
});
