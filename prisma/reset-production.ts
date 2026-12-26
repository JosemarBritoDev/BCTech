import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";

import { Prisma, PrismaClient } from "../src/generated/prisma/client";
import { isAdminAuthConfigured } from "../src/lib/admin/auth";

class ErroOperacao extends Error {}

const auditoriasOperacionais: Prisma.AuditoriaParceiroWhereInput = {
  AND: [
    { entidade: { not: "ProdutoAfiliavel" } },
    {
      OR: [
        { parceiroId: { not: null } },
        {
          entidade: {
            in: [
              "Parceiro",
              "ParceiroProduto",
              "IndicacaoVenda",
              "FechamentoCiclo",
              "RepasseComissao",
            ],
          },
        },
      ],
    },
  ],
};

async function contar(tx: Prisma.TransactionClient) {
  const [
    mensagensProspeccao,
    leadsProspeccao,
    campanhasProspeccao,
    roadmap,
    tickets,
    assinaturas,
    clientes,
    leads,
    registrosFinanceiros,
    auditorias,
    eventos,
    repasses,
    indicacoes,
    vinculos,
    fechamentos,
    parceiros,
    admins,
    usuarios,
    produtos,
    produtosAfiliaveis,
    sistemasProspeccao,
    configuracoesProspeccao,
    blacklistProspeccao,
    credenciais,
    auditoriasPreservadas,
  ] = await Promise.all([
    tx.prospeccaoMensagem.count(),
    tx.prospeccaoLead.count(),
    tx.prospeccaoCampanha.count(),
    tx.roadmapItem.count(),
    tx.ticket.count(),
    tx.subscription.count(),
    tx.client.count(),
    tx.lead.count(),
    tx.financialEntry.count(),
    tx.auditoriaParceiro.count({ where: auditoriasOperacionais }),
    tx.eventoParceiroRecebido.count(),
    tx.repasseComissao.count(),
    tx.indicacaoVenda.count(),
    tx.parceiroProduto.count(),
    tx.fechamentoCiclo.count(),
    tx.parceiro.count(),
    tx.user.count({ where: { role: "ADMIN" } }),
    tx.user.count(),
    tx.product.count(),
    tx.produtoAfiliavel.count(),
    tx.prospeccaoSistema.count(),
    tx.prospeccaoSettings.count(),
    tx.prospeccaoBlacklist.count(),
    tx.demoCredential.count(),
    tx.auditoriaParceiro.count({ where: { NOT: auditoriasOperacionais } }),
  ]);

  return {
    apagar: {
      prospeccao_mensagens: mensagensProspeccao,
      prospeccao_leads: leadsProspeccao,
      prospeccao_campanhas: campanhasProspeccao,
      roadmap_items: roadmap,
      tickets,
      subscriptions: assinaturas,
      clients: clientes,
      leads,
      financial_entries: registrosFinanceiros,
      auditorias_parceiros: auditorias,
      eventos_parceiros_recebidos: eventos,
      repasses_comissao: repasses,
      indicacoes_vendas: indicacoes,
      parceiro_produtos: vinculos,
      fechamentos_ciclos: fechamentos,
      parceiros,
    },
    preservar: {
      usuarios,
      usuarios_admin: admins,
      products: produtos,
      produtos_afiliaveis: produtosAfiliaveis,
      prospeccao_sistemas: sistemasProspeccao,
      prospeccao_settings: configuracoesProspeccao,
      prospeccao_blacklist: blacklistProspeccao,
      demo_credentials: credenciais,
      auditorias_parceiros: auditoriasPreservadas,
    },
  };
}

function mostrarContagens(titulo: string, contagens: Record<string, number>) {
  console.log(titulo);
  for (const [tabela, quantidade] of Object.entries(contagens)) {
    console.log(`  ${tabela}: ${quantidade}`);
  }
}

async function main() {
  const argumentos = process.argv.slice(2);
  if (argumentos.some((argumento) => argumento !== "--confirm-wipe") || argumentos.length > 1) {
    throw new ErroOperacao("Argumentos inválidos. Use somente --confirm-wipe para executar a limpeza.");
  }
  const confirmar = argumentos.includes("--confirm-wipe");
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new ErroOperacao("DATABASE_URL não configurada.");
  }

  let url: URL;
  try {
    url = new URL(connectionString);
  } catch {
    throw new ErroOperacao("DATABASE_URL inválida.");
  }
  if (
    !["postgres:", "postgresql:"].includes(url.protocol) ||
    !url.hostname ||
    !url.pathname.slice(1) ||
    ["host", "hostaddr", "port", "dbname", "database"].some((key) => url.searchParams.has(key)) ||
    url.searchParams.getAll("schema").length > 1
  ) {
    throw new ErroOperacao("DATABASE_URL inválida ou contém parâmetros de destino ambíguos.");
  }
  const schema = url.searchParams.get("schema") ?? "public";
  if (!schema) {
    throw new ErroOperacao("Schema vazio na DATABASE_URL.");
  }
  const porta = url.port || process.env.PGPORT || "5432";
  if (!/^\d+$/.test(porta) || Number(porta) < 1 || Number(porta) > 65535) {
    throw new ErroOperacao("Porta PostgreSQL inválida.");
  }
  const senhas = [url.password];
  try {
    senhas.push(decodeURIComponent(url.password));
  } catch {
    throw new ErroOperacao("DATABASE_URL inválida.");
  }
  function exibirDestino(valor: string): string {
    let seguro = valor.replace(/\b(?:postgres(?:ql)?|https?):\/\/\S+/gi, "[URL omitida]");
    for (const senha of senhas) {
      if (senha) {
        seguro = seguro.split(senha).join("[senha omitida]");
      }
    }
    return JSON.stringify(seguro);
  }

  console.log(`Modo: ${confirmar ? "LIMPEZA CONFIRMADA" : "DRY-RUN (nenhuma alteração)"}`);
  console.log(`Destino: host=${exibirDestino(url.hostname)} porta=${exibirDestino(porta)} banco=${exibirDestino(decodeURI(url.pathname.slice(1)))} schema=${exibirDestino(schema)}`);
  console.log("Escopo: todos os dados comerciais, de prospecção e de parceiros listados abaixo.");

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString }, { schema }),
  });
  let etapa = "consultar o banco";
  try {
    const resultado = await prisma.$transaction(async (tx) => {
      const antes = await contar(tx);
      if (!confirmar) {
        mostrarContagens("Seriam removidos:", antes.apagar);
        mostrarContagens("Preservados:", antes.preservar);
      }
      if (!isAdminAuthConfigured()) {
        throw new Error("ADMIN_INDISPONIVEL");
      }
      const auditoriasCatalogoVinculadas = await tx.auditoriaParceiro.count({
        where: { entidade: "ProdutoAfiliavel", parceiroId: { not: null } },
      });
      if (auditoriasCatalogoVinculadas > 0) {
        throw new Error("AUDITORIA_CATALOGO_VINCULADA");
      }

      if (!confirmar) {
        return { antes, removidos: null, depois: antes.preservar };
      }

      etapa = "executar a limpeza";
      const removidos = {
        prospeccao_mensagens: (await tx.prospeccaoMensagem.deleteMany()).count,
        prospeccao_leads: (await tx.prospeccaoLead.deleteMany()).count,
        prospeccao_campanhas: (await tx.prospeccaoCampanha.deleteMany()).count,
        roadmap_items: (await tx.roadmapItem.deleteMany()).count,
        tickets: (await tx.ticket.deleteMany()).count,
        subscriptions: (await tx.subscription.deleteMany()).count,
        clients: (await tx.client.deleteMany()).count,
        leads: (await tx.lead.deleteMany()).count,
        financial_entries: (await tx.financialEntry.deleteMany()).count,
        auditorias_parceiros: (await tx.auditoriaParceiro.deleteMany({ where: auditoriasOperacionais })).count,
        eventos_parceiros_recebidos: (await tx.eventoParceiroRecebido.deleteMany()).count,
        repasses_comissao: (await tx.repasseComissao.deleteMany()).count,
        indicacoes_vendas: (await tx.indicacaoVenda.deleteMany()).count,
        parceiro_produtos: (await tx.parceiroProduto.deleteMany()).count,
        fechamentos_ciclos: (await tx.fechamentoCiclo.deleteMany()).count,
        parceiros: (await tx.parceiro.deleteMany()).count,
      };
      const depois = await contar(tx);
      if (!isAdminAuthConfigured() || depois.preservar.usuarios_admin !== antes.preservar.usuarios_admin) {
        throw new Error("ADMIN_INDISPONIVEL");
      }
      return { antes, removidos, depois: depois.preservar };
    }, { timeout: 120_000, maxWait: 10_000, isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

    if (resultado.removidos) {
      mostrarContagens("Removidos:", resultado.removidos);
      mostrarContagens("Preservados:", resultado.depois);
    }
    console.log("O administrador do /bc-core é configurado no ambiente e foi preservado.");
    console.log("As demais tabelas não são alteradas. Sessões de parceiros são cookies sem tabela própria.");
  } catch (error) {
    if (error instanceof Error && error.message === "ADMIN_INDISPONIVEL") {
      throw new ErroOperacao("Operação abortada: configuração do administrador /bc-core ausente ou inválida, ou administradores alterados.");
    }
    if (error instanceof Error && error.message === "AUDITORIA_CATALOGO_VINCULADA") {
      throw new ErroOperacao("Operação abortada: há auditorias do catálogo vinculadas a parceiros; sua preservação exige revisão manual.");
    }
    throw new ErroOperacao(`Não foi possível ${etapa}; resultado não confirmado. Verifique a conexão, permissões, schema e estado do banco.`);
  } finally {
    await prisma.$disconnect().catch(() => {
      throw new ErroOperacao("Falha ao encerrar a conexão; verifique o estado do banco.");
    });
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof ErroOperacao ? error.message : "Falha inesperada; verifique o estado do banco.");
  process.exitCode = 1;
});
