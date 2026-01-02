import { NextApiRequest, NextApiResponse } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "../auth/[...nextauth]";
import { prisma, withRetry } from "@/lib/prisma";
import { Role, ActivityType } from "@prisma/client";
import { hasPermission } from "@/lib/permissions";
import { logActivity, getClientIP, getUserAgent } from "@/lib/activity-log";
import { z } from "zod";

// GET /api/admin/settings - Get all settings
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method === "GET") {
    try {
      // Verify admin access
      const session = await getServerSession(req, res, authOptions);
      if (!session || !session.user?.role) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const userRole = session.user.role as Role;
      if (!hasPermission(userRole, "canManageSettings")) {
        return res.status(403).json({ message: "Forbidden - Settings access required" });
      }

      // Test database connection first
      try {
        await withRetry(() => prisma.$queryRaw`SELECT 1`, 2, 1000);
      } catch (dbTestError: any) {
        console.error("Database connection test failed:", dbTestError);
        return res.status(503).json({
          message: "Database connection failed. Please check your database connection.",
          error: process.env.NODE_ENV === "development" ? dbTestError.message : undefined,
        });
      }

      // Get all settings
      const settings = await withRetry(
        async () => {
          const allSettings = await prisma.setting.findMany({
            orderBy: { key: "asc" },
          });

          // Convert array to object for easier access
          const settingsObj: Record<string, string> = {};
          allSettings.forEach((setting) => {
            settingsObj[setting.key] = setting.value;
          });

          return settingsObj;
        },
        3,
        1000
      );

      return res.status(200).json(settings);
    } catch (error: any) {
      console.error("Error fetching settings:", error);
      
      // Provide more specific error messages
      let errorMessage = "Failed to fetch settings";
      let statusCode = 500;
      
      if (error.code === "P1001" || error.message?.includes("Can't reach database")) {
        errorMessage = "Database connection failed. Please ensure your database is running.";
        statusCode = 503;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      return res.status(statusCode).json({
        message: errorMessage,
        error: process.env.NODE_ENV === "development" ? error.message : undefined,
      });
    }
  }

  // PUT /api/admin/settings - Update settings
  if (req.method === "PUT") {
    try {
      // Verify admin access
      const session = await getServerSession(req, res, authOptions);
      if (!session || !session.user?.role) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const userRole = session.user.role as Role;
      if (!hasPermission(userRole, "canManageSettings")) {
        return res.status(403).json({ message: "Forbidden - Settings access required" });
      }

      const { settings } = req.body;

      if (!settings || typeof settings !== "object") {
        console.error("Invalid settings object received:", settings);
        return res.status(400).json({ message: "Invalid settings object" });
      }

      console.log("Received settings to update:", Object.keys(settings));
      console.log("Settings values:", settings);

      // Update settings
      let savedSettings: any[] = [];
      try {
        savedSettings = await withRetry(async () => {
          const updates = Object.entries(settings).map(([key, value]) => {
            const stringValue = String(value);
            console.log(`Upserting setting: ${key} = ${stringValue}`);
            return prisma.setting.upsert({
              where: { key },
              update: {
                value: stringValue,
                updatedBy: session.user?.id || null,
              },
              create: {
                key,
                value: stringValue,
                description: `Setting: ${key}`,
                updatedBy: session.user?.id || null,
              },
            });
          });

          const results = await Promise.all(updates);
          console.log(`Successfully updated ${results.length} settings`);
          
          // Verify the settings were actually saved by reading them back
          const savedKeys = results.map(r => r.key);
          const verified = await prisma.setting.findMany({
            where: {
              key: {
                in: savedKeys,
              },
            },
          });
          
          console.log("Verified saved settings:", verified.map(s => ({ key: s.key, value: s.value })));
          
          // Double-check: ensure all settings were saved correctly
          const missing = savedKeys.filter(key => !verified.find(s => s.key === key));
          if (missing.length > 0) {
            console.error("⚠️ Some settings were not saved:", missing);
            throw new Error(`Failed to save settings: ${missing.join(", ")}`);
          }
          
          return verified;
        }, 3, 2000); // Retry up to 3 times with 2 second delay
      } catch (dbError: any) {
        console.error("Database error during save:", dbError);
        throw new Error(`Database error: ${dbError.message || "Failed to save settings"}`);
      }

      // Log activity
      const updatedKeys = Object.keys(settings);
      await logActivity(
        session.user?.id || null,
        session.user?.name || null,
        session.user?.email || null,
        ActivityType.SETTINGS_UPDATED,
        `Updated ${updatedKeys.length} setting(s): ${updatedKeys.join(", ")}`,
        { updatedKeys, settings },
        getClientIP(req),
        getUserAgent(req)
      ).catch(err => {
        console.error("Error logging activity (non-critical):", err);
      });

      // Return success with saved settings for verification
      const savedSettingsObj: Record<string, string> = {};
      savedSettings.forEach((setting) => {
        savedSettingsObj[setting.key] = setting.value;
      });

      return res.status(200).json({ 
        message: "Settings updated successfully",
        saved: savedSettingsObj,
        count: savedSettings.length
      });
    } catch (error: any) {
      console.error("Error updating settings:", error);
      return res.status(500).json({
        message: "Failed to update settings",
        error: process.env.NODE_ENV === "development" ? error.message : undefined,
      });
    }
  }

  return res.status(405).json({ message: "Method not allowed" });
}

