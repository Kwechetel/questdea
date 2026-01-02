import { NextApiRequest, NextApiResponse } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "../auth/[...nextauth]";
import { Role } from "@prisma/client";
import { prisma, withRetry } from "@/lib/prisma";

async function verifyAdmin(req: NextApiRequest, res: NextApiResponse) {
  try {
    const session = await withRetry(
      async () => await getServerSession(req, res, authOptions),
      3,
      1000
    );

    if (!session || session.user?.role !== Role.ADMIN) {
      res.status(401).json({ message: "Unauthorized" });
      return null;
    }

    return session;
  } catch (error: any) {
    console.error("Error verifying admin session:", error);
    res.status(401).json({ message: "Unauthorized" });
    return null;
  }
}

// GET /api/settings/backup - Get backup settings
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method === "GET") {
    try {
      await verifyAdmin(req, res);
      if (res.headersSent) return;

      // Get backup settings from database
      const settings = await withRetry(async () => {
        const autoBackupEnabled = await prisma.setting.findUnique({
          where: { key: "autoBackupEnabled" },
        });
        const schedule = await prisma.setting.findUnique({
          where: { key: "autoBackupSchedule" },
        });
        const time = await prisma.setting.findUnique({
          where: { key: "autoBackupTime" },
        });

        return {
          enabled: autoBackupEnabled?.value === "true",
          schedule: schedule?.value || "daily",
          time: time?.value || "02:00",
        };
      });

      return res.status(200).json(settings);
    } catch (error: any) {
      console.error("Error fetching backup settings:", error);
      return res.status(500).json({
        message: "Failed to fetch settings",
        error: process.env.NODE_ENV === "development" ? error.message : undefined,
      });
    }
  }

  // POST /api/settings/backup - Update backup settings
  if (req.method === "POST") {
    try {
      const session = await verifyAdmin(req, res);
      if (res.headersSent || !session) return;

      const { enabled, schedule, time } = req.body;

      // Validate inputs
      if (typeof enabled !== "boolean") {
        return res.status(400).json({ message: "Invalid enabled value" });
      }
      if (schedule && !["daily", "weekly", "monthly"].includes(schedule)) {
        return res.status(400).json({ message: "Invalid schedule" });
      }
      if (time && !/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/.test(time)) {
        return res.status(400).json({ message: "Invalid time format" });
      }

      // Update settings in database
      await withRetry(async () => {
        await prisma.setting.upsert({
          where: { key: "autoBackupEnabled" },
          update: {
            value: String(enabled),
            updatedBy: session.user?.id,
          },
          create: {
            key: "autoBackupEnabled",
            value: String(enabled),
            description: "Enable automatic backups",
            updatedBy: session.user?.id,
          },
        });

        if (schedule) {
          await prisma.setting.upsert({
            where: { key: "autoBackupSchedule" },
            update: {
              value: schedule,
              updatedBy: session.user?.id,
            },
            create: {
              key: "autoBackupSchedule",
              value: schedule,
              description: "Backup schedule frequency",
              updatedBy: session.user?.id,
            },
          });
        }

        if (time) {
          await prisma.setting.upsert({
            where: { key: "autoBackupTime" },
            update: {
              value: time,
              updatedBy: session.user?.id,
            },
            create: {
              key: "autoBackupTime",
              value: time,
              description: "Backup time (24-hour format)",
              updatedBy: session.user?.id,
            },
          });
        }
      });

      return res.status(200).json({
        message: "Settings updated successfully",
        settings: {
          enabled,
          schedule: schedule || "daily",
          time: time || "02:00",
        },
      });
    } catch (error: any) {
      console.error("Error updating backup settings:", error);
      return res.status(500).json({
        message: "Failed to update settings",
        error: process.env.NODE_ENV === "development" ? error.message : undefined,
      });
    }
  }

  res.setHeader("Allow", ["GET", "POST"]);
  return res.status(405).json({ message: "Method not allowed" });
}

