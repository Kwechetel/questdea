import { NextApiRequest, NextApiResponse } from "next";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/whatsapp/debug/recent-messages
 * Debug endpoint to view recent messages (for development/testing)
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "GET") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  // Only allow in development or with authentication
  if (process.env.NODE_ENV === "production") {
    // In production, you might want to add authentication here
    // For now, we'll allow it but you should secure this endpoint
  }

  try {
    // Get recent messages
    const recentMessages = await prisma.whatsAppMessage.findMany({
      orderBy: { createdAt: "desc" },
      take: 20,
    });

    // Get widget contacts
    const widgetContacts = await prisma.whatsAppContact.findMany({
      where: { source: "widget" },
      orderBy: { lastMessageAt: "desc" },
      take: 10,
    });

    return res.status(200).json({
      success: true,
      messageCount: recentMessages.length,
      contactCount: widgetContacts.length,
      messages: recentMessages.map((msg) => ({
        id: msg.id,
        messageId: msg.messageId,
        from: msg.from,
        to: msg.to,
        direction: msg.direction,
        type: msg.type,
        status: msg.status,
        text: msg.text?.substring(0, 200) || null,
        createdAt: msg.createdAt.toISOString(),
        timestamp: msg.timestamp.toISOString(),
      })),
      widgetContacts: widgetContacts.map((contact) => ({
        phoneNumber: contact.phoneNumber,
        name: contact.name,
        source: contact.source,
        lastMessageAt: contact.lastMessageAt?.toISOString() || null,
      })),
    });
  } catch (error: any) {
    console.error("Error fetching recent messages:", error);
    return res.status(500).json({
      success: false,
      message: "Error fetching messages",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
      code: error.code,
    });
  }
}

