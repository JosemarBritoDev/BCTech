type ErrorLike = {
  code?: unknown;
};

function getErrorCode(error: unknown): string | null {
  if (typeof error !== "object" || error === null) {
    return null;
  }

  const code = (error as ErrorLike).code;

  return typeof code === "string" ? code : null;
}

function redact(value: string): string {
  return value
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email]")
    .replace(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, "[cpf]")
    .replace(/\b\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}\b/g, "[cnpj]")
    .replace(/\b(?:\+?55)?[0-9]{10,11}\b/g, "[telefone]")
    .replace(
      /\b(?:\+?55\s?)?(?:\(?\d{2}\)?\s?)?\d{4,5}[-.\s]?\d{4}\b/g,
      "[telefone]",
    );
}

/**
 * Registra apenas contexto técnico de erros, sem payload de formulário,
 * metadados do Prisma ou dados pessoais. Em desenvolvimento, inclui uma
 * mensagem redigida e truncada para facilitar o diagnóstico.
 */
export function logServerError(context: string, error: unknown): void {
  const details: {
    name: string;
    code?: string;
    message?: string;
  } = {
    name: error instanceof Error ? error.name : typeof error,
  };
  const code = getErrorCode(error);

  if (code) {
    details.code = code;
  }

  if (process.env.NODE_ENV !== "production" && error instanceof Error) {
    details.message = redact(error.message).slice(0, 500);
  }

  console.error(context, details);
}
