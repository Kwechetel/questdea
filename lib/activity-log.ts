import { prisma, withRetry } from "./prisma";
import { ActivityType } from "@prisma/client";

export interface ActivityMetadata {
  [key: string]: any;
}

/**
 * Log an activity to the database
 * @param userId - ID of the user performing the action
 * @param userName - Name of the user (cached for historical reference)
 * @param userEmail - Email of the user (cached for historical reference)
 * @param activityType - Type of activity from ActivityType enum
 * @param description - Human-readable description of the activity
 * @param metadata - Optional additional data as JSON object
 * @param ipAddress - Optional IP address
 * @param userAgent - Optional user agent string
 */
export async function logActivity(
  userId: string | null,
  userName: string | null,
  userEmail: string | null,
  activityType: ActivityType,
  description: string,
  metadata?: ActivityMetadata,
  ipAddress?: string | null,
  userAgent?: string | null
): Promise<void> {
  try {
    await withRetry(async () => {
      await prisma.activityLog.create({
        data: {
          userId: userId || null,
          userName: userName || null,
          userEmail: userEmail || null,
          activityType,
          description,
          metadata: metadata ? JSON.stringify(metadata) : null,
          ipAddress: ipAddress || null,
          userAgent: userAgent || null,
        },
      });
    });
  } catch (error) {
    // Don't throw - activity logging should never break the main flow
    console.error("Failed to log activity:", error);
  }
}

/**
 * Helper function to get client IP from request
 */
export function getClientIP(req: any): string | null {
  const forwarded = req.headers?.["x-forwarded-for"];
  const ip =
    typeof forwarded === "string"
      ? forwarded.split(",")[0].trim()
      : req.socket?.remoteAddress || null;
  return ip || null;
}

/**
 * Helper function to get user agent from request
 */
export function getUserAgent(req: any): string | null {
  return req.headers?.["user-agent"] || null;
}

