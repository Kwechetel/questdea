import { NextApiRequest, NextApiResponse } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "./[...nextauth]";
import { prisma, withRetry } from "@/lib/prisma";
import { ActivityType } from "@prisma/client";
import { logActivity, getClientIP, getUserAgent } from "@/lib/activity-log";
import * as bcrypt from "bcrypt";
import { z } from "zod";

// Validation schema
const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(8, "New password must be at least 8 characters long"),
});

// POST /api/auth/change-password - Change user's password
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  try {
    // Verify user is authenticated
    const session = await getServerSession(req, res, authOptions);
    if (!session || !session.user?.id) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    // Validate request body
    const validationResult = changePasswordSchema.safeParse(req.body);
    if (!validationResult.success) {
      return res.status(400).json({
        message: "Validation failed",
        errors: validationResult.error.errors,
      });
    }

    const { currentPassword, newPassword } = validationResult.data;

    // Get user from database
    const user = await withRetry(async () => {
      return await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { passwordHash: true },
      });
    });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Verify current password
    const isValidPassword = await bcrypt.compare(
      currentPassword,
      user.passwordHash
    );

    if (!isValidPassword) {
      return res.status(401).json({
        message: "Current password is incorrect",
      });
    }

    // Check if new password is different from current password
    const isSamePassword = await bcrypt.compare(
      newPassword,
      user.passwordHash
    );

    if (isSamePassword) {
      return res.status(400).json({
        message: "New password must be different from current password",
      });
    }

    // Hash new password
    const newPasswordHash = await bcrypt.hash(newPassword, 10);

    // Update password in database and set passwordChangedAt timestamp
    // This will invalidate all other sessions on other devices
    await withRetry(async () => {
      return await prisma.user.update({
        where: { id: session.user.id },
        data: {
          passwordHash: newPasswordHash,
          passwordChangedAt: new Date(), // This will invalidate all other sessions
          updatedAt: new Date(),
        },
      });
    });

    // Log activity
    await logActivity(
      session.user.id,
      session.user.name || null,
      session.user.email || null,
      ActivityType.PASSWORD_CHANGED,
      "Changed account password",
      {},
      getClientIP(req),
      getUserAgent(req)
    );

    return res.status(200).json({
      message: "Password changed successfully",
    });
  } catch (error: any) {
    console.error("Error changing password:", error);
    return res.status(500).json({
      message: "Internal server error",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
}

