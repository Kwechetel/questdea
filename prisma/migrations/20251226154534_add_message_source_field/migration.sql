-- AlterTable
ALTER TABLE "whatsapp_messages" ADD COLUMN     "source" TEXT;

-- CreateIndex
CREATE INDEX "whatsapp_messages_source_idx" ON "whatsapp_messages"("source");
