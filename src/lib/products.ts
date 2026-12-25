export const PRODUCT_SLUGS = [
  "atos-office",
  "matcom",
  "britoscode-health",
  "bcmodas",
  "mycondo",
] as const;

export type ProductSlug = (typeof PRODUCT_SLUGS)[number];
export type ProductStatusValue = "ACTIVE" | "BETA" | "DEMO";

export type ProductBenefit = {
  title: string;
  description: string;
};

export type ProductDefinition = {
  slug: ProductSlug;
  name: string;
  tagline: string;
  category: string;
  audience: string;
  description: string;
  features: readonly string[];
  benefits: readonly ProductBenefit[];
  status: ProductStatusValue;
  demoUrl: string | null;
  repositoryUrl: string | null;
};

/**
 * Catálogo comercial dos sistemas da BCTech.
 * Fonte única para a vitrine, páginas de detalhe, formulário e seed do banco.
 */
export const PRODUCTS: readonly ProductDefinition[] = [
  {
    slug: "atos-office",
    name: "Atos Office",
    tagline: "Gestão completa para igrejas",
    category: "Igrejas e ministérios",
    audience: "Igrejas, ministérios e denominações",
    description:
      "Organize a secretaria, a membresia, as células, os dízimos e os eventos da igreja em um só lugar. O Atos Office dá clareza para a liderança e libera a equipe para cuidar de pessoas.",
    features: [
      "Cadastro de membros, visitantes e famílias",
      "Células, escalas e agenda de eventos",
      "Dízimos, ofertas e controle financeiro",
      "Relatórios de crescimento e participação",
      "Acessos separados para pastor, secretaria e tesouraria",
    ],
    benefits: [
      {
        title: "Secretaria organizada",
        description:
          "Encontre qualquer informação de membro em segundos, sem depender de planilhas espalhadas.",
      },
      {
        title: "Finanças transparentes",
        description:
          "Acompanhe entradas, saídas e relatórios de tesouraria com segurança e clareza.",
      },
      {
        title: "Liderança com visão",
        description:
          "Tenha indicadores simples para acompanhar células, eventos e o cuidado com as pessoas.",
      },
    ],
    status: "ACTIVE",
    demoUrl: "https://atosoffice.com",
    repositoryUrl: null,
  },
  {
    slug: "matcom",
    name: "MatCom",
    tagline: "Gestão e PDV para lojas de materiais de construção",
    category: "Materiais de construção",
    audience:
      "Lojas de materiais de construção, depósitos e distribuidores",
    description:
      "Do balcão ao estoque: agilize as vendas, controle o que entra e sai e tenha clareza sobre o caixa da sua loja. O MatCom foi feito para a rotina de quem atende com pressa e não pode errar.",
    features: [
      "PDV rápido para atendimento no balcão",
      "Controle de estoque e alertas de reposição",
      "Orçamentos, vendas e condições de pagamento",
      "Cadastro de clientes e histórico de compras",
      "Relatórios de vendas, margem e caixa",
    ],
    benefits: [
      {
        title: "Balcão mais rápido",
        description:
          "Atenda melhor e reduza filas com um caixa simples de operar no dia a dia.",
      },
      {
        title: "Estoque sob controle",
        description:
          "Saiba o que tem, o que falta e o que precisa ser reposto antes de perder uma venda.",
      },
      {
        title: "Decisões com números",
        description:
          "Acompanhe vendas, margem e caixa sem precisar montar planilhas no fim do mês.",
      },
    ],
    status: "ACTIVE",
    demoUrl: "https://matcom-britoscode.vercel.app/",
    repositoryUrl: null,
  },
  {
    slug: "britoscode-health",
    name: "BritosCode Health",
    tagline: "Gestão para clínicas e consultórios",
    category: "Saúde",
    audience: "Clínicas, consultórios e profissionais da saúde",
    description:
      "Agenda, prontuário, financeiro e indicadores da clínica em um só sistema. Mais tempo para o paciente e menos tempo com burocracia para a sua equipe.",
    features: [
      "Agenda de consultas e confirmações",
      "Prontuário eletrônico e histórico do paciente",
      "Faturamento de convênios e particulares",
      "Controle financeiro e repasses",
      "Relatórios de atendimentos e produtividade",
    ],
    benefits: [
      {
        title: "Agenda sem conflitos",
        description:
          "Organize horários, profissionais e salas com clareza para reduzir faltas e atrasos.",
      },
      {
        title: "Prontuário completo",
        description:
          "Histórico do paciente acessível e seguro para toda a equipe que precisa atender.",
      },
      {
        title: "Financeiro em dia",
        description:
          "Acompanhe recebimentos, convênios e repasses sem perder nenhuma ponta.",
      },
    ],
    status: "ACTIVE",
    demoUrl: "https://clinica-saas-5isy.onrender.com/",
    repositoryUrl: null,
  },
  {
    slug: "bcmodas",
    name: "BCModas",
    tagline: "Gestão para lojas de vestuário e moda",
    category: "Moda e vestuário",
    audience:
      "Lojas de vestuário, boutiques, confecções e marcas de moda",
    description:
      "Controle coleções, estoque, vendas e clientes em uma plataforma feita para a rotina de quem vive de moda. Da vitrine ao caixa, tudo conectado para você vender melhor.",
    features: [
      "Cadastro de produtos, grades e coleções",
      "Controle de estoque por tamanho e cor",
      "PDV ágil para a loja física",
      "Histórico de vendas e preferências do cliente",
      "Relatórios de giro, margem e desempenho",
    ],
    benefits: [
      {
        title: "Coleções organizadas",
        description:
          "Encontre produto, tamanho e cor sem perder tempo no atendimento.",
      },
      {
        title: "Vendas sem travar",
        description:
          "Um caixa simples para acompanhar a correria do dia a dia da loja.",
      },
      {
        title: "Clientes que voltam",
        description:
          "Conheça o histórico de compras e ofereça o que combina com cada cliente.",
      },
    ],
    status: "ACTIVE",
    demoUrl: null,
    repositoryUrl: null,
  },
  {
    slug: "mycondo",
    name: "MyCondo",
    tagline: "Gestão completa para condomínios e administradoras",
    category: "Condomínios e administradoras",
    audience: "Condomínios e administradoras",
    description:
      "Organização de unidades, moradores, veículos e vagas, visitantes e prestadores, reservas de espaços, encomendas e comunicação interna em um só lugar.",
    features: [
      "Cadastro de unidades, moradores, dependentes e vagas de garagem",
      "Controle de visitantes, prestadores e encomendas na recepção",
      "Reservas de espaços, avisos e busca rápida unificada",
    ],
    benefits: [
      {
        title: "Cadastros organizados",
        description:
          "Unidades, moradores, dependentes e vagas reunidos em um só lugar.",
      },
      {
        title: "Recepção sob controle",
        description:
          "Acompanhe visitantes, prestadores e encomendas com mais clareza.",
      },
      {
        title: "Comunicação centralizada",
        description:
          "Organize reservas e avisos e encontre informações rapidamente.",
      },
    ],
    status: "ACTIVE",
    demoUrl: "https://mycondo.britoscode.tech",
    repositoryUrl: null,
  },
];

export function getProductBySlug(slug: string): ProductDefinition | undefined {
  return PRODUCTS.find((product) => product.slug === slug);
}
