# Migration Instructions for Additional Services

## Step 1: Update DATABASE_URL

Update your `.env` file with a pooled connection string:

**Option 1 (Recommended):**
```
DATABASE_URL="postgresql://neondb_owner:npg_RU1NADO9GYlu@ep-fragrant-sky-a4xh5xkg-pooler.us-east-1.aws.neon.tech:5432/neondb?sslmode=require"
```

**Option 2:**
```
DATABASE_URL="postgresql://neondb_owner:npg_RU1NADO9GYlu@ep-fragrant-sky-a4xh5xkg.us-east-1.aws.neon.tech/neondb?sslmode=require&pgbouncer=true"
```

## Step 2: Run Migration

After updating DATABASE_URL, run:

```bash
npx prisma migrate dev --name add_additional_services
```

If the migration file already exists, you can also use:

```bash
npx prisma migrate deploy
```

## Step 3: Seed the Database

After migration succeeds, seed the additional services:

```bash
npm run prisma:seed-additional-services
```

## Troubleshooting

If you still get connection errors:
1. Check if your Neon database is paused (free tier auto-pauses)
2. Go to https://console.neon.tech and resume the database
3. Wait a few seconds for it to become active
4. Try the migration again

## Verify

After seeding, you can verify the services were created:

```bash
npx prisma studio
```

Then navigate to the `AdditionalService` table to see the 6 services.

