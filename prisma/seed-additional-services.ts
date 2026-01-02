import { PrismaClient } from "@prisma/client";
import { config } from "dotenv";

// Load environment variables
config();

const prisma = new PrismaClient();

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

async function main() {
  console.log("🌱 Seeding additional services...");

  // Check if AdditionalService table exists
  try {
    await prisma.$queryRaw`SELECT 1 FROM additional_services LIMIT 1`.catch(() => {
      throw new Error("Table does not exist");
    });
  } catch (error: any) {
    if (error.message.includes("does not exist") || error.code === "P2021") {
      console.error("❌ AdditionalService table not found. Please run the migration first:");
      console.error("   npx prisma migrate dev --name add_additional_services");
      console.error("   or");
      console.error("   npx prisma migrate deploy");
      process.exit(1);
    }
  }

  for (const serviceData of additionalServicesData) {
    try {
      const existing = await prisma.additionalService.findFirst({
        where: { title: serviceData.title },
      });

      if (existing) {
        // Update existing service to ensure it has all the correct data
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
      if (error.code === "P2021" || error.message?.includes("does not exist")) {
        console.error("❌ AdditionalService table not found. Please run the migration first.");
        process.exit(1);
      }
      console.error(`❌ Error creating service "${serviceData.title}":`, error.message);
    }
  }

  console.log("✨ Seeding completed!");
}

main()
  .catch((e) => {
    console.error("❌ Error seeding additional services:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

