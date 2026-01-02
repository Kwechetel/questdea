/**
 * Quick verification script to check if CRON_SECRET is working
 * 
 * Usage: npx tsx scripts/verify-cron-secret.ts
 */

import * as dotenv from "dotenv";
import * as path from "path";

dotenv.config({ path: path.join(process.cwd(), ".env") });

const CRON_SECRET = process.env.CRON_SECRET;
const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";

console.log("🔍 Verifying CRON_SECRET Setup\n");

// Check .env file
console.log("1. Checking .env file:");
if (CRON_SECRET) {
  console.log(`   ✅ CRON_SECRET found: ${CRON_SECRET.substring(0, 8)}...`);
} else {
  console.log("   ❌ CRON_SECRET not found in .env");
  process.exit(1);
}

// Test endpoint
console.log("\n2. Testing endpoint:");
const testUrl = `${BASE_URL}/api/cron/backup?secret=${CRON_SECRET}`;
console.log(`   URL: ${BASE_URL}/api/cron/backup?secret=...`);

fetch(testUrl, { method: "GET" })
  .then(async (res) => {
    const data = await res.json().catch(() => ({}));
    
    if (res.status === 200) {
      console.log(`   ✅ SUCCESS! Backup created: ${data.filename || "unknown"}`);
      console.log(`   Size: ${data.size || "unknown"}`);
    } else if (res.status === 401) {
      console.log("   ❌ 401 Unauthorized");
      console.log("   ⚠️  This usually means:");
      console.log("      - Dev server needs restart to load CRON_SECRET");
      console.log("      - Or secret mismatch");
      console.log("\n   💡 Solution: Restart dev server (Ctrl+C, then npm run dev)");
    } else if (res.status === 500) {
      console.log(`   ❌ 500 Server Error: ${data.error || data.message || "unknown"}`);
    } else {
      console.log(`   ❌ Unexpected status: ${res.status}`);
      console.log(`   Response:`, data);
    }
  })
  .catch((err) => {
    if (err.code === "ECONNREFUSED") {
      console.log("   ❌ Connection refused - dev server not running");
      console.log("   💡 Start dev server: npm run dev");
    } else {
      console.log(`   ❌ Error: ${err.message}`);
    }
  });

