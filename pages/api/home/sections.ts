import { NextApiRequest, NextApiResponse } from "next";
import { prisma, withRetry } from "@/lib/prisma";

// GET /api/home/sections - Get home page section visibility settings (public)
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "GET") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  try {
    // Get home page section settings
    const sectionKeys = [
      "homePageShowPricingTiers",
      "homePageShowStats",
      "homePageShowCaseStudies",
      "homePageShowInsights",
      "homePageShowQuoteForm",
      "homePageShowWhatsAppWidget",
      "homePageShowAdditionalServices",
    ];

    const settings = await withRetry(async () => {
      const allSettings = await prisma.setting.findMany({
        where: {
          key: {
            in: sectionKeys,
          },
        },
      });

      // Convert array to object, defaulting to "true" if not set
      const settingsObj: Record<string, boolean> = {};
      sectionKeys.forEach((key) => {
        const setting = allSettings.find((s) => s.key === key);
        settingsObj[key] = setting ? setting.value !== "false" : true;
      });

      return settingsObj;
    });

    return res.status(200).json(settings);
  } catch (error: any) {
    console.error("Error fetching home page section settings:", error);
    // Return defaults (all enabled) on error
    return res.status(200).json({
      homePageShowPricingTiers: true,
      homePageShowStats: true,
      homePageShowCaseStudies: true,
      homePageShowInsights: true,
      homePageShowQuoteForm: true,
      homePageShowWhatsAppWidget: true,
      homePageShowAdditionalServices: true,
    });
  }
}

