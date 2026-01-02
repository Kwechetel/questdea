import { NextApiRequest, NextApiResponse } from "next";
import { prisma, withRetry } from "@/lib/prisma";

/**
 * GET /api/maintenance/status
 * Public endpoint to check if maintenance mode is enabled
 * No authentication required
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "GET") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  try {
    const maintenanceSetting = await withRetry(async () => {
      return await prisma.setting.findUnique({
        where: { key: "maintenanceMode" },
      });
    });

    const isMaintenanceMode = maintenanceSetting?.value === "true";

    return res.status(200).json({
      maintenanceMode: isMaintenanceMode,
    });
  } catch (error: any) {
    console.error("Error checking maintenance mode:", error);
    // On error, assume maintenance mode is off to avoid blocking access
    return res.status(200).json({
      maintenanceMode: false,
    });
  }
}

