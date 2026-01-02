# WhatsApp Profile Picture Update Guide

This guide explains how to update your WhatsApp Business profile picture using the admin dashboard.

## 📋 Prerequisites

1. ✅ WhatsApp Cloud API set up
2. ✅ `WHATSAPP_BUSINESS_ACCOUNT_ID` (WABA_ID) configured in environment variables
3. ✅ Access token with `whatsapp_business_management` permission
4. ✅ Admin access to the WhatsApp Chat page

## 🎯 How to Update Profile Picture

### Step 1: Access WhatsApp Chat

1. Log in to your admin dashboard
2. Navigate to **WhatsApp Chat** from the admin dashboard
3. Ensure you have `canManageWhatsApp` permission

### Step 2: Open Profile Picture Dialog

1. In the WhatsApp Chat sidebar, look for the camera icon (📷) button
2. Click the camera icon to open the "Update Profile Picture" dialog

### Step 3: Select and Upload Image

1. Click **"Select Image"** button
2. Choose a JPG or PNG image file
3. **Image Requirements:**
   - **Format:** JPG or PNG
   - **Size:** Square (same width and height)
   - **Recommended:** 640×640 pixels
   - **Maximum file size:** 5 MB
4. Preview your selected image
5. Click **"Update Picture"** to upload

### Step 4: Wait for Upload

- The upload process may take a few seconds
- You'll see a "Uploading..." indicator
- Once complete, you'll receive a success message

## ⚠️ Important Notes

### Image Requirements

- **Square format is required** - Images must have equal width and height
- **File size limit:** 5 MB maximum
- **Supported formats:** JPG, JPEG, PNG only
- **Recommended dimensions:** 640×640 pixels for best quality

### Permissions

Your access token must have the `whatsapp_business_management` permission to update the profile picture. If you get a permission error:

1. Go to [Meta Business Manager](https://business.facebook.com/)
2. Navigate to **Settings** → **Users** → **System Users**
3. Select your system user
4. Generate a new token with `whatsapp_business_management` permission

### Propagation Time

After updating, it may take a few minutes for the new profile picture to appear to all users due to WhatsApp's caching system.

## 🔧 Troubleshooting

### Error: "Permission denied"

**Solution:** Your access token needs `whatsapp_business_management` permission. Generate a new token with this permission.

### Error: "File size too large"

**Solution:** Compress your image to under 5 MB. Use an image editor or online tool to reduce file size.

### Error: "Image should be square"

**Solution:** Crop your image to have equal width and height. Use an image editor to make it square.

### Error: "WhatsApp credentials not configured"

**Solution:** Ensure `WHATSAPP_BUSINESS_ACCOUNT_ID` is set in your environment variables (`.env.local` for local, Vercel Environment Variables for production).

### Profile picture not updating

**Possible causes:**
1. Check that `WHATSAPP_BUSINESS_ACCOUNT_ID` is correctly set
2. Verify your access token has `whatsapp_business_management` permission
3. Wait a few minutes for changes to propagate
4. Check browser console for detailed error messages

## 📚 API Details

The profile picture update uses the WhatsApp Cloud API:

1. **Upload Image:** Uses Resumable Upload API to upload the image file
2. **Get Handle:** Retrieves a file handle from the upload
3. **Update Profile:** Makes a POST request to `/v21.0/{WABA_ID}/profile` with the handle

For more information, see the [WhatsApp Business API Documentation](https://developers.facebook.com/docs/whatsapp/cloud-api/reference/profile).

