import { PrismaClient } from "@prisma/client";
import * as dotenv from "dotenv";
import * as path from "path";

// Load environment variables
dotenv.config({ path: path.join(process.cwd(), ".env.local") });
dotenv.config({ path: path.join(process.cwd(), ".env") });

const prisma = new PrismaClient();

async function verifyMessageSources() {
  try {
    console.log("🔍 Verifying message sources in database...\n");
    console.log("=" .repeat(80));

    // 1. Check contacts with widget source
    console.log("\n📞 Checking contacts with 'widget' source...\n");
    const widgetContacts = await prisma.whatsAppContact.findMany({
      where: { source: "widget" },
      orderBy: { lastMessageAt: "desc" },
    });

    if (widgetContacts.length === 0) {
      console.log("❌ No contacts found with source='widget'");
    } else {
      console.log(`✅ Found ${widgetContacts.length} contact(s) with source='widget':\n`);
      widgetContacts.forEach((contact, index) => {
        console.log(`   ${index + 1}. Phone: ${contact.phoneNumber}`);
        console.log(`      Name: ${contact.name || "N/A"}`);
        console.log(`      Source: ${contact.source}`);
        console.log(`      Last Message: ${contact.lastMessageAt?.toLocaleString() || "N/A"}`);
        console.log(`      Last Updated: ${contact.updatedAt.toLocaleString()}`);
        console.log(`      Last Read: ${contact.lastReadAt?.toLocaleString() || "N/A"}`);
        console.log(`      Created: ${contact.createdAt.toLocaleString()}`);
        console.log("-".repeat(80));
      });
    }

    // 2. Check contacts with whatsapp source
    console.log("\n\n📱 Checking contacts with 'whatsapp' source...\n");
    const whatsappContacts = await prisma.whatsAppContact.findMany({
      where: { source: "whatsapp" },
      orderBy: { lastMessageAt: "desc" },
      take: 10, // Limit to 10 for display
    });

    if (whatsappContacts.length === 0) {
      console.log("ℹ️  No contacts found with source='whatsapp'");
    } else {
      console.log(`✅ Found ${whatsappContacts.length} contact(s) with source='whatsapp' (showing first 10):\n`);
      whatsappContacts.forEach((contact, index) => {
        console.log(`   ${index + 1}. Phone: ${contact.phoneNumber}`);
        console.log(`      Name: ${contact.name || "N/A"}`);
        console.log(`      Source: ${contact.source}`);
        console.log(`      Last Message: ${contact.lastMessageAt?.toLocaleString() || "N/A"}`);
        console.log(`      Last Updated: ${contact.updatedAt.toLocaleString()}`);
        console.log(`      Last Read: ${contact.lastReadAt?.toLocaleString() || "N/A"}`);
        console.log("-".repeat(80));
      });
    }

    // 3. Check contacts without source (should be none or default)
    console.log("\n\n⚠️  Checking contacts without source field...\n");
    const contactsWithoutSource = await prisma.whatsAppContact.findMany({
      where: {
        OR: [
          { source: null },
          { source: "" },
        ],
      },
    });

    if (contactsWithoutSource.length > 0) {
      console.log(`⚠️  Found ${contactsWithoutSource.length} contact(s) without source:\n`);
      contactsWithoutSource.forEach((contact, index) => {
        console.log(`   ${index + 1}. Phone: ${contact.phoneNumber}`);
        console.log(`      Name: ${contact.name || "N/A"}`);
        console.log(`      Source: ${contact.source || "NULL"}`);
        console.log("-".repeat(80));
      });
    } else {
      console.log("✅ All contacts have a source field set");
    }

    // 4. Check recent outgoing messages (messages sent from widget/business)
    console.log("\n\n📤 Checking recent OUTGOING messages (messages you sent)...\n");
    const outgoingMessages = await prisma.whatsAppMessage.findMany({
      where: { direction: "OUTGOING" },
      orderBy: { createdAt: "desc" },
      take: 10,
    });

    if (outgoingMessages.length === 0) {
      console.log("ℹ️  No outgoing messages found");
    } else {
      console.log(`✅ Found ${outgoingMessages.length} recent outgoing message(s):\n`);
      for (const msg of outgoingMessages) {
        // Find the contact for this message
        const contact = await prisma.whatsAppContact.findFirst({
          where: {
            phoneNumber: {
              in: [msg.to, msg.to.replace(/^\+/, ""), `+${msg.to.replace(/^\+/, "")}`],
            },
          },
        });

        console.log(`   Message ID: ${msg.messageId}`);
        console.log(`   To: ${msg.to}`);
        console.log(`   From: ${msg.from}`);
        console.log(`   Text: ${msg.text?.substring(0, 50) || "Media message"}${msg.text && msg.text.length > 50 ? "..." : ""}`);
        console.log(`   Contact Source: ${contact?.source || "Contact not found"}`);
        console.log(`   Created: ${msg.createdAt.toLocaleString()}`);
        console.log("-".repeat(80));
      }
    }

    // 5. Summary statistics
    console.log("\n\n📊 Summary Statistics:\n");
    const totalContacts = await prisma.whatsAppContact.count();
    const widgetContactsCount = await prisma.whatsAppContact.count({ where: { source: "widget" } });
    const whatsappContactsCount = await prisma.whatsAppContact.count({ where: { source: "whatsapp" } });
    const totalMessages = await prisma.whatsAppMessage.count();
    const outgoingCount = await prisma.whatsAppMessage.count({ where: { direction: "OUTGOING" } });
    const incomingCount = await prisma.whatsAppMessage.count({ where: { direction: "INCOMING" } });

    console.log(`   Total Contacts: ${totalContacts}`);
    console.log(`   - Widget Source: ${widgetContactsCount} (${((widgetContactsCount / totalContacts) * 100).toFixed(1)}%)`);
    console.log(`   - WhatsApp Source: ${whatsappContactsCount} (${((whatsappContactsCount / totalContacts) * 100).toFixed(1)}%)`);
    console.log(`   Total Messages: ${totalMessages}`);
    console.log(`   - Outgoing: ${outgoingCount}`);
    console.log(`   - Incoming: ${incomingCount}`);

    // 6. Verification check
    console.log("\n\n✅ Verification Results:\n");
    if (widgetContactsCount > 0) {
      console.log(`✅ Widget contacts are being tracked (${widgetContactsCount} contact(s))`);
    } else {
      console.log("⚠️  No widget contacts found. This might be normal if no messages were sent from the widget yet.");
    }

    if (contactsWithoutSource.length === 0) {
      console.log("✅ All contacts have a source field set");
    } else {
      console.log(`⚠️  ${contactsWithoutSource.length} contact(s) are missing source field`);
    }

    console.log("\n" + "=".repeat(80));
    console.log("✅ Verification complete!");

  } catch (error: any) {
    console.error("\n❌ Error during verification:", error.message);
    if (error.code === "P1001") {
      console.error("   Database connection failed. Make sure your database is running.");
    }
    console.error("\nFull error:", error);
  } finally {
    await prisma.$disconnect();
  }
}

verifyMessageSources();

