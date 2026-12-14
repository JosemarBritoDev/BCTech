-- AlterEnum
CREATE TYPE "FinancialEntryKind" AS ENUM ('COST_SYSTEM', 'COST_GENERAL', 'REVENUE');

-- CreateTable
CREATE TABLE "office_implementations" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "systemSlug" "OfficeSystemSlug",
    "status" TEXT NOT NULL DEFAULT 'planejada',
    "startedAt" TIMESTAMP(3),
    "finishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "office_implementations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "financial_entries" (
    "id" TEXT NOT NULL,
    "kind" "FinancialEntryKind" NOT NULL,
    "systemSlug" "OfficeSystemSlug",
    "description" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "occurredAt" TIMESTAMP(3) NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "financial_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prospeccao_settings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "activeWeekdays" JSONB NOT NULL DEFAULT '[1,2,3,4,5]',
    "startTime" TEXT NOT NULL DEFAULT '08:30',
    "endTime" TEXT NOT NULL DEFAULT '19:00',
    "timezone" TEXT NOT NULL DEFAULT 'America/Sao_Paulo',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "prospeccao_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "office_implementations_systemSlug_idx" ON "office_implementations"("systemSlug");

-- CreateIndex
CREATE INDEX "office_implementations_status_idx" ON "office_implementations"("status");

-- CreateIndex
CREATE INDEX "financial_entries_occurredAt_idx" ON "financial_entries"("occurredAt");

-- CreateIndex
CREATE INDEX "financial_entries_kind_idx" ON "financial_entries"("kind");

-- CreateIndex
CREATE INDEX "financial_entries_systemSlug_idx" ON "financial_entries"("systemSlug");
