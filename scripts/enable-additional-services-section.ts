/**
 * Script to enable the Additional Services section in admin settings
 * Run: tsx scripts/enable-additional-services-section.ts
 */

import { PrismaClient } from "@prisma/client";
import { config } from "dotenv";

config();

const prisma = new PrismaClient();

async function main() {
  try {
    console.log("🔧 Enabling Additional Services section...\n");

    // Upsert the setting to ensure it's enabled
    await prisma.setting.upsert({
      where: { key: "homePageShowAdditionalServices" },
      update: { value: "true" },
      create: { key: "homePageShowAdditionalServices", value: "true" },
    });

    console.log("✅ Additional Services section is now enabled!");
    console.log("\n💡 Refresh your home page to see the changes.");
  } catch (error: any) {
    console.error("❌ Error:", error.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();

