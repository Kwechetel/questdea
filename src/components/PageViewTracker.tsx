"use client";

import { useEffect } from "react";
import { useRouter } from "next/router";

// Generate or retrieve session ID
function getSessionId(): string {
  if (typeof window === "undefined") return "";
  
  const storageKey = "lastte_session_id";
  let sessionId = sessionStorage.getItem(storageKey);
  
  if (!sessionId) {
    sessionId = `session_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
    sessionStorage.setItem(storageKey, sessionId);
  }
  
  return sessionId;
}

export default function PageViewTracker() {
  const router = useRouter();

  useEffect(() => {
    // Skip tracking for admin pages
    if (router.pathname?.startsWith("/admin")) {
      return;
    }

    // Skip tracking for API routes
    if (router.pathname?.startsWith("/api")) {
      return;
    }

    // Build full path with query params
    const queryString = router.asPath.includes("?") 
      ? router.asPath.substring(router.asPath.indexOf("?"))
      : "";
    const fullPath = router.asPath || "/";

    // Get referrer
    const referrer =
      typeof document !== "undefined" ? document.referrer || null : null;

    // Get user agent
    const userAgent =
      typeof navigator !== "undefined" ? navigator.userAgent || null : null;

    // Get session ID
    const sessionId = getSessionId();

    // Track page view
    const trackPageView = async () => {
      try {
        await fetch("/api/analytics/track", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            path: fullPath,
            referrer: referrer,
            userAgent: userAgent,
            sessionId: sessionId,
          }),
        });
      } catch (error) {
        // Silently fail - don't interrupt user experience
        console.debug("Page view tracking failed:", error);
      }
    };

    // Small delay to ensure page is fully loaded
    const timeoutId = setTimeout(trackPageView, 500);

    return () => {
      clearTimeout(timeoutId);
    };
  }, [router.asPath, router.pathname]);

  return null; // This component doesn't render anything
}

