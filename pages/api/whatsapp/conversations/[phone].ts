import { NextApiRequest, NextApiResponse } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "../../auth/[...nextauth]";
import { prisma } from "@/lib/prisma";
import { Role, ActivityType } from "@prisma/client";
import { logActivity, getClientIP, getUserAgent } from "@/lib/activity-log";
import { verifyAdminAccess } from "@/lib/api-auth";
import { z } from "zod";

const updateConversationSchema = z.object({
  isPinned: z.boolean().optional(),
  isArchived: z.boolean().optional(),
  markAsRead: z.boolean().optional(),
  source: z.enum(["widget", "whatsapp"]).optional(),
});

// DELETE /api/whatsapp/conversations/[phone] - Delete all messages for a conversation
// PATCH /api/whatsapp/conversations/[phone] - Update conversation (pin/unpin, mark as read)
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  // Verify admin access (any admin role)
  const session = await verifyAdminAccess(req, res);
  if (!session) return;

  const { phone } = req.query;

  if (!phone || typeof phone !== "string") {
    return res.status(400).json({ message: "Phone number is required" });
  }

  // Normalize phone number
  let normalizedPhone = decodeURIComponent(phone).replace(/\s+/g, "");
  if (!normalizedPhone.startsWith("+")) {
    normalizedPhone = `+${normalizedPhone}`;
  }

  // DELETE - Delete all messages for this conversation
  if (req.method === "DELETE") {
    try {
      // Check if WhatsAppMessage model exists
      if (!prisma.whatsAppMessage) {
        return res.status(500).json({ message: "WhatsAppMessage model not found" });
      }

      // Delete all messages where phone is either sender or recipient
      // Create variations to match different phone formats
      const phoneVariations: string[] = [normalizedPhone];
      
      // Add version without +
      if (normalizedPhone.startsWith("+")) {
        phoneVariations.push(normalizedPhone.substring(1));
      } else {
        phoneVariations.push(`+${normalizedPhone}`);
      }

      // Also try the original phone parameter (decoded)
      const decodedPhone = decodeURIComponent(phone);
      if (decodedPhone !== normalizedPhone) {
        phoneVariations.push(decodedPhone);
        if (decodedPhone.startsWith("+")) {
          phoneVariations.push(decodedPhone.substring(1));
        } else {
          phoneVariations.push(`+${decodedPhone}`);
        }
      }

      // Remove duplicates
      const uniquePhoneVariations = [...new Set(phoneVariations)];

      const deleteResult = await prisma.whatsAppMessage.deleteMany({
        where: {
          OR: [
            ...uniquePhoneVariations.map(phoneVar => ({ from: phoneVar })),
            ...uniquePhoneVariations.map(phoneVar => ({ to: phoneVar })),
          ],
        },
      });

      // Log activity
      await logActivity(
        session.user?.id || null,
        session.user?.name || null,
        session.user?.email || null,
        ActivityType.WHATSAPP_CONTACT_UPDATED,
        `Deleted all messages for conversation: ${normalizedPhone}`,
        { phoneNumber: normalizedPhone, deletedCount: deleteResult.count },
        getClientIP(req),
        getUserAgent(req)
      ).catch(err => {
        // Don't fail if activity logging fails
        console.error("Error logging activity:", err);
      });

      return res.status(200).json({ 
        message: "Conversation deleted successfully",
        deletedCount: deleteResult.count 
      });
    } catch (error: any) {
      console.error("Error deleting conversation:", error);
      if (error.code === "P2021") {
        return res.status(500).json({ message: "Database table not found" });
      }
      return res.status(500).json({ 
        message: "Internal server error",
        error: process.env.NODE_ENV === "development" ? error.message : undefined
      });
    }
  }

  // PATCH - Update conversation (pin/unpin, mark as read)
  if (req.method === "PATCH") {
    try {
      // Validate request body
      const body = updateConversationSchema.parse(req.body);

      // Check if WhatsAppContact model exists
      if (!prisma.whatsAppContact) {
        return res.status(500).json({ message: "WhatsAppContact model not found" });
      }

      // Find or create contact
      let contact = await prisma.whatsAppContact.findUnique({
        where: { phoneNumber: normalizedPhone },
      });

      const updateData: any = {};

      if (body.isPinned !== undefined) {
        updateData.isPinned = body.isPinned;
      }

      if (body.isArchived !== undefined) {
        updateData.isArchived = body.isArchived;
      }

      if (body.markAsRead === true) {
        updateData.lastReadAt = new Date();
      }

      if (body.source !== undefined) {
        updateData.source = body.source;
      }

      if (contact) {
        // Update existing contact
        contact = await prisma.whatsAppContact.update({
          where: { phoneNumber: normalizedPhone },
          data: updateData,
        });
      } else {
        // Create new contact with the update data
        contact = await prisma.whatsAppContact.create({
          data: {
            phoneNumber: normalizedPhone,
            name: normalizedPhone, // Default name
            source: body.source || "whatsapp", // Use provided source or default to WhatsApp
            ...updateData,
          },
        });
      }

      // Log activities
      if (body.isPinned !== undefined) {
        await logActivity(
          session.user?.id || null,
          session.user?.name || null,
          session.user?.email || null,
          body.isPinned ? ActivityType.WHATSAPP_CONTACT_PINNED : ActivityType.WHATSAPP_CONTACT_UNPINNED,
          `${body.isPinned ? "Pinned" : "Unpinned"} WhatsApp conversation: ${normalizedPhone}`,
          { phoneNumber: normalizedPhone },
          getClientIP(req),
          getUserAgent(req)
        );
      }

      if (body.isArchived !== undefined) {
        await logActivity(
          session.user?.id || null,
          session.user?.name || null,
          session.user?.email || null,
          body.isArchived ? ActivityType.WHATSAPP_CONTACT_ARCHIVED : ActivityType.WHATSAPP_CONTACT_UNARCHIVED,
          `${body.isArchived ? "Archived" : "Unarchived"} WhatsApp conversation: ${normalizedPhone}`,
          { phoneNumber: normalizedPhone },
          getClientIP(req),
          getUserAgent(req)
        );
      }

      if (body.source !== undefined) {
        await logActivity(
          session.user?.id || null,
          session.user?.name || null,
          session.user?.email || null,
          ActivityType.WHATSAPP_CONTACT_UPDATED,
          `Changed conversation source to ${body.source === "widget" ? "Website" : "Direct WhatsApp"}: ${normalizedPhone}`,
          { phoneNumber: normalizedPhone, source: body.source },
          getClientIP(req),
          getUserAgent(req)
        );
      }

      return res.status(200).json({
        message: "Conversation updated successfully",
        contact: {
          isPinned: contact.isPinned,
          isArchived: contact.isArchived,
          lastReadAt: contact.lastReadAt,
          source: contact.source,
        },
      });
    } catch (error: any) {
      console.error("Error updating conversation:", error);
      if (error.name === "ZodError") {
        return res.status(400).json({ message: "Invalid request body", errors: error.errors });
      }
      if (error.code === "P2021") {
        return res.status(500).json({ message: "Database table not found" });
      }
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  return res.status(405).json({ message: "Method not allowed" });
}

