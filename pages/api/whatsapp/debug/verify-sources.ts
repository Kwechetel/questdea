import { NextApiRequest, NextApiResponse } from "next";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/whatsapp/debug/verify-sources
 * Debug endpoint to verify message sources in database
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "GET") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  try {
    // 1. Check contacts with widget source
    // Use updatedAt as fallback if lastMessageAt doesn't exist yet
    let widgetContacts;
    try {
      widgetContacts = await prisma.whatsAppContact.findMany({
        where: { source: "widget" },
        orderBy: { lastMessageAt: "desc" },
      });
    } catch (e: any) {
      // Fallback to updatedAt if lastMessageAt field doesn't exist
      widgetContacts = await prisma.whatsAppContact.findMany({
        where: { source: "widget" },
        orderBy: { updatedAt: "desc" },
      });
    }

    // 2. Check contacts with whatsapp source
    let whatsappContacts;
    try {
      whatsappContacts = await prisma.whatsAppContact.findMany({
        where: { source: "whatsapp" },
        orderBy: { lastMessageAt: "desc" },
        take: 10,
      });
    } catch (e: any) {
      // Fallback to updatedAt if lastMessageAt field doesn't exist
      whatsappContacts = await prisma.whatsAppContact.findMany({
        where: { source: "whatsapp" },
        orderBy: { updatedAt: "desc" },
        take: 10,
      });
    }

    // 3. Check contacts without source
    const contactsWithoutSource = await prisma.whatsAppContact.findMany({
      where: {
        OR: [
          { source: null },
          { source: "" },
        ],
      },
    });

    // 4. Get recent outgoing messages with their contact sources
    const outgoingMessages = await prisma.whatsAppMessage.findMany({
      where: { direction: "OUTGOING" },
      orderBy: { createdAt: "desc" },
      take: 20,
    });

    // Get contacts for outgoing messages
    const messageSources = await Promise.all(
      outgoingMessages.map(async (msg) => {
        const contact = await prisma.whatsAppContact.findFirst({
          where: {
            phoneNumber: {
              in: [
                msg.to,
                msg.to.replace(/^\+/, ""),
                `+${msg.to.replace(/^\+/, "")}`,
              ],
            },
          },
        });

        return {
          messageId: msg.messageId,
          to: msg.to,
          from: msg.from,
          text: msg.text?.substring(0, 100) || null,
          createdAt: msg.createdAt.toISOString(),
          contactSource: contact?.source || "Contact not found",
          contactName: contact?.name || null,
        };
      })
    );

    // 5. Get statistics
    const totalContacts = await prisma.whatsAppContact.count();
    const widgetContactsCount = await prisma.whatsAppContact.count({
      where: { source: "widget" },
    });
    const whatsappContactsCount = await prisma.whatsAppContact.count({
      where: { source: "whatsapp" },
    });
    const totalMessages = await prisma.whatsAppMessage.count();
    const outgoingCount = await prisma.whatsAppMessage.count({
      where: { direction: "OUTGOING" },
    });
    const incomingCount = await prisma.whatsAppMessage.count({
      where: { direction: "INCOMING" },
    });

    return res.status(200).json({
      success: true,
      summary: {
        totalContacts,
        widgetContactsCount,
        whatsappContactsCount,
        contactsWithoutSource: contactsWithoutSource.length,
        totalMessages,
        outgoingCount,
        incomingCount,
      },
      widgetContacts: widgetContacts.map((c: any) => ({
        phoneNumber: c.phoneNumber,
        name: c.name,
        source: c.source,
        lastMessageAt: c.lastMessageAt?.toISOString() || null,
        lastReadAt: c.lastReadAt?.toISOString() || null,
        createdAt: c.createdAt.toISOString(),
        updatedAt: c.updatedAt.toISOString(),
      })),
      recentOutgoingMessages: messageSources,
      verification: {
        widgetContactsTracked: widgetContactsCount > 0,
        allContactsHaveSource: contactsWithoutSource.length === 0,
        issues: [
          ...(contactsWithoutSource.length > 0
            ? [`${contactsWithoutSource.length} contact(s) missing source field`]
            : []),
          ...(widgetContactsCount === 0
            ? ["No widget contacts found (this is normal if no messages sent from widget yet)"]
            : []),
        ],
      },
    });
  } catch (error: any) {
    console.error("Error verifying message sources:", error);
    return res.status(500).json({
      success: false,
      message: "Error verifying message sources",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
      code: error.code,
    });
  }
}

