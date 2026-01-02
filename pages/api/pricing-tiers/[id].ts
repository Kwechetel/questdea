import { NextApiRequest, NextApiResponse } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "../auth/[...nextauth]";
import { prisma, withRetry } from "@/lib/prisma";
import { Role, ActivityType } from "@prisma/client";
import { hasPermission } from "@/lib/permissions";
import { logActivity, getClientIP, getUserAgent } from "@/lib/activity-log";
import { z } from "zod";

const updatePricingTierSchema = z.object({
  tierNumber: z.number().int().min(1).max(5).optional(),
  title: z.string().min(1, "Title is required").optional(),
  price: z.string().min(1, "Price is required").optional(),
  description: z.string().min(1, "Description is required").optional(),
  features: z.array(z.string()).min(1, "At least one feature is required").optional(),
  color: z.string().min(1, "Color is required").optional(),
  colorDark: z.string().min(1, "Dark color is required").optional(),
  deliverables: z.string().optional().nullable(),
  bestFor: z.string().optional().nullable(),
  outcome: z.string().optional().nullable(),
  isActive: z.boolean().optional(),
  order: z.number().int().optional(),
});

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const { id } = req.query;

  if (!id || typeof id !== "string") {
    return res.status(400).json({ message: "Invalid pricing tier ID" });
  }

  const session = await getServerSession(req, res, authOptions);
  if (!session || !session.user?.role) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  const userRole = session.user.role as Role;
  if (!hasPermission(userRole, "canManageContent")) {
    return res.status(403).json({ message: "Forbidden" });
  }

  if (req.method === "GET") {
    try {
      const tier = await withRetry(() =>
        prisma.pricingTier.findUnique({ where: { id } })
      );
      if (!tier) {
        return res.status(404).json({ message: "Pricing tier not found" });
      }
      return res.status(200).json(tier);
    } catch (error: any) {
      console.error("Error fetching pricing tier:", error);
      return res.status(500).json({ message: "Failed to fetch pricing tier" });
    }
  } else if (req.method === "PATCH") {
    const validationResult = updatePricingTierSchema.safeParse(req.body);
    if (!validationResult.success) {
      return res.status(400).json({
        message: "Invalid request body",
        errors: validationResult.error.flatten().fieldErrors,
      });
    }

    const data = validationResult.data;

    // Check if tierNumber is being changed and if it conflicts with existing tier
    if (data.tierNumber) {
      const existingTier = await prisma.pricingTier.findUnique({
        where: { tierNumber: data.tierNumber },
      });
      if (existingTier && existingTier.id !== id) {
        return res.status(409).json({
          message: `Pricing tier ${data.tierNumber} already exists.`,
        });
      }
    }

    try {
      const updatedTier = await withRetry(() =>
        prisma.pricingTier.update({
          where: { id },
          data,
        })
      );

      await logActivity(
        session.user?.id || null,
        session.user?.name || null,
        session.user?.email || null,
        ActivityType.SETTINGS_UPDATED,
        `Updated pricing tier: ${updatedTier.title} (Tier ${updatedTier.tierNumber})`,
        { tierId: updatedTier.id, title: updatedTier.title, tierNumber: updatedTier.tierNumber, updates: data },
        getClientIP(req),
        getUserAgent(req)
      );

      return res.status(200).json(updatedTier);
    } catch (error: any) {
      console.error("Error updating pricing tier:", error);
      return res.status(500).json({ message: "Failed to update pricing tier" });
    }
  } else if (req.method === "DELETE") {
    try {
      const deletedTier = await withRetry(() =>
        prisma.pricingTier.delete({ where: { id } })
      );

      await logActivity(
        session.user?.id || null,
        session.user?.name || null,
        session.user?.email || null,
        ActivityType.SETTINGS_UPDATED,
        `Deleted pricing tier: ${deletedTier.title} (Tier ${deletedTier.tierNumber})`,
        { tierId: deletedTier.id, title: deletedTier.title, tierNumber: deletedTier.tierNumber },
        getClientIP(req),
        getUserAgent(req)
      );

      return res.status(200).json({ message: "Pricing tier deleted successfully" });
    } catch (error: any) {
      console.error("Error deleting pricing tier:", error);
      return res.status(500).json({ message: "Failed to delete pricing tier" });
    }
  } else {
    res.setHeader("Allow", ["GET", "PATCH", "DELETE"]);
    return res.status(405).end(`Method ${req.method} Not Allowed`);
  }
}

