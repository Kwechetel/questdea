import { NextApiRequest, NextApiResponse } from "next";
import { prisma, withRetry } from "@/lib/prisma";

// Public endpoint for home page stats (no authentication required)
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "GET") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  try {
    // Get public stats (only published content counts)
    const [totalCaseStudies, totalInsights, totalLeads] = await Promise.all([
      withRetry(
        () =>
          prisma.caseStudy.count({
            where: { published: true },
          }),
        3,
        2000
      ),
      withRetry(
        () =>
          prisma.insight.count({
            where: { published: true },
          }),
        3,
        2000
      ),
      withRetry(
        () =>
          prisma.lead.count({
            where: {},
          }),
        3,
        2000
      ),
    ]);

    return res.status(200).json({
      projects: totalCaseStudies,
      insights: totalInsights,
      leads: totalLeads,
      clients: totalLeads, // Using leads as clients count
    });
  } catch (error: any) {
    console.error("Error fetching public stats:", error);
    // Return default values on error instead of failing
    return res.status(200).json({
      projects: 0,
      insights: 0,
      leads: 0,
      clients: 0,
    });
  }
}

