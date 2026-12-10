import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client";
import { hashPassword } from "../src/lib/auth/password";
import { PRODUCTS } from "../src/lib/products";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error(
    "DATABASE_URL não definida. Copie .env.example para .env e configure a conexão PostgreSQL.",
  );
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

type SeedClient = {
  key: string;
  name: string;
  document: string;
};

const clients: SeedClient[] = [
  {
    key: "vida-plena",
    name: "Clínica Vida Plena",
    document: "12.345.678/0001-90",
  },
  {
    key: "atelie-aurora",
    name: "Ateliê Aurora",
    document: "98.765.432/0001-10",
  },
  {
    key: "construtora-horizonte",
    name: "Construtora Horizonte",
    document: "45.678.901/0001-23",
  },
  {
    key: "igreja-nova-vida",
    name: "Igreja Nova Vida",
    document: "31.222.333/0001-44",
  },
];

type SeedSubscription = {
  id: string;
  clientKey: string;
  productSlug: string;
  planName: string;
  amount: number;
  status: "TRIAL" | "ACTIVE" | "INACTIVE" | "PAST_DUE" | "CANCELED";
  asaasCustomerId: string;
  asaasSubscriptionId: string;
  currentPeriodEnd: Date;
  dueDay: number;
};

const subscriptions: SeedSubscription[] = [
  {
    id: "seed-sub-vida-plena-health",
    clientKey: "vida-plena",
    productSlug: "britoscode-health",
    planName: "Growth",
    amount: 489,
    status: "ACTIVE",
    asaasCustomerId: "cus_demo_vida_plena",
    asaasSubscriptionId: "sub_demo_vida_plena",
    currentPeriodEnd: new Date("2026-12-10T00:00:00.000Z"),
    dueDay: 10,
  },
  {
    id: "seed-sub-aurora-bcmodas",
    clientKey: "atelie-aurora",
    productSlug: "bcmodas",
    planName: "Pro",
    amount: 349,
    status: "ACTIVE",
    asaasCustomerId: "cus_demo_atelie_aurora",
    asaasSubscriptionId: "sub_demo_atelie_aurora",
    currentPeriodEnd: new Date("2026-12-05T00:00:00.000Z"),
    dueDay: 5,
  },
  {
    id: "seed-sub-horizonte-matcom",
    clientKey: "construtora-horizonte",
    productSlug: "matcom",
    planName: "Enterprise",
    amount: 890,
    status: "ACTIVE",
    asaasCustomerId: "cus_demo_horizonte",
    asaasSubscriptionId: "sub_demo_horizonte",
    currentPeriodEnd: new Date("2026-12-15T00:00:00.000Z"),
    dueDay: 15,
  },
  {
    id: "seed-sub-igreja-atos",
    clientKey: "igreja-nova-vida",
    productSlug: "atos-office",
    planName: "Igreja",
    amount: 299,
    status: "PAST_DUE",
    asaasCustomerId: "cus_demo_igreja_nova_vida",
    asaasSubscriptionId: "sub_demo_igreja_nova_vida",
    currentPeriodEnd: new Date("2026-11-01T00:00:00.000Z"),
    dueDay: 1,
  },
];

type SeedTicket = {
  id: string;
  clientKey: string;
  productSlug: string;
  title: string;
  description: string;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED";
  priority: "LOW" | "MEDIUM" | "HIGH";
};

const tickets: SeedTicket[] = [
  {
    id: "seed-ticket-vida-plena-001",
    clientKey: "vida-plena",
    productSlug: "britoscode-health",
    title: "Erro ao emitir relatório de atendimentos",
    description:
      "O relatório mensal de atendimentos retorna erro 500 ao filtrar por convênio.",
    status: "IN_PROGRESS",
    priority: "HIGH",
  },
  {
    id: "seed-ticket-aurora-001",
    clientKey: "atelie-aurora",
    productSlug: "bcmodas",
    title: "Dúvida sobre ficha técnica de estamparia",
    description:
      "Precisamos adicionar campos personalizados na ficha técnica de estamparia.",
    status: "OPEN",
    priority: "MEDIUM",
  },
  {
    id: "seed-ticket-horizonte-001",
    clientKey: "construtora-horizonte",
    productSlug: "matcom",
    title: "Pedido duplicado no checkout B2B",
    description:
      "Um pedido foi registrado duas vezes após o cliente atualizar a página de pagamento.",
    status: "OPEN",
    priority: "HIGH",
  },
  {
    id: "seed-ticket-igreja-001",
    clientKey: "igreja-nova-vida",
    productSlug: "atos-office",
    title: "Relatório de células por líder",
    description:
      "Solicitamos um relatório mensal com a participação das células por líder e por bairro.",
    status: "RESOLVED",
    priority: "LOW",
  },
];

type SeedLead = {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  message: string;
  status: "NEW" | "CONTACTED" | "QUALIFIED" | "CONVERTED" | "LOST";
  productSlug: string;
};

const leads: SeedLead[] = [
  {
    id: "seed-lead-rede-bem-estar",
    name: "Marina Costa",
    email: "marina@redebemestar.example",
    phone: "(11) 98888-1111",
    company: "Rede Bem-Estar",
    message: "Queremos avaliar o BritosCode Health para três unidades.",
    status: "CONTACTED",
    productSlug: "britoscode-health",
  },
  {
    id: "seed-lead-monte-carlo",
    name: "Rafael Lima",
    email: "rafael@montecarlo.example",
    phone: "(11) 97777-2222",
    company: "Confecção Monte Carlo",
    message: "Precisamos integrar produção e estoque no BCModas.",
    status: "NEW",
    productSlug: "bcmodas",
  },
  {
    id: "seed-lead-horizonte",
    name: "Camila Duarte",
    email: "camila@horizonte.example",
    phone: "(11) 96666-3333",
    company: "Horizonte Materiais",
    message: "Interesse no PDV e no controle de estoque do MatCom.",
    status: "QUALIFIED",
    productSlug: "matcom",
  },
  {
    id: "seed-lead-caminho-da-graca",
    name: "Samuel Rocha",
    email: "samuel@caminhodagraca.example",
    phone: "(11) 95555-4444",
    company: "Igreja Caminho da Graça",
    message: "Queremos organizar a secretaria e o controle de células no Atos Office.",
    status: "NEW",
    productSlug: "atos-office",
  },
];

async function seedProducts() {
  const records = new Map<string, string>();

  for (const product of PRODUCTS) {
    const record = await prisma.product.upsert({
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

    records.set(product.slug, record.id);
    console.log(`✔ Sistema sincronizado: ${product.name} (${product.slug})`);
  }

  return records;
}

async function seedClients() {
  const records = new Map<string, string>();

  for (const client of clients) {
    const record = await prisma.client.upsert({
      where: { document: client.document },
      update: { name: client.name },
      create: { name: client.name, document: client.document },
    });

    records.set(client.key, record.id);
    console.log(`✔ Cliente sincronizado: ${client.name}`);
  }

  return records;
}

async function seedSubscriptions(
  productIds: Map<string, string>,
  clientIds: Map<string, string>,
) {
  for (const subscription of subscriptions) {
    const clientId = clientIds.get(subscription.clientKey);
    const productId = productIds.get(subscription.productSlug);

    if (!clientId || !productId) {
      throw new Error(
        `Referência inválida no seed da assinatura ${subscription.id}`,
      );
    }

    await prisma.subscription.upsert({
      where: { id: subscription.id },
      update: {
        clientId,
        productId,
        planName: subscription.planName,
        amount: subscription.amount,
        status: subscription.status,
        asaasCustomerId: subscription.asaasCustomerId,
        asaasSubscriptionId: subscription.asaasSubscriptionId,
        currentPeriodEnd: subscription.currentPeriodEnd,
        dueDay: subscription.dueDay,
      },
      create: {
        id: subscription.id,
        clientId,
        productId,
        planName: subscription.planName,
        amount: subscription.amount,
        status: subscription.status,
        asaasCustomerId: subscription.asaasCustomerId,
        asaasSubscriptionId: subscription.asaasSubscriptionId,
        currentPeriodEnd: subscription.currentPeriodEnd,
        dueDay: subscription.dueDay,
      },
    });

    console.log(`✔ Assinatura sincronizada: ${subscription.id}`);
  }
}

async function seedTickets(
  productIds: Map<string, string>,
  clientIds: Map<string, string>,
) {
  for (const ticket of tickets) {
    const clientId = clientIds.get(ticket.clientKey);
    const productId = productIds.get(ticket.productSlug);

    if (!clientId || !productId) {
      throw new Error(
        `Referência inválida no seed do chamado ${ticket.id}`,
      );
    }

    await prisma.ticket.upsert({
      where: { id: ticket.id },
      update: {
        clientId,
        productId,
        title: ticket.title,
        description: ticket.description,
        status: ticket.status,
        priority: ticket.priority,
      },
      create: {
        id: ticket.id,
        clientId,
        productId,
        title: ticket.title,
        description: ticket.description,
        status: ticket.status,
        priority: ticket.priority,
      },
    });

    console.log(`✔ Chamado sincronizado: ${ticket.id}`);
  }
}

async function seedLeads(productIds: Map<string, string>) {
  for (const lead of leads) {
    const productId = productIds.get(lead.productSlug);

    if (!productId) {
      throw new Error(`Referência inválida no seed do lead ${lead.id}`);
    }

    await prisma.lead.upsert({
      where: { id: lead.id },
      update: {
        name: lead.name,
        email: lead.email,
        phone: lead.phone,
        company: lead.company,
        message: lead.message,
        status: lead.status,
        productId,
      },
      create: {
        id: lead.id,
        name: lead.name,
        email: lead.email,
        phone: lead.phone,
        company: lead.company,
        message: lead.message,
        status: lead.status,
        productId,
      },
    });

    console.log(`✔ Lead sincronizado: ${lead.id}`);
  }
}

async function seedAdminUser() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!email && !password) {
    console.log(
      "ℹ Usuário admin não criado: defina ADMIN_EMAIL e ADMIN_PASSWORD para habilitar o acesso ao /admin.",
    );
    return;
  }

  if (!email || !password || password.length < 12) {
    throw new Error(
      "ADMIN_EMAIL e ADMIN_PASSWORD devem estar definidos; a senha precisa ter pelo menos 12 caracteres.",
    );
  }

  const name = process.env.ADMIN_NAME?.trim() || "Administrador BCTech";
  const passwordHash = await hashPassword(password);

  await prisma.user.upsert({
    where: { email },
    update: { name, passwordHash, role: "ADMIN" },
    create: { email, name, passwordHash, role: "ADMIN" },
  });

  console.log(`✔ Administrador sincronizado: ${email}`);
}

async function main() {
  const productIds = await seedProducts();
  const clientIds = await seedClients();

  await seedSubscriptions(productIds, clientIds);
  await seedTickets(productIds, clientIds);
  await seedLeads(productIds);
  await seedAdminUser();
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
