/**
 * Quick script to check if pricing tiers exist and are active
 * Run: tsx scripts/check-pricing-tiers.ts
 */

import { PrismaClient } from "@prisma/client";
import { config } from "dotenv";

config();

const prisma = new PrismaClient();

async function main() {
  try {
    console.log("🔍 Checking pricing tiers...\n");

    const allTiers = await prisma.pricingTier.findMany({
      orderBy: { order: "asc" },
    });

    console.log(`Total tiers in database: ${allTiers.length}\n`);

    if (allTiers.length === 0) {
      console.log("❌ No pricing tiers found! Run: npm run prisma:seed-pricing");
      return;
    }

    const activeTiers = allTiers.filter((t) => t.isActive);
    const inactiveTiers = allTiers.filter((t) => !t.isActive);

    console.log(`✅ Active tiers: ${activeTiers.length}`);
    console.log(`⚠️  Inactive tiers: ${inactiveTiers.length}\n`);

    if (activeTiers.length > 0) {
      console.log("Active Pricing Tiers:");
      activeTiers.forEach((tier, index) => {
        console.log(`  ${index + 1}. ${tier.title} (Tier ${tier.tierNumber}, Order: ${tier.order})`);
      });
    }

    if (inactiveTiers.length > 0) {
      console.log("\nInactive Pricing Tiers:");
      inactiveTiers.forEach((tier, index) => {
        console.log(`  ${index + 1}. ${tier.title} (Tier ${tier.tierNumber}, Order: ${tier.order})`);
      });
    }

    console.log("\n💡 The API endpoint filters by isActive=true for public requests.");
    console.log("   Only active tiers will appear on the home page.");
  } catch (error: any) {
    if (error.code === "P2021" || error.message?.includes("does not exist")) {
      console.error("❌ PricingTier table not found. Run: npx prisma db push");
    } else {
      console.error("❌ Error:", error.message);
    }
  } finally {
    await prisma.$disconnect();
  }
}

main();

