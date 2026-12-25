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

export type ProductModule = {
  title: string;
  description: string;
};

export type ProductPlan = {
  name: string;
  price: string;
  period?: string;
  description: string;
  highlight?: boolean;
  badge?: string;
};

export type ProductCommercial = {
  proposal: string;
  modulesHeading: string;
  modulesDescription: string;
  modules: readonly ProductModule[];
  plansHeading: string;
  plansDescription: string;
  plans: readonly ProductPlan[];
  addonsHeading: string;
  addonsDescription: string;
  addons: readonly string[];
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
  commercial?: ProductCommercial;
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
    audience: "Condomínios, administradoras, síndicos e moradores",
    description:
      "Seu condomínio organizado, do porteiro à administradora. Plataforma modular com controle de encomendas, reservas, garagem, moradores e chamados em um só painel — com plano gratuito para começar e módulos sob demanda.",
    features: [
      "Encomendas com QR Code e PIN na portaria",
      "Reservas de áreas comuns, garagem e veículos",
      "Chamados, ocorrências e multi-condomínio com login único",
    ],
    benefits: [
      {
        title: "Portaria sem papel",
        description:
          "Registre encomendas com QR Code e PIN, avise o morador e dê baixa sem depender de cadernos.",
      },
      {
        title: "Rotina do condomínio em dia",
        description:
          "Reservas, garagem, veículos, moradores e chamados organizados em um só painel.",
      },
      {
        title: "Visão para administradoras",
        description:
          "Troque de condomínio com login único e acompanhe cada operação com clareza.",
      },
    ],
    status: "ACTIVE",
    demoUrl: "https://mycondo.britoscode.tech",
    repositoryUrl: null,
    commercial: {
      proposal:
        "Gestão condominial simples, modular e segura para administradoras, condomínios, síndicos e moradores. Acesso pelo celular e computador.",
      modulesHeading: "Tudo o que o condomínio precisa",
      modulesDescription:
        "O MyCondo reúne a rotina do condomínio em módulos simples de usar, do porteiro à administradora.",
      modules: [
        {
          title: "Encomendas com QR Code e PIN",
          description:
            "Registro na portaria, aviso ao morador e baixa sem papel.",
        },
        {
          title: "Reservas de áreas comuns",
          description:
            "Regras, capacidade, bloqueios e aprovação pela gestão.",
        },
        {
          title: "Garagem e veículos",
          description: "Vagas vinculadas às unidades, carros e motos.",
        },
        {
          title: "Moradores e dependentes",
          description: "Titulares, dependentes e equipe em um só lugar.",
        },
        {
          title: "Chamados e ocorrências",
          description: "Prioridade, respostas e acompanhamento.",
        },
        {
          title: "Multi-condomínio com login único",
          description: "Troca rápida de condomínio para administradoras.",
        },
      ],
      plansHeading: "Planos para cada porte de condomínio",
      plansDescription:
        "Comece grátis e evolua conforme o condomínio cresce. Todos os planos podem ser ampliados com add-ons sob demanda.",
      plans: [
        {
          name: "Essencial Free",
          price: "Grátis",
          description: "1 condomínio, 1 bloco, até 20 apartamentos",
        },
        {
          name: "Básico",
          price: "R$ 69,90",
          period: "/mês",
          description: "Até 40 apartamentos",
        },
        {
          name: "Intermediário",
          price: "R$ 119,90",
          period: "/mês",
          description: "Até 100 apartamentos",
        },
        {
          name: "Standard",
          price: "R$ 199,90",
          period: "/mês",
          description: "Até 400 apartamentos",
          highlight: true,
          badge: "Mais procurado",
        },
        {
          name: "Grande Porte",
          price: "R$ 299,90",
          period: "/mês",
          description: "Até 500 apartamentos",
        },
      ],
      addonsHeading: "Add-ons sob demanda",
      addonsDescription:
        "Amplie qualquer plano com módulos extras contratados conforme a necessidade do condomínio.",
      addons: [
        "Encomendas",
        "Garagem",
        "Veículos",
        "Reservas",
        "Canal do Zelador",
        "Grupos e Avisos",
        "Financeiro",
      ],
    },
  },
];

export function getProductBySlug(slug: string): ProductDefinition | undefined {
  return PRODUCTS.find((product) => product.slug === slug);
}
