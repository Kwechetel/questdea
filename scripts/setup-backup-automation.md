# Setting Up Automated Database Backups

## Quick Setup Guide

### Step 1: Configure Backup Settings

1. Copy the example config:
   ```bash
   cp scripts/backup-config.example.env .env.backup
   ```

2. Edit `.env.backup` and configure your settings:
   ```env
   COMPRESS_BACKUP=true
   BACKUP_RETENTION_DAYS=7
   UPLOAD_BACKUP=true
   CLOUD_STORAGE_PROVIDER=s3
   S3_BUCKET_NAME=your-backup-bucket
   S3_ACCESS_KEY=your-key
   S3_SECRET_KEY=your-secret
   ```

3. Load these variables before running backup:
   ```bash
   # Windows PowerShell
   Get-Content .env.backup | ForEach-Object {
     if ($_ -match '^([^#][^=]+)=(.*)$') {
       [Environment]::SetEnvironmentVariable($matches[1], $matches[2], 'Process')
     }
   }
   ```

### Step 2: Test Manual Backup

```bash
# Load config and run backup
npx tsx scripts/backup-database.ts
```

### Step 3: Set Up Automation

## Windows Task Scheduler

### Method 1: GUI Setup

1. Open **Task Scheduler** (search in Start menu)
2. Click **Create Basic Task**
3. Name: "Database Backup"
4. Trigger: **Daily** at 2:00 AM
5. Action: **Start a program**
6. Program: `C:\Program Files\nodejs\node.exe`
7. Arguments: `npx tsx scripts/backup-database.ts`
8. Start in: `C:\Users\LENOVO\Desktop\QuestDea\App`
9. ✅ Check "Run whether user is logged on or not"
10. ✅ Check "Run with highest privileges"

### Method 2: PowerShell Script

Create `scripts/setup-windows-backup.ps1`:

```powershell
$action = New-ScheduledTaskAction -Execute "node" `
  -Argument "npx tsx scripts/backup-database.ts" `
  -WorkingDirectory "C:\Users\LENOVO\Desktop\QuestDea\App"

$trigger = New-ScheduledTaskTrigger -Daily -At 2am

$principal = New-ScheduledTaskPrincipal -UserId "$env:USERNAME" `
  -LogonType S4U -RunLevel Highest

Register-ScheduledTask -TaskName "Database Backup" `
  -Action $action -Trigger $trigger -Principal $principal `
  -Description "Automated database backup for LASTTE"
```

Run:
```powershell
.\scripts\setup-windows-backup.ps1
```

## Linux/macOS Cron Job

1. Open crontab:
   ```bash
   crontab -e
   ```

2. Add this line (runs daily at 2 AM):
   ```bash
   0 2 * * * cd /path/to/App && /usr/bin/npx tsx scripts/backup-database.ts >> /var/log/db-backup.log 2>&1
   ```

3. For environment variables, create a wrapper script:

   Create `scripts/run-backup.sh`:
   ```bash
   #!/bin/bash
   cd /path/to/App
   source .env.backup
   /usr/bin/npx tsx scripts/backup-database.ts
   ```

   Make it executable:
   ```bash
   chmod +x scripts/run-backup.sh
   ```

   Update crontab:
   ```bash
   0 2 * * * /path/to/App/scripts/run-backup.sh >> /var/log/db-backup.log 2>&1
   ```

## Cloud Storage Setup

### AWS S3 Setup

1. **Create S3 Bucket:**
   - Go to AWS Console → S3
   - Create bucket: `lastte-db-backups`
   - Enable versioning
   - Set lifecycle policy (delete after 30 days)

2. **Create IAM User:**
   - Go to IAM → Users → Create User
   - Attach policy: `AmazonS3FullAccess` (or custom policy)
   - Create access key
   - Save Access Key ID and Secret Access Key

3. **Install AWS CLI:**
   ```bash
   # Windows (Chocolatey)
   choco install awscli

   # macOS
   brew install awscli

   # Linux
   sudo apt-get install awscli
   ```

4. **Configure:**
   ```bash
   aws configure
   # Enter your Access Key ID
   # Enter your Secret Access Key
   # Enter region: us-east-1
   ```

5. **Add to .env.backup:**
   ```env
   UPLOAD_BACKUP=true
   CLOUD_STORAGE_PROVIDER=s3
   S3_BUCKET_NAME=lastte-db-backups
   S3_REGION=us-east-1
   S3_ACCESS_KEY=your-access-key
   S3_SECRET_KEY=your-secret-key
   ```

### Google Cloud Storage Setup

1. **Create Bucket:**
   ```bash
   gsutil mb gs://lastte-db-backups
   ```

2. **Create Service Account:**
   - Go to GCP Console → IAM & Admin → Service Accounts
   - Create service account
   - Grant "Storage Object Admin" role
   - Create JSON key and download

3. **Install gsutil:**
   ```bash
   # Install Google Cloud SDK
   # https://cloud.google.com/sdk/docs/install
   ```

4. **Add to .env.backup:**
   ```env
   UPLOAD_BACKUP=true
   CLOUD_STORAGE_PROVIDER=gcs
   GCS_BUCKET_NAME=lastte-db-backups
   GCS_KEY_FILE=/path/to/service-account-key.json
   ```

### Dropbox Setup

1. **Create Dropbox App:**
   - Go to https://www.dropbox.com/developers/apps
   - Create app → Scoped access → Full Dropbox
   - Generate access token

2. **Add to .env.backup:**
   ```env
   UPLOAD_BACKUP=true
   CLOUD_STORAGE_PROVIDER=dropbox
   DROPBOX_ACCESS_TOKEN=your-token
   DROPBOX_PATH=/backups  # Optional
   ```

## Notification Setup

### Slack Webhook

1. Go to https://api.slack.com/apps
2. Create app → Incoming Webhooks
3. Add webhook to workspace
4. Copy webhook URL

Add to `.env.backup`:
```env
BACKUP_NOTIFICATION_WEBHOOK=https://hooks.slack.com/services/YOUR/WEBHOOK/URL
```

### Discord Webhook

1. Discord Server → Settings → Integrations → Webhooks
2. Create webhook
3. Copy webhook URL

Add to `.env.backup`:
```env
BACKUP_NOTIFICATION_WEBHOOK=https://discord.com/api/webhooks/YOUR/WEBHOOK
```

## Monitoring & Alerts

### Check Backup Status

```bash
# List recent backups
ls -lh backups/

# Check backup file
head -20 backups/backup-*.sql

# Verify backup integrity
pg_restore --list backups/backup-*.sql
```

### Email Alerts (Optional)

Add to backup script:
```typescript
// Send email on failure
if (error) {
  await sendEmail({
    to: "admin@lastte.com",
    subject: "Database Backup Failed",
    body: `Backup failed: ${error.message}`,
  });
}
```

## Best Practices

1. ✅ **Test Restores Monthly** - Verify backups work
2. ✅ **Multiple Locations** - Local + Cloud storage
3. ✅ **Encryption** - Encrypt sensitive backups
4. ✅ **Monitoring** - Set up alerts for failures
5. ✅ **Retention** - Keep 7-30 days of backups
6. ✅ **Documentation** - Document restore procedures

## Troubleshooting

### Backup Fails

1. Check DATABASE_URL is set
2. Verify PostgreSQL client tools installed
3. Check disk space: `df -h` (Linux) or `Get-PSDrive C` (Windows)
4. Review error logs

### Cloud Upload Fails

1. Verify credentials are correct
2. Check network connectivity
3. Verify bucket/permissions exist
4. Check AWS CLI/gsutil is installed

### Cron Job Not Running

1. Check cron service: `systemctl status cron` (Linux)
2. Check logs: `/var/log/cron` or `journalctl -u cron`
3. Verify path is absolute in crontab
4. Check file permissions

## Cost Estimates

- **AWS S3**: ~$0.023/GB/month (first 50GB free)
- **Google Cloud Storage**: ~$0.020/GB/month (first 5GB free)
- **Dropbox**: Free tier 2GB, then $9.99/month for 2TB
- **Local Storage**: Free (just disk space)

For 1GB backups, 30-day retention:
- **S3**: ~$0.69/month
- **GCS**: ~$0.60/month
- **Dropbox**: Free (if under 2GB)

## Summary

✅ **Recommended Setup:**
1. Local backups (daily, 7-day retention)
2. Cloud backup to S3/GCS (daily, 30-day retention)
3. Slack/Discord notifications
4. Monthly restore testing

This gives you:
- **Redundancy**: Multiple backup locations
- **Compliance**: Long-term retention
- **Peace of Mind**: Automated and monitored

