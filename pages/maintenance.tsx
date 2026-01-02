import React, { useEffect } from "react";
import { useRouter } from "next/router";
import { Box, Container, Typography, CircularProgress } from "@mui/material";
import { Construction as ConstructionIcon } from "@mui/icons-material";

export default function MaintenancePage() {
  const router = useRouter();

  useEffect(() => {
    // Poll maintenance status every 5 seconds
    const checkMaintenanceStatus = async () => {
      try {
        const response = await fetch("/api/maintenance/status");
        const data = await response.json();
        
        // If maintenance mode is turned off, redirect to home page
        if (data.maintenanceMode === false) {
          router.replace("/");
        }
      } catch (error) {
        // Silently fail - we'll check again on next interval
        console.error("Error checking maintenance status:", error);
      }
    };

    // Check immediately
    checkMaintenanceStatus();

    // Set up interval to check every 5 seconds
    const interval = setInterval(checkMaintenanceStatus, 5000);

    // Cleanup interval on unmount
    return () => clearInterval(interval);
  }, [router]);

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(135deg, #050816 0%, #1A1A2E 50%, #0F1419 100%)",
        color: "#fff",
      }}
    >
      <Container maxWidth="sm" sx={{ textAlign: "center", py: 8 }}>
        <Box
          sx={{
            display: "flex",
            justifyContent: "center",
            mb: 4,
          }}
        >
          <Box
            sx={{
              width: 120,
              height: 120,
              borderRadius: "50%",
              background: "linear-gradient(135deg, #FF9900 0%, #FFD580 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 8px 32px rgba(255, 153, 0, 0.3)",
            }}
          >
            <ConstructionIcon sx={{ fontSize: 64, color: "#1A1A2E" }} />
          </Box>
        </Box>

        <Typography
          variant="h3"
          sx={{
            fontWeight: 700,
            mb: 2,
            fontSize: { xs: "2rem", md: "3rem" },
            background: "linear-gradient(135deg, #FF9900 0%, #FFD580 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          Under Maintenance
        </Typography>

        <Typography
          variant="h6"
          sx={{
            color: "#9ca3af",
            mb: 4,
            lineHeight: 1.6,
          }}
        >
          We're currently performing scheduled maintenance to improve your experience.
          <br />
          We'll be back online shortly.
        </Typography>

        <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 2 }}>
          <CircularProgress sx={{ color: "#FF9900" }} size={24} />
          <Typography variant="body2" sx={{ color: "#9ca3af" }}>
            Please check back soon
          </Typography>
        </Box>
      </Container>
    </Box>
  );
}

