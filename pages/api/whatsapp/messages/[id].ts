import { NextApiRequest, NextApiResponse } from "next";
import { verifyAdminAccess } from "@/lib/api-auth";
import { prisma, withRetry } from "@/lib/prisma";
import { ActivityType } from "@prisma/client";
import { logActivity, getClientIP, getUserAgent } from "@/lib/activity-log";
import { z } from "zod";

// Validation schema
const updateMessageSchema = z.object({
  text: z.string().min(1, "Message text is required").max(4096),
});

// PATCH /api/whatsapp/messages/[id] - Update a message (admin only)
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  // Verify admin access
  const session = await verifyAdminAccess(req, res);
  if (!session) return;

  if (req.method === "PATCH") {
    try {
      const { id } = req.query;

      if (!id || typeof id !== "string") {
        return res.status(400).json({ message: "Message ID is required" });
      }

      const validationResult = updateMessageSchema.safeParse(req.body);

      if (!validationResult.success) {
        return res.status(400).json({
          message: "Validation failed",
          errors: validationResult.error.errors,
        });
      }

      const { text } = validationResult.data;

      // Check if message exists and belongs to an admin (source: "admin")
      const existingMessage = await withRetry(async () => {
        return await prisma.whatsAppMessage.findUnique({
          where: { id },
          select: { source: true, createdAt: true },
        });
      });

      if (!existingMessage) {
        return res.status(404).json({ message: "Message not found" });
      }

      // Only allow editing admin messages
      if (existingMessage.source !== "admin") {
        return res.status(403).json({
          message: "Only admin messages can be edited",
        });
      }

      // Check if message is within 15 minutes of creation
      const messageAge = Date.now() - new Date(existingMessage.createdAt).getTime();
      const fifteenMinutes = 15 * 60 * 1000; // 15 minutes in milliseconds

      if (messageAge > fifteenMinutes) {
        return res.status(403).json({
          message: "Messages can only be edited within 15 minutes of sending",
        });
      }

      // Update the message
      const updatedMessage = await withRetry(async () => {
        return await prisma.whatsAppMessage.update({
          where: { id },
          data: {
            text,
          },
        });
      });

      // Log activity
      await logActivity(
        session.user?.id || null,
        session.user?.name || null,
        session.user?.email || null,
        ActivityType.WHATSAPP_MESSAGE_EDITED,
        `Edited WhatsApp message (ID: ${id})`,
        { messageId: id, oldText: existingMessage.source === "admin" ? "..." : undefined, newText: text.substring(0, 100) },
        getClientIP(req),
        getUserAgent(req)
      );

      return res.status(200).json({
        message: "Message updated successfully",
        whatsAppMessage: updatedMessage,
      });
    } catch (error: any) {
      console.error("Error updating message:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  return res.status(405).json({ message: "Method not allowed" });
}

