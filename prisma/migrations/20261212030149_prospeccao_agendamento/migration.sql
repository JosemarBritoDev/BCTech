/*
  Warnings:

  - A unique constraint covering the columns `[idempotencyKey]` on the table `prospeccao_mensagens` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "prospeccao_leads" ADD COLUMN     "agendadoPara" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "prospeccao_mensagens" ADD COLUMN     "idempotencyKey" TEXT;

-- CreateIndex
CREATE INDEX "prospeccao_leads_status_agendadoPara_idx" ON "prospeccao_leads"("status", "agendadoPara");

-- CreateIndex
CREATE INDEX "prospeccao_leads_campanhaId_agendadoPara_idx" ON "prospeccao_leads"("campanhaId", "agendadoPara");

-- CreateIndex
CREATE UNIQUE INDEX "prospeccao_mensagens_idempotencyKey_key" ON "prospeccao_mensagens"("idempotencyKey");
