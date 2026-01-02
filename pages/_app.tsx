import React, { useState, useEffect, useTransition } from "react";
import type { AppProps } from "next/app";
import { SessionProvider, useSession } from "next-auth/react";
import { useRouter } from "next/router";
import {
  ThemeProvider,
  CssBaseline,
  useTheme,
  useMediaQuery,
  Box,
  CircularProgress,
} from "@mui/material";
import { createTheme } from "@mui/material/styles";
import { SpeedInsights } from "@vercel/speed-insights/next";
import Navbar from "../src/components/Navbar";
import Footer from "../src/components/Footer";
import PageViewTracker from "../src/components/PageViewTracker";
import AdminNotificationBell from "../src/components/AdminNotificationBell";
import "../src/index.css";
import Link from "next/link";

const theme = createTheme({
  palette: {
    mode: "light",
    primary: {
      main: "#FFA500", // LASTTE Orange
    },
    secondary: {
      main: "#1A1A2E", // LASTTE Navy
    },
    text: {
      primary: "#1A1A2E",
      secondary: "#6B7280",
    },
  },
  typography: {
    fontFamily: '"Open Sans", "Roboto", "Helvetica", "Arial", sans-serif',
    h1: {
      fontFamily: '"Poppins", "Roboto", "Helvetica", "Arial", sans-serif',
      fontWeight: 600,
    },
    h2: {
      fontFamily: '"Poppins", "Roboto", "Helvetica", "Arial", sans-serif',
      fontWeight: 600,
    },
    h3: {
      fontFamily: '"Poppins", "Roboto", "Helvetica", "Arial", sans-serif',
      fontWeight: 600,
    },
    h4: {
      fontFamily: '"Poppins", "Roboto", "Helvetica", "Arial", sans-serif',
      fontWeight: 600,
    },
    h5: {
      fontFamily: '"Poppins", "Roboto", "Helvetica", "Arial", sans-serif',
      fontWeight: 600,
    },
    h6: {
      fontFamily: '"Poppins", "Roboto", "Helvetica", "Arial", sans-serif',
      fontWeight: 600,
    },
  },
});


function MyApp({ Component, pageProps }: AppProps) {
  return (
    <SessionProvider session={pageProps.session}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <MaintenanceModeWrapper>
          <ConditionalLayout>
            <Component {...pageProps} />
          </ConditionalLayout>
        </MaintenanceModeWrapper>
        <SpeedInsights />
      </ThemeProvider>
    </SessionProvider>
  );
}

// Conditionally render layout (navbar, footer) based on current page
function ConditionalLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const isMaintenancePage = router.pathname === "/maintenance";

  // Maintenance page should be standalone (no navbar/footer)
  if (isMaintenancePage) {
    return <>{children}</>;
  }

  // All other pages get the normal layout
  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />
      <MediaQueryWrapper>
        {children}
      </MediaQueryWrapper>
      <ConditionalFooter />
      <ConditionalNotificationBell />
      <PageViewTracker />
    </div>
  );
}

// Conditionally render Footer - hide on admin pages and login pages
function ConditionalFooter() {
  const router = useRouter();
  const isAdminPage = router.pathname?.startsWith("/admin");
  const isLoginPage = router.pathname === "/admin-access" || router.pathname === "/client-login";
  
  if (isAdminPage || isLoginPage) {
    return null;
  }
  
  return <Footer />;
}

// Conditionally render Notification Bell - show only on admin pages
function ConditionalNotificationBell() {
  const router = useRouter();
  const isAdminPage = router.pathname?.startsWith("/admin");
  const isLoginPage = router.pathname === "/admin-access" || router.pathname === "/client-login";
  
  if (isAdminPage && !isLoginPage) {
    return <AdminNotificationBell />;
  }
  
  return null;
}

// Maintenance mode wrapper - checks if maintenance is enabled and redirects accordingly
function MaintenanceModeWrapper({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [isMaintenanceMode, setIsMaintenanceMode] = useState<boolean | null>(null);
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    const checkMaintenanceMode = async () => {
      // Always allow access to maintenance page itself
      if (router.pathname === "/maintenance") {
        setIsChecking(false);
        return;
      }

      // Always allow access to admin routes (admins need to be able to turn off maintenance)
      const isAdminRoute = router.pathname?.startsWith("/admin");
      if (isAdminRoute) {
        setIsChecking(false);
        return;
      }

      // Always allow access to admin-access page (for login)
      if (router.pathname === "/admin-access") {
        setIsChecking(false);
        return;
      }

      // Always allow access to API routes
      if (router.pathname?.startsWith("/api")) {
        setIsChecking(false);
        return;
      }

      // Wait for session to load if checking root route
      const isRootRoute = router.pathname === "/";
      if (isRootRoute && status === "loading") {
        return; // Wait for session to load
      }

      try {
        const response = await fetch("/api/maintenance/status");
        const data = await response.json();
        setIsMaintenanceMode(data.maintenanceMode === true);

        // If maintenance mode is enabled
        if (data.maintenanceMode === true) {
          // For root route, only allow admin access
          if (isRootRoute) {
            const userRole = session?.user?.role as string | undefined;
            const hasAdminAccess = userRole && userRole !== "CLIENT";
            
            // If not an admin, redirect to maintenance page
            if (!hasAdminAccess) {
              router.replace("/maintenance");
            }
          } else {
            // For all other routes, redirect to maintenance page
            router.replace("/maintenance");
          }
        }
      } catch (error) {
        console.error("Error checking maintenance mode:", error);
        // On error, assume maintenance mode is off
        setIsMaintenanceMode(false);
      } finally {
        setIsChecking(false);
      }
    };

    checkMaintenanceMode();
  }, [router.pathname, router, status, session]);

  // Show loading state while checking
  if (isChecking) {
    return (
      <Box
        sx={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          bgcolor: "#0a0a0f",
        }}
      >
        <CircularProgress sx={{ color: "#FF9900" }} />
      </Box>
    );
  }

  // If maintenance mode is enabled and not on admin/maintenance page, check root route access
  if (isMaintenanceMode === true && !router.pathname?.startsWith("/admin") && router.pathname !== "/maintenance") {
    // For root route, only allow if user is admin
    if (router.pathname === "/") {
      const userRole = session?.user?.role as string | undefined;
      const hasAdminAccess = userRole && userRole !== "CLIENT";
      
      // If not an admin, don't render (redirect will happen)
      if (!hasAdminAccess) {
        return null;
      }
    } else {
      // For all other routes, don't render (redirect will happen)
      return null;
    }
  }

  return <>{children}</>;
}

// Wrapper component to handle media queries after mount to prevent hydration issues
function MediaQueryWrapper({ children }: { children: React.ReactNode }) {
  const muiTheme = useTheme();
  const [isMounted, setIsMounted] = useState(false);
  const [isPending, startTransition] = useTransition();

  // Always call hook, but use result conditionally
  const isMobileQuery = useMediaQuery(muiTheme.breakpoints.down("sm"));
  const isMobile = isMounted ? isMobileQuery : false;

  useEffect(() => {
    startTransition(() => {
      setIsMounted(true);
    });
  }, []);

  return (
    <main className="flex-grow" style={{ paddingTop: isMobile ? 0 : "64px" }}>
      {children}
    </main>
  );
}

export default MyApp;
