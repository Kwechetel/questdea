import { PrismaClient } from "@prisma/client";
import { config } from "dotenv";

// Load environment variables
config();

const prisma = new PrismaClient();

const initialPricingTiers = [
  {
    tierNumber: 1,
    title: "System Blueprint",
    price: "From $300 – $800",
    description: "For founders who need clarity before building",
    features: [
      "Business & product requirements review",
      "High-level system architecture",
      "Tech stack recommendation",
      "Database & data-flow design",
      "Security & scalability considerations",
      "MVP feature breakdown",
      "Architecture diagram (PDF)",
    ],
    color: "#22c55e",
    colorDark: "#16a34a",
    deliverables: "System blueprint document, diagrams, roadmap",
    bestFor: "early-stage founders, planning phase",
    outcome: "You know exactly what to build and how",
    isActive: true,
    order: 1,
  },
  {
    tierNumber: 2,
    title: "MVP Build",
    price: "From $1,500 – $4,000",
    description: "From idea to working product",
    features: [
      "System architecture (Tier 1 concepts applied)",
      "UX/UI implementation",
      "Full-stack development (web or mobile)",
      "Backend APIs & database",
      "Authentication & basic security",
      "Payment / third-party integration (basic)",
      "Deployment to production server",
    ],
    color: "#2563eb",
    colorDark: "#1d4ed8",
    deliverables: "Live MVP, admin access, backend, code repo",
    bestFor: "startups, platforms, fintech MVPs",
    outcome: "A real, usable product in production",
    isActive: true,
    order: 2,
  },
  {
    tierNumber: 3,
    title: "Production System",
    price: "From $4,000 – $10,000+",
    description: "Built for scale, security & reliability",
    features: [
      "Advanced system architecture",
      "Optimized database design",
      "Full UX/UI refinement",
      "Performance & security hardening",
      "CI/CD setup",
      "Backups, monitoring & logging",
      "Production-grade deployment",
      "Documentation & handover",
    ],
    color: "#a21caf",
    colorDark: "#86198f",
    deliverables: "Scalable system, infra docs, pipelines",
    bestFor: "fintech, marketplaces, serious startups",
    outcome: "A system designed to last",
    isActive: true,
    order: 3,
  },
  {
    tierNumber: 4,
    title: "Architecture & Technical Consulting",
    price: "$50 – $100 / hour<br />or<br />Monthly retainer from $500",
    description: "Strategic guidance without full build",
    features: [
      "Architecture reviews",
      "System audits",
      "Security & performance advice",
      "Technical decision support",
      "Scaling & refactor planning",
    ],
    color: "#f59e42",
    colorDark: "#d97706",
    bestFor: "teams with developers, founders needing guidance",
    outcome: "Better decisions, fewer mistakes",
    isActive: true,
    order: 4,
  },
  {
    tierNumber: 5,
    title: "Technical Co-Founder / Long-Term Partner",
    price: "Custom (cash + equity)",
    description: "For selected startups only",
    features: [
      "Long-term system ownership",
      "Architecture leadership",
      "Full-stack development oversight",
      "Infrastructure & deployment strategy",
      "Product & growth alignment",
    ],
    color: "#ef4444",
    colorDark: "#dc2626",
    bestFor: "high-potential startups",
    outcome: "A real technical partner, not a contractor",
    isActive: true,
    order: 5,
  },
];

async function main() {
  console.log("🌱 Seeding pricing tiers...");

  // Check if PricingTier table exists by trying to query it
  try {
    await prisma.$queryRaw`SELECT 1 FROM pricing_tiers LIMIT 1`;
  } catch (error: any) {
    if (error.code === "P2021" || error.message?.includes("does not exist") || error.message?.includes("relation") || error.message?.includes("Unknown table")) {
      console.error("❌ PricingTier table not found. Please run the migration first:");
      console.error("   npx prisma migrate dev --name add_pricing_tiers");
      console.error("   or");
      console.error("   npx prisma migrate deploy");
      process.exit(1);
    }
    // If it's a connection error, let it fail naturally below
  }

  for (const tier of initialPricingTiers) {
    try {
      const existing = await prisma.pricingTier.findUnique({
        where: { tierNumber: tier.tierNumber },
      });

      if (existing) {
        // Update existing tier to ensure it has all the correct data
        await prisma.pricingTier.update({
          where: { tierNumber: tier.tierNumber },
          data: tier,
        });
        console.log(`✅ Updated pricing tier: ${tier.title} (Tier ${tier.tierNumber})`);
      } else {
        await prisma.pricingTier.create({
          data: tier,
        });
        console.log(`✅ Created pricing tier: ${tier.title} (Tier ${tier.tierNumber})`);
      }
    } catch (error: any) {
      if (error.code === "P2021" || error.message?.includes("does not exist")) {
        console.error("❌ PricingTier table not found. Please run the migration first.");
        console.error("   Try: npx prisma db push");
        process.exit(1);
      }
      console.error(`❌ Error processing tier ${tier.tierNumber}:`, error.message);
    }
  }

  console.log("✨ Seeding completed!");
}

main()
  .catch((e) => {
    console.error("❌ Error seeding pricing tiers:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

