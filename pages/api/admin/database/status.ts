import { NextApiRequest, NextApiResponse } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "../../auth/[...nextauth]";
import { prisma, withRetry } from "@/lib/prisma";
import { Role } from "@prisma/client";
import { hasPermission } from "@/lib/permissions";

// GET /api/admin/database/status - Get database health and statistics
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
    if (!hasPermission(userRole, "canViewDatabase")) {
      return res.status(403).json({ message: "Forbidden - Database access required" });
    }

    // Test database connection
    const startTime = Date.now();
    let connectionStatus = "disconnected";
    let connectionTime = 0;

    try {
      await withRetry(async () => {
        await prisma.$queryRaw`SELECT 1`;
      });
      connectionTime = Date.now() - startTime;
      connectionStatus = "connected";
    } catch (error: any) {
      connectionStatus = "error";
      connectionTime = Date.now() - startTime;
    }

    // Get table statistics
    const tableStats = await withRetry(async () => {
      const stats: Record<string, { count: number; size?: string }> = {};

      try {
        const [
          usersCount,
          leadsCount,
          caseStudiesCount,
          insightsCount,
          teamMembersCount,
          whatsappMessagesCount,
          whatsappContactsCount,
          pageViewsCount,
          settingsCount,
        ] = await Promise.all([
          prisma.user.count().catch(() => 0),
          prisma.lead.count().catch(() => 0),
          prisma.caseStudy.count().catch(() => 0),
          prisma.insight.count().catch(() => 0),
          prisma.teamMember.count().catch(() => 0),
          prisma.whatsAppMessage.count().catch(() => 0),
          prisma.whatsAppContact.count().catch(() => 0),
          prisma.pageView.count().catch(() => 0),
          prisma.setting.count().catch(() => 0),
        ]);

        stats["users"] = { count: usersCount };
        stats["leads"] = { count: leadsCount };
        stats["case_studies"] = { count: caseStudiesCount };
        stats["insights"] = { count: insightsCount };
        stats["team_members"] = { count: teamMembersCount };
        stats["whatsapp_messages"] = { count: whatsappMessagesCount };
        stats["whatsapp_contacts"] = { count: whatsappContactsCount };
        stats["page_views"] = { count: pageViewsCount };
        stats["settings"] = { count: settingsCount };
      } catch (error) {
        console.error("Error fetching table statistics:", error);
      }

      return stats;
    });

    // Get database size (PostgreSQL)
    let dbSize = null;
    let dbSizeBytes = 0;
    try {
      const sizeResult = await prisma.$queryRaw<Array<{ size: bigint }>>`
        SELECT pg_database_size(current_database()) as size
      `;
      if (sizeResult && sizeResult[0]) {
        dbSizeBytes = Number(sizeResult[0].size);
        // Convert to human-readable format
        const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
        const i = Math.floor(Math.log(dbSizeBytes) / Math.log(1024));
        dbSize = `${(dbSizeBytes / Math.pow(1024, i)).toFixed(2)} ${sizes[i]}`;
      }
    } catch (error) {
      // Database size query failed, continue without it
      console.debug("Could not fetch database size:", error);
    }

    // Get connection pool info
    const poolInfo = {
      activeConnections: 0,
      idleConnections: 0,
      totalConnections: 0,
    };

    try {
      const poolStats = await prisma.$queryRaw<Array<{
        state: string;
        count: number;
      }>>`
        SELECT state, count(*)::int as count
        FROM pg_stat_activity
        WHERE datname = current_database()
        GROUP BY state
      `;

      poolStats.forEach((stat) => {
        if (stat.state === "active") {
          poolInfo.activeConnections = stat.count;
        } else if (stat.state === "idle") {
          poolInfo.idleConnections = stat.count;
        }
        poolInfo.totalConnections += stat.count;
      });
    } catch (error) {
      // Pool stats query failed, continue without it
      console.debug("Could not fetch connection pool info:", error);
    }

    // Get recent activity (last 24 hours)
    const now = new Date();
    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    const recentActivity = await withRetry(async () => {
      const [newLeads, newMessages, newPageViews, newUsers] = await Promise.all([
        prisma.lead.count({
          where: { createdAt: { gte: yesterday } },
        }),
        prisma.whatsAppMessage.count({
          where: { createdAt: { gte: yesterday } },
        }),
        prisma.pageView.count({
          where: { createdAt: { gte: yesterday } },
        }),
        prisma.user.count({
          where: { createdAt: { gte: yesterday } },
        }),
      ]);

      return {
        newLeads,
        newMessages,
        newPageViews,
        newUsers,
      };
    });

    return res.status(200).json({
      connection: {
        status: connectionStatus,
        responseTime: connectionTime,
        timestamp: new Date().toISOString(),
      },
      database: {
        size: dbSize,
        sizeBytes: dbSizeBytes,
        provider: "PostgreSQL",
        url: process.env.DATABASE_URL
          ? `${process.env.DATABASE_URL.split("@")[1]?.split("/")[0] || "unknown"}`
          : "unknown",
      },
      pool: poolInfo,
      tables: tableStats,
      activity: {
        last24Hours: recentActivity,
      },
    });
  } catch (error: any) {
    console.error("Error fetching database status:", error);
    return res.status(500).json({
      message: "Failed to fetch database status",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
}

