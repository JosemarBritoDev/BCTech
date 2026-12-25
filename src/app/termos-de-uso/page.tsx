import type { Metadata } from "next";

import {
  LegalPage,
  type LegalContact,
  type LegalRelatedLink,
  type LegalSection,
} from "@/components/legal-page";
import { buildMetadata } from "@/lib/seo";
import { SITE } from "@/lib/site";

export const metadata: Metadata = buildMetadata({
  title: "Termos de Uso",
  description:
    "Termos de uso dos sistemas e plataformas da BritosCode.Tech: BCTech, Atos Office, BritosCode Health, BCModas, MatCom, MyCondo e projetos de software sob medida.",
  path: "/termos-de-uso",
  keywords: [
    "termos de uso",
    "contrato de software",
    "licenciamento SaaS",
    "BCTech",
    "Atos Office",
    "BritosCode Health",
    "BCModas",
    "MatCom",
    "MyCondo",
    "BritosCode.Tech",
  ],
});

const SECTIONS: readonly LegalSection[] = [
  {
    id: "aceitacao",
    heading: "Aceitação e abrangência",
    paragraphs: [
      "Estes Termos de Uso regulam o acesso e a utilização do site do BCTech e dos sistemas e plataformas operados pela BritosCode.Tech, incluindo o Atos Office, o BritosCode Health, o BCModas, o MatCom, o MyCondo e projetos de software sob medida.",
      "Ao acessar o site, solicitar uma demonstração, contratar ou utilizar qualquer um desses sistemas, você declara ter lido e concordado com estes termos. Caso não concorde com algum dispositivo, não utilize os serviços.",
      "Quando existir proposta comercial, pedido ou contrato específico, as condições desse documento prevalecem sobre estes termos em caso de conflito.",
    ],
  },
  {
    id: "escopo",
    heading: "Definições e escopo dos serviços",
    paragraphs: [
      "Para estes termos, o BCTech é o hub que reúne os sistemas da BritosCode.Tech; a plataforma é o ambiente web contratado; o contratante é a pessoa física ou jurídica que adquire o serviço; e o usuário é a pessoa autorizada a acessar com credenciais próprias.",
      "Os sistemas são fornecidos em modelo SaaS, com acesso pela internet, módulos e limites definidos no plano ou na proposta comercial. Projetos sob medida seguem escopo, cronograma e entregáveis aprovados em documento próprio.",
      "Demonstrações, versões beta e ambientes de teste podem ter limitações e não se destinam à operação definitiva sem a devida validação.",
    ],
  },
  {
    id: "cadastro",
    heading: "Cadastro, conta e credenciais",
    paragraphs: [
      "O contratante deve fornecer informações verdadeiras, completas e atualizadas, além de manter um responsável administrativo pela gestão de usuários e permissões.",
      "As credenciais são pessoais e intransferíveis. O contratante e seus usuários devem manter senhas fortes, não compartilhar acessos e comunicar imediatamente qualquer suspeita de uso indevido.",
      "Podemos suspender acessos diante de risco de segurança, fraude, inadimplência ou violação destes termos, buscando comunicação pelos canais oficiais.",
    ],
  },
  {
    id: "licenciamento",
    heading: "Licenciamento de uso SaaS",
    paragraphs: [
      "Concedemos uma licença limitada, não exclusiva, revogável e intransferível para usar a plataforma durante a vigência do contrato, exclusivamente para as atividades internas do contratante.",
      "A licença não autoriza sublicenciar, vender, alugar, disponibilizar como serviço a terceiros ou explorar comercialmente o software.",
      "O número de usuários, unidades, organizações e módulos observa o plano contratado. A ampliação depende de contratação adicional.",
      "Atualizações, correções e melhorias fazem parte da evolução do serviço, respeitados os limites do plano e as condições comerciais aplicáveis.",
    ],
  },
  {
    id: "responsabilidades",
    heading: "Responsabilidades do contratante e dos usuários",
    paragraphs: [
      "O contratante responde pela legalidade dos dados e conteúdos inseridos, pelo uso da plataforma por sua equipe e pelo cumprimento das obrigações trabalhistas, fiscais, regulatórias e de proteção de dados aplicáveis à sua operação.",
      "É vedado utilizar a plataforma para fins ilícitos ou para:",
    ],
    items: [
      "Inserir dados de terceiros sem base legal ou autorização válida;",
      "Inserir dados pessoais sensíveis sem base legal específica e salvaguardas adequadas;",
      "Tentar acessar contas, dados ou ambientes de outros clientes;",
      "Contornar controles de segurança, autenticação ou limites do plano;",
      "Realizar engenharia reversa, descompilação ou cópia não autorizada do software;",
      "Introduzir códigos maliciosos, automatizar acessos de forma abusiva ou sobrecarregar a infraestrutura;",
      "Remover avisos de propriedade intelectual ou de confidencialidade.",
    ],
    note: "O contratante deve manter equipamentos, navegadores e conexão adequados e orientar sua equipe sobre boas práticas de segurança da informação.",
  },
  {
    id: "dados-privacidade",
    heading: "Dados pessoais e privacidade",
    paragraphs: [
      "O tratamento de dados pessoais segue a Política de Privacidade e o Portal LGPD da BritosCode.Tech. Para os dados inseridos pelo contratante, ele atua como controlador e a BritosCode.Tech como operadora, conforme a Lei nº 13.709/2018.",
      "O contratante é responsável por obter as bases legais e os consentimentos necessários, além de atender solicitações de titulares relacionadas à sua operação. A BritosCode.Tech apoia o fluxo e encaminha pedidos quando aplicável.",
      `Solicitações de privacidade e proteção de dados podem ser enviadas para ${SITE.privacyEmail}.`,
    ],
  },
  {
    id: "disponibilidade",
    heading: "Disponibilidade e manutenção",
    paragraphs: [
      "Buscamos manter a plataforma disponível de forma contínua, com monitoramento, backups e manutenção preventiva. Não garantimos funcionamento ininterrupto ou livre de erros, salvo acordo de nível de serviço específico em contrato.",
      "Manutenções programadas, atualizações, falhas de provedores de nuvem, indisponibilidade de internet ou energia e eventos de força maior podem causar interrupções temporárias.",
      "Sempre que possível, comunicamos janelas de manutenção relevantes pelos canais oficiais com antecedência razoável.",
    ],
  },
  {
    id: "suporte",
    heading: "Suporte e canais oficiais",
    paragraphs: [
      `O suporte técnico ao cliente é prestado por ${SITE.supportEmail}. Assuntos comerciais e institucionais são tratados por ${SITE.contactEmail}. Integrações, operação e assuntos técnicos entre sistemas utilizam ${SITE.operationalEmail}.`,
      "O atendimento segue os canais, horários e prazos definidos no contrato ou na proposta. Para agilizar a análise, informe o sistema, o usuário afetado e uma descrição objetiva do problema, sem enviar senhas ou dados pessoais desnecessários.",
      "O suporte não inclui o desenvolvimento de novas funcionalidades fora do escopo contratado. Pedidos de evolução são avaliados como projeto ou melhoria, conforme o caso.",
    ],
  },
  {
    id: "propriedade-intelectual",
    heading: "Propriedade intelectual",
    paragraphs: [
      "O software, o código-fonte, a arquitetura, a documentação, as marcas, a identidade visual, os textos e os demais elementos da plataforma pertencem à BritosCode.Tech ou a seus licenciadores.",
      "Nos projetos sob medida, a titularidade do código e as condições de licença de uso seguem o que estiver definido no contrato específico.",
      "Os dados e conteúdos inseridos pelo contratante continuam de sua titularidade. Concedemos apenas o acesso necessário para operar o serviço contratado.",
      "Sugestões de melhoria podem ser utilizadas para evoluir os produtos, sem confidencialidade ou remuneração, salvo acordo específico em sentido contrário.",
      "É proibido copiar, modificar, distribuir, vender, alugar ou criar obras derivadas sem autorização escrita da BritosCode.Tech.",
    ],
  },
  {
    id: "integracoes",
    heading: "Integrações e serviços de terceiros",
    paragraphs: [
      "A plataforma pode se integrar a serviços de terceiros, como provedores de pagamento, mensageria, armazenamento, e-mail e APIs dos sistemas conectados.",
      "A disponibilidade e as regras desses serviços são de responsabilidade de seus fornecedores. O contratante deve configurar credenciais e autorizações e cumprir os contratos aplicáveis.",
      "Integrações customizadas, webhooks e trocas de dados seguem escopo, documentação técnica e acordos próprios.",
    ],
  },
  {
    id: "condicoes-comerciais",
    heading: "Condições comerciais e renovação",
    paragraphs: [
      "Valores, periodicidade, vencimento, reajustes e demais condições comerciais são definidos na proposta, no pedido ou no contrato aplicável.",
      "A inadimplência pode levar à suspensão do acesso após comunicação, sem prejuízo da cobrança e das obrigações legais de guarda de dados.",
      "Tributos, taxas e encargos incidentes seguem a legislação e o documento comercial. A renovação observa a periodicidade contratada e as condições vigentes na data da renovação.",
    ],
  },
  {
    id: "cancelamento",
    heading: "Cancelamento e encerramento",
    paragraphs: [
      `O contratante pode solicitar o cancelamento por ${SITE.contactEmail}, observadas as condições e os prazos do contrato.`,
      "Recomendamos exportar os dados antes do encerramento. Após o término, o acesso pode ser bloqueado e os dados eliminados ou anonimizados conforme a Política de Privacidade e os prazos legais aplicáveis.",
      "Podemos encerrar ou suspender o serviço em caso de violação destes termos, fraude, risco de segurança ou determinação legal, com comunicação quando cabível.",
      "As disposições sobre propriedade intelectual, confidencialidade, proteção de dados, limitação de responsabilidade e legislação aplicável sobrevivem ao encerramento.",
    ],
  },
  {
    id: "limitacao-responsabilidade",
    heading: "Limitação de responsabilidade",
    paragraphs: [
      "Na máxima extensão permitida pela lei, a BritosCode.Tech não responde por lucros cessantes, perda de oportunidade, danos indiretos ou prejuízos decorrentes de uso inadequado, falhas de terceiros, conexão do usuário ou decisões tomadas com base em informações da plataforma.",
      "A plataforma é uma ferramenta de apoio à gestão. A conferência dos dados e a decisão final sobre a operação são responsabilidade do contratante.",
      "Nada nestes termos afasta direitos irrenunciáveis do consumidor ou responsabilidades que não possam ser limitadas pela legislação aplicável.",
    ],
  },
  {
    id: "alteracoes",
    heading: "Alterações destes termos",
    paragraphs: [
      "Podemos atualizar estes termos para refletir mudanças legais, técnicas ou comerciais. A versão vigente fica sempre disponível nesta página, com a data de atualização.",
      "Alterações relevantes serão comunicadas pelos canais oficiais com antecedência razoável, quando possível. O uso contínuo após a entrada em vigor representa concordância com a nova versão.",
    ],
  },
  {
    id: "legislacao-contato",
    heading: "Legislação aplicável e contato",
    paragraphs: [
      "Estes termos são regidos pela legislação brasileira, incluindo o Marco Civil da Internet, o Código de Defesa do Consumidor quando aplicável e a Lei Geral de Proteção de Dados (LGPD).",
      "Eventuais controvérsias serão resolvidas no foro competente conforme a lei, preservada a competência do domicílio do consumidor quando aplicável.",
      `Canais oficiais: ${SITE.contactEmail} (geral e comercial), ${SITE.supportEmail} (suporte técnico), ${SITE.privacyEmail} (privacidade e LGPD) e ${SITE.operationalEmail} (integrações e operação).`,
    ],
  },
];

const CONTACTS: readonly LegalContact[] = [
  {
    label: "Comercial e institucional",
    email: SITE.contactEmail,
    description: "Contratação, planos, renovação e cancelamento.",
  },
  {
    label: "Suporte técnico",
    email: SITE.supportEmail,
    description: "Acesso, uso da plataforma e atendimento ao cliente.",
  },
];

const RELATED_LINKS: readonly LegalRelatedLink[] = [
  {
    label: "Política de Privacidade",
    href: "/politica-de-privacidade",
    description: "Quais dados são tratados e com qual finalidade.",
  },
  {
    label: "LGPD e Dados Pessoais",
    href: "/lgpd",
    description: "Bases legais, direitos dos titulares e medidas de segurança.",
  },
];

export default function TermosDeUsoPage() {
  return (
    <LegalPage
      path="/termos-de-uso"
      eyebrow="Termos de Uso"
      title="Termos de Uso dos sistemas BritosCode.Tech"
      description="Regras de acesso e utilização do BCTech, do Atos Office, do BritosCode Health, do BCModas, do MatCom, do MyCondo e dos projetos sob medida."
      sections={SECTIONS}
      contacts={CONTACTS}
      relatedLinks={RELATED_LINKS}
      updatedAt="Dezembro de 2026"
      dateModified="2026-12-25"
    />
  );
}
