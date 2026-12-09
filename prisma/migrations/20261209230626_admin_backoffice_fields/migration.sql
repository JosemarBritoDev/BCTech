-- AlterTable
ALTER TABLE "clients" ADD COLUMN     "archived" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "leads" ADD COLUMN     "internalNotes" TEXT;

-- AlterTable
ALTER TABLE "products" ADD COLUMN     "published" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "subscriptions" ADD COLUMN     "dueDay" INTEGER;

-- CreateIndex
CREATE INDEX "clients_archived_idx" ON "clients"("archived");

-- CreateIndex
CREATE INDEX "products_published_idx" ON "products"("published");
