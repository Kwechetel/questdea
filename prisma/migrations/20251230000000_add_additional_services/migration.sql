-- CreateTable
CREATE TABLE "additional_services" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "price" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "features" TEXT[],
    "deliverables" TEXT,
    "bestFor" TEXT,
    "outcome" TEXT,
    "icon" TEXT,
    "color" TEXT NOT NULL DEFAULT '#8B5CF6',
    "colorDark" TEXT NOT NULL DEFAULT '#7C3AED',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "additional_services_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "additional_services_isActive_idx" ON "additional_services"("isActive");

-- CreateIndex
CREATE INDEX "additional_services_order_idx" ON "additional_services"("order");

