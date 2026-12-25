/* Programa de Parceiros / Afiliados multi-sistema */
-- CreateEnum
CREATE TYPE "ParceiroStatus" AS ENUM ('PENDENTE', 'ATIVO', 'BLOQUEADO');

-- CreateEnum
CREATE TYPE "IndicacaoVendaStatus" AS ENUM ('CLIQUE', 'LEAD', 'TRIAL', 'ATIVO', 'ATRASADO', 'ENCERRADO');

-- CreateEnum
CREATE TYPE "IndicacaoVendaOrigem" AS ENUM ('LINK', 'CODIGO', 'REVISAO_EXCEPCIONAL');

-- CreateEnum
CREATE TYPE "CicloStatus" AS ENUM ('ABERTO', 'FECHADO', 'PAGO');

-- CreateTable
CREATE TABLE "produtos_afiliaveis" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "segmento" TEXT NOT NULL,
    "urlDestino" TEXT NOT NULL,
    "ticketBaseDecimal" DECIMAL(10,2) NOT NULL DEFAULT 97.00,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "degrausJson" JSONB NOT NULL DEFAULT '[{"min":1,"max":5,"percentual":20},{"min":6,"max":10,"percentual":30},{"min":11,"max":null,"percentual":40}]',
    "mesesVigencia" INTEGER NOT NULL DEFAULT 12,
    "diasCookie" INTEGER NOT NULL DEFAULT 30,
    "regraUnidade" TEXT NOT NULL DEFAULT '1 sede + congregações = 1 cadastro',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "produtos_afiliaveis_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "parceiros" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "cpfCnpj" TEXT NOT NULL,
    "whatsapp" TEXT NOT NULL,
    "chavePix" TEXT NOT NULL,
    "codigoRef" TEXT NOT NULL,
    "senhaHash" TEXT NOT NULL,
    "status" "ParceiroStatus" NOT NULL DEFAULT 'PENDENTE',
    "contratoVersao" TEXT NOT NULL,
    "contratoAceitoEm" TIMESTAMP(3),
    "contratoIp" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "parceiros_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "parceiro_produtos" (
    "id" TEXT NOT NULL,
    "parceiroId" TEXT NOT NULL,
    "produtoId" TEXT NOT NULL,
    "habilitado" BOOLEAN NOT NULL DEFAULT true,
    "comissaoCustom" DECIMAL(5,2),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "parceiro_produtos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "indicacoes_vendas" (
    "id" TEXT NOT NULL,
    "parceiroId" TEXT NOT NULL,
    "produtoId" TEXT NOT NULL,
    "clienteNome" TEXT NOT NULL,
    "referenciaExterna" TEXT,
    "status" "IndicacaoVendaStatus" NOT NULL DEFAULT 'CLIQUE',
    "valorMensal" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "dataAtivacao" TIMESTAMP(3),
    "dataFimVigencia" TIMESTAMP(3),
    "origem" "IndicacaoVendaOrigem" NOT NULL DEFAULT 'LINK',
    "revisaoMotivo" TEXT,
    "revisaoSolicitadaEm" TIMESTAMP(3),
    "revisaoSolicitadaPor" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "indicacoes_vendas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fechamentos_ciclos" (
    "id" TEXT NOT NULL,
    "mesReferencia" TEXT NOT NULL,
    "inicioEm" TIMESTAMP(3) NOT NULL,
    "fimEm" TIMESTAMP(3) NOT NULL,
    "pagamentoEm" TIMESTAMP(3) NOT NULL,
    "status" "CicloStatus" NOT NULL DEFAULT 'ABERTO',
    "fechadoEm" TIMESTAMP(3),
    "fechadoPor" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "fechamentos_ciclos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "repasses_comissao" (
    "id" TEXT NOT NULL,
    "cicloId" TEXT NOT NULL,
    "parceiroId" TEXT NOT NULL,
    "produtoId" TEXT NOT NULL,
    "indicacoesAtivas" INTEGER NOT NULL DEFAULT 0,
    "baseCalculo" DECIMAL(12,2) NOT NULL,
    "percentualEfetivo" DECIMAL(5,2) NOT NULL,
    "valorComissao" DECIMAL(12,2) NOT NULL,
    "detalhamentoJson" JSONB NOT NULL,
    "status" "CicloStatus" NOT NULL DEFAULT 'ABERTO',
    "pagoEm" TIMESTAMP(3),
    "comprovanteRef" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "repasses_comissao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auditorias_parceiros" (
    "id" TEXT NOT NULL,
    "parceiroId" TEXT,
    "entidade" TEXT NOT NULL,
    "entidadeId" TEXT,
    "acao" TEXT NOT NULL,
    "ator" TEXT NOT NULL,
    "detalhes" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "auditorias_parceiros_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "produtos_afiliaveis_slug_key" ON "produtos_afiliaveis"("slug");

-- CreateIndex
CREATE INDEX "produtos_afiliaveis_ativo_idx" ON "produtos_afiliaveis"("ativo");

-- CreateIndex
CREATE UNIQUE INDEX "parceiros_email_key" ON "parceiros"("email");

-- CreateIndex
CREATE UNIQUE INDEX "parceiros_cpfCnpj_key" ON "parceiros"("cpfCnpj");

-- CreateIndex
CREATE UNIQUE INDEX "parceiros_codigoRef_key" ON "parceiros"("codigoRef");

-- CreateIndex
CREATE INDEX "parceiros_status_idx" ON "parceiros"("status");

-- CreateIndex
CREATE INDEX "parceiro_produtos_produtoId_idx" ON "parceiro_produtos"("produtoId");

-- CreateIndex
CREATE UNIQUE INDEX "parceiro_produtos_parceiroId_produtoId_key" ON "parceiro_produtos"("parceiroId", "produtoId");

-- CreateIndex
CREATE INDEX "indicacoes_vendas_parceiroId_status_idx" ON "indicacoes_vendas"("parceiroId", "status");

-- CreateIndex
CREATE INDEX "indicacoes_vendas_produtoId_status_idx" ON "indicacoes_vendas"("produtoId", "status");

-- CreateIndex
CREATE INDEX "indicacoes_vendas_status_idx" ON "indicacoes_vendas"("status");

-- CreateIndex
CREATE UNIQUE INDEX "fechamentos_ciclos_mesReferencia_key" ON "fechamentos_ciclos"("mesReferencia");

-- CreateIndex
CREATE INDEX "fechamentos_ciclos_status_idx" ON "fechamentos_ciclos"("status");

-- CreateIndex
CREATE INDEX "repasses_comissao_parceiroId_status_idx" ON "repasses_comissao"("parceiroId", "status");

-- CreateIndex
CREATE INDEX "repasses_comissao_status_idx" ON "repasses_comissao"("status");

-- CreateIndex
CREATE UNIQUE INDEX "repasses_comissao_cicloId_parceiroId_produtoId_key" ON "repasses_comissao"("cicloId", "parceiroId", "produtoId");

-- CreateIndex
CREATE INDEX "auditorias_parceiros_parceiroId_createdAt_idx" ON "auditorias_parceiros"("parceiroId", "createdAt");

-- CreateIndex
CREATE INDEX "auditorias_parceiros_entidade_entidadeId_idx" ON "auditorias_parceiros"("entidade", "entidadeId");

-- AddForeignKey
ALTER TABLE "parceiro_produtos" ADD CONSTRAINT "parceiro_produtos_parceiroId_fkey" FOREIGN KEY ("parceiroId") REFERENCES "parceiros"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "parceiro_produtos" ADD CONSTRAINT "parceiro_produtos_produtoId_fkey" FOREIGN KEY ("produtoId") REFERENCES "produtos_afiliaveis"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "indicacoes_vendas" ADD CONSTRAINT "indicacoes_vendas_parceiroId_fkey" FOREIGN KEY ("parceiroId") REFERENCES "parceiros"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "indicacoes_vendas" ADD CONSTRAINT "indicacoes_vendas_produtoId_fkey" FOREIGN KEY ("produtoId") REFERENCES "produtos_afiliaveis"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "repasses_comissao" ADD CONSTRAINT "repasses_comissao_cicloId_fkey" FOREIGN KEY ("cicloId") REFERENCES "fechamentos_ciclos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "repasses_comissao" ADD CONSTRAINT "repasses_comissao_parceiroId_fkey" FOREIGN KEY ("parceiroId") REFERENCES "parceiros"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "repasses_comissao" ADD CONSTRAINT "repasses_comissao_produtoId_fkey" FOREIGN KEY ("produtoId") REFERENCES "produtos_afiliaveis"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "auditorias_parceiros" ADD CONSTRAINT "auditorias_parceiros_parceiroId_fkey" FOREIGN KEY ("parceiroId") REFERENCES "parceiros"("id") ON DELETE SET NULL ON UPDATE CASCADE;

