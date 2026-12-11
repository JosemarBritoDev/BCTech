-- AlterEnum
ALTER TYPE "TicketPriority" ADD VALUE 'URGENT';

-- DropForeignKey
ALTER TABLE "tickets" DROP CONSTRAINT "tickets_clientId_fkey";

-- AlterTable
ALTER TABLE "tickets" ADD COLUMN     "category" TEXT NOT NULL DEFAULT 'SUPPORT',
ADD COLUMN     "externalTicketId" TEXT,
ADD COLUMN     "pageUrl" TEXT,
ADD COLUMN     "reporterContact" TEXT,
ADD COLUMN     "reporterName" TEXT,
ADD COLUMN     "sourceSystem" TEXT,
ADD COLUMN     "userAgent" TEXT,
ALTER COLUMN "clientId" DROP NOT NULL;

-- CreateTable
CREATE TABLE "office_tasks" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "priority" TEXT NOT NULL DEFAULT 'NORMAL',
    "category" TEXT NOT NULL DEFAULT 'Geral',
    "systemSlug" TEXT,
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "office_tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "office_notes" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "pinned" BOOLEAN NOT NULL DEFAULT false,
    "archived" BOOLEAN NOT NULL DEFAULT false,
    "systemSlug" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "office_notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "demo_credentials" (
    "id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "systemSlug" TEXT NOT NULL,
    "roleBadge" TEXT NOT NULL,
    "loginIdentifier" TEXT NOT NULL,
    "secretValue" TEXT NOT NULL,
    "loginUrl" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "demo_credentials_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "message_templates" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "systemSlug" TEXT,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "message_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quick_shortcuts" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "group" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "quick_shortcuts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "roadmap_items" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "systemSlug" TEXT NOT NULL,
    "moduleTag" TEXT NOT NULL,
    "priority" TEXT NOT NULL DEFAULT 'NORMAL',
    "status" TEXT NOT NULL DEFAULT 'IDEA',
    "scopeDescription" TEXT NOT NULL,
    "sourceTicketId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "roadmap_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "monitored_services" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "systemSlug" TEXT NOT NULL,
    "healthUrl" TEXT,
    "adminUrl" TEXT,
    "hostingProvider" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "lastStatus" TEXT NOT NULL DEFAULT 'UNKNOWN',
    "lastLatencyMs" INTEGER,
    "lastCheckedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monitored_services_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "office_tasks_completed_createdAt_idx" ON "office_tasks"("completed", "createdAt");

-- CreateIndex
CREATE INDEX "office_tasks_systemSlug_idx" ON "office_tasks"("systemSlug");

-- CreateIndex
CREATE INDEX "office_notes_archived_pinned_updatedAt_idx" ON "office_notes"("archived", "pinned", "updatedAt");

-- CreateIndex
CREATE INDEX "office_notes_systemSlug_idx" ON "office_notes"("systemSlug");

-- CreateIndex
CREATE INDEX "demo_credentials_systemSlug_idx" ON "demo_credentials"("systemSlug");

-- CreateIndex
CREATE INDEX "message_templates_channel_idx" ON "message_templates"("channel");

-- CreateIndex
CREATE INDEX "message_templates_systemSlug_idx" ON "message_templates"("systemSlug");

-- CreateIndex
CREATE INDEX "quick_shortcuts_group_idx" ON "quick_shortcuts"("group");

-- CreateIndex
CREATE UNIQUE INDEX "roadmap_items_sourceTicketId_key" ON "roadmap_items"("sourceTicketId");

-- CreateIndex
CREATE INDEX "roadmap_items_status_idx" ON "roadmap_items"("status");

-- CreateIndex
CREATE INDEX "roadmap_items_systemSlug_idx" ON "roadmap_items"("systemSlug");

-- CreateIndex
CREATE INDEX "monitored_services_systemSlug_idx" ON "monitored_services"("systemSlug");

-- CreateIndex
CREATE INDEX "monitored_services_active_idx" ON "monitored_services"("active");

-- CreateIndex
CREATE INDEX "tickets_category_idx" ON "tickets"("category");

-- CreateIndex
CREATE INDEX "tickets_sourceSystem_idx" ON "tickets"("sourceSystem");

-- CreateIndex
CREATE UNIQUE INDEX "tickets_sourceSystem_externalTicketId_key" ON "tickets"("sourceSystem", "externalTicketId");

-- AddForeignKey
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "clients"("id") ON DELETE SET NULL ON UPDATE CASCADE;
