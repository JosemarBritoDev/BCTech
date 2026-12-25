import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client";
import { DEGRAUS_PADRAO } from "../src/lib/parceiros/calc";
import { PRODUCTS } from "../src/lib/products";
import { SISTEMA_PROSPECCAO_PERMITIDO } from "../src/lib/prospeccao/escopo";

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

type ProspeccaoSistemaSeed = {
  slug: string;
  nome: string;
  urlSistema: string;
  produtoSlug: string;
  publicoAlvo: string;
  doresResolvidas: string;
  modulosChave: string;
  tom: string;
  qualificacao: string;
  ativo: boolean;
};

/**
 * Monta as instruções do SDR com os módulos-chave, dores e regras de cada
 * sistema. O texto é injetado em runtime no prompt pelo `ProspeccaoSistema`.
 */
function montarInstrucoesSdr(sistema: ProspeccaoSistemaSeed): string {
  return [
    `Você é o SDR da BritosCode.Tech responsável por abordar ${sistema.publicoAlvo} e apresentar o ${sistema.nome}.`,
    "",
    `Módulos-chave: ${sistema.modulosChave}`,
    "",
    "Regras obrigatórias:",
    `- ${sistema.tom}`,
    "- Na primeira abordagem, nunca envie link, URL, domínio ou convite para acessar site.",
    "- Use no máximo dois módulos-chave na primeira mensagem e cite uma ou duas dores reais do segmento.",
    "- Termine a primeira mensagem com uma pergunta curta e aberta sobre como a rotina funciona hoje.",
    "- Depois que a pessoa responder, reconheça o que ela contou, adapte a explicação à dor mencionada e envie a URL oficial uma única vez.",
    "- Nunca prometa crescimento, resultado financeiro ou qualquer resultado garantido.",
    "- Nunca peça dados de clientes, pacientes, membros, dízimos, ofertas ou informações sensíveis.",
    "- Não invente preço, prazo ou funcionalidade; use apenas o que está cadastrado para o sistema.",
    "- Respeite imediatamente qualquer pedido de saída, parada ou remoção do contato.",
    "",
    `Qualificação: ${sistema.qualificacao}`,
    "",
    "Quando houver fit e a pessoa pedir demonstração, orçamento ou proposta, avise que o especialista Josemar dará continuidade. A proposta comercial é sempre conduzida por uma pessoa da equipe.",
  ].join("\n");
}

/**
 * Sistemas do módulo de prospecção B2B. Até segunda ordem, apenas o Atos
 * Office pode prospectar: os demais ficam cadastrados como inativos, prontos
 * para reativação futura, sem receber garimpo, agendamento ou disparos.
 */
const PROSPECCAO_SISTEMAS: readonly ProspeccaoSistemaSeed[] = [
  {
    slug: "atos-office",
    nome: "Atos Office",
    urlSistema: "https://atosoffice.com",
    produtoSlug: "atos-office",
    publicoAlvo:
      "igrejas evangélicas e ministérios de pequeno e médio porte, com atenção a pastores, secretários e líderes administrativos responsáveis por membresia, escalas, células e tesouraria",
    doresResolvidas:
      "A membresia da igreja fica dispersa em planilhas e cadernos, escalas de voluntários são combinadas no WhatsApp e se perdem, células não têm acompanhamento de líderes, visitantes e encontros ficam sem follow-up, e o financeiro carece de transparência: dízimos e ofertas sem controle claro e sem Pix integrado para contribuição e prestação de contas. O Atos Office centraliza membros, escalas, células e financeiro em um único sistema.",
    modulosChave:
      "carteirinha digital de membros; cadastro de membros, visitantes e famílias; mural de recados e avisos; escalas de voluntários e ministérios; gestão de células e grupos; dízimos e ofertas com relatórios e Pix integrado.",
    tom: "Trate o contato com respeito e cordialidade, como liderança da igreja; use linguagem próxima, sem informalidade excessiva.",
    qualificacao:
      "entenda o porte da igreja (membros, células e equipe), a rotina atual (planilhas, WhatsApp, sistema existente), as dores prioritárias e quem decide a contratação.",
    ativo: true,
  },
  {
    slug: "britoscode-health",
    nome: "BritosCode Health",
    urlSistema: "https://clinica-saas-5isy.onrender.com/",
    produtoSlug: "britoscode-health",
    publicoAlvo:
      "clínicas, consultórios e profissionais da saúde de pequeno e médio porte, com atenção a gestores, recepção e corpo clínico",
    doresResolvidas:
      "A agenda é controlada em papel ou WhatsApp e gera conflitos, atrasos e faltas; o prontuário fica em pastas físicas e dificulta o histórico do paciente; o faturamento de convênios e particulares se perde em planilhas; repasses e controle financeiro ficam sem visão clara; e os relatórios de atendimento e produtividade não existem. O BritosCode Health reúne agenda, prontuário, financeiro e indicadores em um só sistema.",
    modulosChave:
      "agenda de consultas com confirmações; prontuário eletrônico e histórico do paciente; faturamento de convênios e particulares; controle financeiro e repasses; relatórios de atendimentos e produtividade.",
    tom: "Use tom técnico e cordial, adequado a gestores de clínicas e profissionais da saúde; evite jargão de marketing.",
    qualificacao:
      "entenda especialidades, volume de atendimentos, número de profissionais e salas, convênios atendidos, sistema atual e quem decide a contratação.",
    ativo: false,
  },
  {
    slug: "matcom",
    nome: "MatCom",
    urlSistema: "https://matcom-britoscode.vercel.app/",
    produtoSlug: "matcom",
    publicoAlvo:
      "lojas de materiais de construção, depósitos e distribuidores de pequeno e médio porte, com atenção a donos, gerentes e equipe de balcão",
    doresResolvidas:
      "O PDV é lento e forma fila no balcão; o estoque é controlado de cabeça ou em planilhas e falta produto na hora da venda; orçamentos e condições de pagamento ficam no papel; o histórico de compras do cliente não é consultado; e vendas, margem e caixa só aparecem no fim do mês. O MatCom organiza PDV, estoque, orçamentos e financeiro na rotina da loja.",
    modulosChave:
      "PDV rápido para atendimento no balcão; controle de estoque e alertas de reposição; orçamentos, vendas e condições de pagamento; cadastro de clientes e histórico de compras; relatórios de vendas, margem e caixa.",
    tom: "Fale como quem entende a correria do balcão: direto, prático e cordial.",
    qualificacao:
      "entenda o tamanho da loja, o volume de vendas, como o estoque é controlado hoje, as formas de pagamento, o sistema atual e quem decide a contratação.",
    ativo: false,
  },
  {
    slug: "bcmodas",
    nome: "BCModas",
    urlSistema: "https://britoscode.tech/sistemas/bcmodas",
    produtoSlug: "bcmodas",
    publicoAlvo:
      "lojas de vestuário, boutiques, confecções e marcas de moda de pequeno e médio porte, com atenção a donos, gerentes e equipe de loja",
    doresResolvidas:
      "As coleções e grades ficam espalhadas em planilhas; o estoque por tamanho e cor não fecha; o PDV trava nos dias de movimento; a equipe não consulta o histórico e as preferências da cliente; e giro, margem e desempenho das peças não são acompanhados. O BCModas conecta coleções, estoque, vendas e clientes em uma plataforma feita para a rotina da moda.",
    modulosChave:
      "cadastro de produtos, grades e coleções; controle de estoque por tamanho e cor; PDV ágil para a loja física; histórico de vendas e preferências do cliente; relatórios de giro, margem e desempenho.",
    tom: "Use tom leve, próximo e cordial, como alguém que entende a rotina de uma loja de moda.",
    qualificacao:
      "entenda o tipo de loja (física, online ou as duas), quantas coleções entram por ano, o volume de peças, como o estoque por tamanho e cor é controlado hoje e quem decide a contratação.",
    ativo: false,
  },
];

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

    if (sistema.ativo) {
      // Atos Office é a fonte canônica do escopo comercial: o conteúdo completo
      // é sincronizado e o sistema fica garantidamente ativo.
      await prisma.prospeccaoSistema.upsert({
        where: { slug: sistema.slug },
        update: {
          nome: sistema.nome,
          urlSistema: sistema.urlSistema,
          publicoAlvo: sistema.publicoAlvo,
          doresResolvidas: sistema.doresResolvidas,
          instrucoesSdr: montarInstrucoesSdr(sistema),
          ativo: true,
          produtoId: produto?.id ?? null,
        },
        create: {
          nome: sistema.nome,
          slug: sistema.slug,
          urlSistema: sistema.urlSistema,
          publicoAlvo: sistema.publicoAlvo,
          doresResolvidas: sistema.doresResolvidas,
          instrucoesSdr: montarInstrucoesSdr(sistema),
          ativo: true,
          produtoId: produto?.id ?? null,
        },
      });

      console.log(
        `✔ Sistema de prospecção ativo: ${sistema.nome} (${sistema.slug})`,
      );
      continue;
    }

    if (existente) {
      // Preserva o conteúdo editado no painel; apenas retira do escopo.
      await prisma.prospeccaoSistema.update({
        where: { id: existente.id },
        data: { ativo: false },
      });

      console.log(
        `↷ Sistema de prospecção inativo: ${sistema.nome} (${sistema.slug})`,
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
        instrucoesSdr: montarInstrucoesSdr(sistema),
        ativo: false,
        produtoId: produto?.id ?? null,
      },
    });

    console.log(
      `✔ Sistema de prospecção criado inativo: ${sistema.nome} (${sistema.slug})`,
    );
  }

  // Trava global do seed: qualquer outro sistema de prospecção já cadastrado
  // (inclusive criado manualmente no painel, como o BCTech Monitor) é
  // desativado. Apenas o Atos Office permanece no escopo comercial.
  const desativados = await prisma.prospeccaoSistema.updateMany({
    where: {
      slug: { not: SISTEMA_PROSPECCAO_PERMITIDO },
      ativo: true,
    },
    data: { ativo: false },
  });

  if (desativados.count > 0) {
    console.log(
      `↷ Sistemas fora do escopo desativados: ${desativados.count}`,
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
    name: "MatCom",
    systemSlug: "matcom",
    healthUrl: "https://matcom-britoscode.vercel.app/",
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

type ProdutoAfiliavelSeed = {
  slug: string;
  nome: string;
  segmento: string;
  urlDestino: string;
  ticketBaseDecimal: number;
  mesesVigencia: number;
  diasCookie: number;
  regraUnidade: string;
  planosJson?: Array<{ slug: string; nome: string; valorMensal: number }>;
};

/**
 * Catálogo inicial de sistemas afiliáveis do Programa de Parceiros.
 * Novos sistemas podem ser cadastrados pelo painel `/bc-core/parceiros` sem
 * alteração de código; o seed apenas garante os dois sistemas oficiais.
 */
const PRODUTOS_AFILIAVEIS: readonly ProdutoAfiliavelSeed[] = [
  {
    slug: "atosoffice",
    nome: "Atos Office",
    segmento: "Igrejas e ministérios",
    urlDestino: "https://atosoffice.com",
    ticketBaseDecimal: 97.0,
    mesesVigencia: 12,
    diasCookie: 30,
    regraUnidade: "1 sede + congregações = 1 cadastro",
    planosJson: [
      { slug: "igreja-local", nome: "Igreja Local", valorMensal: 97.0 },
      { slug: "expansao", nome: "Expansão", valorMensal: 247.0 },
      { slug: "campo-rede", nome: "Campo / Rede", valorMensal: 497.0 },
      { slug: "ministerio", nome: "Ministério", valorMensal: 997.0 },
    ],
  },
  {
    slug: "mycondo",
    nome: "MyCondo",
    segmento: "Condomínios e administradoras",
    urlDestino: "https://mycondo.britoscode.tech",
    ticketBaseDecimal: 69.9,
    mesesVigencia: 12,
    diasCookie: 30,
    regraUnidade: "1 condomínio = 1 cadastro",
  },
];

async function seedProdutosAfiliaveis() {
  for (const produto of PRODUTOS_AFILIAVEIS) {
    await prisma.produtoAfiliavel.upsert({
      where: { slug: produto.slug },
      update: {
        nome: produto.nome,
        segmento: produto.segmento,
        urlDestino: produto.urlDestino,
        ticketBaseDecimal: produto.ticketBaseDecimal,
        ativo: true,
        degrausJson: DEGRAUS_PADRAO,
        mesesVigencia: produto.mesesVigencia,
        diasCookie: produto.diasCookie,
        regraUnidade: produto.regraUnidade,
        ...(produto.planosJson ? { planosJson: produto.planosJson } : {}),
      },
      create: {
        slug: produto.slug,
        nome: produto.nome,
        segmento: produto.segmento,
        urlDestino: produto.urlDestino,
        ticketBaseDecimal: produto.ticketBaseDecimal,
        ativo: true,
        degrausJson: DEGRAUS_PADRAO,
        mesesVigencia: produto.mesesVigencia,
        diasCookie: produto.diasCookie,
        regraUnidade: produto.regraUnidade,
        ...(produto.planosJson ? { planosJson: produto.planosJson } : {}),
      },
    });

    console.log(
      `✔ Sistema afiliável sincronizado: ${produto.nome} (${produto.slug})`,
    );
  }
}

async function main() {
  await seedProducts();
  await seedProspeccaoSistemas();
  await seedProdutosAfiliaveis();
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
