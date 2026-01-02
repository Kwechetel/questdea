import { PrismaClient } from "@prisma/client";
import * as dotenv from "dotenv";
import * as path from "path";

// Load environment variables
dotenv.config({ path: path.join(process.cwd(), ".env.local") });
dotenv.config({ path: path.join(process.cwd(), ".env") });

const dbUrl = process.env.DATABASE_URL;

if (!dbUrl) {
  console.error("❌ DATABASE_URL is not set in environment variables!");
  process.exit(1);
}

console.log("🔍 Checking database connection configuration...\n");

// Check if it's a Neon database
const isNeon = dbUrl.includes("neon.tech");
console.log(`Database Type: ${isNeon ? "Neon PostgreSQL" : "Other PostgreSQL"}`);

// Check if using connection pooler
const hasPooler = dbUrl.includes("pgbouncer=true") || dbUrl.includes("pooler");
console.log(`Using Connection Pooler: ${hasPooler ? "✅ Yes" : "❌ No"}`);

if (isNeon && !hasPooler) {
  console.log("\n⚠️  WARNING: You're using Neon database without a connection pooler!");
  console.log("   Neon requires connection pooling for serverless environments.");
  console.log("   Your DATABASE_URL should include '?pgbouncer=true' or use the pooled connection string.");
  console.log("\n   To fix:");
  console.log("   1. Go to your Neon dashboard");
  console.log("   2. Get the 'Pooled connection' string (not the direct connection)");
  console.log("   3. Update your .env.local file with the pooled connection string");
  console.log("\n   Example pooled connection string:");
  console.log("   postgresql://user:pass@ep-xxx-xxx.region.aws.neon.tech/dbname?sslmode=require&pgbouncer=true");
}

// Test connection
console.log("\n🔌 Testing database connection...");
const prisma = new PrismaClient();

prisma.$connect()
  .then(() => {
    console.log("✅ Database connection successful!");
    return prisma.$disconnect();
  })
  .then(() => {
    console.log("✅ Connection closed successfully.");
    process.exit(0);
  })
  .catch((error: any) => {
    console.error("\n❌ Database connection failed!");
    console.error(`   Error: ${error.message}`);
    
    if (error.code === "P1001") {
      console.error("\n   This is a connection error. Possible causes:");
      console.error("   1. Database server is down or unreachable");
      console.error("   2. Network/firewall blocking the connection");
      console.error("   3. Using direct connection instead of pooled connection (for Neon)");
      console.error("   4. DATABASE_URL is incorrect or expired");
    }
    
    prisma.$disconnect().finally(() => process.exit(1));
  });

