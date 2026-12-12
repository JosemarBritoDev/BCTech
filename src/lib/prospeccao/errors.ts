/**
 * Erro de domínio do módulo de prospecção. O `status` é o código HTTP que a
 * rota deve devolver; `code` é um identificador técnico estável para logs e
 * `message` é uma mensagem genérica segura para o cliente (sem PII).
 */
export class ProspeccaoError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ProspeccaoError";
    this.status = status;
    this.code = code;
  }
}
