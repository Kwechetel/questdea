/**
 * Script to enable the Pricing Tiers section in admin settings
 * Run: tsx scripts/enable-pricing-tiers-section.ts
 */

import { PrismaClient } from "@prisma/client";
import { config } from "dotenv";

config();

const prisma = new PrismaClient();

async function main() {
  try {
    console.log("🔧 Enabling Pricing Tiers section...\n");

    // Upsert the setting to ensure it's enabled
    await prisma.setting.upsert({
      where: { key: "homePageShowPricingTiers" },
      update: { value: "true" },
      create: { key: "homePageShowPricingTiers", value: "true" },
    });

    console.log("✅ Pricing Tiers section is now enabled!");
    console.log("\n💡 Refresh your home page to see the changes.");
  } catch (error: any) {
    console.error("❌ Error:", error.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();

