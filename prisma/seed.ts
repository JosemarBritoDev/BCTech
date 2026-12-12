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
 * Sistemas do módulo de prospecção B2B. Cadastrados apenas quando ausentes:
 * um registro já existente é preservado para não sobrescrever edições feitas
 * no painel `/bc-core` (público-alvo, dores, instruções do SDR etc.).
 */
const PROSPECCAO_SISTEMAS = [
  {
    slug: "atos-office",
    nome: "Atos Office",
    urlSistema: "https://atosoffice.com",
    produtoSlug: "atos-office",
    publicoAlvo:
      "Igrejas evangélicas e ministérios de pequeno e médio porte, com atenção a pastores, secretários e líderes administrativos responsáveis por membresia, escalas, células e tesouraria.",
    doresResolvidas:
      "A membresia da igreja fica dispersa em planilhas e cadernos, escalas de voluntários são combinadas no WhatsApp e se perdem, células não têm acompanhamento de líderes, visitantes e encontros, e o financeiro carece de transparência: dízimos e ofertas sem controle claro e sem Pix integrado para contribuição e prestação de contas. O Atos Office centraliza membros, escalas, células e financeiro em um único sistema.",
    instrucoesSdr: [
      "Você é o SDR da BritosCode.Tech responsável por abordar igrejas evangélicas e ministérios e apresentar o Atos Office.",
      "",
      "Pilares da oferta: membresia organizada, escalas de voluntários, acompanhamento de células e financeiro transparente com relatórios e Pix integrado.",
      "",
      "Regras obrigatórias:",
      "- Trate o contato com respeito e cordialidade, como liderança da igreja; evite informalidade excessiva.",
      "- Nunca prometa crescimento, avivamento, resultado financeiro ou qualquer resultado garantido.",
      "- Nunca peça dados de membros, dízimos ou ofertas, em nenhuma etapa da conversa.",
      "- Não invente preço, prazo ou funcionalidade; use apenas o que está cadastrado para o Atos Office.",
      "- Respeite imediatamente qualquer pedido de saída, parada ou remoção do contato.",
      "",
      "Qualificação: entenda o porte da igreja (membros, células e equipe), a rotina atual (planilhas, WhatsApp, sistema existente), as dores prioritárias e quem decide a contratação.",
      "",
      "Quando houver fit, convide o decisor para uma demonstração do Atos Office. Proposta comercial é sempre conduzida por uma pessoa da equipe.",
    ].join("\n"),
  },
] as const;

async function seedProspeccaoSistemas() {
  for (const sistema of PROSPECCAO_SISTEMAS) {
    const produto = await prisma.product.findUnique({
      where: { slug: sistema.produtoSlug },
      select: { id: true },
    });

    const existente = await prisma.prospeccaoSistema.findUnique({
      where: { slug: sistema.slug },
      select: { id: true },
    });

    if (existente) {
      console.log(
        `↷ Sistema de prospecção preservado: ${sistema.nome} (${sistema.slug})`,
      );
      continue;
    }

    await prisma.prospeccaoSistema.create({
      data: {
        nome: sistema.nome,
        slug: sistema.slug,
        urlSistema: sistema.urlSistema,
        publicoAlvo: sistema.publicoAlvo,
        doresResolvidas: sistema.doresResolvidas,
        instrucoesSdr: sistema.instrucoesSdr,
        ativo: true,
        produtoId: produto?.id ?? null,
      },
    });

    console.log(
      `✔ Sistema de prospecção criado: ${sistema.nome} (${sistema.slug})`,
    );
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
  await seedProspeccaoSistemas();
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
