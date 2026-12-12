/**
 * Detecção de opt-out em mensagens de WhatsApp.
 *
 * A normalização remove acentos, pontuação e diferenças de caixa para que
 * "NÃO QUERO MAIS" e "nao quero mais" tenham o mesmo efeito. A correspondência
 * é feita por frase/token completo, evitando falsos positivos como "parece".
 *
 * Decisão documentada: "não tenho interesse" e "sem interesse" são tratados
 * como opt-out, exceto quando a mesma mensagem tem um contraste seguido de
 * intenção positiva ("não tenho interesse em X, mas quero Y"). Nesse caso a
 * pessoa está recusando um ponto específico, não o canal.
 */

const FRASES_FORTES: readonly string[] = [
  "pare",
  "parar",
  "sair",
  "remover",
  "remova",
  "me remove",
  "descadastrar",
  "descadastre",
  "nao quero mais",
  "nao tenho mais interesse",
  "nao me perturbe",
  "nao envie mais",
  "bloquear",
  "cancelar contato",
  "unsubscribe",
];

const FRASES_SUAVES: readonly string[] = [
  "nao tenho interesse",
  "sem interesse",
];

const CONTRASTE = /\b(?:mas|porem|contudo|entretanto|so que)\b/;
const INTENCAO_POSITIVA =
  /\b(?:quero|gostaria|tenho interesse|me interessa|podemos|poderia)\b/;

export function normalizarTexto(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function contemFraseNormalizada(
  textoNormalizado: string,
  frase: string,
): boolean {
  return ` ${textoNormalizado} `.includes(` ${frase} `);
}

function temContrasteComIntencaoPositiva(textoNormalizado: string): boolean {
  if (!CONTRASTE.test(textoNormalizado)) {
    return false;
  }

  // Remove as próprias frases suaves antes de procurar intenção positiva:
  // "não tenho interesse" não pode satisfazer o padrão "tenho interesse".
  const semFrasesSuaves = textoNormalizado.replace(
    /\b(?:nao tenho interesse|sem interesse)\b/g,
    " ",
  );

  return INTENCAO_POSITIVA.test(semFrasesSuaves);
}

/**
 * Retorna `true` quando a mensagem deve acionar opt-out imediato.
 * A ausência de texto (mídia) nunca aciona opt-out.
 */
export function detectarOptOut(texto: string | null | undefined): boolean {
  if (!texto) {
    return false;
  }

  const normalizado = normalizarTexto(texto);

  if (!normalizado) {
    return false;
  }

  if (FRASES_FORTES.some((frase) => contemFraseNormalizada(normalizado, frase))) {
    return true;
  }

  const temFraseSuave = FRASES_SUAVES.some((frase) =>
    contemFraseNormalizada(normalizado, frase),
  );

  if (!temFraseSuave) {
    return false;
  }

  return !temContrasteComIntencaoPositiva(normalizado);
}
