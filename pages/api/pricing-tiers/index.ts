import { NextApiRequest, NextApiResponse } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "../auth/[...nextauth]";
import { prisma, withRetry } from "@/lib/prisma";
import { Role, ActivityType } from "@prisma/client";
import { hasPermission } from "@/lib/permissions";
import { logActivity, getClientIP, getUserAgent } from "@/lib/activity-log";
import { z } from "zod";

const pricingTierSchema = z.object({
  tierNumber: z.number().int().min(1).max(5),
  title: z.string().min(1, "Title is required"),
  price: z.string().min(1, "Price is required"),
  description: z.string().min(1, "Description is required"),
  features: z.array(z.string()).min(1, "At least one feature is required"),
  color: z.string().min(1, "Color is required"),
  colorDark: z.string().min(1, "Dark color is required"),
  deliverables: z.string().optional().nullable(),
  bestFor: z.string().optional().nullable(),
  outcome: z.string().optional().nullable(),
  isActive: z.boolean().default(true),
  order: z.number().int().default(0),
});

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method === "GET") {
    try {
      const { admin } = req.query;
      let whereClause: any = { isActive: true };

      // If 'admin' query param is present, check for admin session
      if (admin === "true") {
        const session = await getServerSession(req, res, authOptions);
        if (!session || !session.user?.role) {
          return res.status(401).json({ message: "Unauthorized" });
        }
        const userRole = session.user.role as Role;
        if (!hasPermission(userRole, "canViewContent")) {
          return res.status(403).json({ message: "Forbidden" });
        }
        whereClause = {}; // Admins can view all, regardless of isActive
      }

      const pricingTiers = await withRetry(() =>
        prisma.pricingTier.findMany({
          where: whereClause,
          orderBy: { order: "asc" },
        })
      );
      return res.status(200).json(pricingTiers);
    } catch (error: any) {
      console.error("Error fetching pricing tiers:", error);
      
      // Handle database connection errors
      if (error.code === "P1001" || error.message?.includes("Can't reach database server")) {
        return res.status(503).json({
          message: "Database connection failed. Please check your database connection.",
          error: "DATABASE_CONNECTION_ERROR"
        });
      }
      
      return res.status(500).json({
        message: "Failed to fetch pricing tiers",
        error: process.env.NODE_ENV === "development" ? error.message : undefined,
      });
    }
  } else if (req.method === "POST") {
    const session = await getServerSession(req, res, authOptions);
    if (!session || !session.user?.role) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    const userRole = session.user.role as Role;
    if (!hasPermission(userRole, "canManageContent")) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const validationResult = pricingTierSchema.safeParse(req.body);
    if (!validationResult.success) {
      return res.status(400).json({
        message: "Invalid request body",
        errors: validationResult.error.flatten().fieldErrors,
      });
    }

    const data = validationResult.data;

    try {
      const existingTier = await prisma.pricingTier.findUnique({
        where: { tierNumber: data.tierNumber },
      });
      if (existingTier) {
        return res.status(409).json({ message: `Pricing tier ${data.tierNumber} already exists.` });
      }

      const newTier = await withRetry(() =>
        prisma.pricingTier.create({ data })
      );

      await logActivity(
        session.user?.id || null,
        session.user?.name || null,
        session.user?.email || null,
        ActivityType.SETTINGS_UPDATED,
        `Created new pricing tier: ${newTier.title} (Tier ${newTier.tierNumber})`,
        { tierId: newTier.id, title: newTier.title, tierNumber: newTier.tierNumber },
        getClientIP(req),
        getUserAgent(req)
      );

      return res.status(201).json(newTier);
    } catch (error: any) {
      console.error("Error creating pricing tier:", error);
      return res.status(500).json({ message: "Failed to create pricing tier" });
    }
  } else {
    res.setHeader("Allow", ["GET", "POST"]);
    return res.status(405).end(`Method ${req.method} Not Allowed`);
  }
}

