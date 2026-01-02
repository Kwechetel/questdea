/**
 * Quick script to check if additional services exist and are active
 * Run: tsx scripts/check-additional-services.ts
 */

import { PrismaClient } from "@prisma/client";
import { config } from "dotenv";

config();

const prisma = new PrismaClient();

async function main() {
  try {
    console.log("🔍 Checking additional services...\n");

    const allServices = await prisma.additionalService.findMany({
      orderBy: { order: "asc" },
    });

    console.log(`Total services in database: ${allServices.length}\n`);

    if (allServices.length === 0) {
      console.log("❌ No services found! Run: npm run prisma:seed-all");
      return;
    }

    const activeServices = allServices.filter((s) => s.isActive);
    const inactiveServices = allServices.filter((s) => !s.isActive);

    console.log(`✅ Active services: ${activeServices.length}`);
    console.log(`⚠️  Inactive services: ${inactiveServices.length}\n`);

    if (activeServices.length > 0) {
      console.log("Active Services:");
      activeServices.forEach((service, index) => {
        console.log(`  ${index + 1}. ${service.title} (Order: ${service.order})`);
      });
    }

    if (inactiveServices.length > 0) {
      console.log("\nInactive Services:");
      inactiveServices.forEach((service, index) => {
        console.log(`  ${index + 1}. ${service.title} (Order: ${service.order})`);
      });
    }

    console.log("\n💡 The API endpoint filters by isActive=true for public requests.");
    console.log("   Only active services will appear on the home page.");
  } catch (error: any) {
    if (error.code === "P2021" || error.message?.includes("does not exist")) {
      console.error("❌ AdditionalService table not found. Run: npx prisma db push");
    } else {
      console.error("❌ Error:", error.message);
    }
  } finally {
    await prisma.$disconnect();
  }
}

main();

