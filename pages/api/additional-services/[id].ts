import { NextApiRequest, NextApiResponse } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "../auth/[...nextauth]";
import { prisma, withRetry } from "@/lib/prisma";
import { Role, ActivityType } from "@prisma/client";
import { hasPermission } from "@/lib/permissions";
import { logActivity, getClientIP, getUserAgent } from "@/lib/activity-log";
import { z } from "zod";

const updateAdditionalServiceSchema = z.object({
  title: z.string().min(1, "Title is required").optional(),
  price: z.string().min(1, "Price is required").optional(),
  description: z.string().min(1, "Description is required").optional(),
  features: z.array(z.string()).min(1, "At least one feature is required").optional(),
  deliverables: z.string().optional().nullable(),
  bestFor: z.string().optional().nullable(),
  outcome: z.string().optional().nullable(),
  icon: z.string().optional().nullable(),
  color: z.string().min(1, "Color is required").optional(),
  colorDark: z.string().min(1, "Dark color is required").optional(),
  isActive: z.boolean().optional(),
  order: z.number().int().optional(),
});

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const { id } = req.query;

  if (!id || typeof id !== "string") {
    return res.status(400).json({ message: "Invalid additional service ID" });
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
      const service = await withRetry(() =>
        prisma.additionalService.findUnique({ where: { id } })
      );
      if (!service) {
        return res.status(404).json({ message: "Additional service not found" });
      }
      return res.status(200).json(service);
    } catch (error: any) {
      console.error("Error fetching additional service:", error);
      return res.status(500).json({ message: "Failed to fetch additional service" });
    }
  } else if (req.method === "PATCH") {
    const validationResult = updateAdditionalServiceSchema.safeParse(req.body);
    if (!validationResult.success) {
      return res.status(400).json({
        message: "Invalid request body",
        errors: validationResult.error.flatten().fieldErrors,
      });
    }

    const data = validationResult.data;

    try {
      const updatedService = await withRetry(() =>
        prisma.additionalService.update({
          where: { id },
          data,
        })
      );

      await logActivity(
        session.user?.id || null,
        session.user?.name || null,
        session.user?.email || null,
        ActivityType.SETTINGS_UPDATED,
        `Updated additional service: ${updatedService.title}`,
        { serviceId: updatedService.id, title: updatedService.title, updates: data },
        getClientIP(req),
        getUserAgent(req)
      );

      return res.status(200).json(updatedService);
    } catch (error: any) {
      console.error("Error updating additional service:", error);
      return res.status(500).json({ message: "Failed to update additional service" });
    }
  } else if (req.method === "DELETE") {
    try {
      const deletedService = await withRetry(() =>
        prisma.additionalService.delete({ where: { id } })
      );

      await logActivity(
        session.user?.id || null,
        session.user?.name || null,
        session.user?.email || null,
        ActivityType.SETTINGS_UPDATED,
        `Deleted additional service: ${deletedService.title}`,
        { serviceId: deletedService.id, title: deletedService.title },
        getClientIP(req),
        getUserAgent(req)
      );

      return res.status(200).json({ message: "Additional service deleted successfully" });
    } catch (error: any) {
      console.error("Error deleting additional service:", error);
      return res.status(500).json({ message: "Failed to delete additional service" });
    }
  } else {
    res.setHeader("Allow", ["GET", "PATCH", "DELETE"]);
    return res.status(405).end(`Method ${req.method} Not Allowed`);
  }
}

