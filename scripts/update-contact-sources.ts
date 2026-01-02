/**
 * Script to update existing WhatsApp contacts with source field
 * Run with: npx ts-node scripts/update-contact-sources.ts
 * Or: npx tsx scripts/update-contact-sources.ts
 */

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function updateContactSources() {
  try {
    console.log("🔄 Updating contact sources...");

    // Update all contacts without source to "whatsapp"
    const result = await prisma.whatsAppContact.updateMany({
      where: {
        OR: [
          { source: null },
          { source: undefined as any },
        ],
      },
      data: {
        source: "whatsapp",
      },
    });

    console.log(`✅ Updated ${result.count} contacts with source="whatsapp"`);

    // Show summary
    const widgetCount = await prisma.whatsAppContact.count({
      where: { source: "widget" },
    });
    const whatsappCount = await prisma.whatsAppContact.count({
      where: { source: "whatsapp" },
    });

    console.log("\n📊 Summary:");
    console.log(`  Widget conversations: ${widgetCount}`);
    console.log(`  WhatsApp conversations: ${whatsappCount}`);
    console.log(`  Total: ${widgetCount + whatsappCount}`);

    console.log("\n✅ Done!");
  } catch (error: any) {
    console.error("❌ Error updating contacts:", error);
    if (error.code === "P2021") {
      console.error("⚠️  Table doesn't exist. Run migration first:");
      console.error("   npx prisma migrate dev --name add_contact_source");
    }
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

updateContactSources();

