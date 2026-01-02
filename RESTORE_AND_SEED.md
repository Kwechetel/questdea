# Restore Pricing Tiers & Add Additional Services

## Quick Steps

### 1. First, ensure your database schema is up to date:

```bash
npx prisma db push
```

This will create both the `pricing_tiers` and `additional_services` tables without losing any data.

### 2. Run the combined seed script:

```bash
npm run prisma:seed-all
```

This will:
- ✅ Restore all 5 pricing tiers (create or update them)
- ✅ Add all 6 additional services

## What Gets Restored/Created

### 5 Pricing Tiers:
1. **System Blueprint** - From $300 – $800
2. **MVP Build** - From $1,500 – $4,000
3. **Production System** - From $4,000 – $10,000+
4. **Architecture & Technical Consulting** - $50 – $100 / hour
5. **Technical Co-Founder / Long-Term Partner** - Custom (cash + equity)

### 6 Additional Services:
1. **UX/UI Design & Prototyping** - From $500 – $2,000
2. **Product Strategy & Market Validation** - From $300 – $1,500
3. **API & Third-Party Integrations** - From $400 – $1,200
4. **Performance & Security Audit** - From $200 – $800
5. **Maintenance & Support Packages** - From $100 – $500 / month
6. **Workshops & Training** - From $200 – $1,000 / session

## Alternative: Run Separately

If you prefer to run them separately:

```bash
# Restore pricing tiers
npm run prisma:seed-pricing

# Add additional services
npm run prisma:seed-additional-services
```

## Verify

After seeding, verify everything was created:

```bash
npx prisma studio
```

Then check:
- `PricingTier` table - should have 5 tiers
- `AdditionalService` table - should have 6 services

## Notes

- The seed scripts are **idempotent** - you can run them multiple times safely
- Existing records will be **updated** (not duplicated)
- All tiers and services will be set to `isActive: true` by default

