import { NextApiRequest, NextApiResponse } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "../auth/[...nextauth]";
import { Role } from "@prisma/client";
import { prisma, withRetry } from "@/lib/prisma";
import * as bcrypt from "bcrypt";

async function verifyAdmin(req: NextApiRequest, res: NextApiResponse) {
  try {
    const session = await withRetry(
      async () => await getServerSession(req, res, authOptions),
      3,
      1000
    );

    if (!session || session.user?.role !== Role.ADMIN) {
      res.status(401).json({ message: "Unauthorized - Admin access required" });
      return null;
    }

    return session;
  } catch (error: any) {
    console.error("Error verifying admin session:", error);
    res.status(401).json({ message: "Unauthorized" });
    return null;
  }
}

// GET /api/users/[id] - Get user by ID
// PUT /api/users/[id] - Update user
// DELETE /api/users/[id] - Delete user
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const { id } = req.query;

  if (!id || typeof id !== "string") {
    return res.status(400).json({ message: "User ID is required" });
  }

  if (req.method === "GET") {
    try {
      await verifyAdmin(req, res);
      if (res.headersSent) return;

      const user = await withRetry(async () => {
        return await prisma.user.findUnique({
          where: { id },
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            role: true,
            createdAt: true,
            updatedAt: true,
          },
        });
      });

      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      return res.status(200).json(user);
    } catch (error: any) {
      console.error("Error fetching user:", error);
      return res.status(500).json({
        message: "Failed to fetch user",
        error: process.env.NODE_ENV === "development" ? error.message : undefined,
      });
    }
  }

  if (req.method === "PUT") {
    try {
      await verifyAdmin(req, res);
      if (res.headersSent) return;

      const { name, email, phone, password, role } = req.body;

      // Check if user exists
      const existingUser = await withRetry(async () => {
        return await prisma.user.findUnique({
          where: { id },
        });
      });

      if (!existingUser) {
        return res.status(404).json({ message: "User not found" });
      }

      // Prevent self-deletion of admin role
      const session = await getServerSession(req, res, authOptions);
      if (session?.user?.id === id && role !== Role.ADMIN) {
        return res.status(400).json({
          message: "You cannot change your own role from ADMIN",
        });
      }

      // Build update data
      const updateData: any = {};
      if (name) updateData.name = name;
      if (email && email !== existingUser.email) {
        // Check if new email is already taken
        const emailTaken = await withRetry(async () => {
          return await prisma.user.findUnique({
            where: { email },
          });
        });
        if (emailTaken) {
          return res.status(400).json({
            message: "Email already in use",
          });
        }
        updateData.email = email.trim();
      }
      if (phone !== undefined) {
        updateData.phone = phone && phone.trim() !== "" ? phone.trim() : null;
      }
      if (role && Object.values(Role).includes(role)) {
        updateData.role = role;
      }
      if (password) {
        updateData.passwordHash = await bcrypt.hash(password, 10);
        updateData.passwordChangedAt = new Date(); // Invalidate all sessions when admin changes password
      }

      const updatedUser = await withRetry(async () => {
        return await prisma.user.update({
          where: { id },
          data: updateData,
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            createdAt: true,
            updatedAt: true,
          },
        });
      });

      return res.status(200).json({
        message: "User updated successfully",
        user: updatedUser,
      });
    } catch (error: any) {
      console.error("Error updating user:", error);
      return res.status(500).json({
        message: "Failed to update user",
        error: process.env.NODE_ENV === "development" ? error.message : undefined,
      });
    }
  }

  if (req.method === "DELETE") {
    try {
      await verifyAdmin(req, res);
      if (res.headersSent) return;

      // Prevent self-deletion
      const session = await getServerSession(req, res, authOptions);
      if (session?.user?.id === id) {
        return res.status(400).json({
          message: "You cannot delete your own account",
        });
      }

      // Check if user exists
      const existingUser = await withRetry(async () => {
        return await prisma.user.findUnique({
          where: { id },
        });
      });

      if (!existingUser) {
        return res.status(404).json({ message: "User not found" });
      }

      await withRetry(async () => {
        return await prisma.user.delete({
          where: { id },
        });
      });

      return res.status(200).json({
        message: "User deleted successfully",
      });
    } catch (error: any) {
      console.error("Error deleting user:", error);
      return res.status(500).json({
        message: "Failed to delete user",
        error: process.env.NODE_ENV === "development" ? error.message : undefined,
      });
    }
  }

  res.setHeader("Allow", ["GET", "PUT", "DELETE"]);
  return res.status(405).json({ message: "Method not allowed" });
}

