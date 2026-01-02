/**
 * API endpoint to update existing WhatsApp contacts with source field
 * POST /api/admin/update-contact-sources
 * 
 * This can be used when the database migration can't be run directly
 */

import { NextApiRequest, NextApiResponse } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "../auth/[...nextauth]";
import { prisma } from "@/lib/prisma";
import { Role } from "@prisma/client";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  // Only allow POST
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  // Check authentication
  const session = await getServerSession(req, res, authOptions);
  if (!session) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  // Check admin role
  if (session.user.role !== Role.ADMIN) {
    return res.status(403).json({ message: "Forbidden - Admin access required" });
  }

  try {
    // Update all contacts without source to "whatsapp"
    const result = await prisma.whatsAppContact.updateMany({
      where: {
        OR: [
          { source: null },
          { source: undefined as any },
        ],
      },
      data: {
        source: "whatsapp",
      },
    });

    // Get summary
    const widgetCount = await prisma.whatsAppContact.count({
      where: { source: "widget" },
    });
    const whatsappCount = await prisma.whatsAppContact.count({
      where: { source: "whatsapp" },
    });
    const totalCount = await prisma.whatsAppContact.count();

    return res.status(200).json({
      success: true,
      message: `Updated ${result.count} contacts with source="whatsapp"`,
      summary: {
        widget: widgetCount,
        whatsapp: whatsappCount,
        total: totalCount,
        updated: result.count,
      },
    });
  } catch (error: any) {
    console.error("Error updating contact sources:", error);
    
    if (error.code === "P2021") {
      return res.status(500).json({ 
        message: "Database table not found. Please run migration first.",
        error: error.message 
      });
    }
    
    if (error.code === "P1001") {
      return res.status(500).json({ 
        message: "Cannot connect to database. Please check your DATABASE_URL.",
        error: error.message 
      });
    }

    return res.status(500).json({ 
      message: "Internal server error",
      error: error.message 
    });
  }
}

