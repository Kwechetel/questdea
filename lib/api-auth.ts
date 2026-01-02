import { NextApiRequest, NextApiResponse } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "@/pages/api/auth/[...nextauth]";
import { Role } from "@prisma/client";
import { hasPermission } from "./permissions";

/**
 * Verify that the user has a specific permission
 * Returns the session if authorized, null otherwise
 */
export async function verifyPermission(
  req: NextApiRequest,
  res: NextApiResponse,
  permission: keyof import("./permissions").Permission
): Promise<any> {
  try {
    const session = await getServerSession(req, res, authOptions);

    if (!session) {
      res.status(401).json({ message: "Unauthorized" });
      return null;
    }

    const userRole = session.user?.role as Role;
    
    if (!userRole || !hasPermission(userRole, permission)) {
      res.status(403).json({ 
        message: "Forbidden - Insufficient permissions",
        required: permission 
      });
      return null;
    }

    return session;
  } catch (error: any) {
    console.error("Error verifying permission:", error);
    res.status(401).json({ message: "Unauthorized" });
    return null;
  }
}

/**
 * Verify that the user has admin access (for operations that should remain admin-only)
 * Returns the session if authorized, null otherwise
 */
export async function verifyAdmin(
  req: NextApiRequest,
  res: NextApiResponse
): Promise<any> {
  return verifyPermission(req, res, "canManageUsers");
}

/**
 * Verify that the user has any admin access (not CLIENT)
 * Returns the session if authorized, null otherwise
 */
export async function verifyAdminAccess(
  req: NextApiRequest,
  res: NextApiResponse
): Promise<any> {
  try {
    const session = await getServerSession(req, res, authOptions);

    if (!session) {
      res.status(401).json({ message: "Unauthorized" });
      return null;
    }

    const userRole = session.user?.role as Role;
    
    if (!userRole || userRole === Role.CLIENT) {
      res.status(403).json({ message: "Forbidden - Admin access required" });
      return null;
    }

    return session;
  } catch (error: any) {
    console.error("Error verifying admin access:", error);
    res.status(401).json({ message: "Unauthorized" });
    return null;
  }
}

