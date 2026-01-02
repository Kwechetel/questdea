-- AlterEnum
ALTER TYPE "ActivityType" ADD VALUE 'WHATSAPP_CONTACT_UPDATED';

-- CreateTable
CREATE TABLE "pricing_tiers" (
    "id" TEXT NOT NULL,
    "tierNumber" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "price" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "features" TEXT[],
    "color" TEXT NOT NULL DEFAULT '#FF9900',
    "colorDark" TEXT NOT NULL DEFAULT '#FF9900',
    "deliverables" TEXT,
    "bestFor" TEXT,
    "outcome" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pricing_tiers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "pricing_tiers_tierNumber_key" ON "pricing_tiers"("tierNumber");

-- CreateIndex
CREATE INDEX "pricing_tiers_tierNumber_idx" ON "pricing_tiers"("tierNumber");

-- CreateIndex
CREATE INDEX "pricing_tiers_isActive_idx" ON "pricing_tiers"("isActive");

-- CreateIndex
CREATE INDEX "pricing_tiers_order_idx" ON "pricing_tiers"("order");
