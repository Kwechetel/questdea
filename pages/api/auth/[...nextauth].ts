import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import type { NextAuthOptions } from "next-auth";
import { prisma, withRetry } from "@/lib/prisma";
import * as bcrypt from "bcrypt";
import { Role, ActivityType } from "@prisma/client";
import {
  checkLoginRateLimit,
  getClientIP,
  resetLoginAttempts,
} from "@/lib/rate-limit";
import { logActivity, getUserAgent } from "@/lib/activity-log";

// Validate NEXTAUTH_SECRET is set
if (!process.env.NEXTAUTH_SECRET) {
  console.error(
    "❌ NEXTAUTH_SECRET is not set! Please add it to your environment variables."
  );
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "NEXTAUTH_SECRET is required in production. Please add it to Vercel environment variables."
    );
  }
}

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, req) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Email and password are required");
        }

        // Rate limiting: use email + IP for tracking
        const clientIP = req ? getClientIP(req) : "unknown";
        const identifier = `${credentials.email}:${clientIP}`;
        const rateLimit = checkLoginRateLimit(identifier);

        if (!rateLimit.allowed) {
          if (rateLimit.lockedUntil) {
            const minutesLeft = Math.ceil(
              (rateLimit.lockedUntil - Date.now()) / 60000
            );
            throw new Error(
              `Too many failed attempts. Account locked for ${minutesLeft} minute(s).`
            );
          }
          throw new Error(
            "Too many login attempts. Please try again in 15 minutes."
          );
        }

        try {
          // Find user by email with retry for connection issues
          const user = await withRetry(
            () =>
              prisma.user.findUnique({
                where: { email: credentials.email },
              }),
            3,
            1000
          );

          if (!user) {
            // Don't reveal if user exists - generic error
            throw new Error("Invalid email or password");
          }

          // Verify password
          const isValidPassword = await bcrypt.compare(
            credentials.password,
            user.passwordHash
          );

          if (!isValidPassword) {
            throw new Error("Invalid email or password");
          }

          // Reset rate limit on successful login
          resetLoginAttempts(identifier);

          // Log login activity (with retry, but don't fail login if logging fails)
          try {
            await withRetry(
              () =>
                logActivity(
                  user.id,
                  user.name,
                  user.email,
                  ActivityType.USER_LOGIN,
                  `User logged in: ${user.email}`,
                  {},
                  clientIP,
                  req ? getUserAgent(req) : null
                ),
              2,
              500
            );
          } catch (logError) {
            // Log error but don't fail authentication
            console.warn("Failed to log login activity:", logError);
          }

          // Return user object (will be encoded in JWT)
          return {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
          };
        } catch (error: any) {
          console.error("Auth error:", error);
          
          // Check if it's a database connection error
          if (
            error?.code === "P1001" ||
            error?.message?.includes("Can't reach database server") ||
            error?.message?.includes("connection pool")
          ) {
            throw new Error(
              "Database connection failed. Please try again in a moment."
            );
          }
          
          // Generic error message to prevent user enumeration
          throw new Error("Invalid email or password");
        }
      },
    }),
  ],
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  callbacks: {
    async jwt({ token, user, trigger }) {
      // Initial sign in
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.email = user.email;
        token.name = user.name;
        // Get passwordChangedAt from database to store in token (with retry)
        try {
          const dbUser = await withRetry(
            () =>
              prisma.user.findUnique({
                where: { id: user.id },
                select: { passwordChangedAt: true },
              }),
            2,
            500
          );
          token.passwordChangedAt = dbUser?.passwordChangedAt?.getTime() || null;
        } catch (error) {
          // If we can't fetch passwordChangedAt, set to null (will require re-auth on next request)
          console.warn("Failed to fetch passwordChangedAt:", error);
          token.passwordChangedAt = null;
        }
      } else if (trigger === "update") {
        // If session is being updated, refresh passwordChangedAt from database
        if (token.id) {
          try {
            const dbUser = await withRetry(
              () =>
                prisma.user.findUnique({
                  where: { id: token.id as string },
                  select: { passwordChangedAt: true },
                }),
              2,
              500
            );
            token.passwordChangedAt = dbUser?.passwordChangedAt?.getTime() || null;
          } catch (error) {
            // If we can't fetch, keep existing value
            console.warn("Failed to refresh passwordChangedAt:", error);
          }
        }
      } else {
        // On subsequent requests, verify password hasn't changed
        if (token.id) {
          try {
            const dbUser = await withRetry(
              () =>
                prisma.user.findUnique({
                  where: { id: token.id as string },
                  select: { passwordChangedAt: true },
                }),
              2,
              500
            );
            
            const dbPasswordChangedAt = dbUser?.passwordChangedAt?.getTime() || null;
            const tokenPasswordChangedAt = token.passwordChangedAt as number | null;
            
            // If password was changed after token was issued, invalidate session
            if (dbPasswordChangedAt !== tokenPasswordChangedAt) {
              // Return null to invalidate the session
              return null as any;
            }
          } catch (error) {
            // If we can't verify, allow the session to continue (don't invalidate on connection errors)
            console.warn("Failed to verify passwordChangedAt:", error);
          }
        }
      }
      return token;
    },
    async session({ session, token }) {
      // If token is null (invalidated due to password change), return null session
      if (!token || !token.id) {
        return null as any;
      }
      
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as Role;
        session.user.email = token.email as string;
        session.user.name = token.name as string;
      }
      return session;
    },
    async redirect({ url, baseUrl }) {
      // Redirect to admin dashboard after login
      if (url.startsWith("/")) return `${baseUrl}${url}`;
      if (new URL(url).origin === baseUrl) return url;
      return `${baseUrl}/admin`;
    },
  },
  pages: {
    signIn: "/admin-access",
    error: "/admin-access",
  },
  secret: process.env.NEXTAUTH_SECRET,
};

export default NextAuth(authOptions);

