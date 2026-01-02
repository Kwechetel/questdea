# WhatsApp Webhook Debugging Checklist

## 🔍 Quick Diagnostic Steps

### Step 1: Check Webhook Configuration in Meta

1. Go to [Meta for Developers](https://developers.facebook.com/)
2. Select your app → **WhatsApp** → **Configuration**
3. Check **Webhook** section:
   - ✅ Is webhook URL set? (Should be: `https://yourdomain.com/api/webhooks/whatsapp`)
   - ✅ Is webhook verified? (Should show green checkmark)
   - ✅ Are webhook fields subscribed?
     - ✅ `messages` - For incoming messages
     - ✅ `message_status` - For delivery status

### Step 2: Check Environment Variables

Verify these are set in your `.env.local` (local) or Vercel (production):

```env
WHATSAPP_WEBHOOK_TOKEN=your_token_here
WHATSAPP_APP_SECRET=your_app_secret_here (optional but recommended)
```

### Step 3: Test Webhook Endpoint

**For local development:**
```bash
# Test GET (verification)
curl "http://localhost:3000/api/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=YOUR_TOKEN&hub.challenge=test123"
# Should return: test123
```

**For production:**
```bash
curl "https://yourdomain.com/api/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=YOUR_TOKEN&hub.challenge=test123"
# Should return: test123
```

### Step 4: Check Server Logs

When you send a WhatsApp message, check your server logs for:

1. **Webhook POST received:**
   ```
   📥 Webhook POST received
   ```

2. **Valid payload:**
   ```
   ✅ Valid WhatsApp webhook payload
   ```

3. **Messages handling:**
   ```
   📨 Handling messages...
   📨 Processing incoming message
   ```

### Step 5: Common Issues & Solutions

#### Issue: No logs when sending message

**Possible causes:**
- Webhook URL not configured in Meta
- Webhook not verified
- Webhook fields not subscribed
- Webhook URL not accessible (firewall, wrong URL)

**Solutions:**
1. Verify webhook URL in Meta matches your actual endpoint
2. Re-verify webhook in Meta dashboard
3. Check webhook fields are subscribed (`messages`, `message_status`)
4. Test webhook URL is accessible (use curl or browser)

#### Issue: Webhook verification fails

**Check:**
- `WHATSAPP_WEBHOOK_TOKEN` matches token in Meta
- Token is set in correct environment (local vs production)
- Server has been restarted after adding token

#### Issue: Webhook receives requests but no messages

**Check:**
- Webhook payload structure (look for `data.object === "whatsapp_business_account"`)
- `messages` field is subscribed
- Check logs for "No messages array in value"

## 🧪 Testing Webhook

1. **Send a test message** to your WhatsApp Business number
2. **Check server logs** immediately
3. **Look for these logs in order:**
   - `📥 Webhook POST received`
   - `✅ Valid WhatsApp webhook payload`
   - `📨 Handling messages...`
   - `📨 Processing incoming message`
   - `✅ Message saved to database`

## 📞 Need More Help?

If webhook still doesn't work:
1. Check Meta webhook logs in Meta dashboard
2. Verify webhook URL is publicly accessible
3. Check if there are any firewall/security rules blocking requests
4. Verify all environment variables are set correctly

