ALTER TABLE "produtos_afiliaveis"
ADD COLUMN "planosJson" JSONB;

ALTER TABLE "indicacoes_vendas"
ADD COLUMN "planoNome" TEXT,
ADD COLUMN "addonsResumo" TEXT,
ADD COLUMN "periodicidade" TEXT;

CREATE UNIQUE INDEX "indicacoes_vendas_produtoId_referenciaExterna_key"
ON "indicacoes_vendas"("produtoId", "referenciaExterna");

CREATE TABLE "eventos_parceiros_recebidos" (
  "id" TEXT NOT NULL,
  "eventId" TEXT NOT NULL,
  "produtoSlug" TEXT NOT NULL,
  "referenciaExterna" TEXT NOT NULL,
  "statusAplicado" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "eventos_parceiros_recebidos_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "eventos_parceiros_recebidos_eventId_key"
ON "eventos_parceiros_recebidos"("eventId");

CREATE INDEX "eventos_parceiros_recebidos_produtoSlug_idx"
ON "eventos_parceiros_recebidos"("produtoSlug");
