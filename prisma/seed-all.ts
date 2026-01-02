/**
 * Combined seed script to restore pricing tiers and add additional services
 * Run: npm run prisma:seed-all
 * or: tsx prisma/seed-all.ts
 */

import { PrismaClient } from "@prisma/client";
import { config } from "dotenv";

// Load environment variables
config();

const prisma = new PrismaClient();

async function seedPricingTiers() {
  console.log("\n🌱 Seeding pricing tiers...");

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

  // Check if PricingTier table exists
  try {
    await prisma.$queryRaw`SELECT 1 FROM pricing_tiers LIMIT 1`.catch(() => {
      throw new Error("Table does not exist");
    });
  } catch (error: any) {
    if (error.message.includes("does not exist") || error.code === "P2021") {
      console.error("❌ PricingTier table not found. Please run:");
      console.error("   npx prisma db push");
      return false;
    }
  }

  for (const tier of initialPricingTiers) {
    try {
      const existing = await prisma.pricingTier.findUnique({
        where: { tierNumber: tier.tierNumber },
      });

      if (existing) {
        await prisma.pricingTier.update({
          where: { tierNumber: tier.tierNumber },
          data: tier,
        });
        console.log(`✅ Restored pricing tier: ${tier.title} (Tier ${tier.tierNumber})`);
      } else {
        await prisma.pricingTier.create({
          data: tier,
        });
        console.log(`✅ Created pricing tier: ${tier.title} (Tier ${tier.tierNumber})`);
      }
    } catch (error: any) {
      console.error(`❌ Error processing tier ${tier.tierNumber}:`, error.message);
    }
  }

  console.log("✨ Pricing tiers seeding completed!");
  return true;
}

async function seedAdditionalServices() {
  console.log("\n🌱 Seeding additional services...");

  const additionalServicesData = [
    {
      title: "UX/UI Design & Prototyping",
      price: "From $500 – $2,000",
      description: "Create intuitive and visually stunning interfaces before development.",
      features: [
        "User research & persona creation",
        "Wireframes & interactive prototypes",
        "High-fidelity UI designs",
        "Usability testing & feedback iteration",
      ],
      deliverables: "Clickable prototype, design system, style guide",
      bestFor: "founders who want to validate UX/UI before building",
      outcome: "Designs that users love and developers can implement easily",
      icon: "🎨",
      color: "#8B5CF6",
      colorDark: "#7C3AED",
      isActive: true,
      order: 1,
    },
    {
      title: "Product Strategy & Market Validation",
      price: "From $300 – $1,500",
      description: "Ensure your idea solves real problems and has market potential.",
      features: [
        "Market research & competitor analysis",
        "Product positioning & value proposition",
        "MVP feature prioritization",
        "Go-to-market strategy",
      ],
      deliverables: "Market report, product roadmap",
      bestFor: "early-stage startups",
      outcome: "Confidence that your product will succeed in the market",
      icon: "📊",
      color: "#10B981",
      colorDark: "#059669",
      isActive: true,
      order: 2,
    },
    {
      title: "API & Third-Party Integrations",
      price: "From $400 – $1,200",
      description: "Connect your product to essential tools and services.",
      features: [
        "Payment gateways (Stripe, PayPal, etc.)",
        "Social logins & authentication",
        "Analytics & monitoring integration",
        "CRM / ERP / SaaS integrations",
      ],
      deliverables: "Fully integrated APIs, tested workflow",
      bestFor: "startups needing automation & smooth operations",
      outcome: "A connected product that \"just works\"",
      icon: "🔌",
      color: "#3B82F6",
      colorDark: "#2563EB",
      isActive: true,
      order: 3,
    },
    {
      title: "Performance & Security Audit",
      price: "From $200 – $800",
      description: "Ensure your system is fast, secure, and reliable.",
      features: [
        "Code review & vulnerability assessment",
        "Database performance optimization",
        "Load testing & scaling recommendations",
        "Security best practices & patching",
      ],
      deliverables: "Audit report with actionable recommendations",
      bestFor: "existing products & growing startups",
      outcome: "Confidence in system performance and safety",
      icon: "🔒",
      color: "#EF4444",
      colorDark: "#DC2626",
      isActive: true,
      order: 4,
    },
    {
      title: "Maintenance & Support Packages",
      price: "From $100 – $500 / month",
      description: "Keep your system running smoothly without hiring full-time engineers.",
      features: [
        "Bug fixes & minor enhancements",
        "Regular updates & monitoring",
        "Backup & recovery services",
        "Technical support & troubleshooting",
      ],
      deliverables: "Monthly status reports, updated system",
      bestFor: "startups and SMBs without in-house dev teams",
      outcome: "Peace of mind & uninterrupted service",
      icon: "🛠️",
      color: "#F59E0B",
      colorDark: "#D97706",
      isActive: true,
      order: 5,
    },
    {
      title: "Workshops & Training",
      price: "From $200 – $1,000 / session",
      description: "Empower teams to build and manage tech effectively.",
      features: [
        "Developer training on best practices",
        "Product management workshops",
        "System architecture & DevOps training",
        "Security & compliance education",
      ],
      deliverables: "Training materials, session recordings",
      bestFor: "founders, startup teams, or tech staff",
      outcome: "A more skilled and self-sufficient team",
      icon: "📚",
      color: "#EC4899",
      colorDark: "#DB2777",
      isActive: true,
      order: 6,
    },
  ];

  // Check if AdditionalService table exists
  try {
    await prisma.$queryRaw`SELECT 1 FROM additional_services LIMIT 1`.catch(() => {
      throw new Error("Table does not exist");
    });
  } catch (error: any) {
    if (error.message.includes("does not exist") || error.code === "P2021") {
      console.error("❌ AdditionalService table not found. Please run:");
      console.error("   npx prisma db push");
      return false;
    }
  }

  for (const serviceData of additionalServicesData) {
    try {
      const existing = await prisma.additionalService.findFirst({
        where: { title: serviceData.title },
      });

      if (existing) {
        await prisma.additionalService.update({
          where: { id: existing.id },
          data: serviceData,
        });
        console.log(`✅ Updated service: ${serviceData.title}`);
      } else {
        await prisma.additionalService.create({
          data: serviceData,
        });
        console.log(`✅ Created service: ${serviceData.title}`);
      }
    } catch (error: any) {
      console.error(`❌ Error creating service "${serviceData.title}":`, error.message);
    }
  }

  console.log("✨ Additional services seeding completed!");
  return true;
}

async function main() {
  console.log("🚀 Starting combined seed process...\n");

  try {
    const pricingTiersSuccess = await seedPricingTiers();
    const additionalServicesSuccess = await seedAdditionalServices();

    if (pricingTiersSuccess && additionalServicesSuccess) {
      console.log("\n✅ All seeding completed successfully!");
      console.log("\n📊 Summary:");
      console.log("   • 5 Pricing Tiers restored/created");
      console.log("   • 6 Additional Services created");
    } else {
      console.log("\n⚠️  Some seeding operations failed. Check the errors above.");
    }
  } catch (error: any) {
    console.error("\n❌ Error during seeding:", error);
    process.exit(1);
  }
}

main()
  .catch((e) => {
    console.error("❌ Fatal error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

