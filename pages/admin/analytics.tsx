"use client";

import React, { useState, useEffect, useCallback, useRef, forwardRef } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Container,
  Typography,
  Box,
  Grid,
  Card,
  CardContent,
  CircularProgress,
  Alert,
  Paper,
  Chip,
  useTheme,
  useMediaQuery,
  Button,
} from "@mui/material";
import {
  TrendingUp as TrendingUpIcon,
  TrendingDown as TrendingDownIcon,
  People as PeopleIcon,
  Chat as ChatIcon,
  Folder as FolderIcon,
  Article as ArticleIcon,
  Group as GroupIcon,
  AdminPanelSettings as AdminPanelSettingsIcon,
  Language as LanguageIcon,
  Message as MessageIcon,
  Archive as ArchiveIcon,
  BarChart as BarChartIcon,
  ArrowForward as ArrowForwardIcon,
  Settings as SettingsIcon,
  Group as TeamIcon,
  Visibility as VisibilityIcon,
  PersonAdd as PersonAddIcon,
  ChevronRight as ChevronRightIcon,
  Download as DownloadIcon,
} from "@mui/icons-material";
import { hasPermission } from "@/lib/permissions";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";

interface AnalyticsData {
  leads: {
    total: number;
    today: number;
    thisMonth: number;
    lastMonth: number;
    growth: number;
    byStatus: {
      NEW: number;
      CONTACTED: number;
      WON: number;
      LOST: number;
    };
    trend: Array<{ date: string; count: number }>;
  };
  content: {
    caseStudies: {
      total: number;
      published: number;
      thisMonth: number;
    };
    insights: {
      total: number;
      published: number;
      thisMonth: number;
    };
    teamMembers: {
      total: number;
    };
  };
  users: {
    total: number;
  };
  whatsapp: {
    contacts: {
      total: number;
      active: number;
      archived: number;
    };
    messages: {
      total: number;
      today: number;
      thisMonth: number;
      growth: number;
      bySource: {
        widget: number;
        admin: number;
        whatsapp: number;
      };
      trend: Array<{ date: string; count: number }>;
    };
  };
  visitors: {
    pageViews: {
      total: number;
      today: number;
      thisMonth: number;
      lastMonth: number;
      growth: number;
      trend: Array<{ date: string; count: number }>;
    };
    newVisitors: {
      today: number;
      thisMonth: number;
    };
    uniqueVisitors: {
      today: number;
      thisMonth: number;
    };
    topPages: Array<{ path: string; views: number }>;
  };
}

export default function AnalyticsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const refreshIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const leadsChartRef = useRef<HTMLDivElement>(null);
  const messagesChartRef = useRef<HTMLDivElement>(null);
  const pageViewsChartRef = useRef<HTMLDivElement>(null);

  const fetchAnalytics = useCallback(async (showLoading = true, isSilentRefresh = false) => {
    try {
      if (showLoading) {
        setLoading(true);
      } else if (isSilentRefresh) {
        setIsRefreshing(true);
      }
      setError("");
      const res = await fetch("/api/admin/analytics", {
        credentials: "include",
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || "Failed to fetch analytics");
      }

      const data = await res.json();
      setAnalytics(data);
      setLastUpdated(new Date());
    } catch (err: any) {
      setError(err.message || "Failed to load analytics");
    } finally {
      if (showLoading) {
        setLoading(false);
      } else if (isSilentRefresh) {
        setIsRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    if (status === "loading") return;

    if (status === "unauthenticated") {
      router.push("/admin-access");
      return;
    }

    const userRole = session?.user?.role as any;
    if (!hasPermission(userRole, "canViewAnalytics")) {
      router.push("/admin");
      return;
    }

    // Initial fetch
    fetchAnalytics();

    // Set up auto-refresh every 30 seconds
    refreshIntervalRef.current = setInterval(() => {
      // Silently refresh (don't show loading spinner)
      fetchAnalytics(false, true);
    }, 30000); // 30 seconds

    // Cleanup interval on unmount
    return () => {
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
        refreshIntervalRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, session?.user?.role, fetchAnalytics]);

  if (status === "loading" || loading) {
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

  if (status === "unauthenticated") {
    return null;
  }

  if (error) {
    return (
      <Box sx={{ minHeight: "100vh", bgcolor: "#0a0a0f", pt: "80px", pb: 10 }}>
        <Container maxWidth="lg" sx={{ py: 8 }}>
          <Alert
            severity="error"
            sx={{
              bgcolor: "#1a1a24",
              color: "#fff",
              border: "1px solid rgba(255, 0, 0, 0.3)",
            }}
          >
            {error}
          </Alert>
        </Container>
      </Box>
    );
  }

  if (!analytics) {
    return null;
  }

  const StatCard = ({
    title,
    value,
    subtitle,
    icon,
    color,
    growth,
    trend,
  }: {
    title: string;
    value: number | string;
    subtitle?: string;
    icon: React.ReactNode;
    color: string;
    growth?: number;
    trend?: "up" | "down";
  }) => (
    <Card
      sx={{
        height: "100%",
        bgcolor: "#1a1a24",
        border: "1px solid rgba(255, 255, 255, 0.1)",
        borderRadius: 2,
        transition: "all 0.2s ease",
        "&:hover": {
          borderColor: color,
          boxShadow: `0 4px 20px ${color}33`,
        },
      }}
    >
      <CardContent>
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2 }}>
          <Box
            sx={{
              width: 48,
              height: 48,
              borderRadius: 1.5,
              bgcolor: `${color}20`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Box sx={{ color }}>{icon}</Box>
          </Box>
          {growth !== undefined && (
            <Chip
              icon={
                trend === "up" ? (
                  <TrendingUpIcon sx={{ fontSize: 16 }} />
                ) : (
                  <TrendingDownIcon sx={{ fontSize: 16 }} />
                )
              }
              label={`${growth > 0 ? "+" : ""}${growth.toFixed(1)}%`}
              size="small"
              sx={{
                bgcolor: trend === "up" ? "rgba(16, 185, 129, 0.1)" : "rgba(239, 68, 68, 0.1)",
                color: trend === "up" ? "#10B981" : "#EF4444",
                fontWeight: 600,
              }}
            />
          )}
        </Box>
        <Typography
          variant="h4"
          sx={{
            fontWeight: 700,
            color: "#fff",
            mb: 0.5,
            fontSize: { xs: "1.75rem", md: "2rem" },
          }}
        >
          {typeof value === "number" ? value.toLocaleString() : value}
        </Typography>
        <Typography variant="body2" sx={{ color: "#9ca3af", fontSize: "0.875rem" }}>
          {title}
        </Typography>
        {subtitle && (
          <Typography variant="caption" sx={{ color: "#6b7280", fontSize: "0.75rem", mt: 0.5, display: "block" }}>
            {subtitle}
          </Typography>
        )}
      </CardContent>
    </Card>
  );

  const TrendChart = forwardRef<HTMLDivElement, {
    title: string;
    data: Array<{ date: string; count: number }>;
    color: string;
  }>(({ title, data, color }, ref) => {
    const maxValue = Math.max(...data.map((d) => d.count), 1);
    const chartHeight = 120;

    return (
      <Card
        ref={ref}
        sx={{
          bgcolor: "#1a1a24",
          border: "1px solid rgba(255, 255, 255, 0.1)",
          borderRadius: 2,
          height: "100%",
        }}
      >
        <CardContent>
          <Typography variant="h6" sx={{ color: "#fff", mb: 2, fontWeight: 600 }}>
            {title}
          </Typography>
          <Box sx={{ position: "relative", height: chartHeight }}>
            {data.length > 0 && (
              <Box
                sx={{
                  display: "flex",
                  alignItems: "flex-end",
                  justifyContent: "space-between",
                  height: "100%",
                  gap: 0.5,
                }}
              >
                {data.map((item, index) => {
                  const height = (item.count / maxValue) * chartHeight;
                  const date = new Date(item.date);
                  const dayLabel = date.toLocaleDateString("en-US", { weekday: "short" });

                  return (
                    <Box
                      key={index}
                      sx={{
                        flex: 1,
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        height: "100%",
                      }}
                    >
                      <Box
                        sx={{
                          width: "100%",
                          height: `${height}px`,
                          minHeight: item.count > 0 ? "4px" : "0",
                          bgcolor: color,
                          borderRadius: "4px 4px 0 0",
                          transition: "all 0.3s ease",
                          "&:hover": {
                            opacity: 0.8,
                          },
                        }}
                        title={`${dayLabel}: ${item.count}`}
                      />
                      <Typography
                        variant="caption"
                        sx={{
                          color: "#6b7280",
                          fontSize: "0.65rem",
                          mt: 0.5,
                          textAlign: "center",
                        }}
                      >
                        {dayLabel}
                      </Typography>
                    </Box>
                  );
                })}
              </Box>
            )}
          </Box>
        </CardContent>
      </Card>
    );
  });

  TrendChart.displayName = "TrendChart";

  const generatePDF = async () => {
    if (!analytics) return;

    setIsGeneratingPDF(true);
    try {
      const pdf = new jsPDF("p", "mm", "a4");
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 15;
      let yPos = margin;

      // Helper function to add a new page if needed
      const checkNewPage = (requiredHeight: number) => {
        if (yPos + requiredHeight > pageHeight - margin) {
          pdf.addPage();
          yPos = margin;
          return true;
        }
        return false;
      };

      // Helper function to add text with wrapping
      const addText = (text: string, fontSize: number, isBold: boolean = false, color: number[] = [255, 255, 255]) => {
        pdf.setFontSize(fontSize);
        pdf.setFont("helvetica", isBold ? "bold" : "normal");
        pdf.setTextColor(color[0], color[1], color[2]);
        
        const lines = pdf.splitTextToSize(text, pageWidth - 2 * margin);
        lines.forEach((line: string) => {
          checkNewPage(fontSize / 2);
          pdf.text(line, margin, yPos);
          yPos += fontSize / 2 + 2;
        });
      };

      // Header
      pdf.setFillColor(255, 153, 0);
      pdf.rect(0, 0, pageWidth, 30, "F");
      pdf.setTextColor(26, 26, 46);
      pdf.setFontSize(20);
      pdf.setFont("helvetica", "bold");
      pdf.text("Analytics Dashboard Report", margin, 20);
      pdf.setTextColor(255, 255, 255);
      pdf.setFontSize(10);
      pdf.setFont("helvetica", "normal");
      pdf.text(`Generated: ${new Date().toLocaleString()}`, margin, 27);
      yPos = 40;

      // Leads Overview Section
      addText("LEADS OVERVIEW", 14, true, [255, 153, 0]);
      yPos += 5;
      
      addText(`Total Leads: ${analytics.leads.total}`, 11, true);
      addText(`Today: ${analytics.leads.today} | This Month: ${analytics.leads.thisMonth} | Growth: ${analytics.leads.growth >= 0 ? "+" : ""}${analytics.leads.growth.toFixed(1)}%`, 10);
      yPos += 3;
      
      addText("Status Breakdown:", 10, true);
      addText(`New: ${analytics.leads.byStatus.NEW} | Contacted: ${analytics.leads.byStatus.CONTACTED} | Won: ${analytics.leads.byStatus.WON} | Lost: ${analytics.leads.byStatus.LOST}`, 9);
      yPos += 5;

      // Capture Leads Chart
      if (leadsChartRef.current) {
        try {
          const canvas = await html2canvas(leadsChartRef.current, {
            backgroundColor: "#1a1a24",
            scale: 2,
          });
          const imgData = canvas.toDataURL("image/png");
          checkNewPage(60);
          pdf.addImage(imgData, "PNG", margin, yPos, pageWidth - 2 * margin, 50);
          yPos += 55;
        } catch (err) {
          console.error("Error capturing leads chart:", err);
        }
      }

      // Content Overview Section
      checkNewPage(30);
      addText("CONTENT OVERVIEW", 14, true, [255, 153, 0]);
      yPos += 5;
      
      addText(`Case Studies: ${analytics.content.caseStudies.published} published (${analytics.content.caseStudies.total} total, ${analytics.content.caseStudies.thisMonth} this month)`, 10);
      addText(`Insights: ${analytics.content.insights.published} published (${analytics.content.insights.total} total, ${analytics.content.insights.thisMonth} this month)`, 10);
      addText(`Team Members: ${analytics.content.teamMembers.total} | Users: ${analytics.users.total}`, 10);
      yPos += 5;

      // WhatsApp Overview Section
      checkNewPage(30);
      addText("WHATSAPP OVERVIEW", 14, true, [255, 153, 0]);
      yPos += 5;
      
      addText(`Total Contacts: ${analytics.whatsapp.contacts.total} (${analytics.whatsapp.contacts.active} active, ${analytics.whatsapp.contacts.archived} archived)`, 10);
      addText(`Total Messages: ${analytics.whatsapp.messages.total} | Today: ${analytics.whatsapp.messages.today} | This Month: ${analytics.whatsapp.messages.thisMonth}`, 10);
      addText(`Growth: ${analytics.whatsapp.messages.growth >= 0 ? "+" : ""}${analytics.whatsapp.messages.growth.toFixed(1)}%`, 10);
      yPos += 3;
      
      addText("Message Sources:", 10, true);
      addText(`Widget: ${analytics.whatsapp.messages.bySource.widget} | Admin: ${analytics.whatsapp.messages.bySource.admin} | Direct WhatsApp: ${analytics.whatsapp.messages.bySource.whatsapp}`, 9);
      yPos += 5;

      // Capture Messages Chart
      if (messagesChartRef.current) {
        try {
          const canvas = await html2canvas(messagesChartRef.current, {
            backgroundColor: "#1a1a24",
            scale: 2,
          });
          const imgData = canvas.toDataURL("image/png");
          checkNewPage(60);
          pdf.addImage(imgData, "PNG", margin, yPos, pageWidth - 2 * margin, 50);
          yPos += 55;
        } catch (err) {
          console.error("Error capturing messages chart:", err);
        }
      }

      // Visitors Overview Section
      checkNewPage(30);
      addText("WEBSITE VISITORS", 14, true, [255, 153, 0]);
      yPos += 5;
      
      addText(`Total Page Views: ${analytics.visitors.pageViews.total} | Today: ${analytics.visitors.pageViews.today} | This Month: ${analytics.visitors.pageViews.thisMonth}`, 10);
      addText(`Growth: ${analytics.visitors.pageViews.growth >= 0 ? "+" : ""}${analytics.visitors.pageViews.growth.toFixed(1)}%`, 10);
      addText(`New Visitors: ${analytics.visitors.newVisitors.thisMonth} this month (${analytics.visitors.newVisitors.today} today)`, 10);
      addText(`Unique Visitors: ${analytics.visitors.uniqueVisitors.thisMonth} this month (${analytics.visitors.uniqueVisitors.today} today)`, 10);
      yPos += 5;

      // Top Pages
      if (analytics.visitors.topPages && analytics.visitors.topPages.length > 0) {
        addText("Top Pages (Last 30 Days):", 10, true);
        analytics.visitors.topPages.slice(0, 10).forEach((page, index) => {
          addText(`${index + 1}. ${page.path === "/" ? "Home" : page.path} - ${page.views} views`, 9);
        });
        yPos += 3;
      }

      // Capture Page Views Chart
      if (pageViewsChartRef.current) {
        try {
          const canvas = await html2canvas(pageViewsChartRef.current, {
            backgroundColor: "#1a1a24",
            scale: 2,
          });
          const imgData = canvas.toDataURL("image/png");
          checkNewPage(60);
          pdf.addImage(imgData, "PNG", margin, yPos, pageWidth - 2 * margin, 50);
          yPos += 55;
        } catch (err) {
          console.error("Error capturing page views chart:", err);
        }
      }

      // Footer on last page
      const totalPages = pdf.internal.pages.length - 1;
      for (let i = 1; i <= totalPages; i++) {
        pdf.setPage(i);
        pdf.setFontSize(8);
        pdf.setTextColor(128, 128, 128);
        pdf.text(`Page ${i} of ${totalPages}`, pageWidth / 2, pageHeight - 10, { align: "center" });
      }

      // Save PDF
      pdf.save(`analytics-report-${new Date().toISOString().split("T")[0]}.pdf`);
    } catch (error) {
      console.error("Error generating PDF:", error);
      alert("Failed to generate PDF. Please try again.");
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "#0a0a0f", pt: "80px", pb: 10 }}>
      <Container maxWidth="xl" sx={{ py: { xs: 4, md: 6 } }}>
        {/* Breadcrumb Navigation */}
        <Box sx={{ mb: 3 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2, flexWrap: "wrap" }}>
            <Button
              component={Link}
              href="/admin"
              variant="text"
              sx={{
                minWidth: "auto",
                p: 0,
                color: "#9ca3af",
                textTransform: "none",
                fontSize: "0.875rem",
                "&:hover": {
                  color: "#FFD580",
                  bgcolor: "transparent",
                },
              }}
            >
              Dashboard
            </Button>
            <ChevronRightIcon sx={{ fontSize: 16, color: "#6b7280" }} />
            <Typography
              sx={{
                color: "#FFD580",
                fontWeight: 600,
                fontSize: "0.875rem",
              }}
            >
              Analytics
            </Typography>
          </Box>
        </Box>

        {/* Header */}
        <Box sx={{ mb: 4 }}>
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2, flexWrap: "wrap", gap: 2 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
              <Box
                sx={{
                  width: 56,
                  height: 56,
                  borderRadius: 2,
                  background: "linear-gradient(135deg, #FF9900 0%, #FFD580 100%)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: "0 4px 16px rgba(255, 153, 0, 0.4)",
                }}
              >
                <BarChartIcon sx={{ fontSize: 32, color: "#1A1A2E" }} />
              </Box>
              <Box>
                <Typography
                  variant="h4"
                  sx={{
                    fontWeight: 700,
                    color: "#fff",
                    mb: 0.5,
                    fontSize: { xs: "1.75rem", md: "2rem" },
                  }}
                >
                  Analytics Dashboard
                </Typography>
                <Typography variant="body2" sx={{ color: "#9ca3af" }}>
                  Comprehensive overview of your platform metrics
                </Typography>
              </Box>
            </Box>
            <Button
              variant="contained"
              startIcon={isGeneratingPDF ? <CircularProgress size={20} sx={{ color: "#fff" }} /> : <DownloadIcon />}
              onClick={generatePDF}
              disabled={isGeneratingPDF || !analytics}
              sx={{
                bgcolor: "#10B981",
                color: "#fff",
                fontWeight: 600,
                px: 3,
                py: 1.5,
                "&:hover": {
                  bgcolor: "#059669",
                },
                "&:disabled": {
                  opacity: 0.7,
                },
              }}
            >
              {isGeneratingPDF ? "Generating PDF..." : "Download PDF Report"}
            </Button>
          </Box>
        </Box>

        {/* Leads Statistics */}
        <Box sx={{ mb: 4 }}>
          <Typography
            variant="h6"
            sx={{
              color: "#FF9900",
              fontWeight: 600,
              mb: 2,
              fontSize: { xs: "1.1rem", md: "1.25rem" },
            }}
          >
            Leads Overview
          </Typography>
          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={6} sm={4} md={3}>
              <StatCard
                title="Total Leads"
                value={analytics.leads.total}
                icon={<PeopleIcon />}
                color="#FF9900"
              />
            </Grid>
            <Grid item xs={6} sm={4} md={3}>
              <StatCard
                title="Today"
                value={analytics.leads.today}
                subtitle="New leads today"
                icon={<PeopleIcon />}
                color="#10B981"
              />
            </Grid>
            <Grid item xs={6} sm={4} md={3}>
              <StatCard
                title="This Month"
                value={analytics.leads.thisMonth}
                subtitle="Leads this month"
                icon={<PeopleIcon />}
                color="#3B82F6"
                growth={analytics.leads.growth}
                trend={analytics.leads.growth >= 0 ? "up" : "down"}
              />
            </Grid>
            <Grid item xs={6} sm={4} md={3}>
              <StatCard
                title="Won Leads"
                value={analytics.leads.byStatus.WON}
                subtitle={`${analytics.leads.total > 0 ? ((analytics.leads.byStatus.WON / analytics.leads.total) * 100).toFixed(1) : 0}% conversion`}
                icon={<PeopleIcon />}
                color="#10B981"
              />
            </Grid>
          </Grid>

          {/* Leads Status Breakdown */}
          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={6} sm={3}>
              <Paper
                sx={{
                  p: 2,
                  bgcolor: "#1a1a24",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  borderRadius: 2,
                  textAlign: "center",
                }}
              >
                <Typography variant="h5" sx={{ color: "#3B82F6", fontWeight: 700, mb: 0.5 }}>
                  {analytics.leads.byStatus.NEW}
                </Typography>
                <Typography variant="body2" sx={{ color: "#9ca3af" }}>
                  New
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={6} sm={3}>
              <Paper
                sx={{
                  p: 2,
                  bgcolor: "#1a1a24",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  borderRadius: 2,
                  textAlign: "center",
                }}
              >
                <Typography variant="h5" sx={{ color: "#F59E0B", fontWeight: 700, mb: 0.5 }}>
                  {analytics.leads.byStatus.CONTACTED}
                </Typography>
                <Typography variant="body2" sx={{ color: "#9ca3af" }}>
                  Contacted
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={6} sm={3}>
              <Paper
                sx={{
                  p: 2,
                  bgcolor: "#1a1a24",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  borderRadius: 2,
                  textAlign: "center",
                }}
              >
                <Typography variant="h5" sx={{ color: "#10B981", fontWeight: 700, mb: 0.5 }}>
                  {analytics.leads.byStatus.WON}
                </Typography>
                <Typography variant="body2" sx={{ color: "#9ca3af" }}>
                  Won
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={6} sm={3}>
              <Paper
                sx={{
                  p: 2,
                  bgcolor: "#1a1a24",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  borderRadius: 2,
                  textAlign: "center",
                }}
              >
                <Typography variant="h5" sx={{ color: "#EF4444", fontWeight: 700, mb: 0.5 }}>
                  {analytics.leads.byStatus.LOST}
                </Typography>
                <Typography variant="body2" sx={{ color: "#9ca3af" }}>
                  Lost
                </Typography>
              </Paper>
            </Grid>
          </Grid>

          {/* Leads Trend Chart */}
          <Grid container spacing={2}>
            <Grid item xs={12} md={6}>
              <TrendChart
                title="Leads Trend (Last 7 Days)"
                data={analytics.leads.trend}
                color="#FF9900"
                ref={leadsChartRef}
              />
            </Grid>
          </Grid>
        </Box>

        {/* Content Statistics */}
        <Box sx={{ mb: 4 }}>
          <Typography
            variant="h6"
            sx={{
              color: "#FF9900",
              fontWeight: 600,
              mb: 2,
              fontSize: { xs: "1.1rem", md: "1.25rem" },
            }}
          >
            Content Overview
          </Typography>
          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={6} sm={4} md={3}>
              <StatCard
                title="Case Studies"
                value={analytics.content.caseStudies.published}
                subtitle={`${analytics.content.caseStudies.total} total, ${analytics.content.caseStudies.thisMonth} this month`}
                icon={<FolderIcon />}
                color="#8B5CF6"
              />
            </Grid>
            <Grid item xs={6} sm={4} md={3}>
              <StatCard
                title="Insights"
                value={analytics.content.insights.published}
                subtitle={`${analytics.content.insights.total} total, ${analytics.content.insights.thisMonth} this month`}
                icon={<ArticleIcon />}
                color="#3B82F6"
              />
            </Grid>
            <Grid item xs={6} sm={4} md={3}>
              <StatCard
                title="Team Members"
                value={analytics.content.teamMembers.total}
                subtitle="Active team members"
                icon={<GroupIcon />}
                color="#10B981"
              />
            </Grid>
            <Grid item xs={6} sm={4} md={3}>
              <StatCard
                title="Users"
                value={analytics.users.total}
                subtitle="Total admin users"
                icon={<AdminPanelSettingsIcon />}
                color="#F59E0B"
              />
            </Grid>
          </Grid>
        </Box>

        {/* WhatsApp Statistics */}
        <Box sx={{ mb: 4 }}>
          <Typography
            variant="h6"
            sx={{
              color: "#FF9900",
              fontWeight: 600,
              mb: 2,
              fontSize: { xs: "1.1rem", md: "1.25rem" },
            }}
          >
            WhatsApp Overview
          </Typography>
          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={6} sm={4} md={3}>
              <StatCard
                title="Total Contacts"
                value={analytics.whatsapp.contacts.total}
                subtitle={`${analytics.whatsapp.contacts.active} active, ${analytics.whatsapp.contacts.archived} archived`}
                icon={<PeopleIcon />}
                color="#25D366"
              />
            </Grid>
            <Grid item xs={6} sm={4} md={3}>
              <StatCard
                title="Total Messages"
                value={analytics.whatsapp.messages.total}
                subtitle="All time messages"
                icon={<MessageIcon />}
                color="#25D366"
              />
            </Grid>
            <Grid item xs={6} sm={4} md={3}>
              <StatCard
                title="Today"
                value={analytics.whatsapp.messages.today}
                subtitle="Messages today"
                icon={<MessageIcon />}
                color="#10B981"
              />
            </Grid>
            <Grid item xs={6} sm={4} md={3}>
              <StatCard
                title="This Month"
                value={analytics.whatsapp.messages.thisMonth}
                subtitle="Messages this month"
                icon={<MessageIcon />}
                color="#3B82F6"
                growth={analytics.whatsapp.messages.growth}
                trend={analytics.whatsapp.messages.growth >= 0 ? "up" : "down"}
              />
            </Grid>
          </Grid>

          {/* Message Source Breakdown */}
          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={12} sm={4}>
              <Paper
                sx={{
                  p: 2,
                  bgcolor: "#1a1a24",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  borderRadius: 2,
                  display: "flex",
                  alignItems: "center",
                  gap: 2,
                }}
              >
                <Box
                  sx={{
                    width: 40,
                    height: 40,
                    borderRadius: 1,
                    bgcolor: "rgba(37, 211, 102, 0.2)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <LanguageIcon sx={{ color: "#25D366", fontSize: 24 }} />
                </Box>
                <Box>
                  <Typography variant="h6" sx={{ color: "#fff", fontWeight: 700 }}>
                    {analytics.whatsapp.messages.bySource.widget}
                  </Typography>
                  <Typography variant="body2" sx={{ color: "#9ca3af" }}>
                    Widget Messages
                  </Typography>
                </Box>
              </Paper>
            </Grid>
            <Grid item xs={12} sm={4}>
              <Paper
                sx={{
                  p: 2,
                  bgcolor: "#1a1a24",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  borderRadius: 2,
                  display: "flex",
                  alignItems: "center",
                  gap: 2,
                }}
              >
                <Box
                  sx={{
                    width: 40,
                    height: 40,
                    borderRadius: 1,
                    bgcolor: "rgba(255, 153, 0, 0.2)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <AdminPanelSettingsIcon sx={{ color: "#FF9900", fontSize: 24 }} />
                </Box>
                <Box>
                  <Typography variant="h6" sx={{ color: "#fff", fontWeight: 700 }}>
                    {analytics.whatsapp.messages.bySource.admin}
                  </Typography>
                  <Typography variant="body2" sx={{ color: "#9ca3af" }}>
                    Admin Messages
                  </Typography>
                </Box>
              </Paper>
            </Grid>
            <Grid item xs={12} sm={4}>
              <Paper
                sx={{
                  p: 2,
                  bgcolor: "#1a1a24",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  borderRadius: 2,
                  display: "flex",
                  alignItems: "center",
                  gap: 2,
                }}
              >
                <Box
                  sx={{
                    width: 40,
                    height: 40,
                    borderRadius: 1,
                    bgcolor: "rgba(59, 130, 246, 0.2)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <ChatIcon sx={{ color: "#3B82F6", fontSize: 24 }} />
                </Box>
                <Box>
                  <Typography variant="h6" sx={{ color: "#fff", fontWeight: 700 }}>
                    {analytics.whatsapp.messages.bySource.whatsapp}
                  </Typography>
                  <Typography variant="body2" sx={{ color: "#9ca3af" }}>
                    Direct WhatsApp
                  </Typography>
                </Box>
              </Paper>
            </Grid>
          </Grid>

          {/* Messages Trend Chart */}
          <Grid container spacing={2}>
            <Grid item xs={12} md={6}>
              <TrendChart
                title="Messages Trend (Last 7 Days)"
                data={analytics.whatsapp.messages.trend}
                color="#25D366"
                ref={messagesChartRef}
              />
            </Grid>
          </Grid>
        </Box>

        {/* Visitors Statistics */}
        <Box sx={{ mb: 4 }}>
          <Typography
            variant="h6"
            sx={{
              color: "#FF9900",
              fontWeight: 600,
              mb: 2,
              fontSize: { xs: "1.1rem", md: "1.25rem" },
            }}
          >
            Website Visitors
          </Typography>
          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={6} sm={4} md={3}>
              <StatCard
                title="Total Page Views"
                value={analytics.visitors.pageViews.total}
                subtitle="All time page views"
                icon={<VisibilityIcon />}
                color="#8B5CF6"
              />
            </Grid>
            <Grid item xs={6} sm={4} md={3}>
              <StatCard
                title="Today"
                value={analytics.visitors.pageViews.today}
                subtitle="Page views today"
                icon={<VisibilityIcon />}
                color="#10B981"
              />
            </Grid>
            <Grid item xs={6} sm={4} md={3}>
              <StatCard
                title="This Month"
                value={analytics.visitors.pageViews.thisMonth}
                subtitle="Page views this month"
                icon={<VisibilityIcon />}
                color="#3B82F6"
                growth={analytics.visitors.pageViews.growth}
                trend={analytics.visitors.pageViews.growth >= 0 ? "up" : "down"}
              />
            </Grid>
            <Grid item xs={6} sm={4} md={3}>
              <StatCard
                title="New Visitors"
                value={analytics.visitors.newVisitors.thisMonth}
                subtitle={`${analytics.visitors.newVisitors.today} today`}
                icon={<PersonAddIcon />}
                color="#F59E0B"
              />
            </Grid>
          </Grid>

          {/* Unique Visitors */}
          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={12} sm={6} md={4}>
              <Paper
                sx={{
                  p: 2.5,
                  bgcolor: "#1a1a24",
                  border: "1px solid rgba(139, 92, 246, 0.2)",
                  borderRadius: 2,
                  display: "flex",
                  alignItems: "center",
                  gap: 2,
                }}
              >
                <Box
                  sx={{
                    width: 48,
                    height: 48,
                    borderRadius: 1.5,
                    bgcolor: "rgba(139, 92, 246, 0.2)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <PeopleIcon sx={{ color: "#8B5CF6", fontSize: 28 }} />
                </Box>
                <Box>
                  <Typography variant="h5" sx={{ color: "#fff", fontWeight: 700, mb: 0.5 }}>
                    {analytics.visitors.uniqueVisitors.thisMonth}
                  </Typography>
                  <Typography variant="body2" sx={{ color: "#9ca3af" }}>
                    Unique Visitors This Month
                  </Typography>
                  <Typography variant="caption" sx={{ color: "#6b7280", fontSize: "0.75rem" }}>
                    {analytics.visitors.uniqueVisitors.today} today
                  </Typography>
                </Box>
              </Paper>
            </Grid>
            <Grid item xs={12} sm={6} md={4}>
              <Paper
                sx={{
                  p: 2.5,
                  bgcolor: "#1a1a24",
                  border: "1px solid rgba(16, 185, 129, 0.2)",
                  borderRadius: 2,
                  display: "flex",
                  alignItems: "center",
                  gap: 2,
                }}
              >
                <Box
                  sx={{
                    width: 48,
                    height: 48,
                    borderRadius: 1.5,
                    bgcolor: "rgba(16, 185, 129, 0.2)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <TrendingUpIcon sx={{ color: "#10B981", fontSize: 28 }} />
                </Box>
                <Box>
                  <Typography variant="h5" sx={{ color: "#fff", fontWeight: 700, mb: 0.5 }}>
                    {analytics.visitors.pageViews.thisMonth > 0 && analytics.visitors.uniqueVisitors.thisMonth > 0
                      ? (analytics.visitors.pageViews.thisMonth / analytics.visitors.uniqueVisitors.thisMonth).toFixed(1)
                      : "0"}
                  </Typography>
                  <Typography variant="body2" sx={{ color: "#9ca3af" }}>
                    Avg. Pages per Visitor
                  </Typography>
                  <Typography variant="caption" sx={{ color: "#6b7280", fontSize: "0.75rem" }}>
                    This month
                  </Typography>
                </Box>
              </Paper>
            </Grid>
          </Grid>

          {/* Top Pages */}
          {analytics.visitors.topPages && analytics.visitors.topPages.length > 0 && (
            <Box sx={{ mb: 3 }}>
              <Typography
                variant="subtitle1"
                sx={{
                  color: "#fff",
                  fontWeight: 600,
                  mb: 2,
                  fontSize: "1rem",
                }}
              >
                Top Pages (Last 30 Days)
              </Typography>
              <Grid container spacing={2}>
                {analytics.visitors.topPages.slice(0, 6).map((page, index) => (
                  <Grid item xs={12} sm={6} md={4} key={page.path}>
                    <Paper
                      sx={{
                        p: 2,
                        bgcolor: "#1a1a24",
                        border: "1px solid rgba(255, 255, 255, 0.1)",
                        borderRadius: 2,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                      }}
                    >
                      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flex: 1, minWidth: 0 }}>
                        <Box
                          sx={{
                            width: 32,
                            height: 32,
                            borderRadius: 1,
                            bgcolor: index === 0 ? "rgba(255, 153, 0, 0.2)" : "rgba(255, 255, 255, 0.1)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0,
                          }}
                        >
                          <Typography
                            variant="body2"
                            sx={{
                              color: index === 0 ? "#FF9900" : "#9ca3af",
                              fontWeight: 700,
                              fontSize: "0.875rem",
                            }}
                          >
                            {index + 1}
                          </Typography>
                        </Box>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography
                            variant="body2"
                            sx={{
                              color: "#fff",
                              fontWeight: 600,
                              mb: 0.25,
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {page.path === "/" ? "Home" : page.path}
                          </Typography>
                          <Typography variant="caption" sx={{ color: "#6b7280", fontSize: "0.75rem" }}>
                            {page.views} {page.views === 1 ? "view" : "views"}
                          </Typography>
                        </Box>
                      </Box>
                    </Paper>
                  </Grid>
                ))}
              </Grid>
            </Box>
          )}

          {/* Page Views Trend Chart */}
          <Grid container spacing={2}>
            <Grid item xs={12} md={6}>
              <TrendChart
                title="Page Views Trend (Last 7 Days)"
                data={analytics.visitors.pageViews.trend}
                color="#8B5CF6"
                ref={pageViewsChartRef}
              />
            </Grid>
          </Grid>
        </Box>

        {/* Quick Actions */}
        <Box>
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 3 }}>
            <Box>
              <Typography
                variant="h5"
                sx={{
                  color: "#fff",
                  fontWeight: 700,
                  mb: 0.5,
                  fontSize: { xs: "1.25rem", md: "1.5rem" },
                }}
              >
                Quick Actions
              </Typography>
              <Typography variant="body2" sx={{ color: "#9ca3af" }}>
                Navigate to key sections of your admin dashboard
              </Typography>
            </Box>
          </Box>
          <Grid container spacing={2.5}>
            <Grid item xs={12} sm={6} md={3}>
              <Card
                component={Link}
                href="/admin/leads"
                sx={{
                  textDecoration: "none",
                  height: "100%",
                  bgcolor: "#1a1a24",
                  border: "1px solid rgba(255, 153, 0, 0.2)",
                  borderRadius: 3,
                  p: 3,
                  position: "relative",
                  overflow: "hidden",
                  transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                  "&:hover": {
                    borderColor: "#FF9900",
                    transform: "translateY(-4px)",
                    boxShadow: "0 12px 32px rgba(255, 153, 0, 0.3)",
                    "& .action-icon": {
                      transform: "scale(1.1) rotate(5deg)",
                    },
                    "& .action-arrow": {
                      transform: "translateX(4px)",
                    },
                  },
                }}
              >
                <Box
                  sx={{
                    position: "absolute",
                    top: -20,
                    right: -20,
                    width: 100,
                    height: 100,
                    borderRadius: "50%",
                    background: "linear-gradient(135deg, rgba(255, 153, 0, 0.1) 0%, rgba(255, 153, 0, 0.05) 100%)",
                    opacity: 0.5,
                  }}
                />
                <Box sx={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", mb: 2 }}>
                  <Box
                    className="action-icon"
                    sx={{
                      width: 56,
                      height: 56,
                      borderRadius: 2,
                      background: "linear-gradient(135deg, #FF9900 0%, #FFD580 100%)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      boxShadow: "0 4px 16px rgba(255, 153, 0, 0.4)",
                      transition: "transform 0.3s ease",
                    }}
                  >
                    <PeopleIcon sx={{ color: "#1A1A2E", fontSize: 28 }} />
                  </Box>
                  <ArrowForwardIcon
                    className="action-arrow"
                    sx={{
                      color: "#FF9900",
                      fontSize: 20,
                      transition: "transform 0.3s ease",
                    }}
                  />
                </Box>
                <Typography
                  variant="h6"
                  sx={{
                    color: "#fff",
                    fontWeight: 700,
                    mb: 0.5,
                    fontSize: "1.1rem",
                  }}
                >
                  Leads Management
                </Typography>
                <Typography
                  variant="body2"
                  sx={{
                    color: "#9ca3af",
                    fontSize: "0.875rem",
                    lineHeight: 1.5,
                  }}
                >
                  View and manage all incoming leads and track conversions
                </Typography>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Card
                component={Link}
                href="/admin/whatsapp-chat"
                sx={{
                  textDecoration: "none",
                  height: "100%",
                  bgcolor: "#1a1a24",
                  border: "1px solid rgba(37, 211, 102, 0.2)",
                  borderRadius: 3,
                  p: 3,
                  position: "relative",
                  overflow: "hidden",
                  transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                  "&:hover": {
                    borderColor: "#25D366",
                    transform: "translateY(-4px)",
                    boxShadow: "0 12px 32px rgba(37, 211, 102, 0.3)",
                    "& .action-icon": {
                      transform: "scale(1.1) rotate(5deg)",
                    },
                    "& .action-arrow": {
                      transform: "translateX(4px)",
                    },
                  },
                }}
              >
                <Box
                  sx={{
                    position: "absolute",
                    top: -20,
                    right: -20,
                    width: 100,
                    height: 100,
                    borderRadius: "50%",
                    background: "linear-gradient(135deg, rgba(37, 211, 102, 0.1) 0%, rgba(37, 211, 102, 0.05) 100%)",
                    opacity: 0.5,
                  }}
                />
                <Box sx={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", mb: 2 }}>
                  <Box
                    className="action-icon"
                    sx={{
                      width: 56,
                      height: 56,
                      borderRadius: 2,
                      background: "linear-gradient(135deg, #25D366 0%, #20C55E 100%)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      boxShadow: "0 4px 16px rgba(37, 211, 102, 0.4)",
                      transition: "transform 0.3s ease",
                    }}
                  >
                    <ChatIcon sx={{ color: "#fff", fontSize: 28 }} />
                  </Box>
                  <ArrowForwardIcon
                    className="action-arrow"
                    sx={{
                      color: "#25D366",
                      fontSize: 20,
                      transition: "transform 0.3s ease",
                    }}
                  />
                </Box>
                <Typography
                  variant="h6"
                  sx={{
                    color: "#fff",
                    fontWeight: 700,
                    mb: 0.5,
                    fontSize: "1.1rem",
                  }}
                >
                  WhatsApp Chat
                </Typography>
                <Typography
                  variant="body2"
                  sx={{
                    color: "#9ca3af",
                    fontSize: "0.875rem",
                    lineHeight: 1.5,
                  }}
                >
                  Manage conversations and respond to customer messages
                </Typography>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Card
                component={Link}
                href="/admin/case-studies"
                sx={{
                  textDecoration: "none",
                  height: "100%",
                  bgcolor: "#1a1a24",
                  border: "1px solid rgba(139, 92, 246, 0.2)",
                  borderRadius: 3,
                  p: 3,
                  position: "relative",
                  overflow: "hidden",
                  transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                  "&:hover": {
                    borderColor: "#8B5CF6",
                    transform: "translateY(-4px)",
                    boxShadow: "0 12px 32px rgba(139, 92, 246, 0.3)",
                    "& .action-icon": {
                      transform: "scale(1.1) rotate(5deg)",
                    },
                    "& .action-arrow": {
                      transform: "translateX(4px)",
                    },
                  },
                }}
              >
                <Box
                  sx={{
                    position: "absolute",
                    top: -20,
                    right: -20,
                    width: 100,
                    height: 100,
                    borderRadius: "50%",
                    background: "linear-gradient(135deg, rgba(139, 92, 246, 0.1) 0%, rgba(139, 92, 246, 0.05) 100%)",
                    opacity: 0.5,
                  }}
                />
                <Box sx={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", mb: 2 }}>
                  <Box
                    className="action-icon"
                    sx={{
                      width: 56,
                      height: 56,
                      borderRadius: 2,
                      background: "linear-gradient(135deg, #8B5CF6 0%, #A78BFA 100%)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      boxShadow: "0 4px 16px rgba(139, 92, 246, 0.4)",
                      transition: "transform 0.3s ease",
                    }}
                  >
                    <FolderIcon sx={{ color: "#fff", fontSize: 28 }} />
                  </Box>
                  <ArrowForwardIcon
                    className="action-arrow"
                    sx={{
                      color: "#8B5CF6",
                      fontSize: 20,
                      transition: "transform 0.3s ease",
                    }}
                  />
                </Box>
                <Typography
                  variant="h6"
                  sx={{
                    color: "#fff",
                    fontWeight: 700,
                    mb: 0.5,
                    fontSize: "1.1rem",
                  }}
                >
                  Case Studies
                </Typography>
                <Typography
                  variant="body2"
                  sx={{
                    color: "#9ca3af",
                    fontSize: "0.875rem",
                    lineHeight: 1.5,
                  }}
                >
                  Create and manage your portfolio case studies
                </Typography>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Card
                component={Link}
                href="/admin/insights"
                sx={{
                  textDecoration: "none",
                  height: "100%",
                  bgcolor: "#1a1a24",
                  border: "1px solid rgba(59, 130, 246, 0.2)",
                  borderRadius: 3,
                  p: 3,
                  position: "relative",
                  overflow: "hidden",
                  transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                  "&:hover": {
                    borderColor: "#3B82F6",
                    transform: "translateY(-4px)",
                    boxShadow: "0 12px 32px rgba(59, 130, 246, 0.3)",
                    "& .action-icon": {
                      transform: "scale(1.1) rotate(5deg)",
                    },
                    "& .action-arrow": {
                      transform: "translateX(4px)",
                    },
                  },
                }}
              >
                <Box
                  sx={{
                    position: "absolute",
                    top: -20,
                    right: -20,
                    width: 100,
                    height: 100,
                    borderRadius: "50%",
                    background: "linear-gradient(135deg, rgba(59, 130, 246, 0.1) 0%, rgba(59, 130, 246, 0.05) 100%)",
                    opacity: 0.5,
                  }}
                />
                <Box sx={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", mb: 2 }}>
                  <Box
                    className="action-icon"
                    sx={{
                      width: 56,
                      height: 56,
                      borderRadius: 2,
                      background: "linear-gradient(135deg, #3B82F6 0%, #60A5FA 100%)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      boxShadow: "0 4px 16px rgba(59, 130, 246, 0.4)",
                      transition: "transform 0.3s ease",
                    }}
                  >
                    <ArticleIcon sx={{ color: "#fff", fontSize: 28 }} />
                  </Box>
                  <ArrowForwardIcon
                    className="action-arrow"
                    sx={{
                      color: "#3B82F6",
                      fontSize: 20,
                      transition: "transform 0.3s ease",
                    }}
                  />
                </Box>
                <Typography
                  variant="h6"
                  sx={{
                    color: "#fff",
                    fontWeight: 700,
                    mb: 0.5,
                    fontSize: "1.1rem",
                  }}
                >
                  Insights
                </Typography>
                <Typography
                  variant="body2"
                  sx={{
                    color: "#9ca3af",
                    fontSize: "0.875rem",
                    lineHeight: 1.5,
                  }}
                >
                  Publish articles and industry insights
                </Typography>
              </Card>
            </Grid>
          </Grid>
        </Box>
      </Container>
    </Box>
  );
}

