import { NextApiRequest, NextApiResponse } from "next";
import { prisma, withRetry } from "@/lib/prisma";
import crypto from "crypto";

// Helper function to hash IP address for privacy
function hashIP(ip: string): string {
  return crypto.createHash("sha256").update(ip).digest("hex").substring(0, 16);
}

// Helper function to get client IP
function getClientIP(req: NextApiRequest): string {
  const forwarded = req.headers["x-forwarded-for"];
  const ip =
    typeof forwarded === "string"
      ? forwarded.split(",")[0].trim()
      : req.socket.remoteAddress || "unknown";
  return ip;
}

// POST /api/analytics/track - Track a page view
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  try {
    const { path, referrer, userAgent, sessionId } = req.body;

    // Validate path
    if (!path || typeof path !== "string") {
      return res.status(400).json({ message: "Path is required" });
    }

    // Skip tracking for admin pages and API routes
    if (path.startsWith("/admin") || path.startsWith("/api")) {
      return res.status(200).json({ message: "Skipped tracking for admin/API routes" });
    }

    // Get client IP
    const ip = getClientIP(req);
    const hashedIP = ip !== "unknown" ? hashIP(ip) : null;

    // Check if this is a new visitor (based on sessionId or IP)
    let isNewVisitor = true;
    if (sessionId) {
      // Check if we've seen this session before
      const existingSession = await withRetry(() =>
        prisma.pageView.findFirst({
          where: {
            sessionId: sessionId,
          },
          orderBy: {
            createdAt: "desc",
          },
        })
      );

      if (existingSession) {
        isNewVisitor = false;
      }
    } else if (hashedIP) {
      // Fallback: check if we've seen this IP in the last 24 hours
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);

      const existingView = await withRetry(() =>
        prisma.pageView.findFirst({
          where: {
            ipAddress: hashedIP,
            createdAt: {
              gte: yesterday,
            },
          },
        })
      );

      if (existingView) {
        isNewVisitor = false;
      }
    }

    // Create page view record
    await withRetry(() =>
      prisma.pageView.create({
        data: {
          path: path,
          referrer: referrer || null,
          userAgent: userAgent || null,
          ipAddress: hashedIP,
          isNewVisitor: isNewVisitor,
          sessionId: sessionId || null,
        },
      })
    );

    return res.status(200).json({
      success: true,
      isNewVisitor,
    });
  } catch (error: any) {
    console.error("Error tracking page view:", error);
    // Don't fail the request if tracking fails
    return res.status(200).json({
      success: false,
      message: "Tracking failed silently",
    });
  }
}

