import { NextApiRequest, NextApiResponse } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "../auth/[...nextauth]";
import { prisma, withRetry } from "@/lib/prisma";
import { Role } from "@prisma/client";
import { hasPermission } from "@/lib/permissions";

// GET /api/admin/reports - Get report data based on filters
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
    if (!hasPermission(userRole, "canViewAnalytics")) {
      return res.status(403).json({ message: "Forbidden - Analytics access required" });
    }

    // Get query parameters
    const { dateRange, startDate, endDate } = req.query;

    // Calculate date ranges
    const now = new Date();
    let start: Date;
    let end: Date = new Date(now);

    switch (dateRange) {
      case "today":
        start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        break;
      case "last7days":
        start = new Date(now);
        start.setDate(start.getDate() - 7);
        break;
      case "last30days":
        start = new Date(now);
        start.setDate(start.getDate() - 30);
        break;
      case "last90days":
        start = new Date(now);
        start.setDate(start.getDate() - 90);
        break;
      case "thismonth":
        start = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
      case "lastmonth":
        start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        end = new Date(now.getFullYear(), now.getMonth(), 0);
        break;
      case "thisyear":
        start = new Date(now.getFullYear(), 0, 1);
        break;
      case "custom":
        if (startDate && endDate) {
          start = new Date(startDate as string);
          end = new Date(endDate as string);
          end.setHours(23, 59, 59, 999);
        } else {
          start = new Date(now);
          start.setDate(start.getDate() - 30);
        }
        break;
      default:
        start = new Date(now);
        start.setDate(start.getDate() - 30);
    }

    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);

    // Fetch report data
    const [
      totalLeads,
      leadsToday,
      leadsThisMonth,
      leadsLastMonth,
      leadsInRange,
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
      messagesInRange,
      widgetMessages,
      adminMessages,
      whatsappMessages,
      totalPageViews,
      pageViewsToday,
      pageViewsThisMonth,
      pageViewsLastMonth,
      pageViewsInRange,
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
        prisma.lead.count({
          where: { createdAt: { gte: start, lte: end } },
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
          where: { createdAt: { gte: start, lte: end } },
        })
      ),
      withRetry(() =>
        prisma.whatsAppMessage.count({
          where: { source: "widget", createdAt: { gte: start, lte: end } },
        })
      ),
      withRetry(() =>
        prisma.whatsAppMessage.count({
          where: { source: "admin", createdAt: { gte: start, lte: end } },
        })
      ),
      withRetry(() =>
        prisma.whatsAppMessage.count({
          where: { source: "whatsapp", createdAt: { gte: start, lte: end } },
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
      withRetry(() =>
        prisma.pageView.count({
          where: { createdAt: { gte: start, lte: end } },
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

      // Unique Visitors (using sessionId)
      withRetry(() =>
        prisma.pageView.findMany({
          where: { createdAt: { gte: today }, sessionId: { not: null } },
          select: { sessionId: true },
          distinct: ["sessionId"],
        }).then((result) => result.length)
      ),
      withRetry(() =>
        prisma.pageView.findMany({
          where: { createdAt: { gte: thisMonth }, sessionId: { not: null } },
          select: { sessionId: true },
          distinct: ["sessionId"],
        }).then((result) => result.length)
      ),
    ]);

    // Calculate growth rates
    const leadsGrowth =
      leadsLastMonth > 0
        ? ((leadsThisMonth - leadsLastMonth) / leadsLastMonth) * 100
        : 0;

    const pageViewsGrowth =
      pageViewsLastMonth > 0
        ? ((pageViewsThisMonth - pageViewsLastMonth) / pageViewsLastMonth) * 100
        : 0;

    const messagesGrowth =
      messagesThisMonth > 0 && messagesInRange > 0
        ? ((messagesThisMonth - messagesInRange) / messagesInRange) * 100
        : 0;

    // Format leads by status
    const leadsByStatusFormatted = {
      NEW: 0,
      CONTACTED: 0,
      WON: 0,
      LOST: 0,
    };

    leadsByStatus.forEach((item: any) => {
      leadsByStatusFormatted[item.status as keyof typeof leadsByStatusFormatted] =
        item._count.status;
    });

    // Get top pages
    const topPages = await withRetry(() =>
      prisma.pageView.groupBy({
        by: ["path"],
        where: {
          createdAt: { gte: start, lte: end },
        },
        _count: { path: true },
        orderBy: { _count: { path: "desc" } },
        take: 10,
      })
    );

    const topPagesFormatted = topPages.map((page: any) => ({
      path: page.path,
      views: page._count.path,
    }));

    // Get trend data for the selected range
    const trendDays = Math.min(Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)), 30);
    const leadsTrend = [];
    const messagesTrend = [];
    const pageViewsTrend = [];

    for (let i = 0; i < trendDays; i++) {
      const date = new Date(start);
      date.setDate(date.getDate() + i);
      const nextDate = new Date(date);
      nextDate.setDate(nextDate.getDate() + 1);

      const [leadsCount, messagesCount, viewsCount] = await Promise.all([
        withRetry(() =>
          prisma.lead.count({
            where: {
              createdAt: { gte: date, lt: nextDate },
            },
          })
        ),
        withRetry(() =>
          prisma.whatsAppMessage.count({
            where: {
              createdAt: { gte: date, lt: nextDate },
            },
          })
        ),
        withRetry(() =>
          prisma.pageView.count({
            where: {
              createdAt: { gte: date, lt: nextDate },
            },
          })
        ),
      ]);

      leadsTrend.push({ date: date.toISOString().split("T")[0], count: leadsCount });
      messagesTrend.push({ date: date.toISOString().split("T")[0], count: messagesCount });
      pageViewsTrend.push({ date: date.toISOString().split("T")[0], count: viewsCount });
    }

    // Return comprehensive report data
    return res.status(200).json({
      leads: {
        total: totalLeads,
        today: leadsToday,
        thisMonth: leadsThisMonth,
        lastMonth: leadsLastMonth,
        inRange: leadsInRange,
        growth: leadsGrowth,
        byStatus: leadsByStatusFormatted,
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
          inRange: messagesInRange,
          growth: messagesGrowth,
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
          inRange: pageViewsInRange,
          growth: pageViewsGrowth,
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
        topPages: topPagesFormatted,
      },
    });
  } catch (error: any) {
    console.error("Error generating report:", error);
    return res.status(500).json({
      message: "Failed to generate report",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
}

