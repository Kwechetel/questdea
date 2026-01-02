import { NextApiRequest, NextApiResponse } from "next";
import { prisma, withRetry } from "@/lib/prisma";

/**
 * GET /api/whatsapp/public/messages?phone=+1234567890
 * Public endpoint for fetching messages for a conversation
 * No authentication required, but rate limited
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "GET") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  try {
    const { phone } = req.query;

    if (!phone || typeof phone !== "string") {
      return res.status(400).json({ message: "Phone number is required" });
    }

    // Check if WhatsAppMessage model exists
    if (!prisma.whatsAppMessage) {
      return res.status(200).json([]);
    }

    // Normalize phone number for matching
    let normalizedPhone = decodeURIComponent(phone).replace(/\s+/g, "");
    const phoneVariations: string[] = [normalizedPhone, phone];
    
    // Add variations with/without + prefix
    if (normalizedPhone.startsWith("+")) {
      phoneVariations.push(normalizedPhone.substring(1));
    } else {
      phoneVariations.push(`+${normalizedPhone}`);
    }

    // Get messages where phone is either sender (incoming) or recipient (outgoing)
    let messages: any[] = [];
    try {
      messages = await withRetry(async () => {
        return await prisma.whatsAppMessage.findMany({
          where: {
            OR: [
              // Incoming messages - try all variations
              ...phoneVariations.map(phoneVar => ({ from: phoneVar })),
              // Outgoing messages - try all variations
              ...phoneVariations.map(phoneVar => ({ to: phoneVar })),
            ],
          },
          orderBy: { timestamp: "asc" },
          select: {
            id: true,
            messageId: true,
            text: true,
            direction: true,
            source: true,
            timestamp: true,
            type: true,
          },
        });
      });
    } catch (dbError: any) {
      // Handle database connection errors
      if (dbError.code === "P1001" || dbError.message?.includes("Can't reach database server")) {
        console.error("Database connection error:", dbError.message);
        return res.status(503).json({
          message: "Database connection failed",
          error: "DATABASE_CONNECTION_ERROR"
        });
      }
      if (dbError.code === "P2021") {
        // Table doesn't exist
        return res.status(200).json([]);
      }
      throw dbError;
    }

    // Ensure UTF-8 encoding in response
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    return res.status(200).json(messages);
  } catch (error: any) {
    console.error("Error fetching messages:", error);
    
    if (error.code === "P1001") {
      return res.status(503).json({
        message: "Database connection failed",
        error: "Database connection error"
      });
    }

    if (error.code === "P2021") {
      return res.status(200).json([]); // Table doesn't exist, return empty array
    }

    return res.status(500).json({
      message: "Internal server error",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
}

