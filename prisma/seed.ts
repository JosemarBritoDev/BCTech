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

/**
 * Atalhos operacionais do escritório. Criados apenas quando a tabela está
 * vazia para não sobrescrever ajustes feitos pela operação.
 */
const QUICK_SHORTCUTS = [
  { name: "Vercel", url: "https://vercel.com/dashboard", group: "INFRASTRUCTURE" },
  { name: "Supabase", url: "https://supabase.com/dashboard", group: "INFRASTRUCTURE" },
  { name: "Cloudflare", url: "https://dash.cloudflare.com", group: "INFRASTRUCTURE" },
  { name: "GitHub", url: "https://github.com", group: "DEVELOPMENT" },
  { name: "GitHub Actions", url: "https://github.com/features/actions", group: "DEVELOPMENT" },
  { name: "Asaas", url: "https://www.asaas.com", group: "FINANCIAL" },
  { name: "PagBank", url: "https://pagbank.com.br", group: "FINANCIAL" },
  { name: "Google Search Console", url: "https://search.google.com/search-console", group: "MARKETING" },
  { name: "Bing Webmaster Tools", url: "https://www.bing.com/webmasters", group: "MARKETING" },
] as const;

async function seedQuickShortcuts() {
  const count = await prisma.quickShortcut.count();

  if (count > 0) {
    console.log(`↷ Atalhos preservados (${count} registros existentes).`);
    return;
  }

  await prisma.quickShortcut.createMany({ data: [...QUICK_SHORTCUTS] });

  console.log(`✔ Atalhos cadastrados: ${QUICK_SHORTCUTS.length}`);
}

/**
 * Serviços monitorados reais do ecossistema. BCModas ainda não possui URL de
 * saúde pública, então fica pré-cadastrado sem URL para configuração na UI.
 */
const MONITORED_SERVICES = [
  {
    name: "BCTech Hub",
    systemSlug: "bctech",
    healthUrl: "https://www.britoscode.tech",
    hostingProvider: "VERCEL",
    active: true,
  },
  {
    name: "Atos Office",
    systemSlug: "atosoffice",
    healthUrl: "https://www.atosoffice.com",
    hostingProvider: "VERCEL",
    active: true,
  },
  {
    name: "BritosCode Health",
    systemSlug: "bchealth",
    healthUrl: "https://clinica-saas-5isy.onrender.com/",
    hostingProvider: "RENDER",
    active: true,
  },
  {
    name: "BCModas",
    systemSlug: "bcmodas",
    healthUrl: null,
    hostingProvider: "VERCEL",
    active: true,
    lastStatus: "UNKNOWN",
  },
] as const;

async function seedMonitoredServices() {
  const count = await prisma.monitoredService.count();

  if (count > 0) {
    console.log(`↷ Serviços monitorados preservados (${count} registros existentes).`);
    return;
  }

  await prisma.monitoredService.createMany({ data: [...MONITORED_SERVICES] });

  console.log(`✔ Serviços monitorados cadastrados: ${MONITORED_SERVICES.length}`);
}

async function main() {
  await seedProducts();
  await seedQuickShortcuts();
  await seedMonitoredServices();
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
