import { NextApiRequest, NextApiResponse } from "next";
import { verifyAdminAccess } from "@/lib/api-auth";

// In-memory store for typing status
// Format: { phoneNumber: { isTyping: boolean, lastUpdate: timestamp } }
const typingStatus = new Map<string, { isTyping: boolean; lastUpdate: number }>();

// Clean up old entries every 30 seconds
if (typeof setInterval !== "undefined") {
  setInterval(() => {
    const now = Date.now();
    const timeout = 5000; // 5 seconds timeout - if no update in 5 seconds, consider not typing
    for (const [phone, status] of typingStatus.entries()) {
      if (now - status.lastUpdate > timeout) {
        typingStatus.delete(phone);
      }
    }
  }, 30000);
}

// POST /api/whatsapp/typing-status - Set typing status (admin only)
// GET /api/whatsapp/typing-status?phone=+1234567890 - Get typing status (public for widget)
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method === "POST") {
    // Set typing status - requires admin authentication
    const session = await verifyAdminAccess(req, res);
    if (!session) return;

    try {
      const { phone, isTyping } = req.body;

      if (!phone || typeof phone !== "string") {
        return res.status(400).json({ message: "Phone number is required" });
      }

      if (typeof isTyping !== "boolean") {
        return res.status(400).json({ message: "isTyping must be a boolean" });
      }

      // Format phone number
      let formattedPhone = phone.trim().replace(/\s+/g, "");
      if (!formattedPhone.startsWith("+")) {
        formattedPhone = `+${formattedPhone}`;
      }

      // Update typing status
      typingStatus.set(formattedPhone, {
        isTyping,
        lastUpdate: Date.now(),
      });

      return res.status(200).json({
        success: true,
        phone: formattedPhone,
        isTyping,
      });
    } catch (error: any) {
      console.error("Error setting typing status:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  if (req.method === "GET") {
    // Get typing status - public endpoint for widget
    try {
      const { phone } = req.query;

      if (!phone) {
        return res.status(400).json({ message: "Phone number is required" });
      }

      // Handle both string and array (URL params can be arrays)
      const phoneStr = Array.isArray(phone) ? phone[0] : phone;
      
      if (!phoneStr || typeof phoneStr !== "string") {
        return res.status(400).json({ message: "Phone number must be a string" });
      }

      // Format phone number
      let formattedPhone = phoneStr.trim().replace(/\s+/g, "");
      if (!formattedPhone.startsWith("+")) {
        formattedPhone = `+${formattedPhone}`;
      }

      // Check typing status
      const status = typingStatus.get(formattedPhone);
      const now = Date.now();
      const timeout = 5000; // 5 seconds timeout

      if (!status) {
        return res.status(200).json({ isTyping: false });
      }

      // Check if status is still valid (not expired)
      if (now - status.lastUpdate > timeout) {
        typingStatus.delete(formattedPhone);
        return res.status(200).json({ isTyping: false });
      }

      return res.status(200).json({ isTyping: status.isTyping });
    } catch (error: any) {
      console.error("Error getting typing status:", error);
      // Return false instead of 500 to prevent widget errors
      return res.status(200).json({ isTyping: false });
    }
  }

  return res.status(405).json({ message: "Method not allowed" });
}

