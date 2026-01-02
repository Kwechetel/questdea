import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";
import { Role } from "@prisma/client";

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    // Check role - use type assertion to ensure proper typing
    const role = token?.role as Role | undefined;
    const isAdminRoute = req.nextUrl.pathname.startsWith("/admin");
    
    // Check if user has any admin access (not CLIENT)
    const hasAdminAccess = role && role !== Role.CLIENT;

    // Protect admin routes - any admin role can access (ADMIN, MODERATOR, EDITOR, VIEWER)
    if (isAdminRoute && !hasAdminAccess) {
      const loginUrl = new URL("/admin-access", req.url);
      loginUrl.searchParams.set("callbackUrl", req.url);
      return NextResponse.redirect(loginUrl);
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token, req }): boolean => {
        const isAdminRoute = req.nextUrl.pathname.startsWith("/admin");

        // If accessing admin route, must be authenticated AND have admin access (not CLIENT)
        if (isAdminRoute) {
          const role = token?.role as Role | undefined;
          const hasAdminAccess = role && role !== Role.CLIENT;
          return !!(token && hasAdminAccess);
        }

        // Other routes don't require auth
        return true;
      },
    },
  }
);

export const config = {
  matcher: ["/admin/:path*"],
};

