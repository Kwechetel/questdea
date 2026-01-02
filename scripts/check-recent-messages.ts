import { PrismaClient } from "@prisma/client";
import * as dotenv from "dotenv";
import * as path from "path";

// Load environment variables from .env or .env.local
dotenv.config({ path: path.join(process.cwd(), ".env.local") });
dotenv.config({ path: path.join(process.cwd(), ".env") });

const prisma = new PrismaClient();

async function checkRecentMessages() {
  try {
    console.log("📨 Fetching recent messages...\n");

    // Get the 10 most recent messages
    const recentMessages = await prisma.whatsAppMessage.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
    });

    if (recentMessages.length === 0) {
      console.log("❌ No messages found in the database.");
      return;
    }

    console.log(`✅ Found ${recentMessages.length} recent message(s):\n`);
    console.log("=" .repeat(80));

    recentMessages.forEach((msg, index) => {
      console.log(`\n📩 Message ${index + 1}:`);
      console.log(`   ID: ${msg.id}`);
      console.log(`   Message ID: ${msg.messageId}`);
      console.log(`   From: ${msg.from}`);
      console.log(`   To: ${msg.to}`);
      console.log(`   Direction: ${msg.direction}`);
      console.log(`   Type: ${msg.type}`);
      console.log(`   Status: ${msg.status || "N/A"}`);
      console.log(`   Text: ${msg.text?.substring(0, 100) || "N/A"}${msg.text && msg.text.length > 100 ? "..." : ""}`);
      console.log(`   Created: ${msg.createdAt.toLocaleString()}`);
      console.log(`   Timestamp: ${msg.timestamp.toLocaleString()}`);
      console.log("-".repeat(80));
    });

    // Also check contacts with widget source
    console.log("\n\n📞 Checking contacts with 'widget' source...\n");
    const widgetContacts = await prisma.whatsAppContact.findMany({
      where: { source: "widget" },
      orderBy: { lastMessageAt: "desc" },
      take: 10,
    });

    if (widgetContacts.length > 0) {
      console.log(`✅ Found ${widgetContacts.length} widget contact(s):\n`);
      widgetContacts.forEach((contact, index) => {
        console.log(`   ${index + 1}. ${contact.phoneNumber} - ${contact.name || "No name"}`);
        console.log(`      Last message: ${contact.lastMessageAt?.toLocaleString() || "N/A"}`);
        console.log(`      Source: ${contact.source}`);
      });
    } else {
      console.log("❌ No widget contacts found.");
    }
  } catch (error: any) {
    console.error("❌ Error fetching messages:", error.message);
    if (error.code === "P1001") {
      console.error("   Database connection failed. Make sure your database is running.");
    }
  } finally {
    await prisma.$disconnect();
  }
}

checkRecentMessages();

