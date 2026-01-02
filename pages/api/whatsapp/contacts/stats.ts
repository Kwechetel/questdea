import { NextApiRequest, NextApiResponse } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "../../auth/[...nextauth]";
import { prisma } from "@/lib/prisma";
import { Role } from "@prisma/client";

// GET /api/whatsapp/contacts/stats - Get message statistics for contacts (optimized)
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "GET") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  // Verify admin access
  const session = await getServerSession(req, res, authOptions);
  if (!session || session.user.role !== Role.ADMIN) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  try {
    // Check if models exist
    if (!prisma.whatsAppMessage || !prisma.whatsAppContact) {
      return res.status(200).json({});
    }

    // Get all contacts
    const contacts = await prisma.whatsAppContact.findMany({
      select: {
        id: true,
        phoneNumber: true,
        isPinned: true,
        lastReadAt: true,
      },
    });

    // Normalize phone numbers and create a map
    const contactMap = new Map<string, any>();
    contacts.forEach(contact => {
      // Normalize phone number
      let normalized = contact.phoneNumber.replace(/\s+/g, "");
      if (!normalized.startsWith("+")) {
        normalized = `+${normalized}`;
      }
      
      // Store in map with multiple variations for matching
      contactMap.set(contact.phoneNumber, contact);
      contactMap.set(normalized, contact);
      if (contact.phoneNumber.startsWith("+")) {
        contactMap.set(contact.phoneNumber.substring(1), contact);
      } else {
        contactMap.set(`+${contact.phoneNumber}`, contact);
      }
    });

    // Get message counts per phone number using aggregation
    // This is much faster than loading all messages
    const messageStats = await prisma.whatsAppMessage.groupBy({
      by: ['from', 'to', 'direction'],
      _count: {
        id: true,
      },
      _max: {
        timestamp: true,
      },
    });

    // Build stats map: phoneNumber -> { messageCount, lastMessageDate, unreadCount }
    const statsMap = new Map<string, {
      messageCount: number;
      lastMessageDate: Date | null;
      unreadCount: number;
    }>();

    messageStats.forEach(stat => {
      // Determine client phone number based on direction
      const clientPhone = stat.direction === "INCOMING" ? stat.from : stat.to;
      
      // Normalize for matching
      let normalized = clientPhone.replace(/\s+/g, "");
      if (!normalized.startsWith("+")) {
        normalized = `+${normalized}`;
      }

      // Get or create stats entry
      if (!statsMap.has(clientPhone)) {
        statsMap.set(clientPhone, {
          messageCount: 0,
          lastMessageDate: null,
          unreadCount: 0,
        });
      }

      const stats = statsMap.get(clientPhone)!;
      stats.messageCount += stat._count.id;
      
      // Update last message date
      if (stat._max.timestamp) {
        const msgDate = new Date(stat._max.timestamp);
        if (!stats.lastMessageDate || msgDate > stats.lastMessageDate) {
          stats.lastMessageDate = msgDate;
        }
      }

      // Calculate unread count for incoming messages
      if (stat.direction === "INCOMING") {
        const contact = contactMap.get(clientPhone) || 
                       contactMap.get(normalized) ||
                       contactMap.get(clientPhone.replace(/\s+/g, ""));
        
        if (contact?.lastReadAt) {
          // Count messages after lastReadAt
          // We need to check each message, but we can optimize by getting count
          // For now, we'll estimate or fetch only unread messages
          // This is a simplified version - we count all incoming messages as potentially unread
          // The actual unread count will be calculated more accurately below
        }
      }
    });

    // For unread counts, batch queries for better performance
    // Get all unique phone number variations first
    const phoneVariations = new Set<string>();
    contacts.forEach(contact => {
      const normalized = contact.phoneNumber.replace(/\s+/g, "");
      const normalizedWithPlus = normalized.startsWith("+") ? normalized : `+${normalized}`;
      phoneVariations.add(contact.phoneNumber);
      phoneVariations.add(normalized);
      phoneVariations.add(normalizedWithPlus);
      phoneVariations.add(contact.phoneNumber.replace(/^\+/, ""));
      phoneVariations.add(normalized.replace(/^\+/, ""));
      phoneVariations.add(normalizedWithPlus.replace(/^\+/, ""));
    });

    // Get all incoming messages for these phone numbers in one query
    const allIncomingMessages = await prisma.whatsAppMessage.findMany({
      where: {
        from: { in: Array.from(phoneVariations) },
        direction: "INCOMING",
      },
      select: {
        from: true,
        timestamp: true,
      },
    });

    // Group by contact and calculate unread counts
    const unreadCounts = new Map<string, number>();
    
    contacts.forEach(contact => {
      const normalized = contact.phoneNumber.replace(/\s+/g, "");
      const normalizedWithPlus = normalized.startsWith("+") ? normalized : `+${normalized}`;
      const variations = [
        contact.phoneNumber,
        normalized,
        normalizedWithPlus,
        contact.phoneNumber.replace(/^\+/, ""),
        normalized.replace(/^\+/, ""),
        normalizedWithPlus.replace(/^\+/, ""),
      ];

      let unreadCount = 0;
      allIncomingMessages.forEach(msg => {
        if (variations.includes(msg.from)) {
          if (!contact.lastReadAt || new Date(msg.timestamp) > contact.lastReadAt) {
            unreadCount++;
          }
        }
      });
      
      unreadCounts.set(contact.phoneNumber, unreadCount);
    });

    // Build result: contact phoneNumber -> stats
    const result: Record<string, {
      messageCount: number;
      lastMessageDate: string | null;
      unreadCount: number;
    }> = {};

    contacts.forEach(contact => {
      const stats = statsMap.get(contact.phoneNumber) || {
        messageCount: 0,
        lastMessageDate: null,
        unreadCount: 0,
      };
      
      result[contact.phoneNumber] = {
        messageCount: stats.messageCount,
        lastMessageDate: stats.lastMessageDate?.toISOString() || null,
        unreadCount: unreadCounts.get(contact.phoneNumber) || 0,
      };
    });

    return res.status(200).json(result);
  } catch (error: any) {
    console.error("Error fetching contact stats:", error);
    
    if (error.code === "P1001") {
      return res.status(503).json({
        message: "Database connection failed",
        error: "DATABASE_CONNECTION_ERROR"
      });
    }
    
    return res.status(500).json({ message: "Internal server error" });
  }
}

