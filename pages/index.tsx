"use client";

import React, { useState, useEffect, useTransition, useRef, useCallback } from "react";
import {
  Container,
  Typography,
  Box,
  Grid,
  useTheme,
  useMediaQuery,
  Button,
} from "@mui/material";
import Link from "next/link";
import ParticleBackground from "../src/components/ParticleBackground";
import PricingCard from "../src/components/PricingCard";
import CategoryCard from "../src/components/CategoryCard";
import AdditionalServiceCard from "../src/components/AdditionalServiceCard";
import HeroTerminal from "../src/components/HeroTerminal";
import QuoteForm from "../src/components/QuoteForm";
import WhatsAppChatWidget from "../src/components/WhatsAppChatWidget";
import {
  Card,
  CardContent,
  CardMedia,
  Chip,
  CircularProgress,
  IconButton,
} from "@mui/material";
import { 
  ArrowForward as ArrowForwardIcon,
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
} from "@mui/icons-material";

// TypedText animated headline component
const phrases = [
  "Designing Digital Systems Built to Last",
  "Architecture Before Code. Clarity Before Scale",
  "Turning Ideas into Reliable Systems",
  "From Strategy to Production-Ready Platforms",
  "Building Scalable Technology with Purpose",
];

const TypedText = () => {
  const [currentPhraseIndex, setCurrentPhraseIndex] = useState(0);
  const [currentText, setCurrentText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [typingSpeed, setTypingSpeed] = useState(100);

  useEffect(() => {
    const timeout = setTimeout(() => {
      const currentPhrase = phrases[currentPhraseIndex];

      if (!isDeleting) {
        setCurrentText(currentPhrase.substring(0, currentText.length + 1));
        setTypingSpeed(100);
      } else {
        setCurrentText(currentPhrase.substring(0, currentText.length - 1));
        setTypingSpeed(50);
      }

      // If finished typing and not deleting, pause then start deleting
      if (!isDeleting && currentText === currentPhrase) {
        setTimeout(() => setIsDeleting(true), 1000);
      }
      // If finished deleting, move to next phrase
      else if (isDeleting && currentText === "") {
        setIsDeleting(false);
        setCurrentPhraseIndex((prev) => (prev + 1) % phrases.length);
      }
    }, typingSpeed);
    return () => clearTimeout(timeout);
  }, [currentText, isDeleting, typingSpeed, currentPhraseIndex]);

  return (
    <span>
      {currentText}
      <span className="typed-cursor">_</span>
    </span>
  );
};

// Categories data
const categories = [
  {
    title: "Digital Product Design",
    description:
      "UI/UX, prototyping, and user-centered design for web and mobile products that delight and engage.",
    icon: "🎨",
    iconLabel: "design",
    avatarBgColor: "#FF9900",
  },
  {
    title: "System Architecture",
    description:
      "Robust, scalable, and maintainable architecture for cloud, SaaS, and enterprise platforms.",
    icon: "🏗️",
    iconLabel: "architecture",
    avatarBgColor: "#1A1A2E",
  },
  {
    title: "Software Engineering",
    description:
      "End-to-end development, testing, and deployment of reliable digital solutions.",
    icon: "💻",
    iconLabel: "engineering",
    avatarBgColor: "#FFD580",
    avatarTextColor: "#1A1A2E",
  },
  {
    title: "DevOps & Automation",
    description:
      "CI/CD, cloud infrastructure, and workflow automation for faster, safer releases.",
    icon: "⚙️",
    iconLabel: "devops",
    avatarBgColor: "#FF9900",
  },
  {
    title: "Data & Analytics",
    description:
      "Data engineering, dashboards, and insights to drive smarter business decisions.",
    icon: "📊",
    iconLabel: "data",
    avatarBgColor: "#1A1A2E",
  },
  {
    title: "Product Strategy",
    description:
      "Vision, roadmapping, and go-to-market planning for digital products that succeed.",
    icon: "🧭",
    iconLabel: "strategy",
    avatarBgColor: "#FFD580",
    avatarTextColor: "#1A1A2E",
  },
];

// Pricing tiers data
const pricingTiers = [
  {
    tierNumber: 1,
    title: "System Blueprint",
    price: "From $300 – $800",
    description: "For founders who need clarity before building",
    features: [
      "Business & product requirements review",
      "High-level system architecture",
      "Tech stack recommendation",
      "Database & data-flow design",
      "Security & scalability considerations",
      "MVP feature breakdown",
      "Architecture diagram (PDF)",
    ],
    color: "#22c55e",
    colorDark: "#16a34a",
    deliverables: "System blueprint document, diagrams, roadmap",
    bestFor: "early-stage founders, planning phase",
    outcome: "You know exactly what to build and how",
  },
  {
    tierNumber: 2,
    title: "MVP Build",
    price: "From $1,500 – $4,000",
    description: "From idea to working product",
    features: [
      "System architecture (Tier 1 concepts applied)",
      "UX/UI implementation",
      "Full-stack development (web or mobile)",
      "Backend APIs & database",
      "Authentication & basic security",
      "Payment / third-party integration (basic)",
      "Deployment to production server",
    ],
    color: "#2563eb",
    colorDark: "#1d4ed8",
    deliverables: "Live MVP, admin access, backend, code repo",
    bestFor: "startups, platforms, fintech MVPs",
    outcome: "A real, usable product in production",
  },
  {
    tierNumber: 3,
    title: "Production System",
    price: "From $4,000 – $10,000+",
    description: "Built for scale, security & reliability",
    features: [
      "Advanced system architecture",
      "Optimized database design",
      "Full UX/UI refinement",
      "Performance & security hardening",
      "CI/CD setup",
      "Backups, monitoring & logging",
      "Production-grade deployment",
      "Documentation & handover",
    ],
    color: "#a21caf",
    colorDark: "#86198f",
    deliverables: "Scalable system, infra docs, pipelines",
    bestFor: "fintech, marketplaces, serious startups",
    outcome: "A system designed to last",
  },
  {
    tierNumber: 4,
    title: "Architecture & Technical Consulting",
    price: "$50 – $100 / hour<br />or<br />Monthly retainer from $500",
    description: "Strategic guidance without full build",
    features: [
      "Architecture reviews",
      "System audits",
      "Security & performance advice",
      "Technical decision support",
      "Scaling & refactor planning",
    ],
    color: "#f59e42",
    colorDark: "#d97706",
    bestFor: "teams with developers, founders needing guidance",
    outcome: "Better decisions, fewer mistakes",
  },
  {
    tierNumber: 5,
    title: "Technical Co-Founder / Long-Term Partner",
    price: "Custom (cash + equity)",
    description: "For selected startups only",
    features: [
      "Long-term system ownership",
      "Architecture leadership",
      "Full-stack development oversight",
      "Infrastructure & deployment strategy",
      "Product & growth alignment",
    ],
    color: "#ef4444",
    colorDark: "#dc2626",
    bestFor: "high-potential startups",
    outcome: "A real technical partner, not a contractor",
  },
];

// Case Study Card Component with error handling
const CaseStudyCard = ({ caseStudy }: { caseStudy: any }) => {
  const [imageError, setImageError] = useState(false);

  return (
    <Grid item xs={12} md={4} key={caseStudy.id}>
      <Card
        component={Link}
        href={`/work/${caseStudy.slug}`}
        sx={{
          height: "100%",
          display: "flex",
          flexDirection: "column",
          textDecoration: "none",
          borderRadius: 3,
          overflow: "hidden",
          transition: "transform 0.2s, box-shadow 0.2s",
          "&:hover": {
            transform: "translateY(-4px)",
            boxShadow: 6,
          },
        }}
      >
        {caseStudy.coverImageUrl && !imageError && (
          <CardMedia
            component="img"
            height="200"
            image={caseStudy.coverImageUrl}
            alt={caseStudy.title}
            sx={{ objectFit: "cover" }}
            onError={() => setImageError(true)}
          />
        )}
        {imageError && (
          <Box
            sx={{
              height: 200,
              bgcolor: "rgba(0,0,0,0.05)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "text.secondary",
            }}
          >
            <Typography variant="body2">Image unavailable</Typography>
          </Box>
        )}
        <CardContent sx={{ flexGrow: 1, display: "flex", flexDirection: "column" }}>
          <Typography
            variant="h5"
            sx={{
              fontWeight: 700,
              color: "#1A1A2E",
              mb: 1,
              fontSize: { xs: "1.25rem", md: "1.5rem" },
            }}
          >
            {caseStudy.title}
          </Typography>
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mb: 2, flexGrow: 1 }}
          >
            {caseStudy.summary}
          </Typography>
          <Box sx={{ mb: 2 }}>
            <Chip
              label={caseStudy.stack}
              size="small"
              sx={{
                bgcolor: "#FF9900",
                color: "#1A1A2E",
                fontWeight: 600,
              }}
            />
          </Box>
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              color: "#FF9900",
              fontWeight: 600,
              mt: "auto",
            }}
          >
            View Case Study
            <ArrowForwardIcon sx={{ ml: 1, fontSize: 18 }} />
          </Box>
        </CardContent>
      </Card>
    </Grid>
  );
};

// Main Home component
export default function HomePage() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const [viewParticles, setViewParticles] = useState(false);
  const [featuredCaseStudies, setFeaturedCaseStudies] = useState<any[]>([]);
  const [featuredInsights, setFeaturedInsights] = useState<any[]>([]);
  const [pricingTiers, setPricingTiers] = useState<any[]>([]);
  const [additionalServices, setAdditionalServices] = useState<any[]>([]);
  const [stats, setStats] = useState({
    projects: 0,
    clients: 0,
    insights: 0,
    leads: 0,
  });
  const [loadingContent, setLoadingContent] = useState(true);
  const [sectionSettings, setSectionSettings] = useState({
    showPricingTiers: true,
    showStats: true,
    showCaseStudies: true,
    showInsights: true,
    showQuoteForm: true,
    showWhatsAppWidget: true,
    showAdditionalServices: true,
  });
  const [isPending, startTransition] = useTransition();
  const [isMounted, setIsMounted] = useState(false);
  const pricingScrollRef = useRef<HTMLDivElement | null>(null);
  const additionalServicesScrollRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [canScrollLeftServices, setCanScrollLeftServices] = useState(false);
  const [canScrollRightServices, setCanScrollRightServices] = useState(true);

  // Mark component as mounted after hydration
  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    // Use setTimeout to ensure this runs after hydration
    const timer = setTimeout(() => {
      fetchHomePageContent();
      fetchSectionSettings();
      fetchPricingTiers();
      fetchAdditionalServices();
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // Handle pricing tiers scroll position (only after mount)
  useEffect(() => {
    if (!isMounted) return;
    const scrollElement = pricingScrollRef.current;
    if (!scrollElement) return;

    const checkScrollPosition = () => {
      const { scrollLeft, scrollWidth, clientWidth } = scrollElement;
      startTransition(() => {
        setCanScrollLeft(scrollLeft > 0);
        setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 10);
      });
    };

    // Defer initial check to next frame
    requestAnimationFrame(() => {
      checkScrollPosition();
    });
    
    scrollElement.addEventListener("scroll", checkScrollPosition);
    window.addEventListener("resize", checkScrollPosition);

    return () => {
      scrollElement.removeEventListener("scroll", checkScrollPosition);
      window.removeEventListener("resize", checkScrollPosition);
    };
  }, [isMounted]);

  // Handle additional services scroll position (only after mount)
  useEffect(() => {
    if (!isMounted) return;
    const scrollElement = additionalServicesScrollRef.current;
    if (!scrollElement) return;

    const checkScrollPosition = () => {
      const { scrollLeft, scrollWidth, clientWidth } = scrollElement;
      startTransition(() => {
        setCanScrollLeftServices(scrollLeft > 0);
        setCanScrollRightServices(scrollLeft < scrollWidth - clientWidth - 10);
      });
    };

    // Defer initial check to next frame
    requestAnimationFrame(() => {
      checkScrollPosition();
    });
    
    scrollElement.addEventListener("scroll", checkScrollPosition);
    window.addEventListener("resize", checkScrollPosition);

    return () => {
      scrollElement.removeEventListener("scroll", checkScrollPosition);
      window.removeEventListener("resize", checkScrollPosition);
    };
  }, [isMounted, additionalServices]);

  const scrollPricingLeft = () => {
    if (pricingScrollRef.current) {
      pricingScrollRef.current.scrollBy({ left: -400, behavior: "smooth" });
    }
  };

  const scrollPricingRight = () => {
    if (pricingScrollRef.current) {
      pricingScrollRef.current.scrollBy({ left: 400, behavior: "smooth" });
    }
  };

  // Additional Services scroll functions
  const scrollServicesLeft = useCallback(() => {
    if (additionalServicesScrollRef.current) {
      additionalServicesScrollRef.current.scrollBy({ left: -400, behavior: "smooth" });
    }
  }, []);

  const scrollServicesRight = useCallback(() => {
    if (additionalServicesScrollRef.current) {
      additionalServicesScrollRef.current.scrollBy({ left: 400, behavior: "smooth" });
    }
  }, []);

  const fetchSectionSettings = async () => {
    try {
      const res = await fetch("/api/home/sections");
      if (res.ok) {
        const settings = await res.json();
        startTransition(() => {
          setSectionSettings({
            showPricingTiers: settings.homePageShowPricingTiers ?? true,
            showStats: settings.homePageShowStats ?? true,
            showCaseStudies: settings.homePageShowCaseStudies ?? true,
            showInsights: settings.homePageShowInsights ?? true,
            showQuoteForm: settings.homePageShowQuoteForm ?? true,
            showWhatsAppWidget: settings.homePageShowWhatsAppWidget ?? true,
            showAdditionalServices: settings.homePageShowAdditionalServices ?? true,
          });
        });
      }
    } catch (error) {
      // If settings fetch fails, use defaults (all enabled)
      console.log("Could not fetch section settings, using defaults");
    }
  };

  const fetchPricingTiers = async () => {
    try {
      const res = await fetch("/api/pricing-tiers");
      if (res.ok) {
        const tiers = await res.json();
        console.log("Fetched pricing tiers:", tiers.length, tiers);
        startTransition(() => {
          setPricingTiers(tiers);
        });
      } else {
        // Handle different error statuses gracefully
        if (res.status === 503) {
          console.warn("Pricing tiers API unavailable (database connection issue)");
        } else {
          console.warn(`Failed to fetch pricing tiers: ${res.status} ${res.statusText}`);
        }
        // Set empty array instead of leaving undefined
        startTransition(() => {
          setPricingTiers([]);
        });
      }
    } catch (error) {
      // Network errors or other issues - handle gracefully
      console.warn("Error fetching pricing tiers:", error);
      startTransition(() => {
        setPricingTiers([]);
      });
    }
  };

  const fetchAdditionalServices = async () => {
    try {
      const response = await fetch("/api/additional-services");
      if (!response.ok) {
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
        return;
      }
      const data = await response.json();
      console.log("Fetched additional services:", data.length, data);
      startTransition(() => {
        setAdditionalServices(data);
      });
    } catch (error) {
      // Network errors or other issues - handle gracefully
      console.warn("Error fetching additional services:", error);
      startTransition(() => {
        setAdditionalServices([]);
      });
    }
  };

  const fetchHomePageContent = async () => {
    try {
      // Fetch featured case studies (latest 3 published)
      const caseStudiesRes = await fetch("/api/case-studies?published=true");
      if (caseStudiesRes.ok) {
        const caseStudies = await caseStudiesRes.json();
        startTransition(() => {
          setFeaturedCaseStudies(caseStudies.slice(0, 3));
        });
      }

      // Fetch featured insights (latest 3 featured or published)
      const insightsRes = await fetch("/api/insights?published=true");
      if (insightsRes.ok) {
        const insights = await insightsRes.json();
        // Prioritize featured insights, then latest
        const featured = insights.filter((i: any) => i.featured).slice(0, 3);
        const latest = insights.slice(0, 3);
        startTransition(() => {
          setFeaturedInsights(featured.length >= 2 ? featured : latest);
        });
      }

      // Fetch stats from public API
      try {
        const statsRes = await fetch("/api/public/stats");
        if (statsRes.ok) {
          const statsData = await statsRes.json();
          startTransition(() => {
            setStats({
              projects: statsData.projects || 0,
              clients: statsData.clients || 0,
              insights: statsData.insights || 0,
              leads: statsData.leads || 0,
            });
          });
        }
      } catch (err) {
        // If stats fetch fails, use default values (silent fail)
        // No need to log - this is expected for public pages
      }
    } catch (error) {
      console.error("Error fetching home page content:", error);
    } finally {
      startTransition(() => {
        setLoadingContent(false);
      });
    }
  };
  return (
    <Box sx={{ overflow: "hidden" }}>
      {/* ================= HERO SECTION ================= */}
      <Box
        sx={{
          background:
            "linear-gradient(135deg, #050816 0%, #1A1A2E 50%, #0F1419 100%)",
          color: "white",
          margin: 0,
          p: { xs: "40px 0 24px 0", sm: "64px 0" },
          pt: { xs: "64px", sm: "128px" },
          position: "relative",
          overflow: "hidden",
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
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
        {/* Interactive particle background component */}
        <ParticleBackground fullView={viewParticles} />

        {/* Hero content - shown when particles are not in full view */}
        {!viewParticles && (
          <Container maxWidth="lg" sx={{ position: "relative", zIndex: 2 }}>
            <Grid
              container
              spacing={{ xs: 4, md: 6 }}
              alignItems="center"
              sx={{
                minHeight: { xs: "auto", md: "80vh" },
                py: { xs: 4, md: 6 },
              }}
            >
              {/* Left column: Headline + Value Proposition + CTAs */}
              <Grid item xs={12} md={6}>
                {/* LASTTE Brand Badge */}
                <Box
                  sx={{
                    display: "inline-flex",
                    alignItems: "center",
                    mb: 3,
                    px: 2,
                    py: 0.75,
                    borderRadius: 2,
                    background: "rgba(255,213,128,0.1)",
                    border: "1px solid rgba(255,213,128,0.2)",
                    backdropFilter: "blur(8px)",
                  }}
                >
                  <Typography
                    sx={{
                      color: "#FFD580",
                      fontSize: { xs: "0.75rem", sm: "0.875rem" },
                      fontWeight: 700,
                      letterSpacing: "0.15em",
                      textTransform: "uppercase",
                    }}
                  >
                    LASTTE
                  </Typography>
                </Box>

                {/* Main headline */}
                <Typography
                  variant={isMobile ? "h3" : "h2"}
                  component="h1"
                  sx={{
                    fontWeight: 500,
                    mb: { xs: 2, md: 3 },
                    lineHeight: { xs: 1.2, md: 1.1 },
                    letterSpacing: { xs: "-0.01em", md: "-0.02em" },
                    color: "#fff",
                    fontSize: {
                      xs: "1.75rem",
                      sm: "2rem",
                      md: "3rem",
                      lg: "3.5rem",
                    },
                    minHeight: {
                      xs: "6.3rem",
                      sm: "7.2rem",
                      md: "9.9rem",
                      lg: "11.55rem",
                    },
                    textShadow: "0 4px 20px rgba(0,0,0,0.3)",
                  }}
                >
                  <TypedText />
                </Typography>

                {/* Value proposition subtitle */}
                <Typography
                  variant={isMobile ? "body1" : "h6"}
                  sx={{
                    mb: { xs: 4, md: 5 },
                    color: "rgba(255,255,255,0.8)",
                    fontWeight: 400,
                    maxWidth: 600,
                    fontSize: { xs: "1rem", sm: "1.125rem", md: "1.25rem" },
                    lineHeight: 1.6,
                  }}
                >
                  Helping you design, build, and scale digital products and
                  platforms with clarity, reliability, and purpose.
                </Typography>

                {/* Call-to-action buttons container */}
                <Box
                  sx={{
                    display: "flex",
                    gap: { xs: 1.5, sm: 2 },
                    flexWrap: "wrap",
                    alignItems: "center",
                  }}
                >
                  {/* Primary CTA: Learn More button */}
                  <Button
                    variant="contained"
                    size={isMobile ? "medium" : "large"}
                    sx={{
                      borderRadius: 99,
                      fontWeight: 700,
                      px: { xs: 3, md: 5 },
                      py: { xs: 1.25, md: 1.75 },
                      fontSize: { xs: "0.95rem", md: "1.1rem" },
                      background:
                        "linear-gradient(135deg, #FF9900 0%, #FFD580 100%)",
                      color: "#1A1A2E",
                      boxShadow: "0 4px 20px rgba(255,153,0,0.3)",
                      textTransform: "none",
                      letterSpacing: "0.05em",
                      "&:hover": {
                        background:
                          "linear-gradient(135deg, #FFD580 0%, #FF9900 100%)",
                        boxShadow: "0 6px 30px rgba(255,153,0,0.4)",
                        transform: "translateY(-2px)",
                      },
                      transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                    }}
                    component={Link}
                    href="/about"
                  >
                    Learn More
                  </Button>

                  {/* Secondary CTA: Get in Touch button */}
                  <Button
                    variant="outlined"
                    size={isMobile ? "medium" : "large"}
                    sx={{
                      borderRadius: 99,
                      fontWeight: 700,
                      px: { xs: 3, md: 5 },
                      py: { xs: 1.25, md: 1.75 },
                      fontSize: { xs: "0.95rem", md: "1.1rem" },
                      borderColor: "#FFD580",
                      borderWidth: 2,
                      color: "#FFD580",
                      background: "rgba(255,213,128,0.05)",
                      backdropFilter: "blur(8px)",
                      textTransform: "none",
                      letterSpacing: "0.05em",
                      "&:hover": {
                        borderColor: "#FF9900",
                        color: "#FF9900",
                        background: "rgba(255,153,0,0.1)",
                        transform: "translateY(-2px)",
                        boxShadow: "0 4px 20px rgba(255,153,0,0.2)",
                      },
                      transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                    }}
                    component={Link}
                    href="/contact"
                  >
                    Get in Touch
                  </Button>

                  {/* Tertiary CTA: View Particles button (desktop only) */}
                  {!isMobile && (
                    <Button
                      variant="text"
                      size="large"
                      sx={{
                        borderRadius: 99,
                        fontWeight: 600,
                        px: 3,
                        py: 1.75,
                        fontSize: "1rem",
                        color: "rgba(255,255,255,0.7)",
                        textTransform: "none",
                        letterSpacing: "0.05em",
                        "&:hover": {
                          color: "#FFD580",
                          background: "rgba(255,213,128,0.1)",
                        },
                        transition: "all 0.3s ease",
                      }}
                      onClick={() => setViewParticles(true)}
                    >
                      View Particles
                    </Button>
                  )}
                </Box>
              </Grid>

              {/* Right column: Terminal */}
              <Grid item xs={12} md={6}>
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: { xs: "center", md: "flex-start" },
                  }}
                >
                  <HeroTerminal isMobile={isMobile} />
                </Box>
              </Grid>
            </Grid>
          </Container>
        )}

        {/* Back button - shown when particles are in full view mode */}
        {viewParticles && !isMobile && (
          <Button
            variant="contained"
            size="medium"
            sx={{
              position: "absolute",
              top: 32,
              right: 32,
              zIndex: 10,
              borderRadius: 99,
              fontWeight: 700,
              px: 3,
              py: 1.5,
              fontSize: "1rem",
              background: "rgba(255,153,0,0.9)",
              backdropFilter: "blur(12px)",
              color: "#1A1A2E",
              boxShadow: "0 4px 20px rgba(255,153,0,0.3)",
              border: "1px solid rgba(255,213,128,0.3)",
              textTransform: "none",
              letterSpacing: "0.05em",
              "&:hover": {
                background: "rgba(255,213,128,0.95)",
                boxShadow: "0 6px 30px rgba(255,153,0,0.4)",
                transform: "translateY(-2px)",
              },
              transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
            }}
            onClick={() => setViewParticles(false)}
          >
            Back
          </Button>
        )}
      </Box>

      {/* ================= CATEGORIES SECTION ================= */}
      <Container maxWidth="lg" sx={{ py: { xs: 6, md: 10 } }}>
        <Typography
          variant="h4"
          align="center"
          sx={{
            fontWeight: 700,
            mb: 6,
            color: "#1A1A2E",
            letterSpacing: "-0.01em",
          }}
        >
          Explore Our Core Capabilities
        </Typography>

        <Grid container spacing={4} justifyContent="center">
          {categories.map((category, index) => (
            <Grid item xs={12} sm={6} md={4} key={index}>
              <CategoryCard
                title={category.title}
                description={category.description}
                icon={category.icon}
                iconLabel={category.iconLabel}
                avatarBgColor={category.avatarBgColor}
                avatarTextColor={category.avatarTextColor}
              />
            </Grid>
          ))}
        </Grid>
      </Container>

      {/* ================= SERVICE & PRICING TIERS SECTION ================= */}
      {sectionSettings.showPricingTiers && (
      <Box
        sx={{
          background: "linear-gradient(to bottom, #fff 0%, #fafafa 100%)",
          py: { xs: 6, md: 10 },
          position: "relative",
          overflow: "hidden",
        }}
      >
        <Container maxWidth="lg" sx={{ position: "relative" }}>
          <Typography
            variant="h4"
            align="center"
            sx={{
              fontWeight: 700,
              mb: 2,
              color: "#1A1A2E",
              letterSpacing: "-0.01em",
            }}
          >
            LASTTE — Service & Pricing Tiers
          </Typography>

          <Typography
            align="center"
            sx={{ color: "text.secondary", mb: 6, fontSize: "1.1rem" }}
          >
            Pricing is indicative. Final cost depends on scope, complexity, and
            timeline.
          </Typography>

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
                  "linear-gradient(to right, rgba(250,250,250,1), rgba(250,250,250,0))",
                zIndex: 2,
                pointerEvents: "none",
                opacity: canScrollLeft ? 1 : 0,
                transition: "opacity 0.3s ease",
              },
              "&::after": {
                content: '""',
                position: "absolute",
                right: 0,
                top: 0,
                bottom: 0,
                width: "80px",
                background:
                  "linear-gradient(to left, rgba(250,250,250,1), rgba(250,250,250,0))",
                zIndex: 2,
                pointerEvents: "none",
                opacity: canScrollRight ? 1 : 0,
                transition: "opacity 0.3s ease",
              },
            }}
          >
            {/* Left Navigation Arrow */}
            {canScrollLeft && (
              <IconButton
                onClick={scrollPricingLeft}
                sx={{
                  position: "absolute",
                  left: { xs: 8, md: 16 },
                  top: "50%",
                  transform: "translateY(-50%)",
                  zIndex: 3,
                  bgcolor: "rgba(255, 255, 255, 0.95)",
                  color: "#FF9900",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
                  border: "2px solid #FF9900",
                  width: { xs: 40, md: 48 },
                  height: { xs: 40, md: 48 },
                  "&:hover": {
                    bgcolor: "#FF9900",
                    color: "#fff",
                    transform: "translateY(-50%) scale(1.1)",
                  },
                  transition: "all 0.3s ease",
                }}
              >
                <ChevronLeftIcon sx={{ fontSize: { xs: 28, md: 32 } }} />
              </IconButton>
            )}

            {/* Right Navigation Arrow */}
            {canScrollRight && (
              <IconButton
                onClick={scrollPricingRight}
                sx={{
                  position: "absolute",
                  right: { xs: 8, md: 16 },
                  top: "50%",
                  transform: "translateY(-50%)",
                  zIndex: 3,
                  bgcolor: "rgba(255, 255, 255, 0.95)",
                  color: "#FF9900",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
                  border: "2px solid #FF9900",
                  width: { xs: 40, md: 48 },
                  height: { xs: 40, md: 48 },
                  "&:hover": {
                    bgcolor: "#FF9900",
                    color: "#fff",
                    transform: "translateY(-50%) scale(1.1)",
                  },
                  transition: "all 0.3s ease",
                }}
              >
                <ChevronRightIcon sx={{ fontSize: { xs: 28, md: 32 } }} />
              </IconButton>
            )}

            <Box
              ref={pricingScrollRef}
              sx={{
                overflowX: "auto",
                overflowY: "hidden",
                width: "100%",
                pb: 3,
                px: { xs: 2, md: 0 },
                scrollBehavior: "smooth",
                scrollSnapType: "x mandatory",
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
              <Box
                sx={{
                  display: "flex",
                  gap: { xs: 3, md: 4 },
                  pb: 2,
                  px: { xs: 1, md: 2 },
                  minWidth: "max-content",
                }}
              >
                {pricingTiers.map((tier) => (
                  <PricingCard
                    key={tier.tierNumber}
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
                ))}
              </Box>
            </Box>
          </Box>
          
          {/* Link to Services Page */}
          <Box sx={{ textAlign: "center", mt: 6 }}>
            <Button
              component={Link}
              href="/services"
              variant="outlined"
              size="large"
              sx={{
                borderRadius: 99,
                fontWeight: 700,
                px: 5,
                py: 1.5,
                fontSize: "1rem",
                borderColor: "#FF9900",
                borderWidth: 2,
                color: "#FF9900",
                textTransform: "none",
                "&:hover": {
                  borderColor: "#FFD580",
                  color: "#FFD580",
                  borderWidth: 2,
                },
              }}
            >
              View All Services & Details
            </Button>
          </Box>
        </Container>
      </Box>
      )}

      {/* ================= ADDITIONAL SERVICES SECTION ================= */}
      {sectionSettings.showAdditionalServices && additionalServices.length > 0 && (
        <Box
          sx={{
            background: "linear-gradient(to bottom, #fafafa 0%, #fff 100%)",
            py: { xs: 6, md: 10 },
            position: "relative",
          }}
        >
          <Container maxWidth="lg">
            <Typography
              variant="h4"
              align="center"
              sx={{
                fontWeight: 700,
                mb: 2,
                color: "#1A1A2E",
                letterSpacing: "-0.01em",
              }}
            >
              Additional Services
            </Typography>
            <Typography
              align="center"
              sx={{ color: "text.secondary", mb: 6, fontSize: "1.1rem", maxWidth: "700px", mx: "auto" }}
            >
              Beyond core development, we offer specialized services to support your product journey at every stage.
            </Typography>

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
                    "linear-gradient(to right, rgba(255,255,255,1), rgba(255,255,255,0))",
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
                    "linear-gradient(to left, rgba(255,255,255,1), rgba(255,255,255,0))",
                  zIndex: 2,
                  pointerEvents: "none",
                  opacity: canScrollRightServices ? 1 : 0,
                  transition: "opacity 0.3s ease",
                  display: { xs: "block", md: "none" },
                },
              }}
            >
              {/* Left Navigation Arrow (Mobile only) */}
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

              {/* Right Navigation Arrow (Mobile only) */}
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
              <Grid container spacing={4} sx={{ display: { xs: "none", md: "flex" } }}>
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
                ref={additionalServicesScrollRef}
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
          </Container>
        </Box>
      )}

      {/* ================= STATS SECTION ================= */}
      {sectionSettings.showStats && (
      <Box
        sx={{
          background: "linear-gradient(135deg, #1A1A2E 0%, #050816 100%)",
          py: { xs: 6, md: 8 },
          color: "white",
        }}
      >
        <Container maxWidth="lg">
          <Grid container spacing={4} justifyContent="center">
            <Grid item xs={6} sm={3}>
              <Box sx={{ textAlign: "center" }}>
                <Typography
                  variant="h3"
                  sx={{
                    fontWeight: 700,
                    color: "#FFD580",
                    mb: 1,
                    fontSize: { xs: "2rem", md: "3rem" },
                  }}
                >
                  {loadingContent ? (
                    <CircularProgress size={24} sx={{ color: "#FFD580" }} />
                  ) : (
                    stats.projects > 0 ? stats.projects : "10+"
                  )}
                </Typography>
                <Typography
                  variant="body1"
                  sx={{ color: "rgba(255,255,255,0.8)", fontSize: { xs: "0.875rem", md: "1rem" } }}
                >
                  Projects
                </Typography>
              </Box>
            </Grid>
            <Grid item xs={6} sm={3}>
              <Box sx={{ textAlign: "center" }}>
                <Typography
                  variant="h3"
                  sx={{
                    fontWeight: 700,
                    color: "#FFD580",
                    mb: 1,
                    fontSize: { xs: "2rem", md: "3rem" },
                  }}
                >
                  {loadingContent ? (
                    <CircularProgress size={24} sx={{ color: "#FFD580" }} />
                  ) : (
                    stats.clients > 0 ? stats.clients : "50+"
                  )}
                </Typography>
                <Typography
                  variant="body1"
                  sx={{ color: "rgba(255,255,255,0.8)", fontSize: { xs: "0.875rem", md: "1rem" } }}
                >
                  Clients Served
                </Typography>
              </Box>
            </Grid>
            <Grid item xs={6} sm={3}>
              <Box sx={{ textAlign: "center" }}>
                <Typography
                  variant="h3"
                  sx={{
                    fontWeight: 700,
                    color: "#FFD580",
                    mb: 1,
                    fontSize: { xs: "2rem", md: "3rem" },
                  }}
                >
                  {loadingContent ? (
                    <CircularProgress size={24} sx={{ color: "#FFD580" }} />
                  ) : (
                    stats.insights > 0 ? stats.insights : "20+"
                  )}
                </Typography>
                <Typography
                  variant="body1"
                  sx={{ color: "rgba(255,255,255,0.8)", fontSize: { xs: "0.875rem", md: "1rem" } }}
                >
                  Insights Published
                </Typography>
              </Box>
            </Grid>
            <Grid item xs={6} sm={3}>
              <Box sx={{ textAlign: "center" }}>
                <Typography
                  variant="h3"
                  sx={{
                    fontWeight: 700,
                    color: "#FFD580",
                    mb: 1,
                    fontSize: { xs: "2rem", md: "3rem" },
                  }}
                >
                  {loadingContent ? (
                    <CircularProgress size={24} sx={{ color: "#FFD580" }} />
                  ) : (
                    "100%"
                  )}
                </Typography>
                <Typography
                  variant="body1"
                  sx={{ color: "rgba(255,255,255,0.8)", fontSize: { xs: "0.875rem", md: "1rem" } }}
                >
                  Client Satisfaction
                </Typography>
              </Box>
            </Grid>
          </Grid>
        </Container>
      </Box>
      )}

      {/* ================= FEATURED CASE STUDIES SECTION ================= */}
      {sectionSettings.showCaseStudies && featuredCaseStudies.length > 0 && (
        <Container maxWidth="lg" sx={{ py: { xs: 6, md: 10 } }}>
          <Box sx={{ mb: 6, textAlign: "center" }}>
            <Typography
              variant="h4"
              sx={{
                fontWeight: 700,
                color: "#1A1A2E",
                mb: 2,
                fontSize: { xs: "1.75rem", md: "2.5rem" },
              }}
            >
              Featured Work
            </Typography>
            <Typography
              variant="h6"
              sx={{ color: "text.secondary", maxWidth: "600px", mx: "auto" }}
            >
              Explore some of our recent projects and case studies
            </Typography>
          </Box>

          <Grid container spacing={4}>
            {featuredCaseStudies.map((caseStudy) => (
              <CaseStudyCard key={caseStudy.id} caseStudy={caseStudy} />
            ))}
          </Grid>

          <Box sx={{ textAlign: "center", mt: 6 }}>
            <Button
              component={Link}
              href="/work"
              variant="outlined"
              size="large"
              sx={{
                borderRadius: 99,
                fontWeight: 700,
                px: 5,
                py: 1.5,
                fontSize: "1rem",
                borderColor: "#FF9900",
                borderWidth: 2,
                color: "#FF9900",
                textTransform: "none",
                "&:hover": {
                  borderColor: "#FFD580",
                  color: "#FFD580",
                  borderWidth: 2,
                },
              }}
            >
              View All Projects
            </Button>
          </Box>
        </Container>
      )}

      {/* ================= FEATURED INSIGHTS SECTION ================= */}
      {sectionSettings.showInsights && featuredInsights.length > 0 && (
        <Box
          sx={{
            background: "linear-gradient(to bottom, #fafafa 0%, #fff 100%)",
            py: { xs: 6, md: 10 },
          }}
        >
          <Container maxWidth="lg">
            <Box sx={{ mb: 6, textAlign: "center" }}>
              <Typography
                variant="h4"
                sx={{
                  fontWeight: 700,
                  color: "#1A1A2E",
                  mb: 2,
                  fontSize: { xs: "1.75rem", md: "2.5rem" },
                }}
              >
                Latest Insights
              </Typography>
              <Typography
                variant="h6"
                sx={{ color: "text.secondary", maxWidth: "600px", mx: "auto" }}
              >
                Stay updated with our latest thoughts on technology, design, and strategy
              </Typography>
            </Box>

            <Grid container spacing={4}>
              {featuredInsights.map((insight) => (
                <Grid item xs={12} md={4} key={insight.id}>
                  <Card
                    component={Link}
                    href={`/insights/${insight.slug}`}
                    sx={{
                      height: "100%",
                      display: "flex",
                      flexDirection: "column",
                      textDecoration: "none",
                      borderRadius: 3,
                      overflow: "hidden",
                      transition: "transform 0.2s, box-shadow 0.2s",
                      "&:hover": {
                        transform: "translateY(-4px)",
                        boxShadow: 6,
                      },
                    }}
                  >
                    <CardContent sx={{ flexGrow: 1, display: "flex", flexDirection: "column" }}>
                      <Box sx={{ mb: 2, display: "flex", alignItems: "center", gap: 1 }}>
                        <Chip
                          label={insight.category}
                          size="small"
                          sx={{
                            bgcolor: "#FF9900",
                            color: "#1A1A2E",
                            fontWeight: 600,
                          }}
                        />
                        {insight.featured && (
                          <Chip
                            label="Featured"
                            size="small"
                            sx={{
                              bgcolor: "#1A1A2E",
                              color: "#FFD580",
                              fontWeight: 600,
                            }}
                          />
                        )}
                      </Box>
                      <Typography
                        variant="h5"
                        sx={{
                          fontWeight: 700,
                          color: "#1A1A2E",
                          mb: 1.5,
                          fontSize: { xs: "1.25rem", md: "1.5rem" },
                        }}
                      >
                        {insight.title}
                      </Typography>
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{ mb: 2, flexGrow: 1 }}
                      >
                        {insight.description}
                      </Typography>
                      <Box
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          mt: "auto",
                        }}
                      >
                        <Typography
                          variant="caption"
                          sx={{ color: "text.secondary" }}
                        >
                          {insight.readTime} • {insight.author}
                        </Typography>
                        <Box
                          sx={{
                            display: "flex",
                            alignItems: "center",
                            color: "#FF9900",
                            fontWeight: 600,
                          }}
                        >
                          Read More
                          <ArrowForwardIcon sx={{ ml: 0.5, fontSize: 16 }} />
                        </Box>
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>

            <Box sx={{ textAlign: "center", mt: 6 }}>
              <Button
                component={Link}
                href="/knowledge-hub"
                variant="outlined"
                size="large"
                sx={{
                  borderRadius: 99,
                  fontWeight: 700,
                  px: 5,
                  py: 1.5,
                  fontSize: "1rem",
                  borderColor: "#FF9900",
                  borderWidth: 2,
                  color: "#FF9900",
                  textTransform: "none",
                  "&:hover": {
                    borderColor: "#FFD580",
                    color: "#FFD580",
                    borderWidth: 2,
                  },
                }}
              >
                View All Insights
              </Button>
            </Box>
          </Container>
        </Box>
      )}

      {/* ================= REQUEST A QUOTE FORM SECTION ================= */}
      {sectionSettings.showQuoteForm && <QuoteForm />}

      {/* ================= WHATSAPP CHAT WIDGET ================= */}
      {sectionSettings.showWhatsAppWidget && <WhatsAppChatWidget />}
    </Box>
  );
}

