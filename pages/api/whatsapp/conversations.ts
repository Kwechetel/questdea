import { NextApiRequest, NextApiResponse } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "../auth/[...nextauth]";
import { prisma, withRetry } from "@/lib/prisma";
import { Role } from "@prisma/client";
import { verifyAdminAccess } from "@/lib/api-auth";

// GET /api/whatsapp/conversations - Get all conversations (admin only)
// Query params: ?archived=true to get archived conversations
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  // Verify user has WhatsApp access (any admin role)
  const session = await verifyAdminAccess(req, res);
  if (!session) return;

  if (req.method === "GET") {
    const showArchived = req.query.archived === "true";
    try {
      // Check if WhatsAppMessage model exists in Prisma Client
      if (!prisma.whatsAppMessage) {
        console.warn("WhatsAppMessage model not found. Please run 'npx prisma generate' and restart your dev server.");
        return res.status(200).json([]);
      }

      // Get all messages and group by client phone number
      // For incoming: from = client, to = business
      // For outgoing: from = business, to = client
      // Optimize: Get only necessary fields and limit to recent messages for performance
      let allMessages: any[] = [];
      try {
        allMessages = await withRetry(async () => {
          return await prisma.whatsAppMessage.findMany({
            select: {
              id: true,
              from: true,
              to: true,
              text: true,
              type: true,
              direction: true,
              timestamp: true,
              source: true, // Include source for filtering
            },
            orderBy: { timestamp: "desc" },
            // Reduce limit to 300 messages to prevent connection pool exhaustion
            // This should be enough for most use cases (last 300 messages across all conversations)
            take: 300,
          });
        }, 2, 1000); // 2 retries with 1000ms initial delay (reduced retries to fail faster)
      } catch (dbError: any) {
        // Handle database connection errors
        console.error("Database error in conversations endpoint:", {
          code: dbError.code,
          message: dbError.message,
          meta: dbError.meta,
        });
        
        // Handle connection pool timeout (P2024)
        if (dbError.code === "P2024" || dbError.message?.includes("connection pool") || dbError.message?.includes("Timed out fetching")) {
          return res.status(503).json({ 
            message: "Database connection pool exhausted. Please try again in a moment.",
            error: "CONNECTION_POOL_TIMEOUT",
            hint: "The database is handling too many requests. Wait a few seconds and try again."
          });
        }
        
        if (dbError.code === "P1001" || dbError.message?.includes("Can't reach database server")) {
          return res.status(503).json({ 
            message: "Database connection failed. Please check your database connection or if the database server is running.",
            error: "DATABASE_CONNECTION_ERROR",
            hint: "If using Neon, make sure you're using the connection pooler URL (ends with ?pgbouncer=true) or the pooled connection string."
          });
        }
        
        // Handle timeout errors
        if (dbError.code === "P1008" || dbError.message?.includes("timeout") || dbError.message?.includes("Operation timed out")) {
          return res.status(504).json({ 
            message: "Database query timed out. The query may be too large. Try again or contact support.",
            error: "QUERY_TIMEOUT"
          });
        }
        
        throw dbError; // Re-throw other errors
      }

      // Early return if no messages
      if (allMessages.length === 0) {
        return res.status(200).json([]);
      }

      // Helper function to normalize phone numbers
      const normalizePhone = (phone: string): string => {
        if (!phone) return phone;
        // Remove all spaces and ensure consistent format
        let normalized = phone.replace(/\s+/g, "").trim();
        // Ensure it starts with +
        if (!normalized.startsWith("+")) {
          normalized = `+${normalized}`;
        }
        return normalized;
      };

      // Group by client phone number (the "other" party in the conversation)
      const conversationMap = new Map<string, any[]>();
      
      allMessages.forEach((msg) => {
        // Determine client phone number based on message direction
        const rawClientPhone = msg.direction === "INCOMING" ? msg.from : msg.to;
        // Normalize phone number to prevent duplicates
        const clientPhone = normalizePhone(rawClientPhone);
        
        if (!conversationMap.has(clientPhone)) {
          conversationMap.set(clientPhone, []);
        }
        conversationMap.get(clientPhone)!.push(msg);
      });

      // Get contacts for phone numbers
      const phoneNumbers = Array.from(conversationMap.keys());
      let contacts: any[] = [];
      
      if (prisma.whatsAppContact) {
        try {
          // Normalize phone numbers for matching (ensure they all have + prefix)
          const normalizedPhoneNumbers = phoneNumbers.map(phone => {
            let normalized = phone.replace(/\s+/g, "");
            if (!normalized.startsWith("+")) {
              normalized = `+${normalized}`;
            }
            return normalized;
          });

          contacts = await withRetry(async () => {
            return await prisma.whatsAppContact.findMany({
              where: {
                phoneNumber: {
                  in: normalizedPhoneNumbers,
                },
              },
              select: {
                phoneNumber: true,
                name: true,
                isPinned: true,
                isArchived: true,
                lastReadAt: true,
                source: true,
              },
            });
          }, 3, 500);
        } catch (error: any) {
          // Handle case where table doesn't exist yet (P2021)
          if (error.code === "P2021") {
            console.warn("WhatsApp contacts table doesn't exist yet. Run migration: npx prisma migrate dev --name add_whatsapp_contacts");
            contacts = [];
          } else {
            console.error("Error fetching contacts:", error);
            contacts = [];
          }
        }
      }

      // Create a map that works with both normalized and non-normalized phone numbers
      const contactMap = new Map<string, any>();
      contacts.forEach(contact => {
        // Map the stored format
        contactMap.set(contact.phoneNumber, contact);
        // Also map variations (with/without +)
        if (contact.phoneNumber.startsWith("+")) {
          contactMap.set(contact.phoneNumber.substring(1), contact);
        } else {
          contactMap.set(`+${contact.phoneNumber}`, contact);
        }
      });

      // Get last message for each conversation
      const conversationsWithLastMessage = Array.from(conversationMap.entries()).map(([clientPhone, messages]) => {
        const lastMessage = messages[0]; // Already sorted by timestamp desc
        const incomingMessages = messages.filter(m => m.direction === "INCOMING");
        
        // Normalize phone number for contact lookup (clientPhone is already normalized from grouping)
        const normalizedClientPhone = normalizePhone(clientPhone);
        
        // Try multiple variations to find the contact
        const contact = contactMap.get(normalizedClientPhone) || 
                       contactMap.get(clientPhone) ||
                       contactMap.get(clientPhone.replace(/\s+/g, ""));

        // Calculate unread count based on lastReadAt
        let unreadCount = 0;
        if (contact?.lastReadAt) {
          unreadCount = incomingMessages.filter(msg => 
            new Date(msg.timestamp) > new Date(contact.lastReadAt!)
          ).length;
        } else {
          // If never read, all incoming messages are unread
          unreadCount = incomingMessages.length;
        }

        return {
          phoneNumber: normalizedClientPhone, // Use normalized phone number consistently
          contactName: contact?.name || null,
          lastMessage: lastMessage?.text || "Media message",
          lastMessageType: lastMessage?.type,
          lastMessageDirection: lastMessage?.direction,
          lastMessageTime: lastMessage?.timestamp,
          unreadCount,
          totalMessages: messages.length,
          isPinned: contact?.isPinned || false,
          isArchived: contact?.isArchived || false,
          lastReadAt: contact?.lastReadAt || null,
          source: contact?.source || "whatsapp", // "whatsapp" or "widget"
        };
      });

      // Filter conversations based on archived status
      let filteredConversations = showArchived
        ? conversationsWithLastMessage.filter((conv) => conv.isArchived)
        : conversationsWithLastMessage.filter((conv) => !conv.isArchived);

      // Deduplicate conversations by normalized phone number
      // If there are duplicates (same phone number in different formats), keep the one with the most recent message
      const deduplicatedMap = new Map<string, typeof filteredConversations[0]>();
      filteredConversations.forEach((conv) => {
        const normalizedPhone = normalizePhone(conv.phoneNumber);
        const existing = deduplicatedMap.get(normalizedPhone);
        
        if (!existing) {
          deduplicatedMap.set(normalizedPhone, conv);
        } else {
          // If duplicate found, keep the one with the most recent message
          const existingTime = new Date(existing.lastMessageTime).getTime();
          const currentTime = new Date(conv.lastMessageTime).getTime();
          if (currentTime > existingTime) {
            deduplicatedMap.set(normalizedPhone, conv);
          }
        }
      });

      // Convert back to array
      filteredConversations = Array.from(deduplicatedMap.values());

      // Sort: pinned first, then by last message time
      filteredConversations.sort((a, b) => {
        // Pinned conversations first
        if (a.isPinned && !b.isPinned) return -1;
        if (!a.isPinned && b.isPinned) return 1;
        // Then by last message time
        const timeA = new Date(a.lastMessageTime).getTime();
        const timeB = new Date(b.lastMessageTime).getTime();
        return timeB - timeA;
      });

      // Ensure UTF-8 encoding in response
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      return res.status(200).json(filteredConversations);
    } catch (error: any) {
      console.error("Error fetching conversations:", {
        code: error.code,
        message: error.message,
        stack: process.env.NODE_ENV === "development" ? error.stack : undefined,
      });
      
      // Handle database connection errors specifically
      if (error.code === "P1001" || error.message?.includes("Can't reach database server")) {
        return res.status(503).json({ 
          message: "Database connection failed. Please check your database connection or if the database server is running.",
          error: "DATABASE_CONNECTION_ERROR"
        });
      }
      
      // Handle timeout errors
      if (error.code === "P1008" || error.message?.includes("timeout") || error.message?.includes("Operation timed out")) {
        return res.status(504).json({ 
          message: "Database query timed out. The query may be too large. Try again or contact support.",
          error: "QUERY_TIMEOUT"
        });
      }
      
      return res.status(500).json({ 
        message: "Internal server error",
        error: process.env.NODE_ENV === "development" ? error.message : undefined,
      });
    }
  }

  return res.status(405).json({ message: "Method not allowed" });
}

