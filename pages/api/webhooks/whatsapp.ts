import { NextApiRequest, NextApiResponse } from "next";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { sendWhatsAppMessage, formatMessageNotification } from "@/lib/whatsapp";
import { getAutoReplySettings, formatAutoReplyMessage } from "@/lib/auto-reply";

// Track last notification time to prevent spam
const lastNotificationTime = new Map<string, number>();
const NOTIFICATION_COOLDOWN = 60000; // 1 minute cooldown between notifications for same contact

// Verify webhook signature for security
function verifySignature(
  payload: string,
  signature: string,
  secret: string
): boolean {
  if (!secret) {
    console.warn("⚠️ Cannot verify signature: secret not provided");
    return false;
  }
  if (!signature) {
    console.warn("⚠️ Cannot verify signature: signature not provided");
    return false;
  }
  
  // Remove 'sha256=' prefix if present
  const cleanSignature = signature.replace(/^sha256=/, '');
  
  const hash = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("hex");
  
  const isValid = hash === cleanSignature;
  
  if (!isValid) {
    console.warn("⚠️ Signature mismatch:");
    console.warn("  Expected hash:", hash);
    console.warn("  Received signature:", cleanSignature);
  }
  
  return isValid;
}

// Disable body parsing for webhook signature verification
export const config = {
  api: {
    bodyParser: {
      sizeLimit: '1mb',
    },
  },
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  // Log all incoming requests for debugging
  console.log(`\n🔔 Webhook ${req.method} request received at ${new Date().toISOString()}`);
  console.log(`📍 URL: ${req.url}`);
  console.log(`🔑 Query params:`, req.query);
  console.log(`🌐 Host: ${req.headers.host}`);
  console.log(`🔗 Full URL: ${req.headers['x-forwarded-proto'] || 'http'}://${req.headers.host}${req.url}`);

  // Handle GET request (webhook verification by Meta)
  if (req.method === "GET") {
    const mode = req.query["hub.mode"];
    const token = req.query["hub.verify_token"];
    const challenge = req.query["hub.challenge"];

    const webhookToken = process.env.WHATSAPP_WEBHOOK_TOKEN;

    console.log("🔍 Webhook verification attempt:");
    console.log("  Mode:", mode);
    console.log("  Received token:", token ? "RECEIVED" : "NOT RECEIVED");
    console.log("  Expected token:", webhookToken ? "SET" : "NOT SET");
    console.log("  Challenge:", challenge);

    if (!webhookToken) {
      console.error("❌ WHATSAPP_WEBHOOK_TOKEN is not set in environment variables");
      return res.status(500).send("Webhook token not configured");
    }

    // Verify token matches your secret
    if (mode === "subscribe" && token === webhookToken) {
      console.log("✅ Webhook verified successfully!");
      console.log("✅ Returning challenge:", challenge);
      return res.status(200).send(challenge);
    } else {
      console.error("❌ Webhook verification failed");
      console.error("  Mode match:", mode === "subscribe");
      console.error("  Token match:", token === webhookToken);
      if (token && webhookToken) {
        console.error("  Token lengths - Received:", token.length, "Expected:", webhookToken.length);
      }
      return res.status(403).send("Forbidden");
    }
  }

  // Handle POST request (incoming messages/statuses)
  if (req.method === "POST") {
    console.log("\n📥 Webhook POST received");
    console.log("📋 Request details:");
    console.log("  Headers:", JSON.stringify(req.headers, null, 2));
    console.log("  Body type:", typeof req.body);
    console.log("  Body:", JSON.stringify(req.body, null, 2));
    
    // Check if body is empty or malformed
    if (!req.body) {
      console.error("❌ Request body is empty or undefined!");
      return res.status(400).send("Bad Request: Empty body");
    }

    const signature = req.headers["x-hub-signature-256"] as string;
    const appSecret = process.env.WHATSAPP_APP_SECRET;

    // Verify webhook signature if app secret is set
    if (appSecret && signature) {
      const body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
      const signatureWithoutPrefix = signature.replace(/^sha256=/, '');
      
      if (!verifySignature(body, signatureWithoutPrefix, appSecret)) {
        console.error("❌ Invalid webhook signature");
        console.error("  This might be a test request or signature mismatch");
        console.error("  Continuing anyway for debugging (remove in production)");
        // For debugging: continue processing even if signature fails
        // In production, you might want to return 403 here
        // return res.status(403).send("Invalid signature");
      } else {
        console.log("✅ Webhook signature verified");
      }
    } else {
      console.log("⚠️ Skipping signature verification");
      console.log("  WHATSAPP_APP_SECRET:", appSecret ? "SET" : "NOT SET");
      console.log("  Signature header:", signature ? "PRESENT" : "MISSING");
    }

    const data = req.body;

    try {
      // Handle different webhook types
      if (data.object === "whatsapp_business_account") {
        console.log("✅ Valid WhatsApp webhook payload");
        console.log("📊 Entry count:", data.entry?.length || 0);
        
        if (!data.entry || data.entry.length === 0) {
          console.warn("⚠️ Webhook payload has no entries");
          return res.status(200).send("OK"); // Still return 200 to Meta
        }
        
        for (const entry of data.entry || []) {
          console.log("📦 Processing entry:", entry.id);
          console.log("📦 Entry changes count:", entry.changes?.length || 0);
          
          if (!entry.changes || entry.changes.length === 0) {
            console.warn("⚠️ Entry has no changes");
            continue;
          }
          
          for (const change of entry.changes || []) {
            console.log("🔄 Processing change - Field:", change.field);
            console.log("🔄 Change value:", JSON.stringify(change.value, null, 2));
            
            if (change.field === "messages") {
              console.log("📨 Handling messages...");
              if (change.value) {
                await handleMessages(change.value);
              } else {
                console.warn("⚠️ Change value is empty for messages field");
              }
            } else if (change.field === "message_status") {
              console.log("📊 Handling message status...");
              if (change.value) {
                await handleMessages(change.value);
              } else {
                console.warn("⚠️ Change value is empty for message_status field");
              }
            } else {
              console.log("ℹ️ Unhandled change field:", change.field);
            }
          }
        }
      } else {
        console.log("⚠️ Unknown webhook object type:", data.object);
        console.log("📋 Full payload:", JSON.stringify(data, null, 2));
      }

      console.log("✅ Webhook processed successfully");
      return res.status(200).send("OK");
    } catch (error: any) {
      console.error("❌ Error processing webhook:", error);
      console.error("❌ Error message:", error.message);
      console.error("❌ Error stack:", error.stack);
      // Still return 200 to Meta to prevent retries
      return res.status(200).send("OK");
    }
  }

  return res.status(405).send("Method not allowed");
}

// Handle incoming messages and status updates
async function handleMessages(value: any) {
  console.log("📬 handleMessages called with value:", JSON.stringify(value, null, 2));
  
  if (!value) {
    console.warn("⚠️ handleMessages received null/undefined value");
    return;
  }
  
  // Handle incoming messages
  if (value.messages && Array.isArray(value.messages)) {
    console.log(`📨 Found ${value.messages.length} message(s)`);
    for (const message of value.messages) {
      await handleIncomingMessage(message);
    }
  } else {
    console.log("ℹ️ No messages array in value");
  }

  // Handle message status updates (sent, delivered, read)
  if (value.statuses && Array.isArray(value.statuses)) {
    console.log(`📊 Found ${value.statuses.length} status update(s)`);
    for (const status of value.statuses) {
      await handleMessageStatus(status);
    }
  } else {
    console.log("ℹ️ No statuses array in value");
  }
}

// Process incoming message from client
async function handleIncomingMessage(message: any) {
  try {
    console.log("📨 Processing incoming message:", JSON.stringify(message, null, 2));
    
    const from = message.from; // Client's phone number
    const messageId = message.id;
    const timestamp = new Date(parseInt(message.timestamp) * 1000);
    const type = message.type || "TEXT";
    let text = "";
    let mediaUrl = null;

    console.log(`Message details: from=${from}, id=${messageId}, type=${type}`);

    // Extract text or media based on message type
    // WhatsApp sends text as UTF-8 strings, which should preserve emojis
    if (type === "text") {
      text = message.text?.body || "";
      // Log raw WhatsApp text to see what we're receiving
      if (message.text?.body) {
        console.log("📥 Raw WhatsApp text.body:", message.text.body);
        console.log("📥 Raw WhatsApp text.body (JSON):", JSON.stringify(message.text.body));
        console.log("📥 Raw WhatsApp text.body (hex):", Buffer.from(message.text.body, 'utf8').toString('hex'));
      }
    } else if (type === "image") {
      text = message.image?.caption || "";
      mediaUrl = message.image?.id || null;
    } else if (type === "document") {
      text = message.document?.caption || message.document?.filename || "";
      mediaUrl = message.document?.id || null;
    } else if (type === "audio") {
      text = "Audio message";
      mediaUrl = message.audio?.id || null;
    } else if (type === "video") {
      text = message.video?.caption || "Video message";
      mediaUrl = message.video?.id || null;
    }
    
    // Log the text to verify emojis are received (for debugging)
    if (text && text.length > 0) {
      console.log(`📝 Message text (length: ${text.length}):`, text);
      console.log(`📝 Message text (JSON):`, JSON.stringify(text));
      console.log(`📝 Message text (hex):`, Buffer.from(text, 'utf8').toString('hex'));
      
      // Check if text contains emojis
      const emojiRegex = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]|[\u{1F600}-\u{1F64F}]|[\u{1F680}-\u{1F6FF}]|[\u{1F1E0}-\u{1F1FF}]/gu;
      const emojiMatches = text.match(emojiRegex);
      if (emojiMatches && emojiMatches.length > 0) {
        console.log("✅ Emojis detected in message text!");
        console.log("✅ Emoji characters found:", emojiMatches);
        console.log("✅ Emoji count:", emojiMatches.length);
      } else {
        console.log("❌ No emojis detected in message text");
        console.log("❌ Text character codes:", Array.from(text).map(c => c.charCodeAt(0).toString(16)));
      }
    }

    // Normalize phone number for checks
    let normalizedFrom = from.replace(/\s+/g, "");
    if (!normalizedFrom.startsWith("+")) {
      normalizedFrom = `+${normalizedFrom}`;
    }

    // Check if this is the first Direct WhatsApp INCOMING message BEFORE saving
    // Only check for INCOMING messages with source "whatsapp" (not widget, not admin replies)
    // Check multiple phone number formats to handle variations
    let isFirstDirectWhatsAppMessage = false;
    if (prisma.whatsAppMessage) {
      try {
        // Create phone number variations to match deletion logic
        const phoneVariations: string[] = [normalizedFrom];
        if (normalizedFrom.startsWith("+")) {
          phoneVariations.push(normalizedFrom.substring(1));
        } else {
          phoneVariations.push(`+${normalizedFrom}`);
        }
        
        // Check for existing INCOMING messages with any phone number variation
        const existingIncomingMessages = await prisma.whatsAppMessage.findFirst({
          where: {
            AND: [
              {
                OR: phoneVariations.map(phoneVar => ({ from: phoneVar })),
              },
              {
                source: "whatsapp",
              },
              {
                direction: "INCOMING", // Only check incoming messages from the client
              },
            ],
          },
          orderBy: { createdAt: "asc" },
        });

        // If no existing Direct WhatsApp INCOMING messages found, this is the first one
        isFirstDirectWhatsAppMessage = !existingIncomingMessages;
        
        console.log(`🔍 First message check for ${normalizedFrom}:`, {
          isFirst: isFirstDirectWhatsAppMessage,
          phoneVariations: phoneVariations,
          existingMessage: existingIncomingMessages ? {
            id: existingIncomingMessages.id,
            from: existingIncomingMessages.from,
            source: existingIncomingMessages.source,
            direction: existingIncomingMessages.direction,
          } : null,
        });
      } catch (checkError: any) {
        console.error("❌ Error checking for first message:", checkError);
        console.error("   Error stack:", checkError?.stack);
        // Default to false if check fails (safer - won't send duplicate auto-replies)
        isFirstDirectWhatsAppMessage = false;
      }
    }

    // Save message to database (if model exists)
    if (prisma.whatsAppMessage) {
      try {
        const savedMessage = await prisma.whatsAppMessage.create({
          data: {
            messageId,
            from,
            to: process.env.WHATSAPP_PHONE_NUMBER_ID || "",
            text: text || null,
            type: type.toUpperCase() as any,
            direction: "INCOMING",
            mediaUrl,
            timestamp,
            source: "whatsapp", // Mark as received via WhatsApp webhook
          },
        });
        console.log(`✅ Message saved to database: ${savedMessage.id}`);
        console.log(`📨 New message from ${from}: ${text || type}`);
        console.log(`📝 Saved text in DB:`, savedMessage.text);
        console.log(`📝 Saved text (JSON):`, JSON.stringify(savedMessage.text));
        
        // Verify emojis are in saved message
        if (savedMessage.text) {
          const emojiRegex = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]|[\u{1F600}-\u{1F64F}]|[\u{1F680}-\u{1F6FF}]|[\u{1F1E0}-\u{1F1FF}]/gu;
          const emojiMatches = savedMessage.text.match(emojiRegex);
          if (emojiMatches && emojiMatches.length > 0) {
            console.log("✅ Emojis confirmed in saved database record!");
            console.log("✅ Saved emojis:", emojiMatches);
          } else {
            console.log("❌ Emojis lost during database save!");
            console.log("❌ Original text had emojis:", text.match(emojiRegex));
            console.log("❌ Saved text character codes:", Array.from(savedMessage.text).map(c => c.charCodeAt(0).toString(16)));
          }
        }

        // Create or update contact with "whatsapp" source (for direct WhatsApp messages)
        if (prisma.whatsAppContact) {
          try {
            // Check if contact already exists to preserve widget source
            const existingContact = await prisma.whatsAppContact.findUnique({
              where: { phoneNumber: normalizedFrom },
              select: { source: true },
            });

            await prisma.whatsAppContact.upsert({
              where: { phoneNumber: normalizedFrom },
              update: {
                lastMessageAt: timestamp,
                // Preserve "widget" source if it exists, otherwise set to "whatsapp"
                source: existingContact?.source === "widget" ? "widget" : "whatsapp",
              },
              create: {
                phoneNumber: normalizedFrom,
                name: normalizedFrom, // Default name
                lastMessageAt: timestamp,
                source: "whatsapp", // Mark as direct WhatsApp conversation
              },
            });
          } catch (contactError: any) {
            // Don't fail the whole process if contact creation fails
            console.error("Error creating/updating contact:", contactError);
          }
        }
      } catch (dbError: any) {
        console.error("❌ Error saving message to database:", dbError);
        throw dbError;
      }
    } else {
      console.warn("⚠️ WhatsAppMessage model not found. Message not saved to database.");
      console.log(`📨 New message from ${from}: ${text || type} (not saved)`);
    }

    // Send notification to admin phone number (non-blocking, same as leads)
    console.log("📞 Triggering admin notification...");
    console.log(`   From: ${from}`);
    console.log(`   Message: ${text || type}`);
    console.log(`   Type: ${type}`);
    
    // Call notification function (non-blocking)
    sendAdminNotification(from, text || type, type)
      .catch((error) => {
        console.error("❌ Error in sendAdminNotification:", error);
        console.error("   Error stack:", error?.stack);
      });

    // Send auto-reply for Direct WhatsApp Conversations (only first message)
    // Also verify that this is actually a Direct WhatsApp conversation (not widget)
    if (isFirstDirectWhatsAppMessage) {
      try {
        // Double-check: Verify contact source is "whatsapp" (not "widget")
        // Widget conversations have their own auto-reply in /api/whatsapp/public/send.ts
        let shouldSendAutoReply = true;
        let contactSource = "whatsapp"; // Default to whatsapp for new contacts
        
        if (prisma.whatsAppContact) {
          try {
            const contact = await prisma.whatsAppContact.findUnique({
              where: { phoneNumber: normalizedFrom },
              select: { source: true },
            });
            
            if (contact) {
              contactSource = contact.source || "whatsapp";
              // Only send auto-reply if contact source is "whatsapp" (not "widget")
              // If contact doesn't exist yet, it will be created as "whatsapp" below
              if (contactSource === "widget") {
                shouldSendAutoReply = false;
                console.log(`ℹ️ Skipping auto-reply - contact source is "widget" (not "whatsapp")`);
              }
            }
          } catch (contactCheckError: any) {
            console.error("Error checking contact source:", contactCheckError);
            // Default to sending auto-reply if check fails
          }
        }

        if (shouldSendAutoReply) {
          // Get auto-reply settings from database
          const autoReplySettings = await getAutoReplySettings();
          
          // Check if Direct WhatsApp auto-reply is enabled
          if (!autoReplySettings.directWhatsAppEnabled) {
            console.log("ℹ️ Direct WhatsApp auto-reply is disabled in settings, skipping...");
            return;
          }

          console.log("📨 First Direct WhatsApp message detected, sending auto-reply...");
          console.log(`   Phone: ${normalizedFrom}`);
          console.log(`   Contact source: ${contactSource}`);
          
          // Get auto-reply message from settings or use default
          const defaultMessage = `Thank you for contacting LASTTE! We've received your message and will get back to you shortly. 😊\n\nVisit us at: lastte.com\n^${autoReplySettings.adminAssistantName.split(" ")[0]}`;
          const messageTemplate = autoReplySettings.directWhatsAppMessage || defaultMessage;
          
          // Format message with admin name
          const autoReplyMessage = formatAutoReplyMessage(messageTemplate, autoReplySettings.adminAssistantName);

          console.log(`📤 Sending auto-reply to ${normalizedFrom}...`);
          console.log(`📝 Auto-reply message: ${autoReplyMessage}`);

          // Send auto-reply via WhatsApp
          const autoReplyResult = await sendWhatsAppMessage(normalizedFrom, autoReplyMessage);

          if (autoReplyResult.success) {
            console.log("✅ Auto-reply sent successfully for first Direct WhatsApp message");
            console.log(`   Message ID: ${autoReplyResult.messageId}`);
            
            // Save auto-reply to database
            try {
              const businessPhone = process.env.WHATSAPP_PHONE_NUMBER_ID || "";
              await prisma.whatsAppMessage.create({
                data: {
                  messageId: autoReplyResult.messageId || `auto_reply_${Date.now()}`,
                  from: businessPhone,
                  to: normalizedFrom,
                  text: autoReplyMessage,
                  type: "TEXT",
                  direction: "OUTGOING",
                  timestamp: new Date(),
                  source: "admin", // Mark as admin auto-reply
                },
              });
              console.log("✅ Auto-reply saved to database");
            } catch (dbError: any) {
              console.error("❌ Error saving auto-reply to database:", dbError);
              // Don't fail - auto-reply was sent successfully
            }
          } else {
            console.error("❌ Failed to send auto-reply:", autoReplyResult.error);
            console.error(`   Error code: ${autoReplyResult.errorCode || "N/A"}`);
            // Don't fail the main request if auto-reply fails
          }
        }
      } catch (autoReplyError: any) {
        console.error("❌ Error sending auto-reply:", autoReplyError);
        console.error("   Error stack:", autoReplyError?.stack);
        // Don't fail the main request if auto-reply fails
      }
    } else {
      console.log("ℹ️ Not the first Direct WhatsApp message, skipping auto-reply");
    }
  } catch (error: any) {
    console.error("Error handling incoming message:", error);
    // Don't throw - we still want to return 200 to Meta
  }
}

  // Handle message status updates
async function handleMessageStatus(status: any) {
  try {
    const messageId = status.id;
    const statusValue = status.status.toUpperCase(); // sent, delivered, read, failed

    // Update message status in database (if model exists)
    if (prisma.whatsAppMessage) {
      await prisma.whatsAppMessage.updateMany({
        where: { messageId },
        data: { status: statusValue as any },
      });
    }

    console.log(`📊 Message ${messageId} status: ${statusValue}`);
  } catch (error: any) {
    console.error("Error handling message status:", error);
  }
}

// Send notification to admin phone number when new message arrives
async function sendAdminNotification(
  fromPhone: string,
  messageText: string,
  messageType: string
) {
  console.log("\n🔔 sendAdminNotification called");
  console.log(`  From: ${fromPhone}`);
  console.log(`  Message: ${messageText}`);
  console.log(`  Type: ${messageType}`);
  
  const adminPhone = process.env.WHATSAPP_ADMIN_PHONE;
  
  console.log(`  Admin phone configured: ${adminPhone ? "YES" : "NO"}`);
  if (adminPhone) {
    console.log(`  Admin phone value: ${adminPhone}`);
  }
  
  if (!adminPhone) {
    console.error("❌ WHATSAPP_ADMIN_PHONE not set. Skipping admin notification.");
    console.error("   Please add WHATSAPP_ADMIN_PHONE=+263713147736 to your .env.local file");
    return;
  }

  // Check cooldown to prevent spam notifications
  const now = Date.now();
  const lastNotification = lastNotificationTime.get(fromPhone);
  if (lastNotification && now - lastNotification < NOTIFICATION_COOLDOWN) {
    const remainingCooldown = Math.ceil((NOTIFICATION_COOLDOWN - (now - lastNotification)) / 1000);
    console.log(`⏸️ Skipping notification for ${fromPhone} (cooldown active, ${remainingCooldown}s remaining)`);
    console.log(`   Last notification: ${new Date(lastNotification).toISOString()}`);
    console.log(`   Current time: ${new Date(now).toISOString()}`);
    console.log(`   Time difference: ${now - lastNotification}ms (cooldown: ${NOTIFICATION_COOLDOWN}ms)`);
    return;
  }

  // Update last notification time BEFORE sending (to prevent duplicate sends)
  lastNotificationTime.set(fromPhone, now);
  console.log(`✅ Cooldown check passed, proceeding with notification`);
  console.log(`   Updated last notification time: ${new Date(now).toISOString()}`);

  // Get contact name if available
  let contactName = fromPhone;
  try {
    if (prisma.whatsAppContact) {
      // Normalize phone number for lookup
      let normalizedPhone = fromPhone.replace(/\s+/g, "");
      if (!normalizedPhone.startsWith("+")) {
        normalizedPhone = `+${normalizedPhone}`;
      }

      const contact = await prisma.whatsAppContact.findUnique({
        where: { phoneNumber: normalizedPhone },
      });
      
      if (contact) {
        contactName = contact.name;
        console.log(`  Contact name found: ${contactName}`);
      } else {
        console.log(`  No contact name found, using phone number`);
      }
    }
  } catch (err) {
    // Silently fail - contact lookup is optional
    console.log("ℹ️ Could not fetch contact name for notification:", err);
  }

  // Format notification message using the same system as leads
  const notificationMessage = formatMessageNotification({
    contactName,
    phoneNumber: fromPhone,
    messageText: messageText || "",
    messageType,
  });

  console.log(`📤 Sending notification to ${adminPhone}`);
  console.log(`📝 Notification message:`, notificationMessage);

  // Send notification (non-blocking, same pattern as leads)
  sendWhatsAppMessage(adminPhone, notificationMessage)
    .then((result) => {
      if (result.success) {
        console.log("✅ WhatsApp notification sent successfully:", result.messageId);
        console.log("📱 Message should arrive shortly. If not received, check 24-hour window restriction.");
      } else {
        console.error("❌ WhatsApp notification failed:", result.error);
        if (result.error?.includes("24-hour window") || result.errorCode === 131047) {
          console.error("⚠️ IMPORTANT: The recipient must message your business WhatsApp number first!");
          console.error(`   Business Number: ${process.env.WHATSAPP_PHONE_NUMBER_ID || "Not set"}`);
          console.error("   Or use pre-approved template messages instead of free-form text.");
        }
        if (result.error?.includes("Permission denied") || result.error?.includes("permission") || result.errorCode === 10) {
          console.error("⚠️ PERMISSIONS ERROR: Your access token needs 'whatsapp_business_messaging' permission.");
          console.error("   See WHATSAPP_PERMISSIONS_FIX.md for instructions to generate a new token.");
        }
        if (result.errorCode === 190) {
          console.error("⚠️ INVALID ACCESS TOKEN: Your WHATSAPP_ACCESS_TOKEN may have expired or is invalid.");
        }
      }
    })
    .catch((error) => {
      // Log error but don't fail the request
      console.error("❌ Failed to send WhatsApp notification:", error);
    });
}

// Optional: Auto-reply function
async function sendAutoReply(phoneNumber: string, message: string) {
  const lowerMessage = message.toLowerCase();

  // Simple auto-reply logic
  if (lowerMessage.includes("hello") || lowerMessage.includes("hi")) {
    await sendWhatsAppMessage(
      phoneNumber,
      "Hello! Thanks for reaching out to LASTTE. How can we help you today?"
    );
  } else if (lowerMessage.includes("quote") || lowerMessage.includes("price")) {
    await sendWhatsAppMessage(
      phoneNumber,
      "Thanks for your interest! Our team will send you a quote shortly. For immediate assistance, visit https://lastte.com/contact"
    );
  }
}

