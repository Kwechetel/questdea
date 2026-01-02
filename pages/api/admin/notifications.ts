import { NextApiRequest, NextApiResponse } from "next";
import { prisma, withRetry } from "@/lib/prisma";
import { verifyAdminAccess } from "@/lib/api-auth";
import { LeadStatus } from "@prisma/client";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "GET") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  const session = await verifyAdminAccess(req, res);
  if (!session) return;

  // First, check if database is available
  let dbAvailable = true;
  try {
    await withRetry(async () => {
      await prisma.$queryRaw`SELECT 1`;
    }, 1, 1000); // Quick check with minimal retries
  } catch (error: any) {
    if (error?.code === "P1001" || error?.message?.includes("Can't reach database server")) {
      dbAvailable = false;
      console.warn("Database unavailable, returning zeros for all counts");
    }
  }

  // If database is unavailable, return zeros immediately
  if (!dbAvailable) {
    return res.status(200).json({
      newLeads: 0,
      widgetMessages: 0,
      whatsappMessages: 0,
      total: 0,
    });
  }

  try {
    // Count new leads (status = NEW)
    let newLeadsCount = 0;
    try {
      newLeadsCount = await withRetry(async () => {
        return await prisma.lead.count({
          where: {
            status: LeadStatus.NEW,
          },
        });
      }, 3, 2000);
    } catch (error: any) {
      // If database becomes unavailable during query, return 0
      if (error?.code === "P1001" || error?.message?.includes("Can't reach database server")) {
        console.warn("Database unavailable during query, returning 0 for new leads");
        newLeadsCount = 0;
      } else {
        throw error;
      }
    }

    // Count unread widget messages
    // Widget messages are messages with source = "widget_client" that are unread
    let widgetMessagesCount = 0;
    try {
      widgetMessagesCount = await withRetry(async () => {
        // Get widget contacts with their phone numbers and lastReadAt
        const widgetContacts = await prisma.whatsAppContact.findMany({
          where: {
            source: "widget",
          },
          select: {
            phoneNumber: true,
            lastReadAt: true,
          },
        });

        let totalUnread = 0;

        // For each widget contact, count unread messages
      for (const contact of widgetContacts) {
        // Normalize phone number for matching - try multiple formats
        const normalizedPhone = contact.phoneNumber.startsWith("+")
          ? contact.phoneNumber
          : `+${contact.phoneNumber}`;
        const phoneWithoutPlus = normalizedPhone.replace(/^\+/, "").replace(/\s/g, "");
        const phoneWithPlus = `+${phoneWithoutPlus}`;

        // Build where clause for messages from this contact
        const whereClause: any = {
          direction: "INCOMING",
          source: "widget_client",
          OR: [
            { from: normalizedPhone },
            { from: phoneWithoutPlus },
            { from: phoneWithPlus },
          ],
        };

        // If contact has been read, only count messages after lastReadAt
        // Use timestamp (WhatsApp timestamp) instead of createdAt
        if (contact.lastReadAt) {
          whereClause.timestamp = {
            gt: contact.lastReadAt,
          };
        }
        // If lastReadAt is null, count all incoming messages from this contact

        try {
          const count = await prisma.whatsAppMessage.count({
            where: whereClause,
          });
          totalUnread += count;
        } catch (err: any) {
          // Skip this contact if there's an error
          // If it's a database connection error, break out of the loop
          if (err?.code === "P1001" || err?.message?.includes("Can't reach database server")) {
            throw err; // Re-throw to be caught by outer handler
          }
          console.warn(`Error counting messages for contact ${contact.phoneNumber}:`, err);
        }
      }

      // Also count widget messages that don't have a contact record yet
      try {
        const widgetMessagesNoContact = await prisma.whatsAppMessage.count({
          where: {
            direction: "INCOMING",
            source: "widget_client",
            from: {
              notIn: widgetContacts.flatMap(c => {
                const normalized = c.phoneNumber.startsWith("+") ? c.phoneNumber : `+${c.phoneNumber}`;
                const withoutPlus = normalized.replace(/^\+/, "").replace(/\s/g, "");
                return [normalized, withoutPlus, `+${withoutPlus}`];
              }),
            },
          },
        });
        totalUnread += widgetMessagesNoContact;
      } catch (err) {
        // Ignore errors for messages without contacts
        console.warn("Error counting widget messages without contacts:", err);
      }

      return totalUnread;
    }, 3, 2000);
    } catch (error: any) {
      // If database is unavailable, return 0
      if (error?.code === "P1001" || error?.message?.includes("Can't reach database server")) {
        console.warn("Database unavailable, returning 0 for widget messages");
        widgetMessagesCount = 0;
      } else {
        throw error;
      }
    }

    // Count unread WhatsApp messages (from WhatsApp source, not widget)
    let whatsappMessagesCount = 0;
    try {
      whatsappMessagesCount = await withRetry(async () => {
        // Get WhatsApp contacts (source = "whatsapp" or null, excluding "widget")
      const whatsappContacts = await prisma.whatsAppContact.findMany({
        where: {
          OR: [
            { source: "whatsapp" },
            { source: null },
          ],
        },
        select: {
          phoneNumber: true,
          lastReadAt: true,
        },
      });

      let totalUnread = 0;

      // For each WhatsApp contact, count unread messages
      for (const contact of whatsappContacts) {
        // Normalize phone number for matching - try multiple formats
        const normalizedPhone = contact.phoneNumber.startsWith("+")
          ? contact.phoneNumber
          : `+${contact.phoneNumber}`;
        const phoneWithoutPlus = normalizedPhone.replace(/^\+/, "").replace(/\s/g, "");
        const phoneWithPlus = `+${phoneWithoutPlus}`;

        // Build where clause for messages from this contact
        const whereClause: any = {
          direction: "INCOMING",
          OR: [
            { from: normalizedPhone },
            { from: phoneWithoutPlus },
            { from: phoneWithPlus },
          ],
          // Exclude widget messages
          NOT: {
            source: "widget_client",
          },
        };

        // If contact has been read, only count messages after lastReadAt
        // Use timestamp (WhatsApp timestamp) instead of createdAt
        if (contact.lastReadAt) {
          whereClause.timestamp = {
            gt: contact.lastReadAt,
          };
        }
        // If lastReadAt is null, count all incoming messages from this contact

        try {
          const count = await prisma.whatsAppMessage.count({
            where: whereClause,
          });
          totalUnread += count;
        } catch (err: any) {
          // Skip this contact if there's an error
          // If it's a database connection error, break out of the loop
          if (err?.code === "P1001" || err?.message?.includes("Can't reach database server")) {
            throw err; // Re-throw to be caught by outer handler
          }
          console.warn(`Error counting messages for contact ${contact.phoneNumber}:`, err);
        }
      }

      // Also count WhatsApp messages that don't have a contact record yet
      try {
        const whatsappMessagesNoContact = await prisma.whatsAppMessage.count({
          where: {
            direction: "INCOMING",
            OR: [
              { source: "whatsapp" },
              { source: null },
            ],
            NOT: {
              source: "widget_client",
            },
            from: {
              notIn: whatsappContacts.flatMap(c => {
                const normalized = c.phoneNumber.startsWith("+") ? c.phoneNumber : `+${c.phoneNumber}`;
                const withoutPlus = normalized.replace(/^\+/, "").replace(/\s/g, "");
                return [normalized, withoutPlus, `+${withoutPlus}`];
              }),
            },
          },
        });
        totalUnread += whatsappMessagesNoContact;
      } catch (err) {
        // Ignore errors for messages without contacts
        console.warn("Error counting WhatsApp messages without contacts:", err);
      }

      return totalUnread;
    }, 3, 2000);
    } catch (error: any) {
      // If database is unavailable, return 0
      if (error?.code === "P1001" || error?.message?.includes("Can't reach database server")) {
        console.warn("Database unavailable, returning 0 for WhatsApp messages");
        whatsappMessagesCount = 0;
      } else {
        throw error;
      }
    }

    return res.status(200).json({
      newLeads: newLeadsCount,
      widgetMessages: widgetMessagesCount,
      whatsappMessages: whatsappMessagesCount,
      total: newLeadsCount + widgetMessagesCount + whatsappMessagesCount,
    });
  } catch (error: any) {
    console.error("Error fetching notifications:", error);
    
    // If it's a database connection error, return zeros instead of 500
    if (error?.code === "P1001" || error?.message?.includes("Can't reach database server")) {
      return res.status(200).json({
        newLeads: 0,
        widgetMessages: 0,
        whatsappMessages: 0,
        total: 0,
      });
    }
    
    return res.status(500).json({
      message: "Failed to fetch notifications",
      error: error.message,
    });
  }
}

