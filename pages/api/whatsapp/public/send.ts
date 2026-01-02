import { NextApiRequest, NextApiResponse } from "next";
import { sendWhatsAppMessage, formatMessageNotification } from "@/lib/whatsapp";
import { prisma, withRetry } from "@/lib/prisma";
import { getAutoReplySettings, formatAutoReplyMessage } from "@/lib/auto-reply";

// Simple rate limiting: 5 messages per 15 minutes per IP
const messageAttempts = new Map<string, { count: number; resetTime: number }>();
const MAX_MESSAGES = 5;
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes

function checkRateLimit(ip: string): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const record = messageAttempts.get(ip);

  // Reset if window expired or no record exists
  if (!record || now > record.resetTime) {
    messageAttempts.set(ip, {
      count: 1,
      resetTime: now + WINDOW_MS,
    });
    return { allowed: true, remaining: MAX_MESSAGES - 1 };
  }

  // Check if max messages reached
  if (record.count >= MAX_MESSAGES) {
    return {
      allowed: false,
      remaining: 0,
    };
  }

  // Increment message count
  record.count++;
  return {
    allowed: true,
    remaining: MAX_MESSAGES - record.count,
  };
}

// Clean up old entries periodically
if (typeof setInterval !== "undefined") {
  setInterval(() => {
    const now = Date.now();
    for (const [key, value] of messageAttempts.entries()) {
      if (now > value.resetTime) {
        messageAttempts.delete(key);
      }
    }
  }, 60 * 60 * 1000); // Clean up every hour
}

/**
 * POST /api/whatsapp/public/send
 * Public endpoint for sending WhatsApp messages from the home page widget
 * No authentication required, but rate limited
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  try {
    // Rate limiting
    const forwarded = req.headers["x-forwarded-for"];
    const clientIp =
      (typeof forwarded === "string"
        ? forwarded.split(",")[0].trim()
        : req.headers["x-real-ip"]?.toString()) ||
      req.socket?.remoteAddress ||
      "unknown";

    const rateLimitCheck = checkRateLimit(clientIp);
    if (!rateLimitCheck.allowed) {
      return res.status(429).json({
        message: `Too many requests. Please wait a few minutes before sending another message. (${rateLimitCheck.remaining} remaining)`,
      });
    }

    const { phone, message } = req.body;

    // Validation
    if (!phone || typeof phone !== "string" || phone.trim() === "") {
      return res.status(400).json({
        message: "Phone number is required",
      });
    }

    if (!message || typeof message !== "string" || message.trim() === "") {
      return res.status(400).json({
        message: "Message is required",
      });
    }

    if (message.length > 4096) {
      return res.status(400).json({
        message: "Message is too long. Maximum 4096 characters.",
      });
    }

    // Format phone number
    let formattedPhone = phone.trim().replace(/\s+/g, "");
    if (!formattedPhone.startsWith("+")) {
      formattedPhone = `+${formattedPhone}`;
    }

    // Validate phone number format
    const phoneRegex = /^\+[1-9]\d{1,14}$/;
    if (!phoneRegex.test(formattedPhone)) {
      return res.status(400).json({
        message: "Invalid phone number format. Please include country code (e.g., +1234567890)",
      });
    }

    // Send WhatsApp message
    const result = await sendWhatsAppMessage(formattedPhone, message.trim());

    if (!result.success) {
      console.error("Failed to send WhatsApp message:", result.error);
      return res.status(400).json({
        message: result.error || "Failed to send message",
      });
    }

    // Save message to database
    let isFirstMessage = false;
    try {
      const businessPhone = process.env.WHATSAPP_PHONE_NUMBER || 
                           process.env.WHATSAPP_PHONE_NUMBER_ID || 
                           formattedPhone;

      // Check if this is the first message from this phone number (widget_client source)
      // Widget client messages are stored with: to = client phone, source = "widget_client"
      const existingMessages = await withRetry(async () => {
        return await prisma.whatsAppMessage.findFirst({
          where: {
            to: formattedPhone,
            source: "widget_client",
          },
          orderBy: { createdAt: "asc" },
        });
      });

      // If no existing widget_client messages found, this is the first message
      isFirstMessage = !existingMessages;

      await withRetry(async () => {
        return await prisma.whatsAppMessage.create({
          data: {
            messageId: result.messageId || `public_${Date.now()}`,
            from: businessPhone,
            to: formattedPhone,
            text: message.trim(),
            type: "TEXT",
            direction: "OUTGOING",
            status: "SENT",
            source: "widget_client", // Mark as sent from widget by client
          },
        });
      });

      // Create or update contact with widget source identifier
      await withRetry(async () => {
        return await prisma.whatsAppContact.upsert({
          where: { phoneNumber: formattedPhone },
          update: {
            lastMessageAt: new Date(),
            source: "widget", // Mark as widget conversation - always set to widget for widget-initiated conversations
          },
          create: {
            phoneNumber: formattedPhone,
            name: formattedPhone, // Default name to phone number
            lastMessageAt: new Date(),
            source: "widget", // Mark as widget conversation
          },
        });
      });
    } catch (dbError: any) {
      console.error("Error saving message to database:", dbError);
      // Don't fail the request if database save fails
      // The message was sent successfully via WhatsApp
    }

    // Send auto-reply only for first message
    if (isFirstMessage) {
      try {
        // Get auto-reply settings from database
        const autoReplySettings = await getAutoReplySettings();
        
        // Check if Widget auto-reply is enabled
        if (autoReplySettings.widgetEnabled) {
          // Get auto-reply message from settings or use default
          const defaultMessage = `Thank you for contacting us! We've received your message and will get back to you shortly. 😊\n^${autoReplySettings.adminAssistantName.split(" ")[0]}`;
          const messageTemplate = autoReplySettings.widgetMessage || defaultMessage;
          
          // Format message with admin name
          const autoReplyMessage = formatAutoReplyMessage(messageTemplate, autoReplySettings.adminAssistantName);
          
          // Send auto-reply via WhatsApp
          const autoReplyResult = await sendWhatsAppMessage(formattedPhone, autoReplyMessage);
          
          if (autoReplyResult.success) {
          // Save auto-reply to database
          try {
            const businessPhone = process.env.WHATSAPP_PHONE_NUMBER || 
                                 process.env.WHATSAPP_PHONE_NUMBER_ID || 
                                 formattedPhone;
            
            await withRetry(async () => {
              return await prisma.whatsAppMessage.create({
                data: {
                  messageId: autoReplyResult.messageId || `auto_reply_${Date.now()}`,
                  from: businessPhone,
                  to: formattedPhone,
                  text: autoReplyMessage,
                  type: "TEXT",
                  direction: "OUTGOING", // Outgoing from business to client
                  status: "SENT",
                  source: "admin", // Mark as admin auto-reply (will appear on left in widget)
                },
              });
            });
            
            // Update contact's last message time
            await withRetry(async () => {
              return await prisma.whatsAppContact.update({
                where: { phoneNumber: formattedPhone },
                data: { lastMessageAt: new Date() },
              });
            });
            
            console.log("✅ Auto-reply sent successfully for first widget message");
          } catch (dbError: any) {
            console.error("Error saving auto-reply to database:", dbError);
            // Don't fail - auto-reply was sent successfully
          }
          } else {
            console.error("Failed to send auto-reply:", autoReplyResult.error);
            // Don't fail the main request if auto-reply fails
          }
        } else {
          console.log("ℹ️ Widget auto-reply is disabled in settings, skipping...");
        }
      } catch (autoReplyError: any) {
        console.error("Error sending auto-reply:", autoReplyError);
        // Don't fail the main request if auto-reply fails
      }
    }

    // Send notification to admin phone number
    const notificationPhone = "+263713147736";
    if (notificationPhone) {
      console.log("📱 Sending widget message notification to:", notificationPhone);
      
      // Try to get contact name from database
      let contactName = formattedPhone;
      try {
        const contact = await prisma.whatsAppContact.findUnique({
          where: { phoneNumber: formattedPhone },
          select: { name: true },
        });
        if (contact?.name) {
          contactName = contact.name;
        }
      } catch (err) {
        // Silently fail - contact lookup is optional
        console.log("ℹ️ Could not fetch contact name for notification");
      }
      
      // Format notification message with widget indicator
      let notificationText = `🌐 *New Message from Website Widget*\n\n`;
      notificationText += `*From:* ${contactName}\n`;
      notificationText += `*Phone:* ${formattedPhone}\n\n`;
      
      const truncatedMessage = message.trim().length > 200
        ? message.trim().substring(0, 200) + "..."
        : message.trim();
      notificationText += `*Message:*\n${truncatedMessage}\n\n`;
      
      // Get dashboard URL - use http://lastte.com
      const dashboardUrl = "http://lastte.com";
      
      notificationText += `💬 Reply: ${dashboardUrl}/admin/whatsapp-chat?phone=${encodeURIComponent(formattedPhone)}`;
      
      const notificationMessage = notificationText;

      // Send notification asynchronously (non-blocking)
      sendWhatsAppMessage(notificationPhone, notificationMessage)
        .then((notificationResult) => {
          if (notificationResult.success) {
            console.log("✅ Widget message notification sent successfully:", notificationResult.messageId);
          } else {
            console.error("❌ Widget message notification failed:", notificationResult.error);
          }
        })
        .catch((error) => {
          // Log error but don't fail the request
          console.error("❌ Failed to send widget message notification:", error);
        });
    }

    return res.status(200).json({
      success: true,
      messageId: result.messageId,
      message: "Message sent successfully",
    });
  } catch (error: any) {
    console.error("Error in public WhatsApp send:", error);
    return res.status(500).json({
      message: "Internal server error",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
}

