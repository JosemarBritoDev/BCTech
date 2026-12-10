-- AlterEnum
ALTER TYPE "SubscriptionStatus" ADD VALUE 'TRIAL' BEFORE 'ACTIVE';
ALTER TYPE "SubscriptionStatus" RENAME VALUE 'OVERDUE' TO 'PAST_DUE';
ALTER TYPE "SubscriptionStatus" RENAME VALUE 'CANCELLED' TO 'CANCELED';

-- AlterTable
ALTER TABLE "clients" ALTER COLUMN "document" DROP NOT NULL;
ALTER TABLE "clients" ADD COLUMN     "email" TEXT,
ADD COLUMN     "phone" TEXT,
ADD COLUMN     "externalId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "clients_email_key" ON "clients"("email");

-- CreateIndex
CREATE UNIQUE INDEX "clients_externalId_key" ON "clients"("externalId");

-- CreateIndex
CREATE UNIQUE INDEX "subscriptions_clientId_productId_key" ON "subscriptions"("clientId", "productId");

-- Atualiza a URL oficial do Atos Office em bancos já existentes.
UPDATE "products"
SET "demoUrl" = 'https://atosoffice.com'
WHERE "slug" = 'atos-office'
  AND "demoUrl" IN ('https://atosoffice.vercel.app', 'https://atosoffice.vercel.app/');
