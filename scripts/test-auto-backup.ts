/**
 * Test script for auto-backup endpoint
 * 
 * This script tests the /api/cron/backup endpoint to ensure
 * automatic backups are working correctly.
 * 
 * Usage:
 *   npx tsx scripts/test-auto-backup.ts
 * 
 * Make sure CRON_SECRET is set in your .env file
 */

import * as dotenv from "dotenv";
import * as path from "path";

// Load environment variables
dotenv.config({ path: path.join(process.cwd(), ".env") });

const CRON_SECRET = process.env.CRON_SECRET;
const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";

async function testAutoBackup() {
  console.log("🧪 Testing Auto-Backup Endpoint\n");
  console.log(`📍 Base URL: ${BASE_URL}`);
  console.log(`🔐 CRON_SECRET: ${CRON_SECRET ? "✅ Set" : "❌ Not set"}\n`);

  if (!CRON_SECRET) {
    console.error("❌ ERROR: CRON_SECRET is not set!");
    console.log("\n📝 To set CRON_SECRET:");
    console.log("1. Generate a secret:");
    console.log("   node -e \"console.log(require('crypto').randomBytes(32).toString('hex'))\"");
    console.log("2. Add to .env file:");
    console.log("   CRON_SECRET=your-generated-secret");
    process.exit(1);
  }

  const endpoint = `${BASE_URL}/api/cron/backup`;
  const testUrl = `${endpoint}?secret=${CRON_SECRET}`;

  console.log(`🔗 Testing endpoint: ${endpoint}`);
  console.log(`📋 Method: GET`);
  console.log(`🔑 Secret (first 8 chars): ${CRON_SECRET.substring(0, 8)}...\n`);
  
  console.log("⚠️  IMPORTANT: Make sure your dev server is running!");
  console.log("   If you just added CRON_SECRET, restart the server:\n");
  console.log("   1. Stop server (Ctrl+C)");
  console.log("   2. Run: npm run dev\n");

  try {
    console.log("⏳ Sending request...\n");
    const startTime = Date.now();

    const response = await fetch(testUrl, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    const endTime = Date.now();
    const duration = ((endTime - startTime) / 1000).toFixed(2);

    console.log(`⏱️  Response time: ${duration}s\n`);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error("❌ Request failed!");
      console.error(`   Status: ${response.status} ${response.statusText}`);
      console.error(`   Error:`, errorData);
      process.exit(1);
    }

    const data = await response.json();

    console.log("✅ Backup created successfully!\n");
    console.log("📊 Backup Details:");
    console.log(`   Filename: ${data.filename}`);
    console.log(`   Size: ${data.size}`);
    console.log(`   Timestamp: ${data.timestamp}`);
    console.log(`   Success: ${data.success}\n`);

    console.log("🎉 Auto-backup test passed!\n");
    console.log("💡 Next steps:");
    console.log("   1. Check /admin/backups to see the new backup");
    console.log("   2. Verify the backup file exists");
    console.log("   3. Test restore functionality if needed\n");

    process.exit(0);
  } catch (error: any) {
    console.error("❌ Test failed with error:");
    console.error(`   ${error.message}\n`);

    if (error.code === "ECONNREFUSED") {
      console.log("💡 Make sure your development server is running:");
      console.log("   npm run dev\n");
    }

    process.exit(1);
  }
}

// Run the test
testAutoBackup();

