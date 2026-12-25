import bcrypt from "bcryptjs";

const BCRYPT_COST = 12;

function normalizarSenha(senha: string): string {
  return senha.normalize("NFKC");
}

/** Gera o hash bcrypt (cost 12) da senha do parceiro. */
export async function gerarHashSenhaParceiro(senha: string): Promise<string> {
  return bcrypt.hash(normalizarSenha(senha), BCRYPT_COST);
}

/** Compara senha em texto puro com o hash bcrypt armazenado. */
export async function verificarSenhaParceiro(
  senha: string,
  hash: string,
): Promise<boolean> {
  try {
    return await bcrypt.compare(normalizarSenha(senha), hash);
  } catch {
    return false;
  }
}
