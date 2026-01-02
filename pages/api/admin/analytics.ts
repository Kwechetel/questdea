import { NextApiRequest, NextApiResponse } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "../auth/[...nextauth]";
import { prisma, withRetry } from "@/lib/prisma";
import { Role } from "@prisma/client";
import { hasPermission } from "@/lib/permissions";

// GET /api/admin/analytics - Get comprehensive analytics data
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
    // Allow ADMIN, MODERATOR, EDITOR, and VIEWER to view analytics
    if (!hasPermission(userRole, "canViewAnalytics")) {
      return res.status(403).json({ message: "Forbidden - Analytics access required" });
    }

    // Get date ranges
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const last7Days = new Date(today);
    last7Days.setDate(last7Days.getDate() - 7);
    const last30Days = new Date(today);
    last30Days.setDate(last30Days.getDate() - 30);
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);

    // Fetch all statistics in parallel
    const [
      totalLeads,
      leadsToday,
      leadsThisMonth,
      leadsLastMonth,
      leadsByStatus,
      totalCaseStudies,
      publishedCaseStudies,
      caseStudiesThisMonth,
      totalInsights,
      publishedInsights,
      insightsThisMonth,
      totalTeamMembers,
      totalUsers,
      totalWhatsAppContacts,
      activeWhatsAppContacts,
      archivedWhatsAppContacts,
      totalWhatsAppMessages,
      messagesToday,
      messagesThisMonth,
      widgetMessages,
      adminMessages,
      whatsappMessages,
      totalPageViews,
      pageViewsToday,
      pageViewsThisMonth,
      pageViewsLastMonth,
      newVisitorsToday,
      newVisitorsThisMonth,
      uniqueVisitorsToday,
      uniqueVisitorsThisMonth,
    ] = await Promise.all([
      // Leads
      withRetry(() => prisma.lead.count()),
      withRetry(() =>
        prisma.lead.count({
          where: { createdAt: { gte: today } },
        })
      ),
      withRetry(() =>
        prisma.lead.count({
          where: { createdAt: { gte: thisMonth } },
        })
      ),
      withRetry(() =>
        prisma.lead.count({
          where: {
            createdAt: {
              gte: lastMonth,
              lte: lastMonthEnd,
            },
          },
        })
      ),
      withRetry(() =>
        prisma.lead.groupBy({
          by: ["status"],
          _count: { status: true },
        })
      ),

      // Case Studies
      withRetry(() => prisma.caseStudy.count()),
      withRetry(() =>
        prisma.caseStudy.count({
          where: { published: true },
        })
      ),
      withRetry(() =>
        prisma.caseStudy.count({
          where: { createdAt: { gte: thisMonth } },
        })
      ),

      // Insights
      withRetry(() => prisma.insight.count()),
      withRetry(() =>
        prisma.insight.count({
          where: { published: true },
        })
      ),
      withRetry(() =>
        prisma.insight.count({
          where: { createdAt: { gte: thisMonth } },
        })
      ),

      // Team Members
      withRetry(() => prisma.teamMember.count()),

      // Users
      withRetry(() => prisma.user.count()),

      // WhatsApp Contacts
      withRetry(() => prisma.whatsAppContact.count()),
      withRetry(() =>
        prisma.whatsAppContact.count({
          where: { isArchived: false },
        })
      ),
      withRetry(() =>
        prisma.whatsAppContact.count({
          where: { isArchived: true },
        })
      ),

      // WhatsApp Messages
      withRetry(() => prisma.whatsAppMessage.count()),
      withRetry(() =>
        prisma.whatsAppMessage.count({
          where: { createdAt: { gte: today } },
        })
      ),
      withRetry(() =>
        prisma.whatsAppMessage.count({
          where: { createdAt: { gte: thisMonth } },
        })
      ),
      withRetry(() =>
        prisma.whatsAppMessage.count({
          where: { source: "widget_client" },
        })
      ),
      withRetry(() =>
        prisma.whatsAppMessage.count({
          where: { source: "admin" },
        })
      ),
      withRetry(() =>
        prisma.whatsAppMessage.count({
          where: { source: "whatsapp" },
        })
      ),

      // Page Views
      withRetry(() => prisma.pageView.count()),
      withRetry(() =>
        prisma.pageView.count({
          where: { createdAt: { gte: today } },
        })
      ),
      withRetry(() =>
        prisma.pageView.count({
          where: { createdAt: { gte: thisMonth } },
        })
      ),
      withRetry(() =>
        prisma.pageView.count({
          where: {
            createdAt: {
              gte: lastMonth,
              lte: lastMonthEnd,
            },
          },
        })
      ),

      // New Visitors
      withRetry(() =>
        prisma.pageView.count({
          where: {
            createdAt: { gte: today },
            isNewVisitor: true,
          },
        })
      ),
      withRetry(() =>
        prisma.pageView.count({
          where: {
            createdAt: { gte: thisMonth },
            isNewVisitor: true,
          },
        })
      ),

      // Unique Visitors (based on sessionId)
      withRetry(async () => {
        const uniqueSessions = await prisma.pageView.findMany({
          where: {
            createdAt: { gte: today },
            sessionId: { not: null },
          },
          select: {
            sessionId: true,
          },
          distinct: ["sessionId"],
        });
        return uniqueSessions.length;
      }),
      withRetry(async () => {
        const uniqueSessions = await prisma.pageView.findMany({
          where: {
            createdAt: { gte: thisMonth },
            sessionId: { not: null },
          },
          select: {
            sessionId: true,
          },
          distinct: ["sessionId"],
        });
        return uniqueSessions.length;
      }),
    ]);

    // Get leads trend (last 7 days)
    const leadsTrend = await withRetry(async () => {
      const trend = [];
      for (let i = 6; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        const nextDate = new Date(date);
        nextDate.setDate(nextDate.getDate() + 1);

        const count = await prisma.lead.count({
          where: {
            createdAt: {
              gte: date,
              lt: nextDate,
            },
          },
        });

        trend.push({
          date: date.toISOString().split("T")[0],
          count,
        });
      }
      return trend;
    });

    // Get messages trend (last 7 days)
    const messagesTrend = await withRetry(async () => {
      const trend = [];
      for (let i = 6; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        const nextDate = new Date(date);
        nextDate.setDate(nextDate.getDate() + 1);

        const count = await prisma.whatsAppMessage.count({
          where: {
            createdAt: {
              gte: date,
              lt: nextDate,
            },
          },
        });

        trend.push({
          date: date.toISOString().split("T")[0],
          count,
        });
      }
      return trend;
    });

    // Get page views trend (last 7 days)
    const pageViewsTrend = await withRetry(async () => {
      const trend = [];
      for (let i = 6; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        const nextDate = new Date(date);
        nextDate.setDate(nextDate.getDate() + 1);

        const count = await prisma.pageView.count({
          where: {
            createdAt: {
              gte: date,
              lt: nextDate,
            },
          },
        });

        trend.push({
          date: date.toISOString().split("T")[0],
          count,
        });
      }
      return trend;
    });

    // Get top pages (last 30 days)
    const topPages = await withRetry(async () => {
      const pageViews = await prisma.pageView.groupBy({
        by: ["path"],
        where: {
          createdAt: {
            gte: last30Days,
          },
        },
        _count: {
          path: true,
        },
        orderBy: {
          _count: {
            path: "desc",
          },
        },
        take: 10,
      });

      return pageViews.map((pv) => ({
        path: pv.path,
        views: pv._count.path,
      }));
    });

    // Calculate growth percentages
    const leadsGrowth =
      leadsLastMonth > 0
        ? ((leadsThisMonth - leadsLastMonth) / leadsLastMonth) * 100
        : leadsThisMonth > 0
        ? 100
        : 0;

    const messagesGrowth =
      messagesThisMonth > 0
        ? ((messagesThisMonth - (messagesThisMonth * 0.9)) / (messagesThisMonth * 0.9)) * 100
        : 0;

    const pageViewsGrowth =
      pageViewsLastMonth > 0
        ? ((pageViewsThisMonth - pageViewsLastMonth) / pageViewsLastMonth) * 100
        : pageViewsThisMonth > 0
        ? 100
        : 0;

    // Format leads by status
    const leadsStatusBreakdown = leadsByStatus.reduce(
      (acc, item) => {
        acc[item.status] = item._count.status;
        return acc;
      },
      {} as Record<string, number>
    );

    return res.status(200).json({
      leads: {
        total: totalLeads,
        today: leadsToday,
        thisMonth: leadsThisMonth,
        lastMonth: leadsLastMonth,
        growth: Math.round(leadsGrowth * 10) / 10,
        byStatus: {
          NEW: leadsStatusBreakdown.NEW || 0,
          CONTACTED: leadsStatusBreakdown.CONTACTED || 0,
          WON: leadsStatusBreakdown.WON || 0,
          LOST: leadsStatusBreakdown.LOST || 0,
        },
        trend: leadsTrend,
      },
      content: {
        caseStudies: {
          total: totalCaseStudies,
          published: publishedCaseStudies,
          thisMonth: caseStudiesThisMonth,
        },
        insights: {
          total: totalInsights,
          published: publishedInsights,
          thisMonth: insightsThisMonth,
        },
        teamMembers: {
          total: totalTeamMembers,
        },
      },
      users: {
        total: totalUsers,
      },
      whatsapp: {
        contacts: {
          total: totalWhatsAppContacts,
          active: activeWhatsAppContacts,
          archived: archivedWhatsAppContacts,
        },
        messages: {
          total: totalWhatsAppMessages,
          today: messagesToday,
          thisMonth: messagesThisMonth,
          growth: Math.round(messagesGrowth * 10) / 10,
          bySource: {
            widget: widgetMessages,
            admin: adminMessages,
            whatsapp: whatsappMessages,
          },
          trend: messagesTrend,
        },
      },
      visitors: {
        pageViews: {
          total: totalPageViews,
          today: pageViewsToday,
          thisMonth: pageViewsThisMonth,
          lastMonth: pageViewsLastMonth,
          growth: Math.round(pageViewsGrowth * 10) / 10,
          trend: pageViewsTrend,
        },
        newVisitors: {
          today: newVisitorsToday,
          thisMonth: newVisitorsThisMonth,
        },
        uniqueVisitors: {
          today: uniqueVisitorsToday,
          thisMonth: uniqueVisitorsThisMonth,
        },
        topPages: topPages,
      },
    });
  } catch (error: any) {
    console.error("Error fetching analytics:", error);
    return res.status(500).json({
      message: "Failed to fetch analytics",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
}

