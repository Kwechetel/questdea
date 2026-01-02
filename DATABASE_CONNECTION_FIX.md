# Database Connection Fix Guide

## Issue
Your database connection is failing because you're using a **direct connection** instead of a **pooled connection**. Neon's direct connections don't work well in serverless environments (like Vercel).

## Solution: Update to Pooled Connection

### Step 1: Get Your Pooled Connection String

1. Go to your [Neon Dashboard](https://console.neon.tech)
2. Select your project
3. Go to **Connection Details** or **Settings**
4. Look for **Connection Pooling** or **PgBouncer** connection string
5. Copy the connection string that includes `pooler` or `pgbouncer` in the URL

### Step 2: Update Your .env File

Your current connection string looks like:
```
postgresql://user:password@ep-fragrant-sky-a4xh5xkg.us-east-1.aws.neon.tech:5432/dbname
```

It should be changed to (one of these formats):

**Option 1: Using pooler subdomain:**
```
postgresql://user:password@ep-fragrant-sky-a4xh5xkg-pooler.us-east-1.aws.neon.tech:5432/dbname?sslmode=require
```

**Option 2: Using pgbouncer parameter:**
```
postgresql://user:password@ep-fragrant-sky-a4xh5xkg.us-east-1.aws.neon.tech:5432/dbname?pgbouncer=true&sslmode=require
```

### Step 3: Check if Database is Paused

If you're on Neon's free tier:
1. Go to your Neon Dashboard
2. Check if your database shows as "Paused"
3. If paused, click **"Resume"** to wake it up
4. Wait a few seconds for it to become active

### Step 4: Restart Your Application

After updating the `.env` file:
1. Stop your development server (Ctrl+C)
2. Restart it: `npm run dev`
3. The connection should now work

## Quick Fix Script

You can also use this to check your connection string format:

```bash
node -e "const url = process.env.DATABASE_URL || ''; console.log('Has pooler:', url.includes('pooler')); console.log('Has pgbouncer:', url.includes('pgbouncer')); console.log('Format:', url.includes('pooler') || url.includes('pgbouncer') ? '✅ Pooled' : '❌ Direct');"
```

## For Vercel Deployment

If deploying to Vercel:
1. Go to your Vercel project settings
2. Navigate to **Environment Variables**
3. Update the `DATABASE_URL` variable with the pooled connection string
4. Redeploy your application

## Testing the Connection

After updating, test the connection:
```bash
npm run dev
```

Then try accessing `/admin/whatsapp-chat` - the database connection error should be resolved.

