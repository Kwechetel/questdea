# Auto-Backup Setup Guide

## What is CRON_SECRET?

`CRON_SECRET` is a security token that protects your automatic backup endpoint (`/api/cron/backup`) from unauthorized access. Without this secret, anyone could trigger backups by calling your API endpoint.

## How to Set CRON_SECRET

### Step 1: Generate a Secure Secret

You can generate a secure random secret using one of these methods:

**Option A: Using Node.js**

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

**Option B: Using OpenSSL**

```bash
openssl rand -hex 32
```

**Option C: Using PowerShell (Windows)**

```powershell
-join ((48..57) + (65..90) + (97..122) | Get-Random -Count 64 | ForEach-Object {[char]$_})
```

**Option D: Online Generator**
Visit: https://randomkeygen.com/ and use a "CodeIgniter Encryption Keys" (256-bit)

### Step 2: Set the Environment Variable

#### For Local Development (.env file)

1. Open or create a `.env` file in your project root directory
2. Add the following line:
   ```env
   CRON_SECRET=your-generated-secret-here
   ```
3. Replace `your-generated-secret-here` with the secret you generated in Step 1
4. Example:
   ```env
   CRON_SECRET=a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6
   ```
5. **Important**: Never commit `.env` to Git! It should already be in `.gitignore`

#### For Vercel Deployment

1. Go to your Vercel project dashboard
2. Navigate to **Settings** → **Environment Variables**
3. Click **Add New**
4. Enter:
   - **Key**: `CRON_SECRET`
   - **Value**: Your generated secret (paste it)
   - **Environment**: Select all (Production, Preview, Development)
5. Click **Save**
6. **Important**: After adding, you need to redeploy your application for the change to take effect

#### For Other Platforms (Railway, Render, etc.)

1. Go to your platform's dashboard
2. Navigate to **Environment Variables** or **Config** section
3. Add a new environment variable:
   - **Name**: `CRON_SECRET`
   - **Value**: Your generated secret
4. Save and redeploy if necessary

### Step 3: Verify It's Working

After setting `CRON_SECRET`, you can test the endpoint:

**Test from command line:**

```bash
# Replace YOUR_SECRET with your actual secret
curl "https://your-domain.com/api/cron/backup?secret=YOUR_SECRET"
```

**Or with Authorization header:**

```bash
curl -H "Authorization: Bearer YOUR_SECRET" https://your-domain.com/api/cron/backup
```

**Expected response:**

```json
{
  "success": true,
  "message": "Backup created successfully",
  "filename": "backup-2025-12-24T10-30-00-000Z.json",
  "size": "2.45 MB",
  "timestamp": "2025-12-24T10:30:00.000Z"
}
```

## Security Best Practices

1. **Use a Strong Secret**: At least 32 characters, mix of letters, numbers, and symbols
2. **Never Share It**: Don't commit it to Git, don't share in chat, don't log it
3. **Rotate Periodically**: Change it every 6-12 months
4. **Different Secrets**: Use different secrets for development and production
5. **Keep It Secret**: Treat it like a password

## How It Works

1. When a cron job (Vercel, external service, etc.) calls `/api/cron/backup`
2. The endpoint checks if the `secret` query parameter or `Authorization` header matches `CRON_SECRET`
3. If it matches → Backup is created
4. If it doesn't match → Returns 401 Unauthorized

## Vercel Cron Jobs

If you're using Vercel, the cron job in `vercel.json` will automatically include the secret when calling the endpoint. However, you still need to set `CRON_SECRET` in your Vercel environment variables.

The cron job in `vercel.json` is configured to run daily at 2 AM UTC:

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

## External Cron Services

If you're using an external cron service (cron-job.org, EasyCron, etc.), you'll need to:

1. Set up the cron job to call: `https://your-domain.com/api/cron/backup?secret=YOUR_SECRET`
2. Or use the Authorization header: `Authorization: Bearer YOUR_SECRET`
3. Set the schedule (e.g., daily at 2 AM)

## Troubleshooting

### Error: "Cron secret not configured"

- Make sure `CRON_SECRET` is set in your environment variables
- Restart your development server after adding to `.env`
- Redeploy your application after adding to production

### Error: "Unauthorized"

- Check that the secret in your cron job matches `CRON_SECRET`
- Verify there are no extra spaces or characters
- Make sure you're using the correct environment (dev vs production)

### Backup not running automatically

- Check that `CRON_SECRET` is set correctly
- Verify the cron job is configured (Vercel dashboard or external service)
- Check server logs for errors
- Test the endpoint manually first

## Example .env File

```env
# Database
DATABASE_URL=postgresql://user:password@host:5432/dbname

# NextAuth
NEXTAUTH_URL=https://your-domain.com
NEXTAUTH_SECRET=your-nextauth-secret

# Auto-Backup
CRON_SECRET=your-generated-cron-secret-here

# Optional: Backup Settings
BACKUP_RETENTION_DAYS=7
BACKUP_NOTIFICATION_WEBHOOK=https://your-webhook-url.com
```

## Need Help?

If you're having trouble:

1. Check that `CRON_SECRET` is set in the correct environment
2. Verify the secret matches in both places (env var and cron job)
3. Check server logs for detailed error messages
4. Test the endpoint manually first before setting up automation
