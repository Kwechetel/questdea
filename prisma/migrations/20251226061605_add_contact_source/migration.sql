-- AlterTable
ALTER TABLE "whatsapp_contacts" ADD COLUMN     "source" TEXT DEFAULT 'whatsapp';

-- CreateIndex
CREATE INDEX "whatsapp_contacts_source_idx" ON "whatsapp_contacts"("source");
