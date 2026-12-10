import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client";
import { PRODUCTS } from "../src/lib/products";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error(
    "DATABASE_URL não definida. Copie .env.example para .env e configure a conexão PostgreSQL.",
  );
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

/**
 * O seed é idempotente e sincroniza apenas o catálogo oficial de sistemas.
 * Clientes, assinaturas, leads e chamados são criados exclusivamente pela
 * operação real da plataforma.
 */
async function seedProducts() {
  for (const product of PRODUCTS) {
    await prisma.product.upsert({
      where: { slug: product.slug },
      update: {
        name: product.name,
        description: product.description,
        status: product.status,
        demoUrl: product.demoUrl,
        repositoryUrl: product.repositoryUrl,
      },
      create: {
        slug: product.slug,
        name: product.name,
        description: product.description,
        status: product.status,
        published: true,
        demoUrl: product.demoUrl,
        repositoryUrl: product.repositoryUrl,
      },
    });

    console.log(`✔ Sistema sincronizado: ${product.name} (${product.slug})`);
  }
}

async function main() {
  await seedProducts();
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error("✖ Falha ao executar o seed:", error);
    await prisma.$disconnect();
    process.exit(1);
  });
