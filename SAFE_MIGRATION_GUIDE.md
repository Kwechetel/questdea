# Safe Migration Guide - Avoid Data Loss

## ⚠️ IMPORTANT: Do NOT reset the database!

If Prisma asks to reset the database, **DO NOT** proceed. Here are safe alternatives:

## Option 1: Use `prisma db push` (Safest for Development)

This applies schema changes without creating migration files:

```bash
npx prisma db push
```

This will:
- ✅ Apply the schema changes directly
- ✅ **NOT** delete any existing data
- ✅ Create the `additional_services` table
- ⚠️ Note: This doesn't create a migration file (fine for development)

## Option 2: Use `prisma migrate deploy` (For Production)

If you want to use migrations properly:

```bash
npx prisma migrate deploy
```

This applies pending migrations without resetting.

## Option 3: Clean Up Duplicate Migrations

If you have duplicate migration folders:

1. Delete the manually created migration folder:
   ```bash
   # Remove the one I created manually
   Remove-Item -Recurse -Force prisma\migrations\20251230000000_add_additional_services
   ```

2. Keep only the Prisma-generated one (20251230100442)

3. Then run:
   ```bash
   npx prisma migrate deploy
   ```

## Recommended: Use `db push` for Now

For development, the easiest and safest is:

```bash
npx prisma db push
```

Then seed:
```bash
npm run prisma:seed-additional-services
```

This will **NOT** delete any data!

