"use client";

import React, { useState, useEffect, useTransition, useRef, useCallback } from "react";
import {
  Container,
  Typography,
  Box,
  Grid,
  CircularProgress,
  Alert,
  Button,
  Card,
  CardContent,
  IconButton,
  useTheme,
  useMediaQuery,
  Divider,
  Chip,
} from "@mui/material";
import Link from "next/link";
import PricingCard from "../src/components/PricingCard";
import AdditionalServiceCard from "../src/components/AdditionalServiceCard";
import {
  ArrowBack as ArrowBackIcon,
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
  CheckCircle as CheckCircleIcon,
  Star as StarIcon,
  TrendingUp as TrendingUpIcon,
  Security as SecurityIcon,
  Support as SupportIcon,
} from "@mui/icons-material";

interface PricingTier {
  id: string;
  tierNumber: number;
  title: string;
  price: string;
  description: string;
  features: string[];
  color: string;
  colorDark: string;
  deliverables: string | null;
  bestFor: string | null;
  outcome: string | null;
  isActive: boolean;
  order: number;
}

interface AdditionalService {
  id: string;
  title: string;
  price: string;
  description: string;
  features: string[];
  deliverables: string | null;
  bestFor: string | null;
  outcome: string | null;
  icon: string | null;
  color: string;
  colorDark: string;
  isActive: boolean;
  order: number;
}

export default function ServicesPage() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const [pricingTiers, setPricingTiers] = useState<PricingTier[]>([]);
  const [additionalServices, setAdditionalServices] = useState<AdditionalService[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  
  // Scroll refs and state
  const pricingScrollRef = useRef<HTMLDivElement | null>(null);
  const servicesScrollRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeftPricing, setCanScrollLeftPricing] = useState(false);
  const [canScrollRightPricing, setCanScrollRightPricing] = useState(true);
  const [canScrollLeftServices, setCanScrollLeftServices] = useState(false);
  const [canScrollRightServices, setCanScrollRightServices] = useState(true);

  useEffect(() => {
    fetchPricingTiers();
    fetchAdditionalServices();
  }, []);

  // Handle pricing tiers scroll position
  useEffect(() => {
    const scrollElement = pricingScrollRef.current;
    if (!scrollElement) return;

    const checkScrollPosition = () => {
      const { scrollLeft, scrollWidth, clientWidth } = scrollElement;
      setCanScrollLeftPricing(scrollLeft > 0);
      setCanScrollRightPricing(scrollLeft < scrollWidth - clientWidth - 10);
    };

    checkScrollPosition();
    scrollElement.addEventListener("scroll", checkScrollPosition);
    window.addEventListener("resize", checkScrollPosition);

    return () => {
      scrollElement.removeEventListener("scroll", checkScrollPosition);
      window.removeEventListener("resize", checkScrollPosition);
    };
  }, [pricingTiers]);

  // Handle additional services scroll position
  useEffect(() => {
    const scrollElement = servicesScrollRef.current;
    if (!scrollElement) return;

    const checkScrollPosition = () => {
      const { scrollLeft, scrollWidth, clientWidth } = scrollElement;
      setCanScrollLeftServices(scrollLeft > 0);
      setCanScrollRightServices(scrollLeft < scrollWidth - clientWidth - 10);
    };

    checkScrollPosition();
    scrollElement.addEventListener("scroll", checkScrollPosition);
    window.addEventListener("resize", checkScrollPosition);

    return () => {
      scrollElement.removeEventListener("scroll", checkScrollPosition);
      window.removeEventListener("resize", checkScrollPosition);
    };
  }, [additionalServices]);

  const scrollPricingLeft = useCallback(() => {
    if (pricingScrollRef.current) {
      pricingScrollRef.current.scrollBy({ left: -400, behavior: "smooth" });
    }
  }, []);

  const scrollPricingRight = useCallback(() => {
    if (pricingScrollRef.current) {
      pricingScrollRef.current.scrollBy({ left: 400, behavior: "smooth" });
    }
  }, []);

  const scrollServicesLeft = useCallback(() => {
    if (servicesScrollRef.current) {
      servicesScrollRef.current.scrollBy({ left: -400, behavior: "smooth" });
    }
  }, []);

  const scrollServicesRight = useCallback(() => {
    if (servicesScrollRef.current) {
      servicesScrollRef.current.scrollBy({ left: 400, behavior: "smooth" });
    }
  }, []);

  const fetchPricingTiers = async () => {
    try {
      const res = await fetch("/api/pricing-tiers");
      if (res.ok) {
        const tiers = await res.json();
        startTransition(() => {
          setPricingTiers(tiers);
        });
        setError("");
      } else {
        // Handle different error statuses gracefully
        if (res.status === 503) {
          console.warn("Pricing tiers API unavailable (database connection issue)");
        } else {
          console.warn(`Failed to fetch pricing tiers: ${res.status} ${res.statusText}`);
        }
        // Set empty array instead of throwing
        startTransition(() => {
          setPricingTiers([]);
        });
        // Only show error if it's not a database connection issue
        if (res.status !== 503) {
          setError("Failed to load pricing tiers. Please try again later.");
        }
      }
    } catch (err: any) {
      // Network errors or other issues - handle gracefully
      console.warn("Error fetching pricing tiers:", err);
      startTransition(() => {
        setPricingTiers([]);
      });
      // Don't show error for network issues, just log
    } finally {
      setLoading(false);
    }
  };

  const fetchAdditionalServices = async () => {
    try {
      const response = await fetch("/api/additional-services");
      if (response.ok) {
        const data = await response.json();
        startTransition(() => {
          setAdditionalServices(data);
        });
      } else {
        // Handle different error statuses gracefully
        if (response.status === 503) {
          console.warn("Additional services API unavailable (database connection issue)");
        } else {
          console.warn(`Failed to fetch additional services: ${response.status} ${response.statusText}`);
        }
        // Return empty array instead of throwing
        startTransition(() => {
          setAdditionalServices([]);
        });
      }
    } catch (error) {
      // Network errors or other issues - handle gracefully
      console.warn("Error fetching additional services:", error);
      startTransition(() => {
        setAdditionalServices([]);
      });
    }
  };

  if (loading) {
    return (
      <Box
        sx={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          bgcolor: "#0a0a0f",
          pt: "80px",
        }}
      >
        <CircularProgress sx={{ color: "#FF9900" }} />
      </Box>
    );
  }

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "#0a0a0f", pt: "80px" }}>
      {/* Hero Section */}
      <Box
        sx={{
          background: "linear-gradient(135deg, #050816 0%, #1A1A2E 50%, #0F1419 100%)",
          color: "white",
          py: { xs: 6, md: 10 },
          position: "relative",
          overflow: "hidden",
          "&::before": {
            content: '""',
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background:
              "radial-gradient(circle at 20% 50%, rgba(255,153,0,0.1) 0%, transparent 50%), radial-gradient(circle at 80% 80%, rgba(255,213,128,0.08) 0%, transparent 50%)",
            pointerEvents: "none",
            zIndex: 1,
          },
        }}
      >
        <Container maxWidth="lg" sx={{ position: "relative", zIndex: 2 }}>
          {/* Breadcrumb */}
          <Box sx={{ mb: 4 }}>
            <Button
              component={Link}
              href="/"
              startIcon={<ArrowBackIcon />}
              sx={{
                color: "#9ca3af",
                textTransform: "none",
                "&:hover": {
                  color: "#FFD580",
                  bgcolor: "rgba(255, 213, 128, 0.1)",
                },
              }}
            >
              Back to Home
            </Button>
          </Box>

          {/* Header */}
          <Box sx={{ textAlign: "center", mb: 4 }}>
            <Typography
              variant="h2"
              sx={{
                fontWeight: 700,
                color: "#fff",
                mb: 2,
                fontSize: { xs: "2.5rem", md: "3.5rem" },
                letterSpacing: "-0.02em",
                background: "linear-gradient(135deg, #FFD580 0%, #FF9900 100%)",
                backgroundClip: "text",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              Our Services & Pricing
            </Typography>
            <Typography
              variant="h6"
              sx={{
                color: "#9ca3af",
                maxWidth: "800px",
                mx: "auto",
                lineHeight: 1.7,
                fontSize: { xs: "1rem", md: "1.25rem" },
              }}
            >
              Comprehensive digital product development services tailored to your needs.
              From initial planning to long-term partnership, we've got you covered.
            </Typography>
          </Box>

          {/* Trust Indicators */}
          <Grid container spacing={3} sx={{ mt: 4, justifyContent: "center" }}>
            <Grid item xs={6} sm={3}>
              <Box sx={{ textAlign: "center" }}>
                <CheckCircleIcon sx={{ fontSize: 40, color: "#FFD580", mb: 1 }} />
                <Typography variant="body2" sx={{ color: "#9ca3af" }}>
                  Quality Assured
                </Typography>
              </Box>
            </Grid>
            <Grid item xs={6} sm={3}>
              <Box sx={{ textAlign: "center" }}>
                <SecurityIcon sx={{ fontSize: 40, color: "#FFD580", mb: 1 }} />
                <Typography variant="body2" sx={{ color: "#9ca3af" }}>
                  Secure & Reliable
                </Typography>
              </Box>
            </Grid>
            <Grid item xs={6} sm={3}>
              <Box sx={{ textAlign: "center" }}>
                <SupportIcon sx={{ fontSize: 40, color: "#FFD580", mb: 1 }} />
                <Typography variant="body2" sx={{ color: "#9ca3af" }}>
                  Ongoing Support
                </Typography>
              </Box>
            </Grid>
            <Grid item xs={6} sm={3}>
              <Box sx={{ textAlign: "center" }}>
                <TrendingUpIcon sx={{ fontSize: 40, color: "#FFD580", mb: 1 }} />
                <Typography variant="body2" sx={{ color: "#9ca3af" }}>
                  Scalable Solutions
                </Typography>
              </Box>
            </Grid>
          </Grid>
        </Container>
      </Box>

      <Container maxWidth="lg" sx={{ py: { xs: 6, md: 10 } }}>
        {error && (
          <Alert
            severity="error"
            sx={{
              mb: 4,
              bgcolor: "#1a1a24",
              color: "#fff",
              border: "1px solid rgba(239, 68, 68, 0.3)",
            }}
            onClose={() => setError("")}
          >
            {error}
          </Alert>
        )}

        {/* Core Service Tiers Section */}
        {pricingTiers.length > 0 && (
          <Box sx={{ mb: { xs: 8, md: 12 } }}>
            <Box sx={{ textAlign: "center", mb: 6 }}>
              <Typography
                variant="h3"
                sx={{
                  fontWeight: 700,
                  color: "#fff",
                  mb: 2,
                  fontSize: { xs: "2rem", md: "2.5rem" },
                }}
              >
                Core Service Tiers
              </Typography>
              <Typography
                variant="body1"
                sx={{
                  color: "#9ca3af",
                  maxWidth: "700px",
                  mx: "auto",
                  fontSize: { xs: "0.95rem", md: "1.1rem" },
                }}
              >
                Pricing is indicative. Final cost depends on scope, complexity, and timeline.
              </Typography>
            </Box>

            <Box
              sx={{
                position: "relative",
                width: "100%",
                "&::before": {
                  content: '""',
                  position: "absolute",
                  left: 0,
                  top: 0,
                  bottom: 0,
                  width: "80px",
                  background:
                    "linear-gradient(to right, rgba(10,10,15,1), rgba(10,10,15,0))",
                  zIndex: 2,
                  pointerEvents: "none",
                  opacity: canScrollLeftPricing ? 1 : 0,
                  transition: "opacity 0.3s ease",
                  display: { xs: "block", md: "none" },
                },
                "&::after": {
                  content: '""',
                  position: "absolute",
                  right: 0,
                  top: 0,
                  bottom: 0,
                  width: "80px",
                  background:
                    "linear-gradient(to left, rgba(10,10,15,1), rgba(10,10,15,0))",
                  zIndex: 2,
                  pointerEvents: "none",
                  opacity: canScrollRightPricing ? 1 : 0,
                  transition: "opacity 0.3s ease",
                  display: { xs: "block", md: "none" },
                },
              }}
            >
              {/* Navigation Arrows (Mobile only) */}
              {canScrollLeftPricing && (
                <IconButton
                  onClick={scrollPricingLeft}
                  sx={{
                    position: "absolute",
                    left: 8,
                    top: "50%",
                    transform: "translateY(-50%)",
                    zIndex: 3,
                    bgcolor: "rgba(255, 255, 255, 0.95)",
                    color: "#FF9900",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
                    border: "2px solid #FF9900",
                    width: 40,
                    height: 40,
                    display: { xs: "flex", md: "none" },
                    "&:hover": {
                      bgcolor: "#FF9900",
                      color: "#fff",
                      transform: "translateY(-50%) scale(1.1)",
                    },
                    transition: "all 0.3s ease",
                  }}
                >
                  <ChevronLeftIcon sx={{ fontSize: 28 }} />
                </IconButton>
              )}

              {canScrollRightPricing && (
                <IconButton
                  onClick={scrollPricingRight}
                  sx={{
                    position: "absolute",
                    right: 8,
                    top: "50%",
                    transform: "translateY(-50%)",
                    zIndex: 3,
                    bgcolor: "rgba(255, 255, 255, 0.95)",
                    color: "#FF9900",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
                    border: "2px solid #FF9900",
                    width: 40,
                    height: 40,
                    display: { xs: "flex", md: "none" },
                    "&:hover": {
                      bgcolor: "#FF9900",
                      color: "#fff",
                      transform: "translateY(-50%) scale(1.1)",
                    },
                    transition: "all 0.3s ease",
                  }}
                >
                  <ChevronRightIcon sx={{ fontSize: 28 }} />
                </IconButton>
              )}

              {/* Desktop Grid Layout */}
              <Grid
                container
                spacing={4}
                sx={{ display: { xs: "none", md: "flex" }, justifyContent: "center" }}
              >
                {pricingTiers.map((tier) => (
                  <Grid item xs={12} sm={6} md={4} key={tier.id}>
                    <PricingCard
                      tierNumber={tier.tierNumber}
                      title={tier.title}
                      price={tier.price}
                      description={tier.description}
                      features={tier.features}
                      color={tier.color}
                      colorDark={tier.colorDark}
                      deliverables={tier.deliverables}
                      bestFor={tier.bestFor}
                      outcome={tier.outcome}
                    />
                  </Grid>
                ))}
              </Grid>

              {/* Mobile Horizontal Scroll Layout */}
              <Box
                ref={pricingScrollRef}
                sx={{
                  display: { xs: "flex", md: "none" },
                  overflowX: "auto",
                  overflowY: "hidden",
                  width: "100%",
                  pb: 3,
                  px: 2,
                  scrollBehavior: "smooth",
                  scrollSnapType: "x mandatory",
                  gap: 3,
                  "&::-webkit-scrollbar": {
                    height: "8px",
                  },
                  "&::-webkit-scrollbar-track": {
                    background: "rgba(0,0,0,0.05)",
                    borderRadius: "10px",
                  },
                  "&::-webkit-scrollbar-thumb": {
                    background: "linear-gradient(90deg, #FF9900, #FFD580)",
                    borderRadius: "10px",
                    "&:hover": {
                      background: "linear-gradient(90deg, #FF9900, #FF9900)",
                    },
                  },
                  scrollbarWidth: "thin",
                  scrollbarColor: "#FF9900 rgba(0,0,0,0.05)",
                }}
              >
                {pricingTiers.map((tier) => (
                  <Box
                    key={tier.id}
                    sx={{
                      minWidth: { xs: 280, sm: 320 },
                      width: { xs: 280, sm: 320 },
                      scrollSnapAlign: "start",
                    }}
                  >
                    <PricingCard
                      tierNumber={tier.tierNumber}
                      title={tier.title}
                      price={tier.price}
                      description={tier.description}
                      features={tier.features}
                      color={tier.color}
                      colorDark={tier.colorDark}
                      deliverables={tier.deliverables}
                      bestFor={tier.bestFor}
                      outcome={tier.outcome}
                    />
                  </Box>
                ))}
              </Box>
            </Box>
          </Box>
        )}

        {/* Additional Services Section */}
        {additionalServices.length > 0 && (
          <Box sx={{ mb: { xs: 8, md: 12 } }}>
            <Box sx={{ textAlign: "center", mb: 6 }}>
              <Typography
                variant="h3"
                sx={{
                  fontWeight: 700,
                  color: "#fff",
                  mb: 2,
                  fontSize: { xs: "2rem", md: "2.5rem" },
                }}
              >
                Additional Services
              </Typography>
              <Typography
                variant="body1"
                sx={{
                  color: "#9ca3af",
                  maxWidth: "700px",
                  mx: "auto",
                  fontSize: { xs: "0.95rem", md: "1.1rem" },
                }}
              >
                Beyond core development, we offer specialized services to support your product journey at every stage.
              </Typography>
            </Box>

            <Box
              sx={{
                position: "relative",
                width: "100%",
                "&::before": {
                  content: '""',
                  position: "absolute",
                  left: 0,
                  top: 0,
                  bottom: 0,
                  width: "80px",
                  background:
                    "linear-gradient(to right, rgba(10,10,15,1), rgba(10,10,15,0))",
                  zIndex: 2,
                  pointerEvents: "none",
                  opacity: canScrollLeftServices ? 1 : 0,
                  transition: "opacity 0.3s ease",
                  display: { xs: "block", md: "none" },
                },
                "&::after": {
                  content: '""',
                  position: "absolute",
                  right: 0,
                  top: 0,
                  bottom: 0,
                  width: "80px",
                  background:
                    "linear-gradient(to left, rgba(10,10,15,1), rgba(10,10,15,0))",
                  zIndex: 2,
                  pointerEvents: "none",
                  opacity: canScrollRightServices ? 1 : 0,
                  transition: "opacity 0.3s ease",
                  display: { xs: "block", md: "none" },
                },
              }}
            >
              {/* Navigation Arrows (Mobile only) */}
              {canScrollLeftServices && (
                <IconButton
                  onClick={scrollServicesLeft}
                  sx={{
                    position: "absolute",
                    left: 8,
                    top: "50%",
                    transform: "translateY(-50%)",
                    zIndex: 3,
                    bgcolor: "rgba(255, 255, 255, 0.95)",
                    color: "#8B5CF6",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
                    border: "2px solid #8B5CF6",
                    width: 40,
                    height: 40,
                    display: { xs: "flex", md: "none" },
                    "&:hover": {
                      bgcolor: "#8B5CF6",
                      color: "#fff",
                      transform: "translateY(-50%) scale(1.1)",
                    },
                    transition: "all 0.3s ease",
                  }}
                >
                  <ChevronLeftIcon sx={{ fontSize: 28 }} />
                </IconButton>
              )}

              {canScrollRightServices && (
                <IconButton
                  onClick={scrollServicesRight}
                  sx={{
                    position: "absolute",
                    right: 8,
                    top: "50%",
                    transform: "translateY(-50%)",
                    zIndex: 3,
                    bgcolor: "rgba(255, 255, 255, 0.95)",
                    color: "#8B5CF6",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
                    border: "2px solid #8B5CF6",
                    width: 40,
                    height: 40,
                    display: { xs: "flex", md: "none" },
                    "&:hover": {
                      bgcolor: "#8B5CF6",
                      color: "#fff",
                      transform: "translateY(-50%) scale(1.1)",
                    },
                    transition: "all 0.3s ease",
                  }}
                >
                  <ChevronRightIcon sx={{ fontSize: 28 }} />
                </IconButton>
              )}

              {/* Desktop Grid Layout */}
              <Grid
                container
                spacing={4}
                sx={{ display: { xs: "none", md: "flex" } }}
              >
                {additionalServices.map((service) => (
                  <Grid item xs={12} sm={6} md={4} key={service.id}>
                    <AdditionalServiceCard
                      title={service.title}
                      price={service.price}
                      description={service.description}
                      features={service.features}
                      deliverables={service.deliverables}
                      bestFor={service.bestFor}
                      outcome={service.outcome}
                      icon={service.icon}
                      color={service.color}
                      colorDark={service.colorDark}
                    />
                  </Grid>
                ))}
              </Grid>

              {/* Mobile Horizontal Scroll Layout */}
              <Box
                ref={servicesScrollRef}
                sx={{
                  display: { xs: "flex", md: "none" },
                  overflowX: "auto",
                  overflowY: "hidden",
                  width: "100%",
                  pb: 3,
                  px: 2,
                  scrollBehavior: "smooth",
                  scrollSnapType: "x mandatory",
                  gap: 3,
                  "&::-webkit-scrollbar": {
                    height: "8px",
                  },
                  "&::-webkit-scrollbar-track": {
                    background: "rgba(0,0,0,0.05)",
                    borderRadius: "10px",
                  },
                  "&::-webkit-scrollbar-thumb": {
                    background: "linear-gradient(90deg, #8B5CF6, #A78BFA)",
                    borderRadius: "10px",
                    "&:hover": {
                      background: "linear-gradient(90deg, #8B5CF6, #8B5CF6)",
                    },
                  },
                  scrollbarWidth: "thin",
                  scrollbarColor: "#8B5CF6 rgba(0,0,0,0.05)",
                }}
              >
                {additionalServices.map((service) => (
                  <Box
                    key={service.id}
                    sx={{
                      minWidth: { xs: 280, sm: 320 },
                      width: { xs: 280, sm: 320 },
                      scrollSnapAlign: "start",
                    }}
                  >
                    <AdditionalServiceCard
                      title={service.title}
                      price={service.price}
                      description={service.description}
                      features={service.features}
                      deliverables={service.deliverables}
                      bestFor={service.bestFor}
                      outcome={service.outcome}
                      icon={service.icon}
                      color={service.color}
                      colorDark={service.colorDark}
                    />
                  </Box>
                ))}
              </Box>
            </Box>
          </Box>
        )}

        {/* Why Choose Us Section */}
        <Box
          sx={{
            background: "linear-gradient(135deg, #1A1A2E 0%, #050816 100%)",
            borderRadius: 4,
            p: { xs: 4, md: 6 },
            mb: { xs: 8, md: 12 },
            border: "1px solid rgba(255, 255, 255, 0.1)",
          }}
        >
          <Typography
            variant="h4"
            sx={{
              fontWeight: 700,
              color: "#fff",
              mb: 4,
              textAlign: "center",
              fontSize: { xs: "1.75rem", md: "2rem" },
            }}
          >
            Why Choose LASTTE?
          </Typography>
          <Grid container spacing={4}>
            <Grid item xs={12} sm={6} md={3}>
              <Box sx={{ textAlign: "center" }}>
                <Box
                  sx={{
                    width: 64,
                    height: 64,
                    borderRadius: 2,
                    background: "linear-gradient(135deg, #FF9900 0%, #FFD580 100%)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    mx: "auto",
                    mb: 2,
                    boxShadow: "0 4px 16px rgba(255, 153, 0, 0.4)",
                  }}
                >
                  <StarIcon sx={{ fontSize: 32, color: "#1A1A2E" }} />
                </Box>
                <Typography variant="h6" sx={{ color: "#fff", mb: 1, fontWeight: 600 }}>
                  Proven Track Record
                </Typography>
                <Typography variant="body2" sx={{ color: "#9ca3af", lineHeight: 1.6 }}>
                  Years of experience building scalable digital products for startups and enterprises.
                </Typography>
              </Box>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Box sx={{ textAlign: "center" }}>
                <Box
                  sx={{
                    width: 64,
                    height: 64,
                    borderRadius: 2,
                    background: "linear-gradient(135deg, #FF9900 0%, #FFD580 100%)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    mx: "auto",
                    mb: 2,
                    boxShadow: "0 4px 16px rgba(255, 153, 0, 0.4)",
                  }}
                >
                  <CheckCircleIcon sx={{ fontSize: 32, color: "#1A1A2E" }} />
                </Box>
                <Typography variant="h6" sx={{ color: "#fff", mb: 1, fontWeight: 600 }}>
                  Quality First
                </Typography>
                <Typography variant="body2" sx={{ color: "#9ca3af", lineHeight: 1.6 }}>
                  We prioritize code quality, security, and maintainability in every project.
                </Typography>
              </Box>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Box sx={{ textAlign: "center" }}>
                <Box
                  sx={{
                    width: 64,
                    height: 64,
                    borderRadius: 2,
                    background: "linear-gradient(135deg, #FF9900 0%, #FFD580 100%)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    mx: "auto",
                    mb: 2,
                    boxShadow: "0 4px 16px rgba(255, 153, 0, 0.4)",
                  }}
                >
                  <SupportIcon sx={{ fontSize: 32, color: "#1A1A2E" }} />
                </Box>
                <Typography variant="h6" sx={{ color: "#fff", mb: 1, fontWeight: 600 }}>
                  Ongoing Support
                </Typography>
                <Typography variant="body2" sx={{ color: "#9ca3af", lineHeight: 1.6 }}>
                  We're with you for the long haul, providing maintenance and support packages.
                </Typography>
              </Box>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Box sx={{ textAlign: "center" }}>
                <Box
                  sx={{
                    width: 64,
                    height: 64,
                    borderRadius: 2,
                    background: "linear-gradient(135deg, #FF9900 0%, #FFD580 100%)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    mx: "auto",
                    mb: 2,
                    boxShadow: "0 4px 16px rgba(255, 153, 0, 0.4)",
                  }}
                >
                  <TrendingUpIcon sx={{ fontSize: 32, color: "#1A1A2E" }} />
                </Box>
                <Typography variant="h6" sx={{ color: "#fff", mb: 1, fontWeight: 600 }}>
                  Scalable Solutions
                </Typography>
                <Typography variant="body2" sx={{ color: "#9ca3af", lineHeight: 1.6 }}>
                  Architecture designed to grow with your business, from MVP to enterprise scale.
                </Typography>
              </Box>
            </Grid>
          </Grid>
        </Box>

        {/* Additional Information Cards */}
        <Grid container spacing={4} sx={{ mb: { xs: 8, md: 12 } }}>
          <Grid item xs={12} md={6}>
            <Card
              sx={{
                bgcolor: "#1a1a24",
                border: "1px solid rgba(255, 153, 0, 0.2)",
                borderRadius: 3,
                p: 4,
                height: "100%",
                transition: "all 0.3s ease",
                "&:hover": {
                  borderColor: "rgba(255, 153, 0, 0.4)",
                  transform: "translateY(-4px)",
                  boxShadow: "0 8px 32px rgba(255, 153, 0, 0.2)",
                },
              }}
            >
              <Typography
                variant="h5"
                sx={{ color: "#FF9900", mb: 2, fontWeight: 700, display: "flex", alignItems: "center", gap: 1 }}
              >
                <CheckCircleIcon sx={{ fontSize: 28 }} />
                Custom Solutions
              </Typography>
              <Typography variant="body1" sx={{ color: "#9ca3af", lineHeight: 1.7, mb: 2 }}>
                Need something that doesn't fit our standard tiers? We offer custom solutions
                tailored to your specific requirements. Whether it's a unique tech stack, special
                integrations, or a completely bespoke approach, we can make it happen.
              </Typography>
              <Chip
                label="Available on request"
                sx={{
                  bgcolor: "rgba(255, 153, 0, 0.2)",
                  color: "#FFD580",
                  fontWeight: 600,
                }}
              />
            </Card>
          </Grid>
          <Grid item xs={12} md={6}>
            <Card
              sx={{
                bgcolor: "#1a1a24",
                border: "1px solid rgba(255, 153, 0, 0.2)",
                borderRadius: 3,
                p: 4,
                height: "100%",
                transition: "all 0.3s ease",
                "&:hover": {
                  borderColor: "rgba(255, 153, 0, 0.4)",
                  transform: "translateY(-4px)",
                  boxShadow: "0 8px 32px rgba(255, 153, 0, 0.2)",
                },
              }}
            >
              <Typography
                variant="h5"
                sx={{ color: "#FF9900", mb: 2, fontWeight: 700, display: "flex", alignItems: "center", gap: 1 }}
              >
                <SecurityIcon sx={{ fontSize: 28 }} />
                Flexible Payment Options
              </Typography>
              <Typography variant="body1" sx={{ color: "#9ca3af", lineHeight: 1.7, mb: 2 }}>
                We understand that every project is unique. We offer flexible payment plans
                including milestone-based payments, monthly retainers, and equity partnerships
                for selected high-potential startups.
              </Typography>
              <Chip
                label="Flexible terms"
                sx={{
                  bgcolor: "rgba(255, 153, 0, 0.2)",
                  color: "#FFD580",
                  fontWeight: 600,
                }}
              />
            </Card>
          </Grid>
        </Grid>

        {/* CTA Section */}
        <Box
          sx={{
            background: "linear-gradient(135deg, #FF9900 0%, #FFD580 100%)",
            borderRadius: 4,
            p: { xs: 4, md: 6 },
            textAlign: "center",
            position: "relative",
            overflow: "hidden",
            "&::before": {
              content: '""',
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background:
                "radial-gradient(circle at 50% 50%, rgba(255,255,255,0.1) 0%, transparent 70%)",
              pointerEvents: "none",
            },
          }}
        >
          <Typography
            variant="h3"
            sx={{
              fontWeight: 700,
              color: "#1A1A2E",
              mb: 2,
              fontSize: { xs: "2rem", md: "2.5rem" },
              position: "relative",
              zIndex: 1,
            }}
          >
            Ready to Start Your Project?
          </Typography>
          <Typography
            variant="h6"
            sx={{
              color: "#1A1A2E",
              mb: 4,
              opacity: 0.9,
              fontSize: { xs: "1rem", md: "1.25rem" },
              position: "relative",
              zIndex: 1,
            }}
          >
            Let's discuss how we can bring your vision to life
          </Typography>
          <Box sx={{ display: "flex", gap: 2, justifyContent: "center", flexWrap: "wrap", position: "relative", zIndex: 1 }}>
            <Button
              component={Link}
              href="/contact"
              variant="contained"
              size="large"
              sx={{
                bgcolor: "#1A1A2E",
                color: "#FFD580",
                fontWeight: 700,
                px: { xs: 4, md: 6 },
                py: { xs: 1.5, md: 2 },
                fontSize: { xs: "1rem", md: "1.1rem" },
                borderRadius: 99,
                textTransform: "none",
                "&:hover": {
                  bgcolor: "#0a0a0f",
                  transform: "translateY(-2px)",
                  boxShadow: "0 8px 24px rgba(0,0,0,0.3)",
                },
                transition: "all 0.3s ease",
              }}
            >
              Get a Custom Quote
            </Button>
            <Button
              component={Link}
              href="/"
              variant="outlined"
              size="large"
              sx={{
                borderColor: "#1A1A2E",
                borderWidth: 2,
                color: "#1A1A2E",
                fontWeight: 700,
                px: { xs: 4, md: 6 },
                py: { xs: 1.5, md: 2 },
                fontSize: { xs: "1rem", md: "1.1rem" },
                borderRadius: 99,
                textTransform: "none",
                "&:hover": {
                  borderColor: "#0a0a0f",
                  borderWidth: 2,
                  bgcolor: "rgba(26, 26, 46, 0.1)",
                  transform: "translateY(-2px)",
                },
                transition: "all 0.3s ease",
              }}
            >
              View Home
            </Button>
          </Box>
        </Box>
      </Container>
    </Box>
  );
}
