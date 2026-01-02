-- AlterTable
ALTER TABLE "whatsapp_contacts" ADD COLUMN     "isArchived" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX "whatsapp_contacts_isArchived_idx" ON "whatsapp_contacts"("isArchived");
