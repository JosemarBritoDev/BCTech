/**
 * Contrato vigente do Programa de Parceiros BCTech (multi-sistema).
 * A versão aceita no cadastro é gravada junto com data/hora e IP como prova
 * técnica do aceite. Alterações materiais exigem nova versão.
 */

export const PARCEIRO_CONTRATO_VERSAO = "2026.12-v2";
export const PARCEIRO_CONTRATO_TITULO =
  "Contrato de Parceria — Programa de Parceiros BCTech";
export const PARCEIRO_CONTRATO_DATA_VIGENCIA = "25/12/2026";
export const PARCEIRO_CONTRATO_ACEITE_LABEL =
  "Li e aceito o Contrato de Parceria, as regras de comissionamento escalonado e a política de repasses via Pix do Programa de Parceiros BCTech.";

export type ClausulaContratoParceiro = {
  titulo: string;
  texto: string;
};

export const PARCEIRO_CONTRATO_CLAUSULAS: readonly ClausulaContratoParceiro[] = [
  {
    titulo: "1. Natureza do vínculo (autônomo e eventual)",
    texto:
      "O parceiro atua exclusivamente por relação civil/comercial, como profissional autônomo independente e eventual, por conta própria e sem qualquer vínculo empregatício com a BritosCode.Tech ou com os sistemas divulgados. Não há subordinação, controle de jornada ou horário fixo, metas obrigatórias, exclusividade, salário, férias, FGTS ou benefícios da CLT. O parceiro define livremente seus horários, métodos e canais de divulgação, assume seus custos e responde pelas obrigações tributárias decorrentes.",
  },
  {
    titulo: "2. Objeto da parceria multi-sistema",
    texto:
      "O parceiro indica potenciais clientes para um ou mais sistemas disponíveis no Programa de Parceiros BCTech, por meio do seu link exclusivo com ?ref=CODIGO ou código de referência. A BritosCode.Tech e os sistemas parceiros conduzem a venda, a cobrança, a implantação e o suporte. A comissão é a única contraprestação devida e não representa participação societária, mandato, procuração ou autorização para contratar em nome de qualquer sistema.",
  },
  {
    titulo: "3. Comissão escalonada por degraus e por sistema",
    texto:
      "A comissão é calculada separadamente para cada parceiro e cada sistema, conforme as faixas vigentes cadastradas no painel (padrão: 1º ao 5º cliente ativo com 20%, 6º ao 10º com 30% e 11º em diante com 40%). Cada cliente pago e ativo ocupa um degrau e rende o percentual correspondente sobre o valor mensal efetivamente pago. Eventual percentual personalizado autorizado pela BritosCode.Tech substitui as faixas padrão para aquele parceiro e sistema. Somente clientes com pagamento efetivo, ativos e dentro do prazo de vigência entram na base.",
  },
  {
    titulo: "4. Apuração mensal (25 a 24) e pagamento no dia 10",
    texto:
      "As faturas efetivamente pagas entre o dia 25 de um mês e o dia 24 do mês seguinte formam um ciclo de fechamento. O valor consolidado é conferido e pago via Pix no dia 10 do mês seguinte ao fechamento, com intervalo mínimo de 17 dias entre o dia 24 e o dia 10, cobrindo integralmente a carência de 7 dias corridos do direito de arrependimento do cliente (CDC, art. 49). O repasse não é saque sob demanda.",
  },
  {
    titulo: "5. Vigência de 12 meses por cliente e exclusões",
    texto:
      "Cada indicação convertida gera comissão por até 12 meses contados da data de ativação, conforme o prazo cadastrado para o sistema. Ao final desse período o cliente é desvinculado da carteira e passa a ser atendido diretamente pelo sistema. Planos gratuitos, testes e períodos de trial não geram comissão, ainda que posteriormente convertidos. Reembolsos, estornos, chargebacks e requisições MED cancelam a comissão correspondente e podem ser compensados em ciclos futuros.",
  },
  {
    titulo: "6. Cookie de rastreamento e regra de unidade",
    texto:
      "O link de indicação registra o visitante por cookie conforme o prazo do sistema (padrão de 30 dias). Expirado o prazo sem cadastro, a indicação deixa de ser rastreada, salvo novo acesso pelo link. A comissão considera um único cadastro comissionável por cliente/contratante, aplicando-se a regra de unidade de cada sistema (ex.: 1 sede + congregações = 1 cadastro; 1 condomínio = 1 cadastro). Unidades adicionais do mesmo pacote não ampliam a contagem de degraus nem geram comissão extra.",
  },
  {
    titulo: "7. Responsabilidade pela indicação no cadastro inicial",
    texto:
      "É responsabilidade do parceiro orientar o cliente a acessar o link com ?ref=CODIGO ou informar o código no momento do cadastro inicial. Não há comissão nem contestação quando o cliente concluir o cadastro com outro código válido ou já possuir rastreio/vínculo anterior. O código informado no formulário tem precedência sobre o cookie de rastreamento quando ambos forem válidos.",
  },
  {
    titulo: "8. Revisão excepcional em até 7 dias",
    texto:
      "Este prazo é distinto do direito de arrependimento do cliente. Pedidos excepcionais de revisão do vínculo de indicação devem ser formalizados em até 7 dias corridos após o cadastro do cliente, com comprovação objetiva da indicação. Não há vínculo retroativo fora desse prazo. Fora do prazo, sem prova válida ou havendo outro código/rastreio válido, o pedido será indeferido.",
  },
  {
    titulo: "9. Chave Pix, titularidade e tributos",
    texto:
      "Todo repasse é feito exclusivamente para chave Pix de titularidade do mesmo CPF ou CNPJ cadastrado pelo parceiro. É vedado o pagamento a terceiros; chaves divergentes suspendem o repasse até a regularização. O parceiro é o único responsável pela declaração e recolhimento dos tributos incidentes sobre sua remuneração, sem obrigação de reembolso ou gross-up pela BritosCode.Tech.",
  },
  {
    titulo: "10. Condutas proibidas e LGPD",
    texto:
      "É vedado ao parceiro: cobrar ou receber diretamente pagamento de clientes em seu próprio nome ou em nome da BritosCode.Tech/sistemas; emitir recibos, contratos, notas ou documentos em nome da BritosCode.Tech/sistemas; autoindicação ou cadastro de clientes fictícios, próprios ou de familiares para escalar degraus; envio de spam ou mensagens em massa sem consentimento e sem respeitar opt-out, em desacordo com a LGPD (Lei nº 13.709/2018); promessas enganosas, garantias de resultado ou afirmações em nome dos sistemas sem autorização; uso indevido da marca, identidade visual ou domínio; compra de anúncios usando marcas dos sistemas sem autorização escrita; e falsificação de dados cadastrais ou da titularidade da chave Pix.",
  },
  {
    titulo: "11. Descumprimento e sanções",
    texto:
      "O descumprimento de qualquer cláusula autoriza o bloqueio imediato da conta do parceiro, a suspensão de novos vínculos e a retenção de valores ainda não pagos pelo período necessário à apuração, sem prejuízo de perdas e danos e das medidas legais cabíveis. Comissões já pagas e não sujeitas a estorno, reembolso, chargeback ou compensação não serão reavidas, mas nenhum repasse adicional será devido após o bloqueio.",
  },
  {
    titulo: "12. Alteração de regras, vigência e foro",
    texto:
      "A BritosCode.Tech pode atualizar regras financeiras, faixas e sistemas disponíveis para novas indicações mediante aviso prévio de 15 dias, preservando as condições das indicações já ativas dentro do respectivo prazo de vigência. O aceite desta versão fica registrado com data, hora e IP. Fica eleito o foro da comarca de domicílio da BritosCode.Tech para dirimir controvérsias decorrentes deste instrumento.",
  },
  {
    titulo: "13. Credencial / carteirinha digital do parceiro",
    texto:
      "A Credencial/Carteirinha Digital do Parceiro, quando exibida no portal, serve apenas para identificação visual e promocional do parceiro autônomo, incluindo QR Code do seu link exclusivo de indicação. Não caracteriza vínculo empregatício, não é crachá funcional, não é carteirinha de membro e não constitui mandato, representação jurídica ou procuração. Não autoriza receber valores de clientes, emitir recibos ou assinar contratos em nome dos sistemas, e perde validade automaticamente em caso de suspensão, bloqueio ou encerramento da parceria.",
  },
] as const;
