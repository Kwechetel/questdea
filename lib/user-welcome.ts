import { sendWhatsAppMessage } from "./whatsapp";
import { prisma, withRetry } from "./prisma";
import { Role } from "@prisma/client";

interface UserDetails {
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  password?: string; // Only include if it's a new user
}

/**
 * Send a welcome WhatsApp message to a new user
 */
export async function sendWelcomeMessage(
  userDetails: UserDetails
): Promise<{ success: boolean; error?: string; messageId?: string }> {
  // Check if phone number is provided
  if (!userDetails.phone || userDetails.phone.trim() === "") {
    console.log("⚠️  No phone number provided, skipping WhatsApp welcome message");
    return {
      success: false,
      error: "No phone number provided",
    };
  }

  // Check if WhatsApp credentials are configured
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;

  if (!phoneNumberId || !accessToken) {
    console.log("⚠️  WhatsApp credentials not configured, skipping welcome message");
    return {
      success: false,
      error: "WhatsApp credentials not configured",
    };
  }

  // Format phone number
  const phoneNumber = userDetails.phone.trim();
  const formattedPhone = phoneNumber.startsWith("+")
    ? phoneNumber
    : `+${phoneNumber}`;

  // Create welcome message
  const welcomeMessage = createWelcomeMessage(userDetails);

  try {
    // First, create or update the WhatsApp contact BEFORE sending message
    // This ensures the contact exists for the conversation
    try {
      if (prisma.whatsAppContact) {
        await withRetry(async () => {
          await prisma.whatsAppContact.upsert({
            where: { phoneNumber: formattedPhone },
            update: {
              name: userDetails.name,
              lastMessageAt: new Date(),
              source: "whatsapp", // Mark as WhatsApp conversation
            },
            create: {
              phoneNumber: formattedPhone,
              name: userDetails.name,
              lastMessageAt: new Date(),
              source: "whatsapp",
            },
          });
        });
        console.log("✅ WhatsApp contact created/updated:", formattedPhone);
      }
    } catch (contactError: any) {
      console.error("❌ Error creating/updating contact:", contactError);
      // Continue anyway - we'll try to create it when saving the message
    }

    // Send WhatsApp message
    const result = await sendWhatsAppMessage(formattedPhone, welcomeMessage);

    // Get business phone number (normalize it)
    const businessPhone = process.env.WHATSAPP_PHONE_NUMBER || phoneNumberId || "";
    const normalizedBusinessPhone = businessPhone.startsWith("+") 
      ? businessPhone 
      : `+${businessPhone}`;

    // Save message to database regardless of send success
    // This ensures the message appears in the chat even if WhatsApp API fails
    try {
      await withRetry(async () => {
        // Ensure contact exists
        if (prisma.whatsAppContact) {
          await prisma.whatsAppContact.upsert({
            where: { phoneNumber: formattedPhone },
            update: {
              name: userDetails.name,
              lastMessageAt: new Date(),
              source: "whatsapp",
            },
            create: {
              phoneNumber: formattedPhone,
              name: userDetails.name,
              lastMessageAt: new Date(),
              source: "whatsapp",
            },
          });
        }

        // Save the message
        return await prisma.whatsAppMessage.create({
          data: {
            messageId: result.messageId || result.success 
              ? `welcome_${Date.now()}` 
              : `failed_welcome_${Date.now()}`,
            from: normalizedBusinessPhone,
            to: formattedPhone,
            text: welcomeMessage,
            type: "TEXT",
            direction: "OUTGOING",
            status: result.success ? "SENT" : "FAILED",
            source: "admin", // Mark as sent from admin (user creation)
          },
        });
      });

      if (result.success) {
        console.log("✅ Welcome message sent and saved to database");
      } else {
        console.warn("⚠️ Welcome message saved to database but WhatsApp send failed:", result.error);
      }
    } catch (dbError: any) {
      console.error("❌ Error saving welcome message to database:", dbError);
      // Return error if we can't save to database
      return {
        success: false,
        error: `Failed to save message: ${dbError.message}`,
      };
    }

    // Return success if message was saved (even if WhatsApp send failed)
    // This allows the message to appear in the chat interface
    return {
      success: true,
      messageId: result.messageId || `welcome_${Date.now()}`,
    };
  } catch (error: any) {
    console.error("❌ Error sending welcome message:", error);
    return {
      success: false,
      error: error.message || "Unknown error",
    };
  }
}

/**
 * Create a welcome message template
 */
function createWelcomeMessage(userDetails: UserDetails): string {
  const roleLabel = getRoleLabel(userDetails.role);
  
  // Use production URL for welcome messages (never use localhost)
  let baseUrl = process.env.NEXTAUTH_URL || "https://lastte.com";
  // If NEXTAUTH_URL is localhost, use production URL instead
  if (baseUrl.includes("localhost") || baseUrl.includes("127.0.0.1")) {
    baseUrl = "https://lastte.com";
  }
  const loginUrl = `${baseUrl}/admin-access`;
  
  let message = `🎉 *Welcome to LASTTE!*\n\n`;
  message += `Hello ${userDetails.name},\n\n`;
  message += `Your admin account has been created successfully!\n\n`;
  message += `*Account Details:*\n`;
  message += `• Name: ${userDetails.name}\n`;
  message += `• Email: ${userDetails.email}\n`;
  message += `• Role: ${roleLabel}\n\n`;

  // Only include password if it's a new user (not an edit)
  if (userDetails.password) {
    message += `*Login Credentials:*\n`;
    message += `• Email: ${userDetails.email}\n`;
    message += `• Password: ${userDetails.password}\n\n`;
    message += `⚠️ *Please change your password after first login for security.*\n\n`;
  }

  message += `*Access Your Dashboard:*\n`;
  message += `${loginUrl}\n\n`;
  message += `If you have any questions, feel free to reach out!\n\n`;
  message += `Best regards,\nLASTTE Team`;

  return message;
}

/**
 * Get a human-readable role label
 */
function getRoleLabel(role: Role): string {
  switch (role) {
    case Role.ADMIN:
      return "Administrator";
    case Role.MODERATOR:
      return "Moderator";
    case Role.EDITOR:
      return "Editor";
    case Role.VIEWER:
      return "Viewer";
    case Role.CLIENT:
      return "Client";
    default:
      return role;
  }
}

