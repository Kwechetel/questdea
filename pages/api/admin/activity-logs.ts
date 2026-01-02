import { NextApiRequest, NextApiResponse } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "../auth/[...nextauth]";
import { prisma, withRetry } from "@/lib/prisma";
import { Role, ActivityType } from "@prisma/client";
import { hasPermission } from "@/lib/permissions";

// GET /api/admin/activity-logs - Get activity logs with filtering
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "GET") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  try {
    // Verify admin access
    const session = await getServerSession(req, res, authOptions);
    if (!session || !session.user?.role) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const userRole = session.user.role as Role;
    if (!hasPermission(userRole, "canViewActivityLogs")) {
      return res.status(403).json({ message: "Forbidden - Activity logs access required" });
    }

    // Get query parameters
    const {
      page = "1",
      limit = "50",
      activityType,
      userId,
      startDate,
      endDate,
      search,
    } = req.query;

    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const skip = (pageNum - 1) * limitNum;

    // Build where clause
    const where: any = {};

    if (activityType && activityType !== "all") {
      where.activityType = activityType as ActivityType;
    }

    if (userId && userId !== "all") {
      where.userId = userId as string;
    }

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) {
        where.createdAt.gte = new Date(startDate as string);
      }
      if (endDate) {
        const end = new Date(endDate as string);
        end.setHours(23, 59, 59, 999); // End of day
        where.createdAt.lte = end;
      }
    }

    if (search) {
      where.OR = [
        { description: { contains: search as string, mode: "insensitive" } },
        { userName: { contains: search as string, mode: "insensitive" } },
        { userEmail: { contains: search as string, mode: "insensitive" } },
      ];
    }

    // Fetch logs and total count
    const [logs, total] = await Promise.all([
      withRetry(() =>
        prisma.activityLog.findMany({
          where,
          orderBy: { createdAt: "desc" },
          skip,
          take: limitNum,
        })
      ),
      withRetry(() => prisma.activityLog.count({ where })),
    ]);

    // Parse metadata for each log
    const formattedLogs = logs.map((log) => ({
      ...log,
      metadata: log.metadata ? JSON.parse(log.metadata) : null,
    }));

    return res.status(200).json({
      logs: formattedLogs,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error: any) {
    console.error("Error fetching activity logs:", error);
    return res.status(500).json({
      message: "Failed to fetch activity logs",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
}

