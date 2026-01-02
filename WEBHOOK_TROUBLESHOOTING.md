# WhatsApp Webhook Troubleshooting Guide

## 🔍 Step-by-Step Diagnosis

### Step 1: Verify Webhook Endpoint is Accessible

**Test locally:**
```bash
# Visit in browser or use curl
http://localhost:3000/api/webhooks/test
```

**Expected response:**
```json
{
  "message": "Webhook test endpoint is working!",
  "timestamp": "2024-...",
  "method": "GET"
}
```

**If this fails:**
- Your Next.js server might not be running
- The API route might not be accessible
- Check for build errors

### Step 2: Check Environment Variables

**Required variables:**
```env
WHATSAPP_WEBHOOK_TOKEN=your_token_here
WHATSAPP_APP_SECRET=your_app_secret (optional but recommended)
```

**Verify they're set:**
1. Check `.env.local` file (for local development)
2. Check Vercel Environment Variables (for production)
3. Restart dev server after adding variables

**Test in code:**
Add this temporarily to your webhook handler to verify:
```typescript
console.log("Token set:", !!process.env.WHATSAPP_WEBHOOK_TOKEN);
console.log("App secret set:", !!process.env.WHATSAPP_APP_SECRET);
```

### Step 3: Verify Webhook in Meta Dashboard

1. Go to [Meta for Developers](https://developers.facebook.com/)
2. Select your app → **WhatsApp** → **Configuration**
3. Check **Webhook** section:

**Required settings:**
- ✅ **Callback URL:** Must be `https://yourdomain.com/api/webhooks/whatsapp`
  - For local: Use ngrok URL like `https://abc123.ngrok.io/api/webhooks/whatsapp`
  - For production: Use your actual domain
- ✅ **Verify Token:** Must match `WHATSAPP_WEBHOOK_TOKEN` exactly
- ✅ **Status:** Must show "Verified" (green checkmark)

**If not verified:**
1. Click "Edit" on webhook
2. Enter correct URL and token
3. Click "Verify and Save"
4. Check server logs for: `✅ Webhook verified successfully`

### Step 4: Subscribe to Webhook Fields

**Critical:** Even if webhook is verified, you must subscribe to fields!

1. In Meta Dashboard → **WhatsApp** → **Configuration** → **Webhook**
2. Click **"Manage"** button
3. Check these fields:
   - ✅ **`messages`** - For receiving incoming messages
   - ✅ **`message_status`** - For delivery status updates

**If fields are not subscribed:**
- Webhook will be verified but won't receive any messages
- This is the #1 reason webhooks don't work!

### Step 5: Test Webhook Verification

**Manual test:**
```bash
# Replace YOUR_TOKEN with your actual token
curl "https://yourdomain.com/api/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=YOUR_TOKEN&hub.challenge=test123"
```

**Expected response:** `test123`

**If it fails:**
- Token doesn't match
- Environment variable not set
- Server not accessible

### Step 6: Send Test Message and Check Logs

1. **Send a WhatsApp message** to your business number
2. **Immediately check server logs** for:

**Success indicators:**
```
🔔 Webhook POST received
📥 Webhook POST received
✅ Valid WhatsApp webhook payload
📨 Handling messages...
📨 Processing incoming message
✅ Message saved to database
```

**If you see nothing:**
- Webhook URL not configured in Meta
- Webhook fields not subscribed
- Webhook URL not accessible from internet
- Firewall blocking requests

**If you see POST but no messages:**
- Check if `messages` field is subscribed
- Check payload structure in logs
- Look for errors in logs

### Step 7: Check Webhook URL Accessibility

**For production (Vercel):**
- URL must be HTTPS (not HTTP)
- URL must be publicly accessible
- No authentication required
- Test with: `curl https://yourdomain.com/api/webhooks/test`

**For local development:**
- Use ngrok or similar tool
- URL must be HTTPS
- Update Meta webhook URL to ngrok URL
- Restart ngrok if URL changes

### Step 8: Common Issues & Solutions

#### Issue: "Webhook verified but no messages received"

**Solution:**
- Check if `messages` field is subscribed in Meta
- This is the most common issue!

#### Issue: "Webhook verification fails"

**Solution:**
- Verify `WHATSAPP_WEBHOOK_TOKEN` matches exactly
- Check token in `.env.local` and Meta dashboard
- Restart server after changing token

#### Issue: "No logs when sending message"

**Solution:**
- Webhook URL not configured in Meta
- Webhook URL not accessible (firewall, wrong URL)
- Webhook fields not subscribed

#### Issue: "403 Forbidden on POST requests"

**Solution:**
- Signature verification might be failing
- Check `WHATSAPP_APP_SECRET` is correct
- For debugging, webhook now continues even if signature fails

## 🧪 Quick Test Checklist

- [ ] Test endpoint works: `/api/webhooks/test`
- [ ] Environment variables set: `WHATSAPP_WEBHOOK_TOKEN`
- [ ] Webhook verified in Meta dashboard
- [ ] `messages` field subscribed in Meta
- [ ] Webhook URL is HTTPS and publicly accessible
- [ ] Server logs show webhook POST when message sent

## 📞 Still Not Working?

1. **Check Meta webhook logs:**
   - Meta Dashboard → WhatsApp → Configuration → Webhook
   - Click "View logs" to see Meta's delivery attempts

2. **Check Vercel function logs:**
   - Vercel Dashboard → Your Project → Functions
   - Look for `/api/webhooks/whatsapp` invocations

3. **Enable verbose logging:**
   - All webhook requests are now logged
   - Check server console for detailed logs

4. **Test with curl:**
   ```bash
   # Simulate webhook POST
   curl -X POST https://yourdomain.com/api/webhooks/whatsapp \
     -H "Content-Type: application/json" \
     -d '{"object":"whatsapp_business_account","entry":[]}'
   ```

