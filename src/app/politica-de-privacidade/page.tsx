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
  title: "Política de Privacidade",
  description:
    "Saiba quais dados a BritosCode.Tech coleta no BCTech, como eles são usados, armazenados com segurança em nuvem e quais são os seus direitos como titular.",
  path: "/politica-de-privacidade",
  keywords: [
    "política de privacidade",
    "proteção de dados",
    "LGPD",
    "privacidade BCTech",
    "dados pessoais",
    "BritosCode.Tech",
  ],
});

const SECTIONS: readonly LegalSection[] = [
  {
    id: "quem-somos",
    heading: "Quem somos e o que esta política cobre",
    paragraphs: [
      "A BritosCode.Tech é responsável pelo BCTech e pelos sistemas Atos Office, BritosCode Health, BCModas, MatCom e MyCondo, além de projetos de software sob medida. Esta política explica, em conformidade com a Lei Geral de Proteção de Dados (LGPD — Lei nº 13.709/2018), quais dados pessoais coletamos, por que são tratados e como você pode exercer seus direitos.",
      "Ela se aplica ao site do BCTech, aos formulários de contato e demonstração, aos canais oficiais, às áreas administrativas, às integrações entre sistemas e a este portal de documentos legais.",
      "Quando uma empresa, clínica, loja ou instituição insere dados nas plataformas contratadas, ela atua como controladora desses dados e a BritosCode.Tech atua como operadora, seguindo suas instruções e a LGPD. Esta política descreve também o tratamento realizado diretamente pela BritosCode.Tech.",
    ],
  },
  {
    id: "dados-coletados",
    heading: "Quais dados coletamos",
    paragraphs: [
      "Coletamos apenas os dados necessários para cada finalidade. Dependendo da interação, podem ser tratados:",
    ],
    items: [
      "Formulários de lead e demonstração: nome, e-mail, WhatsApp, empresa ou instituição, sistema de interesse, mensagem e data do contato;",
      "Cadastro de clientes e contratantes: nome ou razão social, CPF ou CNPJ, endereço, e-mail, telefone, dados de cobrança, plano contratado e usuários autorizados;",
      "Programa de Parceiros: nome, e-mail, CPF ou CNPJ, WhatsApp, chave Pix, código de indicação, sistemas escolhidos, versão, data/hora e IP do aceite do contrato de parceria, além do histórico de indicações, comissões e repasses;",
      "Atendimento e suporte: histórico de solicitações, sistema utilizado, descrição do problema e comunicações com a equipe;",
      "Logs técnicos e de segurança: endereço IP, navegador, identificadores de sessão, datas e horários de acesso, páginas consultadas e registros de tentativas de autenticação;",
      "Preferências: tema claro ou escuro armazenado localmente no navegador.",
    ],
    note: "Os formulários públicos não foram projetados para receber dados sensíveis, como informações de saúde, convicção religiosa, biometria ou dados de crianças. Não envie esse tipo de informação por esses canais. Quando a operação do cliente exigir dados sensíveis, o cliente deve garantir a base legal e as salvaguardas aplicáveis.",
  },
  {
    id: "finalidades",
    heading: "Finalidades do tratamento",
    paragraphs: [
      "Utilizamos os dados pessoais para responder contatos, agendar demonstrações, elaborar propostas, firmar e executar contratos, liberar acessos, prestar suporte, emitir cobranças e manter o relacionamento com clientes.",
      "No Programa de Parceiros, tratamos os dados informados para analisar o cadastro, habilitar o portal, registrar indicações, apurar comissões, realizar repasses Pix, prevenir fraudes e manter a auditoria necessária à execução do contrato de parceria.",
      "Também tratamos dados para proteger a plataforma, prevenir fraudes e acessos indevidos, cumprir obrigações legais e regulatórias, exercer direitos em processos administrativos ou judiciais e aprimorar a experiência de uso.",
      "Comunicações de marketing são enviadas apenas quando permitidas pela lei ou com consentimento, e podem ser interrompidas a qualquer momento pelos canais oficiais.",
      "Não reutilizamos dados de leads para finalidades incompatíveis com o atendimento solicitado.",
    ],
  },
  {
    id: "bases-legais",
    heading: "Bases legais do tratamento",
    paragraphs: [
      "O tratamento observa as bases legais do art. 7º da LGPD, conforme o contexto:",
    ],
    items: [
      "Consentimento: para o envio de comunicações, para o retorno de contatos solicitados nos formulários do site e para tratamentos que dependam de autorização específica;",
      "Execução de contrato: para cadastro, liberação de acesso, suporte, apuração de comissões e repasses do Programa de Parceiros e demais obrigações do serviço contratado;",
      "Cumprimento de obrigação legal ou regulatória: para registros fiscais, contábeis, de segurança e atendimento a autoridades;",
      "Legítimo interesse: para prevenção a fraudes, segurança da informação, melhoria dos serviços e prospecção adequada ao contexto;",
      "Exercício regular de direitos: para defesa em processos administrativos, judiciais ou arbitrais;",
      "Proteção da vida ou da incolumidade: quando necessário para preservar a segurança de pessoas.",
    ],
  },
  {
    id: "compartilhamento",
    heading: "Compartilhamento e não comercialização",
    paragraphs: [
      "A BritosCode.Tech não vende, aluga ou comercializa dados pessoais. O compartilhamento ocorre apenas quando necessário para operar os serviços, cumprir a lei ou atender solicitações legítimas.",
      "Os dados podem ser acessados por provedores de infraestrutura em nuvem, banco de dados, hospedagem, e-mail, mensageria, pagamento e ferramentas de suporte contratadas para operar a plataforma. Esses fornecedores atuam como operadores e estão sujeitos a obrigações de confidencialidade e segurança.",
      "Quando você escolhe continuar o atendimento pelo WhatsApp, a mensagem com os dados do formulário de contato ou demonstração é transmitida por esse serviço de mensageria, que possui termos e política de privacidade próprios.",
      "Também podemos compartilhar dados com autoridades públicas ou judiciais quando houver obrigação legal, requisição válida ou necessidade de exercer direitos, e com pessoas autorizadas pelo próprio cliente dentro dos limites de perfil e de organização.",
      "Nos sistemas com acesso de clientes, cada contratante acessa somente os dados da sua organização. Nossa equipe interna utiliza acessos controlados e limitados à necessidade de atendimento e suporte.",
    ],
  },
  {
    id: "armazenamento-seguranca",
    heading: "Armazenamento seguro e medidas de segurança",
    paragraphs: [
      "Os dados são armazenados em serviços de nuvem contratados com o objetivo de assegurar disponibilidade, integridade e recuperação. Adotamos medidas técnicas e administrativas compatíveis com o risco, incluindo:",
    ],
    items: [
      "Criptografia em trânsito por meio de HTTPS/TLS nas comunicações com o site e as plataformas;",
      "Senhas armazenadas com hash e algoritmos adequados, sem registro da senha em texto claro;",
      "Controle de acesso por perfil, com privilégio mínimo e revisão de permissões;",
      "Isolamento multi-tenant, com separação lógica dos dados de cada cliente e organização nos sistemas que atendem múltiplos contratantes;",
      "Registros de acesso e monitoramento de falhas de segurança, com trilhas para investigação de incidentes quando aplicável;",
      "Rotinas de backup e procedimentos de recuperação, além de revisão de dependências e configurações de segurança.",
    ],
    note: "Nenhum sistema é absolutamente seguro. Se identificarmos um incidente que possa gerar risco ou dano relevante, adotaremos medidas de contenção e comunicaremos os envolvidos e a autoridade competente conforme a LGPD.",
  },
  {
    id: "retencao",
    heading: "Retenção e eliminação",
    paragraphs: [
      "Os dados são mantidos pelo tempo necessário ao cumprimento das finalidades, à vigência do contrato, ao atendimento de obrigações legais e fiscais, ao exercício regular de direitos e à segurança da plataforma.",
      "Leads não convertidos são mantidos pelo período necessário ao atendimento e à prospecção compatível, respeitada a oposição do titular. Depois disso, são eliminados ou anonimizados.",
      "Quando a eliminação não for possível por obrigação legal ou para preservar direitos, os dados podem ser conservados de forma restrita e protegida, com acesso limitado, até o prazo aplicável.",
    ],
  },
  {
    id: "cookies",
    heading: "Cookies e armazenamento local",
    paragraphs: [
      "Utilizamos cookies essenciais para manter sessões seguras e o funcionamento da interface, além de armazenamento local para registrar a preferência de tema. O tema escolhido é salvo no navegador com a chave bctech-theme.",
      "No Programa de Parceiros, o cookie bctech_ref guarda o código de indicação por até 30 dias para atribuir a indicação ao parceiro, e o cookie bctech_parceiro_session mantém a sessão autenticada no portal por até 8 horas. Ambos são HttpOnly, emitidos em ambiente seguro quando aplicável e podem ser apagados nas configurações do navegador.",
      "Não utilizamos cookies de publicidade comportamental nem vendemos dados para anunciantes. Eventual medição de audiência, se adotada, será limitada ao necessário e informada nesta política.",
      "Você pode limpar ou bloquear cookies nas configurações do navegador. O bloqueio de itens essenciais pode afetar o login, a segurança e a experiência de uso.",
    ],
  },
  {
    id: "direitos",
    heading: "Direitos dos titulares",
    paragraphs: [
      "Nos termos do art. 18 da LGPD, você pode solicitar:",
    ],
    items: [
      "Confirmação da existência de tratamento e acesso aos dados;",
      "Correção de dados incompletos, inexatos ou desatualizados;",
      "Anonimização, bloqueio ou eliminação de dados desnecessários, excessivos ou tratados em desconformidade;",
      "Portabilidade, observadas as regras da Autoridade Nacional de Proteção de Dados (ANPD);",
      "Eliminação de dados tratados com base em consentimento, ressalvadas as hipóteses legais de conservação;",
      "Informação sobre compartilhamentos, sobre a possibilidade de não fornecer consentimento e sobre as consequências da negativa;",
      "Revogação do consentimento a qualquer momento;",
      "Oposição a tratamentos realizados com base em legítimo interesse, quando aplicável.",
    ],
    note: `Para exercer seus direitos, envie a solicitação para ${SITE.privacyEmail}. Podemos pedir informações adicionais para confirmar sua identidade e proteger os dados. O atendimento é gratuito e ocorre nos prazos legais. Se os dados estiverem dentro da plataforma de um cliente, a solicitação deve ser direcionada ao controlador; apoiamos o cliente no que for necessário.`,
  },
  {
    id: "criancas",
    heading: "Crianças e adolescentes",
    paragraphs: [
      "Os serviços institucionais são direcionados a empresas, clínicas, lojas e instituições. Não coletamos intencionalmente dados de crianças e adolescentes no site público ou nos formulários de contato.",
      "Algumas operações de clientes podem envolver dados de menores, como cadastros de pacientes ou participantes. Nesses casos, o cliente controlador deve obter o consentimento de pelo menos um dos pais ou responsável legal, quando exigido, e adotar o melhor interesse da criança.",
      "Se identificarmos coleta inadequada de dados de menores em nossos canais, adotaremos as medidas de eliminação e proteção cabíveis.",
    ],
  },
  {
    id: "transferencia-internacional",
    heading: "Transferência internacional de dados",
    paragraphs: [
      "Provedores de nuvem e serviços de tecnologia podem processar dados fora do Brasil. Quando isso ocorrer, adotamos salvaguardas contratuais e técnicas para proteger os dados, incluindo cláusulas de confidencialidade, controle de acesso e avaliação de fornecedores.",
      "A transferência observa os requisitos da LGPD e as orientações da ANPD aplicáveis ao caso.",
    ],
  },
  {
    id: "alteracoes",
    heading: "Alterações desta política",
    paragraphs: [
      "Esta política pode ser atualizada para refletir mudanças legais, técnicas ou de produto. A versão vigente fica sempre disponível nesta página, com a data de atualização indicada no topo.",
      "Alterações relevantes serão comunicadas pelos canais oficiais com antecedência razoável, quando possível. O uso contínuo dos serviços após a vigência representa ciência da nova versão.",
    ],
  },
  {
    id: "contato-privacidade",
    heading: "Encarregado e canais de contato",
    paragraphs: [
      `O canal oficial do Encarregado de Proteção de Dados (DPO) é ${SITE.privacyEmail}. Ele recebe solicitações de titulares, dúvidas sobre esta política, comunicações de incidentes e assuntos relacionados à LGPD.`,
      `Assuntos operacionais e de integrações podem ser tratados por ${SITE.operationalEmail}. Contato geral e comercial: ${SITE.contactEmail}. Suporte técnico: ${SITE.supportEmail}. Também atendemos pelo WhatsApp comercial informado no rodapé do site.`,
      "As solicitações são registradas e encaminhadas ao time responsável, com resposta nos prazos legais aplicáveis.",
    ],
  },
];

const CONTACTS: readonly LegalContact[] = [
  {
    label: "Privacidade e DPO",
    email: SITE.privacyEmail,
    description: "Titulares, consentimentos e solicitações sobre dados pessoais.",
  },
  {
    label: "Geral e comercial",
    email: SITE.contactEmail,
    description: "Dúvidas sobre serviços, contratos e relacionamento.",
  },
];

const RELATED_LINKS: readonly LegalRelatedLink[] = [
  {
    label: "Termos de Uso",
    href: "/termos-de-uso",
    description: "Regras de utilização dos sistemas e do licenciamento SaaS.",
  },
  {
    label: "LGPD e Dados Pessoais",
    href: "/lgpd",
    description: "Bases legais, direitos dos titulares e medidas de segurança.",
  },
];

export default function PoliticaDePrivacidadePage() {
  return (
    <LegalPage
      path="/politica-de-privacidade"
      eyebrow="Política de Privacidade"
      title="Política de Privacidade da BritosCode.Tech"
      description="Como o BCTech e os sistemas da BritosCode.Tech coletam, usam, armazenam e protegem dados pessoais, com transparência e respeito à LGPD."
      sections={SECTIONS}
      contacts={CONTACTS}
      relatedLinks={RELATED_LINKS}
      updatedAt="Dezembro de 2026"
      dateModified="2026-12-25"
    />
  );
}
