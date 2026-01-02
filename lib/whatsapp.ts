/**
 * WhatsApp Cloud API Service
 * Official WhatsApp Business Cloud API integration for sending notifications
 */

interface WhatsAppMessage {
  messaging_product: "whatsapp"; // Required by WhatsApp Cloud API
  to: string; // Phone number in international format (e.g., +1234567890)
  type: "text" | "template";
  text?: {
    body: string;
  };
  template?: {
    name: string;
    language: {
      code: string;
    };
    components?: Array<{
      type: "body";
      parameters: Array<{
        type: "text";
        text: string;
      }>;
    }>;
  };
}

interface WhatsAppResponse {
  messaging_product: string;
  contacts: Array<{
    input: string;
    wa_id: string;
  }>;
  messages: Array<{
    id: string;
  }>;
}

/**
 * Send a WhatsApp message using the Cloud API
 */
export async function sendWhatsAppMessage(
  phoneNumber: string,
  message: string
): Promise<{ success: boolean; messageId?: string; error?: string; errorCode?: number; errorSubcode?: number }> {
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;

  if (!phoneNumberId || !accessToken) {
    console.error("WhatsApp credentials not configured");
    return {
      success: false,
      error: "WhatsApp credentials not configured. Please set WHATSAPP_PHONE_NUMBER_ID and WHATSAPP_ACCESS_TOKEN in your environment variables.",
    };
  }

  // Validate and clean token format
  let cleanToken = accessToken.trim();
  
  // Remove any quotes if present
  if ((cleanToken.startsWith('"') && cleanToken.endsWith('"')) ||
      (cleanToken.startsWith("'") && cleanToken.endsWith("'"))) {
    cleanToken = cleanToken.slice(1, -1);
  }
  
  // Remove any leading/trailing whitespace again
  cleanToken = cleanToken.trim();
  
  // Check if token starts with EAA (or has extra character)
  if (!cleanToken.startsWith('EAA') && !cleanToken.startsWith('yEAA')) {
    console.error("Invalid access token format - should start with EAA");
    return {
      success: false,
      error: "Invalid access token format. Token should start with 'EAA'.",
    };
  }
  
  // Use the cleaned token
  const finalToken = cleanToken;

  // Format phone number (remove any non-digit characters except +)
  const formattedPhone = phoneNumber.replace(/[^\d+]/g, "");
  // Ensure it starts with + if it doesn't
  const toPhone = formattedPhone.startsWith("+")
    ? formattedPhone
    : `+${formattedPhone}`;

  const messageData: WhatsAppMessage = {
    messaging_product: "whatsapp",
    to: toPhone,
    type: "text",
    text: {
      body: message,
    },
  };

  try {
    const response = await fetch(
      `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${finalToken}`,
        },
        body: JSON.stringify(messageData),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("WhatsApp API error:", JSON.stringify(data, null, 2));
      
      // Provide helpful error messages
      if (data.error?.code === 190) {
        return {
          success: false,
          error: "Invalid access token. Please check your WHATSAPP_ACCESS_TOKEN. It may have expired (temporary tokens last 24 hours) or be incorrectly formatted.",
        };
      }
      
      if (data.error?.code === 100) {
        return {
          success: false,
          error: "Invalid parameter. Please check your WHATSAPP_PHONE_NUMBER_ID and recipient phone number format.",
        };
      }

      // Error code 10 = Permission denied
      if (data.error?.code === 10) {
        return {
          success: false,
          error: "Permission denied. Your access token doesn't have 'whatsapp_business_messaging' permission. You need to generate a new token with proper permissions. See WHATSAPP_PERMISSIONS_FIX.md for instructions.",
        };
      }

      // Error code 131047 = Message outside 24-hour window
      if (data.error?.code === 131047 || data.error?.error_subcode === 131047) {
        return {
          success: false,
          error: "Message outside 24-hour window. The recipient must message your business number first, or you need to use a pre-approved template message.",
        };
      }
      
      return {
        success: false,
        error: data.error?.message || "Failed to send WhatsApp message",
        errorCode: data.error?.code,
        errorSubcode: data.error?.error_subcode,
      };
    }

    // Log full response for debugging
    console.log("WhatsApp API response:", JSON.stringify(data, null, 2));

    return {
      success: true,
      messageId: (data as WhatsAppResponse).messages?.[0]?.id,
    };
  } catch (error: any) {
    console.error("Error sending WhatsApp message:", error);
    return {
      success: false,
      error: error.message || "Failed to send WhatsApp message",
    };
  }
}

/**
 * Send a WhatsApp template message
 * Templates must be pre-approved by Meta
 */
export async function sendWhatsAppTemplate(
  phoneNumber: string,
  templateName: string,
  languageCode: string = "en",
  parameters: string[] = []
): Promise<{ success: boolean; messageId?: string; error?: string }> {
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;

  if (!phoneNumberId || !accessToken) {
    console.error("WhatsApp credentials not configured");
    return {
      success: false,
      error: "WhatsApp credentials not configured. Please set WHATSAPP_PHONE_NUMBER_ID and WHATSAPP_ACCESS_TOKEN in your environment variables.",
    };
  }

  // Validate and clean token format (same as sendWhatsAppMessage)
  let cleanToken = accessToken.trim();
  
  // Remove any quotes if present
  if ((cleanToken.startsWith('"') && cleanToken.endsWith('"')) ||
      (cleanToken.startsWith("'") && cleanToken.endsWith("'"))) {
    cleanToken = cleanToken.slice(1, -1).trim();
  }
  
  // Use the cleaned token
  const finalToken = cleanToken;

  // Format phone number
  const formattedPhone = phoneNumber.replace(/[^\d+]/g, "");
  const toPhone = formattedPhone.startsWith("+")
    ? formattedPhone
    : `+${formattedPhone}`;

  const messageData: WhatsAppMessage = {
    messaging_product: "whatsapp",
    to: toPhone,
    type: "template",
    template: {
      name: templateName,
      language: {
        code: languageCode,
      },
      ...(parameters.length > 0 && {
        components: [
          {
            type: "body",
            parameters: parameters.map((param) => ({
              type: "text",
              text: param,
            })),
          },
        ],
      }),
    },
  };

  try {
    const response = await fetch(
      `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${finalToken}`,
        },
        body: JSON.stringify(messageData),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("WhatsApp API error:", data);
      return {
        success: false,
        error: data.error?.message || "Failed to send WhatsApp template",
      };
    }

    return {
      success: true,
      messageId: (data as WhatsAppResponse).messages?.[0]?.id,
    };
  } catch (error: any) {
    console.error("Error sending WhatsApp template:", error);
    return {
      success: false,
      error: error.message || "Failed to send WhatsApp template",
    };
  }
}

/**
 * Format a lead notification message for WhatsApp
 */
export function formatLeadNotification(lead: {
  name: string;
  email: string;
  phone?: string | null;
  business?: string | null;
  message?: string | null;
}): string {
  let message = `🆕 *New Lead Received*\n\n`;
  message += `*Name:* ${lead.name}\n`;
  message += `*Email:* ${lead.email}\n`;
  
  if (lead.phone) {
    message += `*Phone:* ${lead.phone}\n`;
  }
  
  if (lead.business) {
    message += `*Business:* ${lead.business}\n`;
  }
  
  if (lead.message) {
    const truncatedMessage =
      lead.message.length > 200
        ? lead.message.substring(0, 200) + "..."
        : lead.message;
    message += `\n*Message:*\n${truncatedMessage}`;
  }
  
  // Get the correct dashboard URL (production or local)
  // Priority: NEXTAUTH_URL (if not localhost) > VERCEL_URL > fallback to lastte.com
  let dashboardUrl = "https://lastte.com"; // Default production URL
  
  if (process.env.NEXTAUTH_URL) {
    // Only use NEXTAUTH_URL if it's not localhost (production environment)
    const nextAuthUrl = process.env.NEXTAUTH_URL;
    if (!nextAuthUrl.includes("localhost") && !nextAuthUrl.includes("127.0.0.1")) {
      dashboardUrl = nextAuthUrl;
    }
  } else if (process.env.VERCEL_URL) {
    // Vercel automatically sets this to the deployment URL
    dashboardUrl = `https://${process.env.VERCEL_URL}`;
  }
  
  message += `\n\nView in dashboard: ${dashboardUrl}/admin/leads`;
  
  return message;
}

/**
 * Format a WhatsApp message notification for admin
 */
export function formatMessageNotification(data: {
  contactName: string;
  phoneNumber: string;
  messageText: string;
  messageType: string;
}): string {
  let message = `📨 *New WhatsApp Message*\n\n`;
  message += `*From:* ${data.contactName}\n`;
  message += `*Phone:* ${data.phoneNumber}\n\n`;
  
  if (data.messageType === "text" && data.messageText) {
    const truncatedMessage =
      data.messageText.length > 200
        ? data.messageText.substring(0, 200) + "..."
        : data.messageText;
    message += `*Message:*\n${truncatedMessage}\n\n`;
  } else {
    message += `*Type:* ${data.messageType}\n\n`;
  }
  
  // Get the correct dashboard URL (production or local)
  // Priority: NEXTAUTH_URL (if not localhost) > VERCEL_URL > fallback to lastte.com
  let dashboardUrl = "https://lastte.com"; // Default production URL
  
  if (process.env.NEXTAUTH_URL) {
    // Only use NEXTAUTH_URL if it's not localhost (production environment)
    const nextAuthUrl = process.env.NEXTAUTH_URL;
    if (!nextAuthUrl.includes("localhost") && !nextAuthUrl.includes("127.0.0.1")) {
      dashboardUrl = nextAuthUrl;
    }
  } else if (process.env.VERCEL_URL) {
    // Vercel automatically sets this to the deployment URL
    dashboardUrl = `https://${process.env.VERCEL_URL}`;
  }
  
  message += `💬 Reply: ${dashboardUrl}/admin/whatsapp-chat?phone=${encodeURIComponent(data.phoneNumber)}`;
  
  return message;
}

/**
 * Get WABA_ID from Phone Number ID
 */
async function getWabaIdFromPhoneNumber(phoneNumberId: string, accessToken: string): Promise<string | null> {
  try {
    const response = await fetch(
      `https://graph.facebook.com/v21.0/${phoneNumberId}?fields=whatsapp_business_account&access_token=${accessToken}`
    );
    const data = await response.json();
    return data.whatsapp_business_account?.id || null;
  } catch (error) {
    console.error("Error getting WABA_ID from Phone Number ID:", error);
    return null;
  }
}

/**
 * Upload an image file to WhatsApp Cloud API using Resumable Upload
 * Returns a file handle that can be used to update profile picture
 * Uses Phone Number ID if WABA_ID is not accessible
 */
export async function uploadWhatsAppImage(
  imageFile: File | Buffer,
  fileName?: string
): Promise<{ success: boolean; handle?: string; error?: string }> {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  let wabaId = process.env.WHATSAPP_BUSINESS_ACCOUNT_ID;

  if (!accessToken) {
    return {
      success: false,
      error: "WhatsApp credentials not configured. Please set WHATSAPP_ACCESS_TOKEN in your environment variables.",
    };
  }

  // Validate and clean token format
  let cleanToken = accessToken.trim();
  if ((cleanToken.startsWith('"') && cleanToken.endsWith('"')) ||
      (cleanToken.startsWith("'") && cleanToken.endsWith("'"))) {
    cleanToken = cleanToken.slice(1, -1).trim();
  }
  const finalToken = cleanToken;

  // If WABA_ID not provided but Phone Number ID is, try to get WABA_ID from it
  if (!wabaId && phoneNumberId) {
    console.log("WABA_ID not provided, attempting to get it from Phone Number ID...");
    const retrievedWabaId = await getWabaIdFromPhoneNumber(phoneNumberId, finalToken);
    wabaId = retrievedWabaId || undefined; // Convert null to undefined
    if (wabaId) {
      console.log(`Successfully retrieved WABA_ID: ${wabaId}`);
    }
  }
  
  if (!phoneNumberId && !wabaId) {
    return {
      success: false,
      error: "WhatsApp credentials not configured. Please set WHATSAPP_PHONE_NUMBER_ID or WHATSAPP_BUSINESS_ACCOUNT_ID in your environment variables.",
    };
  }

  try {
    // Determine file type
    let fileType = "image/jpeg"; // Default
    if (imageFile instanceof Buffer) {
      // Try to detect from buffer (check magic bytes)
      if (imageFile[0] === 0x89 && imageFile[1] === 0x50) {
        fileType = "image/png";
      }
    } else {
      // Use file's MIME type
      fileType = imageFile.type || "image/jpeg";
    }

    // Step 1: Create upload session
    // Try WABA_ID first (required for uploads), fallback to Phone Number ID if WABA_ID fails
    let uploadEndpoint: string | null = null;
    let accountIdForUpload: string | null = null;
    
    if (wabaId) {
      uploadEndpoint = `https://graph.facebook.com/v21.0/${wabaId}/uploads`;
      accountIdForUpload = wabaId;
    } else if (phoneNumberId) {
      // Phone Number ID might work for uploads in some cases
      uploadEndpoint = `https://graph.facebook.com/v21.0/${phoneNumberId}/uploads`;
      accountIdForUpload = phoneNumberId;
    }
    
    if (!uploadEndpoint) {
      return {
        success: false,
        error: "No valid account ID available for upload. Please set WHATSAPP_PHONE_NUMBER_ID or WHATSAPP_BUSINESS_ACCOUNT_ID.",
      };
    }

    const createSessionResponse = await fetch(
      uploadEndpoint,
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${finalToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          file_length: imageFile instanceof Buffer ? imageFile.length : imageFile.size,
          file_type: fileType,
        }),
      }
    );

    const sessionData = await createSessionResponse.json();

    let uploadSessionId: string;
    let uploadUrl: string;

    if (!createSessionResponse.ok) {
      console.error("WhatsApp upload session error:", sessionData);
      
      // If WABA_ID failed and we have Phone Number ID, try that instead
      if (wabaId && phoneNumberId && sessionData.error?.message?.includes("does not exist")) {
        console.log("WABA_ID upload failed, trying Phone Number ID...");
        const phoneUploadEndpoint = `https://graph.facebook.com/v21.0/${phoneNumberId}/uploads`;
        const phoneSessionResponse = await fetch(
          phoneUploadEndpoint,
          {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${finalToken}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              file_length: imageFile instanceof Buffer ? imageFile.length : imageFile.size,
              file_type: fileType,
            }),
          }
        );

        const phoneSessionData = await phoneSessionResponse.json();
        
        if (!phoneSessionResponse.ok) {
          return {
            success: false,
            error: `Upload failed with both WABA_ID and Phone Number ID. ${phoneSessionData.error?.message || sessionData.error?.message || "Failed to create upload session"}\n\nThis usually means:\n1. Your access token doesn't have permission to upload files\n2. The account IDs are incorrect\n3. You need to use Meta Business Manager UI to update profile picture instead.`,
          };
        }
        
        // Use Phone Number ID for the rest of the process
        accountIdForUpload = phoneNumberId;
        uploadSessionId = phoneSessionData.h;
        uploadUrl = phoneSessionData.upload_url;
      } else {
        return {
          success: false,
          error: sessionData.error?.message || "Failed to create upload session",
        };
      }
    } else {
      uploadSessionId = sessionData.h;
      uploadUrl = sessionData.upload_url;
    }

    // Step 2: Upload the file
    const fileBuffer = imageFile instanceof Buffer 
      ? imageFile 
      : await imageFile.arrayBuffer().then(buf => Buffer.from(buf));

    const uploadResponse = await fetch(uploadUrl, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${finalToken}`,
        "file_offset": "0",
      },
      body: fileBuffer,
    });

    if (!uploadResponse.ok) {
      const uploadError = await uploadResponse.text();
      console.error("WhatsApp file upload error:", uploadError);
      return {
        success: false,
        error: "Failed to upload file",
      };
    }

    // Step 3: Get file handle
    // Use the account ID that worked for the upload
    if (!accountIdForUpload) {
      return {
        success: false,
        error: "No account ID available for getting file handle",
      };
    }
    
    const handleEndpoint = `https://graph.facebook.com/v21.0/${accountIdForUpload}/uploads?h=${uploadSessionId}`;
    
    const handleResponse = await fetch(
      handleEndpoint,
      {
        method: "GET",
        headers: {
          "Authorization": `Bearer ${finalToken}`,
        },
      }
    );

    const handleData = await handleResponse.json();

    if (!handleResponse.ok) {
      console.error("WhatsApp handle error:", handleData);
      return {
        success: false,
        error: handleData.error?.message || "Failed to get file handle",
      };
    }

    return {
      success: true,
      handle: handleData.h,
    };
  } catch (error: any) {
    console.error("Error uploading WhatsApp image:", error);
    return {
      success: false,
      error: error.message || "Failed to upload image",
    };
  }
}

/**
 * Update WhatsApp Business profile picture
 * Uses Phone Number ID endpoint which is more reliable than WABA_ID
 * Requires: Phone Number ID or WABA_ID, access token with whatsapp_business_management permission
 */
export async function updateWhatsAppProfilePicture(
  profilePictureHandle: string
): Promise<{ success: boolean; error?: string }> {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const wabaId = process.env.WHATSAPP_BUSINESS_ACCOUNT_ID;

  if (!accessToken) {
    return {
      success: false,
      error: "WhatsApp credentials not configured. Please set WHATSAPP_ACCESS_TOKEN in your environment variables.",
    };
  }

  // Prefer Phone Number ID as it's more reliable for profile operations
  // WABA_ID may not be accessible depending on token permissions
  const accountId = phoneNumberId || wabaId;
  
  if (!accountId) {
    return {
      success: false,
      error: "WhatsApp credentials not configured. Please set WHATSAPP_PHONE_NUMBER_ID or WHATSAPP_BUSINESS_ACCOUNT_ID in your environment variables.",
    };
  }

  // Validate and clean token format
  let cleanToken = accessToken.trim();
  if ((cleanToken.startsWith('"') && cleanToken.endsWith('"')) ||
      (cleanToken.startsWith("'") && cleanToken.endsWith("'"))) {
    cleanToken = cleanToken.slice(1, -1).trim();
  }
  const finalToken = cleanToken;

  try {
    // Try WABA_ID endpoint first (if available and accessible)
    // If that fails, we'll try Phone Number ID endpoint
    let profileEndpoint: string;
    let useWabaId = false;
    
    if (wabaId) {
      // Try WABA_ID endpoint first
      profileEndpoint = `https://graph.facebook.com/v21.0/${wabaId}/profile`;
      useWabaId = true;
    } else if (phoneNumberId) {
      // Fallback to Phone Number ID endpoint
      // Note: Phone Number ID endpoint might not support profile picture updates directly
      // We'll try it but may need WABA_ID for this operation
      profileEndpoint = `https://graph.facebook.com/v21.0/${phoneNumberId}/whatsapp_business_profile`;
    } else {
      return {
        success: false,
        error: "No account ID available. Please set WHATSAPP_PHONE_NUMBER_ID or WHATSAPP_BUSINESS_ACCOUNT_ID.",
      };
    }
    
    const response = await fetch(
      profileEndpoint,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${finalToken}`,
        },
        body: JSON.stringify({
          profile_picture_handle: profilePictureHandle,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("WhatsApp profile update error:", JSON.stringify(data, null, 2));
      
      // If WABA_ID endpoint failed and we have Phone Number ID, try alternative approach
      if (useWabaId && phoneNumberId && data.error?.message?.includes("does not exist")) {
        // WABA_ID not accessible, try using Phone Number ID with different endpoint
        // Note: Profile picture update via Phone Number ID may require different permissions
        console.log("WABA_ID endpoint failed, attempting alternative approach...");
        
        // For now, return a helpful error message
        return {
          success: false,
          error: `WABA_ID (${wabaId}) is not accessible with your current token. This usually means:\n1. The WABA_ID is incorrect\n2. Your token doesn't have access to this WABA\n3. You need to use a System User token with 'whatsapp_business_management' permission\n\nTry using the Meta Business Manager UI to update the profile picture, or ensure your WABA_ID is correct and your token has proper permissions.`,
        };
      }
      
      if (data.error?.code === 10) {
        return {
          success: false,
          error: "Permission denied. Your access token needs 'whatsapp_business_management' permission.",
        };
      }

      // Provide more helpful error messages
      let errorMessage = data.error?.message || "Failed to update profile picture";
      
      if (errorMessage.includes("does not exist") || errorMessage.includes("cannot be loaded")) {
        errorMessage = `The account ID (${useWabaId ? wabaId : phoneNumberId}) is not accessible. This could mean:\n1. The ID is incorrect\n2. Your access token doesn't have permission to access this account\n3. The account doesn't exist or has been deleted\n\nPlease verify your WHATSAPP_BUSINESS_ACCOUNT_ID or WHATSAPP_PHONE_NUMBER_ID is correct.`;
      }

      return {
        success: false,
        error: errorMessage,
      };
    }

    return {
      success: true,
    };
  } catch (error: any) {
    console.error("Error updating WhatsApp profile picture:", error);
    return {
      success: false,
      error: error.message || "Failed to update profile picture",
    };
  }
}

/**
 * Get current WhatsApp Business profile information
 */
export async function getWhatsAppProfile(): Promise<{
  success: boolean;
  profile?: {
    about?: string;
    address?: string;
    description?: string;
    email?: string;
    profile_picture_url?: string;
    websites?: string[];
  };
  error?: string;
}> {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;

  if (!accessToken || !phoneNumberId) {
    return {
      success: false,
      error: "WhatsApp credentials not configured",
    };
  }

  // Validate and clean token format
  let cleanToken = accessToken.trim();
  if ((cleanToken.startsWith('"') && cleanToken.endsWith('"')) ||
      (cleanToken.startsWith("'") && cleanToken.endsWith("'"))) {
    cleanToken = cleanToken.slice(1, -1).trim();
  }
  const finalToken = cleanToken;

  try {
    const response = await fetch(
      `https://graph.facebook.com/v21.0/${phoneNumberId}/whatsapp_business_profile`,
      {
        method: "GET",
        headers: {
          "Authorization": `Bearer ${finalToken}`,
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("WhatsApp profile fetch error:", data);
      return {
        success: false,
        error: data.error?.message || "Failed to fetch profile",
      };
    }

    return {
      success: true,
      profile: data,
    };
  } catch (error: any) {
    console.error("Error fetching WhatsApp profile:", error);
    return {
      success: false,
      error: error.message || "Failed to fetch profile",
    };
  }
}

