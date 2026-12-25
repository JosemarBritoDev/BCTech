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
  title: "LGPD e Dados Pessoais",
  description:
    "Portal de conformidade do BCTech e da BritosCode.Tech com a Lei nº 13.709/2018: bases legais, direitos dos titulares, segurança da informação e canal do Encarregado (DPO).",
  path: "/lgpd",
  keywords: [
    "LGPD",
    "Lei 13.709/2018",
    "proteção de dados",
    "direitos dos titulares",
    "DPO",
    "encarregado de dados",
    "segurança da informação",
    "BCTech",
    "BritosCode.Tech",
  ],
});

const SECTIONS: readonly LegalSection[] = [
  {
    id: "compromisso",
    heading: "Nosso compromisso com a LGPD",
    paragraphs: [
      "O BCTech e os sistemas da BritosCode.Tech são operados com compromisso com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018). Tratamos dados pessoais com finalidade definida, transparência, segurança e respeito aos direitos dos titulares.",
      "Este portal complementa a Política de Privacidade e reúne, em um só lugar, as bases legais, as medidas técnicas adotadas, os direitos dos titulares e os canais oficiais de privacidade e operação.",
      "A conformidade é um processo contínuo. Revisamos controles, fornecedores e procedimentos periodicamente para acompanhar a evolução da lei, das orientações da ANPD e dos riscos da operação.",
    ],
  },
  {
    id: "papeis",
    heading: "Controlador, operador e Encarregado",
    paragraphs: [
      "Para os dados coletados diretamente pela BritosCode.Tech no site, nos formulários de contato, nos canais comerciais e no relacionamento com contratantes, a BritosCode.Tech atua como controladora e define as finalidades e os critérios do tratamento.",
      "Para os dados que empresas, clínicas, lojas e instituições inserem nas plataformas contratadas, o cliente atua como controlador e a BritosCode.Tech atua como operadora, seguindo instruções documentadas e as obrigações da LGPD.",
      `O Encarregado de Proteção de Dados (DPO) é o canal de comunicação entre titulares, clientes, a BritosCode.Tech e a ANPD. O contato oficial é ${SITE.privacyEmail}.`,
    ],
  },
  {
    id: "principios-bases",
    heading: "Princípios e bases legais",
    paragraphs: [
      "Seguimos os princípios do art. 6º da LGPD: finalidade, adequação, necessidade, livre acesso, qualidade dos dados, transparência, segurança, prevenção, não discriminação e responsabilização.",
      "Cada tratamento é enquadrado em uma base legal do art. 7º, conforme o contexto:",
    ],
    items: [
      "Consentimento do titular, para comunicações, para o retorno de contatos solicitados nos formulários do site e para tratamentos específicos que dependam de autorização;",
      "Execução de contrato ou procedimentos preliminares, para cadastro, acesso, suporte e cobrança;",
      "Cumprimento de obrigação legal ou regulatória, inclusive fiscais, contábeis e de segurança;",
      "Legítimo interesse, para prevenção a fraudes, segurança, melhoria de serviços e prospecção adequada;",
      "Exercício regular de direitos em processos administrativos, judiciais ou arbitrais;",
      "Proteção da vida ou da incolumidade física do titular ou de terceiros, quando necessário.",
    ],
    note: "Quando o tratamento se basear em consentimento, ele pode ser revogado a qualquer momento, sem afetar a legalidade dos tratamentos realizados antes da revogação.",
  },
  {
    id: "dados-finalidades",
    heading: "Dados tratados e finalidades",
    paragraphs: [
      "No site e nos canais comerciais, tratamos dados de identificação e contato fornecidos em formulários de lead e demonstração, além de registros de atendimento e logs técnicos de segurança. A finalidade é responder à solicitação, apresentar soluções, elaborar propostas e manter o relacionamento.",
      "Na operação das plataformas, os clientes podem inserir dados cadastrais, financeiros, operacionais e de usuários, conforme o sistema contratado. Esses dados são tratados para disponibilizar as funcionalidades, prestar suporte, manter a segurança e cumprir obrigações contratuais e legais.",
      "No Programa de Parceiros, tratamos dados cadastrais, documento, contato, chave Pix, código de indicação, sistemas escolhidos, aceite contratual com data/hora e IP e histórico de indicações e repasses. As finalidades são analisar o cadastro, operar o portal e os links de indicação, apurar comissões, realizar repasses Pix, prevenir fraudes e manter registros de auditoria, com base na execução do contrato de parceria e em obrigações legais aplicáveis.",
      "Aplicamos minimização: coletamos e disponibilizamos apenas os dados necessários para cada finalidade. Dados sensíveis e dados de crianças e adolescentes exigem base legal específica e cuidados adicionais por parte do cliente controlador.",
    ],
  },
  {
    id: "direitos",
    heading: "Direitos dos titulares",
    paragraphs: [
      "Nos termos do art. 18 da LGPD, o titular pode solicitar:",
    ],
    items: [
      "Confirmação da existência de tratamento de seus dados;",
      "Acesso aos dados pessoais mantidos pela organização;",
      "Correção de dados incompletos, inexatos ou desatualizados;",
      "Anonimização, bloqueio ou eliminação de dados desnecessários, excessivos ou tratados em desconformidade;",
      "Portabilidade dos dados a outro fornecedor, observadas as regras da ANPD;",
      "Eliminação dos dados tratados com base em consentimento, ressalvadas as hipóteses legais de conservação;",
      "Informação sobre entidades com as quais os dados foram compartilhados;",
      "Informação sobre a possibilidade de não fornecer consentimento e sobre as consequências da negativa;",
      "Revogação do consentimento, quando essa for a base legal aplicável;",
      "Oposição a tratamento realizado com base em legítimo interesse, quando houver descumprimento da LGPD.",
    ],
    note: "O titular também pode peticionar à Autoridade Nacional de Proteção de Dados (ANPD) em relação ao tratamento de seus dados.",
  },
  {
    id: "como-exercer",
    heading: "Como exercer seus direitos",
    paragraphs: [
      `Envie sua solicitação para ${SITE.privacyEmail} com nome completo, forma de contato, descrição do pedido e, se aplicável, o sistema ou a organização envolvida. Não envie senhas, documentos completos ou dados sensíveis sem necessidade.`,
      "Podemos solicitar informações adicionais para confirmar a identidade do titular e proteger os dados contra acessos indevidos. O atendimento é gratuito e ocorre nos prazos legais aplicáveis.",
      "Se os dados estiverem dentro da plataforma de um cliente, a solicitação deve ser direcionada ao controlador, que decide sobre o pedido. A BritosCode.Tech apoia o cliente e o Encarregado no que for necessário para atender o titular.",
    ],
  },
  {
    id: "seguranca",
    heading: "Medidas técnicas e administrativas de segurança",
    paragraphs: [
      "Adotamos controles proporcionais ao risco para proteger a confidencialidade, a integridade e a disponibilidade dos dados. Entre as medidas técnicas estão:",
    ],
    items: [
      "Criptografia em trânsito com HTTPS/TLS em todas as comunicações com o site e as plataformas;",
      "Controle de acesso baseado em perfil, com privilégio mínimo e revisão periódica de permissões;",
      "Isolamento multi-tenant, com separação lógica dos dados de cada cliente e organização nos sistemas que atendem múltiplos contratantes;",
      "Armazenamento de senhas com hash e algoritmos adequados, sem texto claro;",
      "Registros de acesso, monitoramento de falhas de segurança e trilhas para investigação de incidentes, quando aplicável;",
      "Rotinas de backup, procedimentos de recuperação e revisão de dependências e configurações de segurança;",
      "Orientações internas de confidencialidade e boas práticas para a equipe.",
    ],
    note: "Nenhum ambiente é totalmente imune a incidentes. Mantemos um processo de resposta que inclui detecção, contenção, avaliação de risco, comunicação e melhoria contínua.",
  },
  {
    id: "retencao",
    heading: "Retenção, descarte e backups",
    paragraphs: [
      "Os dados são mantidos pelo tempo necessário às finalidades informadas, à execução do contrato, ao cumprimento de obrigações legais e fiscais, ao exercício regular de direitos e à segurança da operação.",
      "Ao final do prazo aplicável, os dados são eliminados ou anonimizados de forma segura. Quando a conservação for obrigatória, o acesso é restrito e protegido até o encerramento do prazo legal.",
      "Backups podem manter cópias por período adicional de segurança, com descarte programado e acesso limitado. Pedidos de exclusão são avaliados em conjunto com essas obrigações.",
    ],
  },
  {
    id: "compartilhamento",
    heading: "Compartilhamento e transferência internacional",
    paragraphs: [
      "A BritosCode.Tech não comercializa dados pessoais. O compartilhamento ocorre com operadores de infraestrutura, banco de dados, hospedagem, e-mail, mensageria, pagamento e suporte, sempre limitado à finalidade e com obrigações de confidencialidade.",
      "Também pode haver compartilhamento com autoridades públicas ou judiciais quando exigido por lei, requisição válida ou para exercício regular de direitos.",
      "Provedores de nuvem podem processar dados fora do Brasil. Nesses casos, adotamos salvaguardas contratuais e técnicas e avaliamos o nível de proteção do fornecedor, conforme os requisitos da LGPD e as orientações da ANPD.",
    ],
  },
  {
    id: "incidentes",
    heading: "Incidentes de segurança",
    paragraphs: [
      "Mantemos procedimentos para identificar, conter e investigar incidentes de segurança que possam afetar dados pessoais. A avaliação considera a natureza dos dados, o risco aos titulares e a probabilidade de dano relevante.",
      "Quando o incidente puder causar risco ou dano relevante, comunicamos a ANPD e os titulares afetados em prazo razoável, com as informações disponíveis e as medidas adotadas, conforme a LGPD.",
      `Suspeitas de incidentes ou vulnerabilidades devem ser comunicadas imediatamente para ${SITE.privacyEmail}. Não divulgue detalhes publicamente antes da análise e da contenção.`,
    ],
  },
  {
    id: "governanca",
    heading: "Governança e melhoria contínua",
    paragraphs: [
      "O programa de privacidade contempla, conforme aplicável, registro das operações de tratamento, avaliação de impacto para tratamentos de alto risco, privacidade desde a concepção, avaliação de fornecedores e revisão de contratos.",
      "A equipe recebe orientações sobre confidencialidade, segurança da informação e atendimento a titulares. Incidentes e reclamações alimentam a melhoria dos controles e dos processos.",
      "Este portal e a Política de Privacidade são revisados periodicamente e podem ser atualizados para refletir mudanças legais, técnicas ou operacionais.",
    ],
  },
  {
    id: "canais",
    heading: "Canais oficiais de privacidade e operação",
    paragraphs: [
      `Encarregado de Proteção de Dados (DPO) e solicitações de titulares: ${SITE.privacyEmail}.`,
      `Integrações, operação e assuntos técnicos entre sistemas: ${SITE.operationalEmail}.`,
      `Contato geral e comercial: ${SITE.contactEmail}. Suporte técnico ao cliente: ${SITE.supportEmail}. Também atendemos pelo WhatsApp comercial informado no rodapé do site.`,
      "As solicitações são registradas e encaminhadas ao responsável, com resposta nos prazos legais aplicáveis.",
    ],
  },
  {
    id: "referencias",
    heading: "Referências legais",
    paragraphs: [
      "Este portal observa a Lei nº 13.709/2018 (LGPD), as orientações e resoluções da ANPD, o Marco Civil da Internet (Lei nº 12.965/2014), o Código de Defesa do Consumidor quando aplicável e a legislação setorial pertinente a cada operação.",
      "Em caso de conflito entre este resumo e a legislação aplicável, prevalecem a lei e os instrumentos contratuais específicos.",
    ],
  },
];

const CONTACTS: readonly LegalContact[] = [
  {
    label: "Encarregado (DPO)",
    email: SITE.privacyEmail,
    description: "Direitos dos titulares, consentimentos e assuntos de LGPD.",
  },
  {
    label: "Operacional e integrações",
    email: SITE.operationalEmail,
    description: "Operação, webhooks e assuntos técnicos entre sistemas.",
  },
];

const RELATED_LINKS: readonly LegalRelatedLink[] = [
  {
    label: "Política de Privacidade",
    href: "/politica-de-privacidade",
    description: "Dados coletados, finalidades, retenção e cookies.",
  },
  {
    label: "Termos de Uso",
    href: "/termos-de-uso",
    description: "Licenciamento, responsabilidades, suporte e cancelamento.",
  },
];

export default function LgpdPage() {
  return (
    <LegalPage
      path="/lgpd"
      eyebrow="LGPD e Dados Pessoais"
      title="Portal de Conformidade com a LGPD"
      description="Bases legais, direitos dos titulares, medidas de segurança e canais oficiais do BCTech e da BritosCode.Tech para proteção de dados pessoais."
      sections={SECTIONS}
      contacts={CONTACTS}
      relatedLinks={RELATED_LINKS}
      updatedAt="Dezembro de 2026"
      dateModified="2026-12-25"
    />
  );
}
