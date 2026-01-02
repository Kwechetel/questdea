# Database Backup Guide

## Overview

This guide explains how to set up automatic database backups for your LASTTE application.

## Backup Options

### 1. **Neon PostgreSQL Built-in Backups** (Easiest - Recommended)

If you're using Neon PostgreSQL, they provide automatic backups:

- ✅ **Free Tier**: 7-day point-in-time recovery
- ✅ **Paid Plans**: Up to 30-day retention
- ✅ **No setup required** - Already enabled
- ✅ **Point-in-time recovery** - Restore to any moment

**How to check:**
1. Go to your Neon dashboard
2. Navigate to your project
3. Check "Backups" section in settings

**How to restore:**
1. Go to Neon dashboard → Backups
2. Select a backup point
3. Create a new branch or restore

### 2. **Custom Backup Script** (More Control)

Use the provided `scripts/backup-database.ts` script for custom backups.

#### Prerequisites

Install PostgreSQL client tools:

**Windows:**
```powershell
# Using Chocolatey
choco install postgresql

# Or download from: https://www.postgresql.org/download/windows/
```

**macOS:**
```bash
brew install postgresql
```

**Linux:**
```bash
sudo apt-get install postgresql-client  # Ubuntu/Debian
sudo yum install postgresql            # CentOS/RHEL
```

#### Manual Backup

```bash
# Run backup script
npx tsx scripts/backup-database.ts
```

Backups are saved to `backups/` directory with timestamp.

#### Automated Backups

**Option A: Windows Task Scheduler**

1. Open Task Scheduler
2. Create Basic Task
3. Set trigger (daily at 2 AM)
4. Action: Start a program
5. Program: `node`
6. Arguments: `npx tsx scripts/backup-database.ts`
7. Start in: `C:\Users\LENOVO\Desktop\QuestDea\App`

**Option B: Cron Job (Linux/macOS)**

```bash
# Edit crontab
crontab -e

# Add this line (runs daily at 2 AM)
0 2 * * * cd /path/to/App && npx tsx scripts/backup-database.ts >> /var/log/db-backup.log 2>&1
```

**Option C: GitHub Actions (Free)**

Create `.github/workflows/backup.yml`:

```yaml
name: Database Backup

on:
  schedule:
    - cron: '0 2 * * *'  # Daily at 2 AM UTC
  workflow_dispatch:  # Manual trigger

jobs:
  backup:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm install
      - run: npx tsx scripts/backup-database.ts
        env:
          DATABASE_URL: ${{ secrets.DATABASE_URL }}
      - uses: actions/upload-artifact@v3
        with:
          name: database-backup
          path: backups/*.sql
```

### 3. **Vercel Cron Jobs** (If Deployed on Vercel)

Create `vercel.json`:

```json
{
  "crons": [
    {
      "path": "/api/cron/backup",
      "schedule": "0 2 * * *"
    }
  ]
}
```

Create `pages/api/cron/backup.ts`:

```typescript
import type { NextApiRequest, NextApiResponse } from "next";
import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  // Verify cron secret
  if (req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  // Run backup script
  try {
    await execAsync("npx tsx scripts/backup-database.ts");
    res.status(200).json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "Backup failed" });
  }
}
```

## Environment Variables

Add to `.env`:

```env
# Backup settings (optional)
COMPRESS_BACKUP=true              # Compress backups with gzip
BACKUP_RETENTION_DAYS=7          # Keep backups for 7 days
UPLOAD_BACKUP=false              # Upload to cloud (implement if needed)
CRON_SECRET=your-secret-here     # For Vercel cron jobs
```

## Restoring from Backup

### Using Neon Dashboard

1. Go to Neon dashboard
2. Select your project
3. Click "Backups" → "Point-in-time recovery"
4. Select restore point
5. Create new branch or restore

### Using pg_restore

```bash
# Restore from SQL file
psql $DATABASE_URL < backups/backup-2024-01-01T00-00-00.sql

# Or using pg_restore for custom format
pg_restore -d $DATABASE_URL backups/backup-2024-01-01T00-00-00.dump
```

## Best Practices

1. **Test Restores Regularly** - Verify backups work by testing restores
2. **Multiple Locations** - Store backups in multiple places (local + cloud)
3. **Automation** - Set up automatic backups, don't rely on manual
4. **Monitoring** - Set up alerts if backups fail
5. **Retention Policy** - Keep backups for appropriate time (7-30 days)
6. **Encryption** - Encrypt backups if they contain sensitive data

## Recommended Setup

For your setup, I recommend:

1. **Primary**: Use Neon's built-in backups (already enabled)
2. **Secondary**: Set up custom script for additional control
3. **Schedule**: Daily backups at off-peak hours (2-3 AM)
4. **Retention**: Keep 7-14 days of backups
5. **Testing**: Test restore process monthly

## Monitoring

Add backup monitoring:

```typescript
// In your backup script, add notification
if (process.env.BACKUP_WEBHOOK_URL) {
  await fetch(process.env.BACKUP_WEBHOOK_URL, {
    method: "POST",
    body: JSON.stringify({
      status: "success",
      timestamp: new Date().toISOString(),
      file: backupPath,
    }),
  });
}
```

## Cost Considerations

- **Neon Free Tier**: 7-day backups included
- **Neon Paid**: Up to 30-day backups
- **Custom Scripts**: Free (just storage costs)
- **Cloud Storage**: ~$0.023/GB/month (AWS S3)

## Summary

✅ **Easiest**: Use Neon's built-in backups  
✅ **Most Control**: Custom backup script  
✅ **Best Practice**: Combine both for redundancy

