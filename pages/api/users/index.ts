import { NextApiRequest, NextApiResponse } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "../auth/[...nextauth]";
import { Role } from "@prisma/client";
import { prisma, withRetry } from "@/lib/prisma";
import * as bcrypt from "bcrypt";
import { sendWelcomeMessage } from "@/lib/user-welcome";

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

// GET /api/users - List all users
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method === "GET") {
    try {
      await verifyAdmin(req, res);
      if (res.headersSent) return;

      const users = await withRetry(async () => {
        return await prisma.user.findMany({
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            role: true,
            createdAt: true,
            updatedAt: true,
            // Don't return passwordHash
          },
          orderBy: {
            createdAt: "desc",
          },
        });
      });

      return res.status(200).json(users);
    } catch (error: any) {
      console.error("Error fetching users:", error);
      return res.status(500).json({
        message: "Failed to fetch users",
        error: process.env.NODE_ENV === "development" ? error.message : undefined,
      });
    }
  }

  // POST /api/users - Create a new user
  if (req.method === "POST") {
    try {
      await verifyAdmin(req, res);
      if (res.headersSent) return;

      const { name, email, phone, password, role } = req.body;

      // Debug logging
      if (process.env.NODE_ENV === "development") {
        console.log("📝 Creating user with data:", {
          name,
          email,
          role,
          roleType: typeof role,
          validRoles: Object.values(Role),
        });
      }

      // Validation
      if (!name || typeof name !== "string" || name.trim() === "") {
        return res.status(400).json({
          message: "Name is required and must be a non-empty string",
        });
      }

      if (!email || typeof email !== "string" || email.trim() === "") {
        return res.status(400).json({
          message: "Email is required and must be a non-empty string",
        });
      }

      if (!password || typeof password !== "string" || password.trim() === "") {
        return res.status(400).json({
          message: "Password is required and must be a non-empty string",
        });
      }

      // Validate role - handle both string and enum values
      const validRoles = Object.values(Role) as string[];
      const roleValue = String(role).toUpperCase();
      
      // Check if role is valid (case-insensitive comparison)
      const isValidRole = validRoles.some(validRole => 
        validRole.toUpperCase() === roleValue
      );
      
      if (!role || !isValidRole) {
        console.error("❌ Invalid role provided:", {
          provided: role,
          providedType: typeof role,
          roleValue: roleValue,
          validRoles: validRoles,
          isValidRole: isValidRole,
        });
        return res.status(400).json({
          message: `Invalid role. Must be one of: ${validRoles.join(", ")}`,
          provided: role,
          validRoles: validRoles,
        });
      }

      // Use the correct enum value (case-sensitive)
      const correctRole = validRoles.find(r => r.toUpperCase() === roleValue) as Role;
      
      if (process.env.NODE_ENV === "development") {
        console.log("✅ Role validation passed:", {
          provided: role,
          corrected: correctRole,
        });
      }

      // Check if user already exists
      const existingUser = await withRetry(async () => {
        return await prisma.user.findUnique({
          where: { email },
        });
      });

      if (existingUser) {
        return res.status(400).json({
          message: "User with this email already exists",
        });
      }

      // Hash password
      const passwordHash = await bcrypt.hash(password, 10);

      // Create user with the corrected role
      const newUser = await withRetry(async () => {
        return await prisma.user.create({
          data: {
            name: name.trim(),
            email: email.trim(),
            phone: phone && phone.trim() !== "" ? phone.trim() : null,
            passwordHash,
            role: correctRole || Role.CLIENT,
          },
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

      // Send welcome WhatsApp message (non-blocking)
      if (newUser.phone) {
        sendWelcomeMessage({
          name: newUser.name,
          email: newUser.email,
          phone: newUser.phone,
          role: newUser.role,
          password: password, // Include password for new users
        }).catch((error) => {
          // Log error but don't fail user creation
          console.error("Failed to send welcome message:", error);
        });
      }

      return res.status(201).json({
        message: "User created successfully",
        user: newUser,
        welcomeMessageSent: !!newUser.phone,
      });
    } catch (error: any) {
      console.error("Error creating user:", error);
      return res.status(500).json({
        message: "Failed to create user",
        error: process.env.NODE_ENV === "development" ? error.message : undefined,
      });
    }
  }

  res.setHeader("Allow", ["GET", "POST"]);
  return res.status(405).json({ message: "Method not allowed" });
}

