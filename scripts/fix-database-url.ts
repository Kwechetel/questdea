/**
 * Helper script to check and suggest fixes for DATABASE_URL
 * Run: npx tsx scripts/fix-database-url.ts
 */

import * as dotenv from "dotenv";
import * as path from "path";

dotenv.config({ path: path.join(process.cwd(), ".env") });

const dbUrl = process.env.DATABASE_URL;

if (!dbUrl) {
  console.error("❌ DATABASE_URL is not set in environment variables!");
  process.exit(1);
}

console.log("🔍 Analyzing DATABASE_URL...\n");

// Check if it's a Neon database
const isNeon = dbUrl.includes("neon.tech");

if (!isNeon) {
  console.log("ℹ️  This doesn't appear to be a Neon database.");
  console.log("   Connection string format looks OK.");
  process.exit(0);
}

console.log("✅ Detected Neon database\n");

// Check connection type
const hasPooler = dbUrl.includes("pooler");
const hasPgbouncer = dbUrl.includes("pgbouncer");
const isDirect = dbUrl.includes("ep-") && !hasPooler && !hasPgbouncer;

if (isDirect) {
  console.log("❌ ISSUE FOUND: Using direct connection\n");
  console.log("   Direct connections don't work well in serverless environments.");
  console.log("   You need to use a pooled connection.\n");
  
    // Extract connection details
    const urlWithoutParams = dbUrl.split("?")[0];
    const existingParams = dbUrl.includes("?") ? dbUrl.split("?")[1] : "";
    const urlMatch = urlWithoutParams.match(/postgresql:\/\/([^:]+):([^@]+)@([^\/]+)\/(.+)/);
    
    if (urlMatch) {
      const [, user, password, host, database] = urlMatch;
      const hostParts = host.split(":");
      const hostname = hostParts[0];
      const port = hostParts[1] || "5432";
    
    // Extract endpoint ID
    const endpointMatch = hostname.match(/ep-([^-]+)-([^.]+)/);
    
    if (endpointMatch) {
      const [, endpointId, region] = endpointMatch;
      
      console.log("📝 SUGGESTED FIX:\n");
      console.log("   Update your DATABASE_URL in .env to:\n");
      
      // Option 1: Using pooler subdomain
      const hostnameParts = hostname.split(".");
      const endpointPart = hostnameParts[0]; // ep-xxx-xxx
      const domainParts = hostnameParts.slice(1); // us-east-1.aws.neon.tech
      const pooledHostname = `${endpointPart}-pooler.${domainParts.join(".")}`;
      const hasSslMode = existingParams.includes("sslmode");
      const finalParams1 = hasSslMode 
        ? existingParams 
        : (existingParams ? `${existingParams}&sslmode=require` : "sslmode=require");
      const pooledUrl1 = `postgresql://${user}:${password}@${pooledHostname}:${port}/${database}${finalParams1 ? `?${finalParams1}` : ""}`;
      console.log("   Option 1 (Pooler subdomain):");
      console.log(`   ${pooledUrl1}\n`);
      
      // Option 2: Using pgbouncer parameter
      const baseUrl = urlWithoutParams;
      const hasPgbouncer = existingParams.includes("pgbouncer");
      const finalParams2 = hasPgbouncer
        ? existingParams
        : (existingParams 
          ? `${existingParams}&pgbouncer=true`
          : "pgbouncer=true&sslmode=require");
      const pooledUrl2 = `${baseUrl}?${finalParams2}`;
      console.log("   Option 2 (PgBouncer parameter):");
      console.log(`   ${pooledUrl2}\n`);
      
      console.log("📋 STEPS TO FIX:\n");
      console.log("   1. Copy one of the connection strings above");
      console.log("   2. Update DATABASE_URL in your .env file");
      console.log("   3. Restart your development server");
      console.log("   4. Test the connection\n");
      
      console.log("💡 TIP: Get the official pooled connection string from:");
      console.log("   https://console.neon.tech → Your Project → Connection Details\n");
    }
  }
} else if (hasPooler || hasPgbouncer) {
  console.log("✅ Using pooled connection - Format looks correct!\n");
  console.log("   If you're still experiencing connection issues:");
  console.log("   1. Check if your database is paused in Neon dashboard");
  console.log("   2. Resume it if needed");
  console.log("   3. Wait a few seconds for it to become active\n");
} else {
  console.log("⚠️  Unable to determine connection type.");
  console.log("   Please verify your connection string format.\n");
}

