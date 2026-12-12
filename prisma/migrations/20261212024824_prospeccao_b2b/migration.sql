-- CreateEnum
CREATE TYPE "ProspeccaoCampanhaStatus" AS ENUM ('ATIVA', 'PAUSADA', 'CONCLUIDA');

-- CreateEnum
CREATE TYPE "ProspeccaoLeadStatus" AS ENUM ('NA_FILA', 'AGENDADO', 'ABORDADO', 'EM_CONVERSA', 'QUENTE_PROPOSTA', 'DESCARTADO', 'BLACKLIST');

-- CreateEnum
CREATE TYPE "ProspeccaoModoAtendimento" AS ENUM ('IA', 'HUMANO');

-- CreateEnum
CREATE TYPE "ProspeccaoMensagemDirecao" AS ENUM ('ENVIADA', 'RECEBIDA');

-- CreateEnum
CREATE TYPE "ProspeccaoMensagemAutor" AS ENUM ('IA', 'HUMANO', 'LEAD');

-- CreateEnum
CREATE TYPE "ProspeccaoOrigem" AS ENUM ('GOOGLE_MAPS', 'RECEITA_FEDERAL');

-- CreateTable
CREATE TABLE "prospeccao_sistemas" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "urlSistema" TEXT NOT NULL,
    "publicoAlvo" TEXT NOT NULL,
    "doresResolvidas" TEXT NOT NULL,
    "instrucoesSdr" TEXT NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "produtoId" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "prospeccao_sistemas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prospeccao_campanhas" (
    "id" TEXT NOT NULL,
    "sistemaId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "nichoBusca" TEXT NOT NULL,
    "cidade" TEXT NOT NULL,
    "limiteDiario" INTEGER NOT NULL DEFAULT 25,
    "status" "ProspeccaoCampanhaStatus" NOT NULL DEFAULT 'ATIVA',
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "prospeccao_campanhas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prospeccao_leads" (
    "id" TEXT NOT NULL,
    "campanhaId" TEXT NOT NULL,
    "nomeEmpresa" TEXT NOT NULL,
    "telefone" TEXT NOT NULL,
    "endereco" TEXT,
    "temSite" BOOLEAN NOT NULL DEFAULT false,
    "siteUrl" TEXT,
    "origem" "ProspeccaoOrigem" NOT NULL,
    "ganchoAbordagem" TEXT,
    "status" "ProspeccaoLeadStatus" NOT NULL DEFAULT 'NA_FILA',
    "modoAtendimento" "ProspeccaoModoAtendimento" NOT NULL DEFAULT 'IA',
    "pausadoAte" TIMESTAMP(3),
    "ultimaInteracao" TIMESTAMP(3),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "prospeccao_leads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prospeccao_mensagens" (
    "id" TEXT NOT NULL,
    "leadId" TEXT NOT NULL,
    "direcao" "ProspeccaoMensagemDirecao" NOT NULL,
    "autor" "ProspeccaoMensagemAutor" NOT NULL,
    "conteudo" TEXT NOT NULL,
    "messageIdExterno" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "prospeccao_mensagens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prospeccao_blacklist" (
    "id" TEXT NOT NULL,
    "telefone" TEXT NOT NULL,
    "motivo" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "prospeccao_blacklist_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "prospeccao_sistemas_slug_key" ON "prospeccao_sistemas"("slug");

-- CreateIndex
CREATE INDEX "prospeccao_sistemas_ativo_idx" ON "prospeccao_sistemas"("ativo");

-- CreateIndex
CREATE INDEX "prospeccao_campanhas_sistemaId_idx" ON "prospeccao_campanhas"("sistemaId");

-- CreateIndex
CREATE INDEX "prospeccao_campanhas_status_idx" ON "prospeccao_campanhas"("status");

-- CreateIndex
CREATE UNIQUE INDEX "prospeccao_leads_telefone_key" ON "prospeccao_leads"("telefone");

-- CreateIndex
CREATE INDEX "prospeccao_leads_campanhaId_status_idx" ON "prospeccao_leads"("campanhaId", "status");

-- CreateIndex
CREATE INDEX "prospeccao_leads_status_idx" ON "prospeccao_leads"("status");

-- CreateIndex
CREATE INDEX "prospeccao_leads_modoAtendimento_idx" ON "prospeccao_leads"("modoAtendimento");

-- CreateIndex
CREATE INDEX "prospeccao_leads_ultimaInteracao_idx" ON "prospeccao_leads"("ultimaInteracao");

-- CreateIndex
CREATE UNIQUE INDEX "prospeccao_mensagens_messageIdExterno_key" ON "prospeccao_mensagens"("messageIdExterno");

-- CreateIndex
CREATE INDEX "prospeccao_mensagens_leadId_criadoEm_idx" ON "prospeccao_mensagens"("leadId", "criadoEm");

-- CreateIndex
CREATE UNIQUE INDEX "prospeccao_blacklist_telefone_key" ON "prospeccao_blacklist"("telefone");

-- AddForeignKey
ALTER TABLE "prospeccao_sistemas" ADD CONSTRAINT "prospeccao_sistemas_produtoId_fkey" FOREIGN KEY ("produtoId") REFERENCES "products"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prospeccao_campanhas" ADD CONSTRAINT "prospeccao_campanhas_sistemaId_fkey" FOREIGN KEY ("sistemaId") REFERENCES "prospeccao_sistemas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prospeccao_leads" ADD CONSTRAINT "prospeccao_leads_campanhaId_fkey" FOREIGN KEY ("campanhaId") REFERENCES "prospeccao_campanhas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prospeccao_mensagens" ADD CONSTRAINT "prospeccao_mensagens_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "prospeccao_leads"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
