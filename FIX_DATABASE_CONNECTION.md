# Fix Database Connection Errors

## Current Issues

You're seeing these errors:
- `503 Service Unavailable` - Database connection failed
- `500 Internal Server Error` - Database queries failing
- API endpoints failing: `/api/pricing-tiers`, `/api/additional-services`, `/api/case-studies`

## Root Cause

Your `DATABASE_URL` is using a **direct connection** instead of a **pooled connection**. Neon's direct connections don't work well in serverless/Next.js environments.

## Solution

### Step 1: Update DATABASE_URL in `.env`

**Current (Direct - Not Working):**
```
DATABASE_URL="postgresql://neondb_owner:npg_RU1NADO9GYlu@ep-fragrant-sky-a4xh5xkg.us-east-1.aws.neon.tech:5432/neondb?sslmode=require"
```

**Updated (Pooled - Working):**
```
DATABASE_URL="postgresql://neondb_owner:npg_RU1NADO9GYlu@ep-fragrant-sky-a4xh5xkg-pooler.us-east-1.aws.neon.tech:5432/neondb?sslmode=require"
```

**Or use PgBouncer parameter:**
```
DATABASE_URL="postgresql://neondb_owner:npg_RU1NADO9GYlu@ep-fragrant-sky-a4xh5xkg.us-east-1.aws.neon.tech/neondb?pgbouncer=true&sslmode=require"
```

### Step 2: Restart Dev Server

After updating `.env`:
1. Stop your dev server (Ctrl+C)
2. Restart: `npm run dev`

### Step 3: Verify Connection

Run this to check your connection string:
```bash
npm run check:db-url
```

## Why This Happens

- **Direct connections** (`ep-xxx-xxx.us-east-1.aws.neon.tech`) don't work well with Next.js API routes
- **Pooled connections** (`ep-xxx-xxx-pooler.us-east-1.aws.neon.tech` or `?pgbouncer=true`) are designed for serverless environments
- Next.js API routes are serverless functions that need connection pooling

## Additional Notes

- If your Neon database is paused (free tier), resume it in the Neon dashboard first
- The connection string format must include `-pooler` in the hostname OR `pgbouncer=true` parameter
- After fixing, all API endpoints should work correctly

