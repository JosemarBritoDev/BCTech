import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "@/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;

/**
 * Indica se existe uma DATABASE_URL configurada.
 * A ausência da variável é tratada como erro explícito nas operações de banco.
 */
export const isDatabaseConfigured = Boolean(connectionString);

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

function createPrismaClient() {
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL não definida. Copie .env.example para .env e configure a conexão PostgreSQL.",
    );
  }

  const adapter = new PrismaPg({ connectionString });

  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
}

/**
 * Retorna a instância única do Prisma Client no runtime do servidor.
 * Em desenvolvimento, reutiliza a instância entre hot reloads para evitar
 * múltiplos pools de conexão com o PostgreSQL.
 */
export function getPrismaClient(): PrismaClient | null {
  if (!connectionString) {
    return null;
  }

  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = createPrismaClient();
  }

  return globalForPrisma.prisma;
}

/**
 * Obriga a existência de uma conexão configurada. Use em mutações e consultas
 * críticas para falhar de forma explícita, nunca com dados de demonstração.
 */
export function requirePrismaClient(): PrismaClient {
  const client = getPrismaClient();

  if (!client) {
    throw new Error(
      "Banco de dados não configurado. Defina DATABASE_URL antes de continuar.",
    );
  }

  return client;
}
