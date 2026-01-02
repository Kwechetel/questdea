# Testing Auto-Backup

This guide will help you test the automatic backup functionality.

## Prerequisites

1. **CRON_SECRET must be set** in your environment variables
2. Your development server should be running (`npm run dev`)
3. You should have admin access to the application

## Quick Test Methods

### Method 1: Using the Test Script (Recommended)

1. **Generate a CRON_SECRET** (if not already set):
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

2. **Add to your `.env` file**:
   ```env
   CRON_SECRET=your-generated-secret-here
   ```

3. **Run the test script**:
   ```bash
   npx tsx scripts/test-auto-backup.ts
   ```

   The script will:
   - Check if CRON_SECRET is set
   - Call the `/api/cron/backup` endpoint
   - Display the backup results
   - Show any errors

### Method 2: Manual Browser Test

1. **Get your CRON_SECRET** from `.env` file

2. **Open your browser** and navigate to:
   ```
   http://localhost:3000/api/cron/backup?secret=YOUR_CRON_SECRET
   ```
   
   Replace `YOUR_CRON_SECRET` with the actual secret from your `.env` file.

3. **Expected Response**:
   ```json
   {
     "success": true,
     "message": "Backup created successfully",
     "filename": "backup-2025-01-XX-XX-XX-XXX.json",
     "size": "X.XX MB",
     "timestamp": "2025-01-XX..."
   }
   ```

4. **Check the backups page** at `/admin/backups` to see the new backup appear automatically (thanks to auto-refresh!)

### Method 3: Using cURL (Command Line)

```bash
# Replace YOUR_CRON_SECRET with your actual secret
curl "http://localhost:3000/api/cron/backup?secret=YOUR_CRON_SECRET"
```

Or with POST:
```bash
curl -X POST "http://localhost:3000/api/cron/backup?secret=YOUR_CRON_SECRET"
```

### Method 4: Using PowerShell (Windows)

```powershell
# Replace YOUR_CRON_SECRET with your actual secret
$secret = "YOUR_CRON_SECRET"
Invoke-WebRequest -Uri "http://localhost:3000/api/cron/backup?secret=$secret" -Method GET
```

## Testing on Production (Vercel)

### For Vercel Cron Jobs:

1. **Set CRON_SECRET in Vercel**:
   - Go to Vercel Dashboard → Your Project → Settings → Environment Variables
   - Add `CRON_SECRET` with your generated secret
   - Deploy to apply changes

2. **Test manually** (before waiting for scheduled run):
   ```
   https://your-domain.com/api/cron/backup?secret=YOUR_CRON_SECRET
   ```

3. **Check Vercel Cron Logs**:
   - Go to Vercel Dashboard → Your Project → Cron Jobs
   - View execution logs and status

### For External Cron Services:

1. **Set up a cron job** to call:
   ```
   https://your-domain.com/api/cron/backup?secret=YOUR_CRON_SECRET
   ```

2. **Or use Authorization header**:
   ```
   Authorization: Bearer YOUR_CRON_SECRET
   ```

## Expected Behavior

✅ **Success Indicators:**
- HTTP 200 status code
- JSON response with `success: true`
- Backup file appears in `/admin/backups` page
- Console logs show backup creation

❌ **Common Errors:**

1. **401 Unauthorized**:
   - CRON_SECRET doesn't match
   - CRON_SECRET not set
   - Solution: Check your `.env` file and ensure secret matches

2. **500 Internal Server Error**:
   - Database connection issue
   - File system permission issue
   - Solution: Check server logs and database connection

3. **Connection Refused**:
   - Development server not running
   - Wrong URL/port
   - Solution: Start dev server with `npm run dev`

## Verification Steps

After running a test backup:

1. ✅ Check `/admin/backups` page - new backup should appear
2. ✅ Verify backup file exists (check file size and timestamp)
3. ✅ Test download functionality
4. ✅ Test restore functionality (optional, be careful!)

## Troubleshooting

### CRON_SECRET Not Working?

1. **Check .env file**:
   ```bash
   cat .env | grep CRON_SECRET
   ```

2. **Restart dev server** after changing `.env`:
   ```bash
   # Stop server (Ctrl+C)
   npm run dev
   ```

3. **Verify secret format**:
   - Should be a long random string (64+ characters recommended)
   - No spaces or special characters that need escaping

### Backup Not Appearing?

1. **Check auto-refresh**:
   - Look for the green indicator on `/admin/backups` page
   - Should update every 5 seconds

2. **Manual refresh**:
   - Click the "Refresh" button
   - Check browser console for errors

3. **Check server logs**:
   - Look for backup creation messages
   - Check for any error messages

## Next Steps

After successful testing:

1. ✅ Set up Vercel Cron Job (already configured in `vercel.json`)
2. ✅ Set CRON_SECRET in Vercel environment variables
3. ✅ Monitor first scheduled backup (runs daily at 2 AM UTC)
4. ✅ Set up notifications (optional, via `BACKUP_NOTIFICATION_WEBHOOK`)

## Security Notes

⚠️ **Important:**
- Never commit CRON_SECRET to Git
- Use different secrets for development and production
- Keep your secret secure and rotate it periodically
- Don't share your secret in screenshots or logs

