"use client";

import React, { useState, useEffect } from "react";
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
  CardActions,
  Button,
  CircularProgress,
  Alert,
  Paper,
  Chip,
  useTheme,
  useMediaQuery,
  TextField,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  FormControlLabel,
  Switch,
  Divider,
  IconButton,
  Tooltip,
} from "@mui/material";
import {
  Assessment as AssessmentIcon,
  Download as DownloadIcon,
  PictureAsPdf as PdfIcon,
  TableChart as CsvIcon,
  Description as ExcelIcon,
  CalendarToday as CalendarIcon,
  FilterList as FilterIcon,
  Refresh as RefreshIcon,
  TrendingUp as TrendingUpIcon,
  BarChart as BarChartIcon,
  PieChart as PieChartIcon,
  ShowChart as LineChartIcon,
} from "@mui/icons-material";
import { hasPermission } from "@/lib/permissions";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";

interface ReportData {
  leads?: any;
  content?: any;
  whatsapp?: any;
  visitors?: any;
  users?: any;
}

export default function ReportsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [reportData, setReportData] = useState<ReportData | null>(null);
  
  // Report configuration
  const [reportType, setReportType] = useState<string>("comprehensive");
  const [dateRange, setDateRange] = useState<string>("last30days");
  const [customStartDate, setCustomStartDate] = useState<string>("");
  const [customEndDate, setCustomEndDate] = useState<string>("");
  const [includeCharts, setIncludeCharts] = useState<boolean>(true);
  const [includeDetails, setIncludeDetails] = useState<boolean>(true);
  const [exportFormat, setExportFormat] = useState<string>("pdf");
  const [isGenerating, setIsGenerating] = useState(false);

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

    fetchReportData();
  }, [status, session, router, dateRange, customStartDate, customEndDate]);

  const fetchReportData = async () => {
    try {
      setLoading(true);
      setError("");
      
      const params = new URLSearchParams();
      if (dateRange === "custom") {
        if (customStartDate) params.append("startDate", customStartDate);
        if (customEndDate) params.append("endDate", customEndDate);
      } else {
        params.append("dateRange", dateRange);
      }

      const res = await fetch(`/api/admin/reports?${params.toString()}`, {
        credentials: "include",
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || "Failed to fetch report data");
      }

      const data = await res.json();
      setReportData(data);
    } catch (err: any) {
      setError(err.message || "Failed to load report data");
    } finally {
      setLoading(false);
    }
  };

  const getDateRangeLabel = () => {
    switch (dateRange) {
      case "today":
        return "Today";
      case "last7days":
        return "Last 7 Days";
      case "last30days":
        return "Last 30 Days";
      case "last90days":
        return "Last 90 Days";
      case "thismonth":
        return "This Month";
      case "lastmonth":
        return "Last Month";
      case "thisyear":
        return "This Year";
      case "custom":
        return `Custom: ${customStartDate} to ${customEndDate}`;
      default:
        return "Last 30 Days";
    }
  };

  const generatePDFReport = async () => {
    if (!reportData) return;

    setIsGenerating(true);
    try {
      const pdf = new jsPDF("p", "mm", "a4");
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 15;
      let yPos = margin;

      const checkNewPage = (requiredHeight: number) => {
        if (yPos + requiredHeight > pageHeight - margin) {
          pdf.addPage();
          yPos = margin;
          return true;
        }
        return false;
      };

      const addText = (text: string, fontSize: number, isBold: boolean = false, color: number[] = [0, 0, 0]) => {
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
      pdf.rect(0, 0, pageWidth, 35, "F");
      pdf.setTextColor(26, 26, 46);
      pdf.setFontSize(22);
      pdf.setFont("helvetica", "bold");
      pdf.text("Business Intelligence Report", margin, 22);
      pdf.setFontSize(10);
      pdf.setFont("helvetica", "normal");
      pdf.text(`Report Type: ${reportType.toUpperCase()}`, margin, 29);
      pdf.text(`Date Range: ${getDateRangeLabel()}`, margin, 34);
      pdf.text(`Generated: ${new Date().toLocaleString()}`, pageWidth - margin, 34, { align: "right" });
      yPos = 45;

      // Executive Summary
      if (reportData.leads) {
        addText("EXECUTIVE SUMMARY", 14, true, [255, 153, 0]);
        yPos += 5;
        addText(`Total Leads: ${reportData.leads.total || 0}`, 11, true);
        addText(`Growth Rate: ${reportData.leads.growth >= 0 ? "+" : ""}${reportData.leads.growth?.toFixed(1) || 0}%`, 10);
        if (reportData.visitors) {
          addText(`Total Page Views: ${reportData.visitors.pageViews?.total || 0}`, 10);
        }
        if (reportData.whatsapp) {
          addText(`Total WhatsApp Messages: ${reportData.whatsapp.messages?.total || 0}`, 10);
        }
        yPos += 5;
      }

      // Detailed Sections
      if (includeDetails) {
        // Leads Section
        if (reportData.leads) {
          checkNewPage(30);
          addText("LEADS ANALYSIS", 14, true, [255, 153, 0]);
          yPos += 5;
          addText(`Total: ${reportData.leads.total || 0}`, 11, true);
          addText(`Today: ${reportData.leads.today || 0} | This Month: ${reportData.leads.thisMonth || 0}`, 10);
          if (reportData.leads.byStatus) {
            addText(`Status: New ${reportData.leads.byStatus.NEW || 0} | Contacted ${reportData.leads.byStatus.CONTACTED || 0} | Won ${reportData.leads.byStatus.WON || 0} | Lost ${reportData.leads.byStatus.LOST || 0}`, 9);
          }
          yPos += 5;
        }

        // Content Section
        if (reportData.content) {
          checkNewPage(30);
          addText("CONTENT METRICS", 14, true, [255, 153, 0]);
          yPos += 5;
          if (reportData.content.caseStudies) {
            addText(`Case Studies: ${reportData.content.caseStudies.published || 0} published (${reportData.content.caseStudies.total || 0} total)`, 10);
          }
          if (reportData.content.insights) {
            addText(`Insights: ${reportData.content.insights.published || 0} published (${reportData.content.insights.total || 0} total)`, 10);
          }
          yPos += 5;
        }

        // WhatsApp Section
        if (reportData.whatsapp) {
          checkNewPage(30);
          addText("WHATSAPP ANALYTICS", 14, true, [255, 153, 0]);
          yPos += 5;
          if (reportData.whatsapp.contacts) {
            addText(`Contacts: ${reportData.whatsapp.contacts.total || 0} (${reportData.whatsapp.contacts.active || 0} active)`, 10);
          }
          if (reportData.whatsapp.messages) {
            addText(`Messages: ${reportData.whatsapp.messages.total || 0} total | ${reportData.whatsapp.messages.thisMonth || 0} this month`, 10);
            if (reportData.whatsapp.messages.bySource) {
              addText(`Sources: Widget ${reportData.whatsapp.messages.bySource.widget || 0} | Admin ${reportData.whatsapp.messages.bySource.admin || 0} | Direct ${reportData.whatsapp.messages.bySource.whatsapp || 0}`, 9);
            }
          }
          yPos += 5;
        }

        // Visitors Section
        if (reportData.visitors) {
          checkNewPage(30);
          addText("WEBSITE TRAFFIC", 14, true, [255, 153, 0]);
          yPos += 5;
          if (reportData.visitors.pageViews) {
            addText(`Page Views: ${reportData.visitors.pageViews.total || 0} total | ${reportData.visitors.pageViews.thisMonth || 0} this month`, 10);
            addText(`Growth: ${reportData.visitors.pageViews.growth >= 0 ? "+" : ""}${reportData.visitors.pageViews.growth?.toFixed(1) || 0}%`, 10);
          }
          if (reportData.visitors.uniqueVisitors) {
            addText(`Unique Visitors: ${reportData.visitors.uniqueVisitors.thisMonth || 0} this month`, 10);
          }
          if (reportData.visitors.topPages && reportData.visitors.topPages.length > 0) {
            addText("Top Pages:", 10, true);
            reportData.visitors.topPages.slice(0, 10).forEach((page: any, index: number) => {
              addText(`${index + 1}. ${page.path === "/" ? "Home" : page.path} - ${page.views} views`, 9);
            });
          }
          yPos += 5;
        }
      }

      // Footer
      const totalPages = pdf.internal.pages.length - 1;
      for (let i = 1; i <= totalPages; i++) {
        pdf.setPage(i);
        pdf.setFontSize(8);
        pdf.setTextColor(128, 128, 128);
        pdf.text(`Page ${i} of ${totalPages}`, pageWidth / 2, pageHeight - 10, { align: "center" });
      }

      const filename = `bi-report-${reportType}-${new Date().toISOString().split("T")[0]}.pdf`;
      pdf.save(filename);
    } catch (error) {
      console.error("Error generating PDF:", error);
      alert("Failed to generate PDF report. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const generateCSVReport = () => {
    if (!reportData) return;

    try {
      let csv = "Report Type,Date Range,Generated\n";
      csv += `${reportType},${getDateRangeLabel()},${new Date().toLocaleString()}\n\n`;

      if (reportData.leads) {
        csv += "LEADS DATA\n";
        csv += "Metric,Value\n";
        csv += `Total Leads,${reportData.leads.total || 0}\n`;
        csv += `Today,${reportData.leads.today || 0}\n`;
        csv += `This Month,${reportData.leads.thisMonth || 0}\n`;
        csv += `Growth Rate,${reportData.leads.growth?.toFixed(1) || 0}%\n`;
        if (reportData.leads.byStatus) {
          csv += `New,${reportData.leads.byStatus.NEW || 0}\n`;
          csv += `Contacted,${reportData.leads.byStatus.CONTACTED || 0}\n`;
          csv += `Won,${reportData.leads.byStatus.WON || 0}\n`;
          csv += `Lost,${reportData.leads.byStatus.LOST || 0}\n`;
        }
        csv += "\n";
      }

      if (reportData.whatsapp) {
        csv += "WHATSAPP DATA\n";
        csv += "Metric,Value\n";
        if (reportData.whatsapp.contacts) {
          csv += `Total Contacts,${reportData.whatsapp.contacts.total || 0}\n`;
          csv += `Active Contacts,${reportData.whatsapp.contacts.active || 0}\n`;
        }
        if (reportData.whatsapp.messages) {
          csv += `Total Messages,${reportData.whatsapp.messages.total || 0}\n`;
          csv += `This Month,${reportData.whatsapp.messages.thisMonth || 0}\n`;
        }
        csv += "\n";
      }

      if (reportData.visitors) {
        csv += "VISITORS DATA\n";
        csv += "Metric,Value\n";
        if (reportData.visitors.pageViews) {
          csv += `Total Page Views,${reportData.visitors.pageViews.total || 0}\n`;
          csv += `This Month,${reportData.visitors.pageViews.thisMonth || 0}\n`;
        }
        csv += "\n";
      }

      const blob = new Blob([csv], { type: "text/csv" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `bi-report-${reportType}-${new Date().toISOString().split("T")[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error generating CSV:", error);
      alert("Failed to generate CSV report. Please try again.");
    }
  };

  const handleExport = async () => {
    if (!reportData) {
      alert("No report data available. Please wait for data to load.");
      return;
    }

    setIsGenerating(true);
    try {
      if (exportFormat === "pdf") {
        await generatePDFReport();
      } else if (exportFormat === "csv") {
        generateCSVReport();
        setIsGenerating(false);
      }
    } catch (error) {
      console.error("Export error:", error);
      alert("Failed to export report. Please try again.");
      setIsGenerating(false);
    }
  };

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

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "#0a0a0f", pt: "80px", pb: 10 }}>
      <Container maxWidth="xl" sx={{ py: { xs: 4, md: 6 } }}>
        {/* Breadcrumb */}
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
            <Typography sx={{ color: "#6b7280" }}>/</Typography>
            <Typography sx={{ color: "#FFD580", fontWeight: 600, fontSize: "0.875rem" }}>
              Reports & Export
            </Typography>
          </Box>
        </Box>

        {/* Header */}
        <Box sx={{ mb: 4 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 2 }}>
            <Box
              sx={{
                width: 56,
                height: 56,
                borderRadius: 2,
                background: "linear-gradient(135deg, #8B5CF6 0%, #A78BFA 100%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 4px 16px rgba(139, 92, 246, 0.4)",
              }}
            >
              <AssessmentIcon sx={{ fontSize: 32, color: "#fff" }} />
            </Box>
            <Box sx={{ flex: 1 }}>
              <Typography
                variant="h4"
                sx={{
                  fontWeight: 700,
                  color: "#fff",
                  mb: 0.5,
                  fontSize: { xs: "1.75rem", md: "2rem" },
                }}
              >
                Reports & Export
              </Typography>
              <Typography variant="body2" sx={{ color: "#9ca3af" }}>
                Business Intelligence Reports and Data Exports
              </Typography>
            </Box>
          </Box>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 3, bgcolor: "rgba(211, 47, 47, 0.1)", color: "#f44336" }}>
            {error}
          </Alert>
        )}

        <Grid container spacing={3}>
          {/* Configuration Panel */}
          <Grid item xs={12} md={4}>
            <Card
              sx={{
                bgcolor: "#1a1a24",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                borderRadius: 2,
                position: "sticky",
                top: 100,
              }}
            >
              <CardContent>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 3 }}>
                  <FilterIcon sx={{ color: "#FF9900" }} />
                  <Typography variant="h6" sx={{ color: "#fff", fontWeight: 600 }}>
                    Report Configuration
                  </Typography>
                </Box>

                <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
                  {/* Report Type */}
                  <FormControl fullWidth>
                    <InputLabel sx={{ color: "#9ca3af" }}>Report Type</InputLabel>
                    <Select
                      value={reportType}
                      onChange={(e) => setReportType(e.target.value)}
                      label="Report Type"
                      sx={{
                        color: "#fff",
                        "& .MuiOutlinedInput-notchedOutline": {
                          borderColor: "rgba(255, 255, 255, 0.2)",
                        },
                        "&:hover .MuiOutlinedInput-notchedOutline": {
                          borderColor: "rgba(255, 153, 0, 0.3)",
                        },
                        "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
                          borderColor: "#FF9900",
                        },
                      }}
                    >
                      <MenuItem value="comprehensive">Comprehensive Report</MenuItem>
                      <MenuItem value="leads">Leads Report</MenuItem>
                      <MenuItem value="content">Content Report</MenuItem>
                      <MenuItem value="whatsapp">WhatsApp Report</MenuItem>
                      <MenuItem value="visitors">Visitors Report</MenuItem>
                    </Select>
                  </FormControl>

                  {/* Date Range */}
                  <FormControl fullWidth>
                    <InputLabel sx={{ color: "#9ca3af" }}>Date Range</InputLabel>
                    <Select
                      value={dateRange}
                      onChange={(e) => setDateRange(e.target.value)}
                      label="Date Range"
                      sx={{
                        color: "#fff",
                        "& .MuiOutlinedInput-notchedOutline": {
                          borderColor: "rgba(255, 255, 255, 0.2)",
                        },
                        "&:hover .MuiOutlinedInput-notchedOutline": {
                          borderColor: "rgba(255, 153, 0, 0.3)",
                        },
                        "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
                          borderColor: "#FF9900",
                        },
                      }}
                    >
                      <MenuItem value="today">Today</MenuItem>
                      <MenuItem value="last7days">Last 7 Days</MenuItem>
                      <MenuItem value="last30days">Last 30 Days</MenuItem>
                      <MenuItem value="last90days">Last 90 Days</MenuItem>
                      <MenuItem value="thismonth">This Month</MenuItem>
                      <MenuItem value="lastmonth">Last Month</MenuItem>
                      <MenuItem value="thisyear">This Year</MenuItem>
                      <MenuItem value="custom">Custom Range</MenuItem>
                    </Select>
                  </FormControl>

                  {/* Custom Date Range */}
                  {dateRange === "custom" && (
                    <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                      <TextField
                        label="Start Date"
                        type="date"
                        value={customStartDate}
                        onChange={(e) => setCustomStartDate(e.target.value)}
                        InputLabelProps={{ shrink: true }}
                        fullWidth
                        sx={{
                          "& .MuiOutlinedInput-root": {
                            color: "#fff",
                            "& fieldset": {
                              borderColor: "rgba(255, 255, 255, 0.2)",
                            },
                          },
                        }}
                      />
                      <TextField
                        label="End Date"
                        type="date"
                        value={customEndDate}
                        onChange={(e) => setCustomEndDate(e.target.value)}
                        InputLabelProps={{ shrink: true }}
                        fullWidth
                        sx={{
                          "& .MuiOutlinedInput-root": {
                            color: "#fff",
                            "& fieldset": {
                              borderColor: "rgba(255, 255, 255, 0.2)",
                            },
                          },
                        }}
                      />
                    </Box>
                  )}

                  <Divider sx={{ borderColor: "rgba(255, 255, 255, 0.1)" }} />

                  {/* Export Format */}
                  <FormControl fullWidth>
                    <InputLabel sx={{ color: "#9ca3af" }}>Export Format</InputLabel>
                    <Select
                      value={exportFormat}
                      onChange={(e) => setExportFormat(e.target.value)}
                      label="Export Format"
                      sx={{
                        color: "#fff",
                        "& .MuiOutlinedInput-notchedOutline": {
                          borderColor: "rgba(255, 255, 255, 0.2)",
                        },
                        "&:hover .MuiOutlinedInput-notchedOutline": {
                          borderColor: "rgba(255, 153, 0, 0.3)",
                        },
                        "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
                          borderColor: "#FF9900",
                        },
                      }}
                    >
                      <MenuItem value="pdf">
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                          <PdfIcon sx={{ fontSize: 18, color: "#EF4444" }} />
                          PDF Document
                        </Box>
                      </MenuItem>
                      <MenuItem value="csv">
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                          <CsvIcon sx={{ fontSize: 18, color: "#10B981" }} />
                          CSV Spreadsheet
                        </Box>
                      </MenuItem>
                    </Select>
                  </FormControl>

                  {/* Options */}
                  <Box>
                    <Typography variant="subtitle2" sx={{ color: "#9ca3af", mb: 1 }}>
                      Report Options
                    </Typography>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={includeCharts}
                          onChange={(e) => setIncludeCharts(e.target.checked)}
                          sx={{
                            "& .MuiSwitch-switchBase.Mui-checked": {
                              color: "#FF9900",
                            },
                            "& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track": {
                              backgroundColor: "#FF9900",
                            },
                          }}
                        />
                      }
                      label="Include Charts"
                      sx={{ color: "#fff", display: "block", mb: 1 }}
                    />
                    <FormControlLabel
                      control={
                        <Switch
                          checked={includeDetails}
                          onChange={(e) => setIncludeDetails(e.target.checked)}
                          sx={{
                            "& .MuiSwitch-switchBase.Mui-checked": {
                              color: "#FF9900",
                            },
                            "& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track": {
                              backgroundColor: "#FF9900",
                            },
                          }}
                        />
                      }
                      label="Include Detailed Data"
                      sx={{ color: "#fff", display: "block" }}
                    />
                  </Box>

                  {/* Export Button */}
                  <Button
                    variant="contained"
                    fullWidth
                    startIcon={isGenerating ? <CircularProgress size={20} sx={{ color: "#fff" }} /> : <DownloadIcon />}
                    onClick={handleExport}
                    disabled={isGenerating || !reportData}
                    sx={{
                      bgcolor: "#10B981",
                      color: "#fff",
                      fontWeight: 700,
                      py: 1.5,
                      "&:hover": {
                        bgcolor: "#059669",
                      },
                      "&:disabled": {
                        opacity: 0.7,
                      },
                    }}
                  >
                    {isGenerating ? "Generating..." : `Export ${exportFormat.toUpperCase()}`}
                  </Button>

                  {/* Refresh Button */}
                  <Button
                    variant="outlined"
                    fullWidth
                    startIcon={<RefreshIcon />}
                    onClick={fetchReportData}
                    disabled={loading}
                    sx={{
                      borderColor: "rgba(255, 255, 255, 0.3)",
                      color: "#fff",
                      "&:hover": {
                        borderColor: "#FF9900",
                        bgcolor: "rgba(255, 153, 0, 0.1)",
                      },
                    }}
                  >
                    Refresh Data
                  </Button>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* Report Preview */}
          <Grid item xs={12} md={8}>
            <Card sx={{ bgcolor: "#1a1a24", border: "1px solid rgba(255, 255, 255, 0.1)", borderRadius: 2 }}>
              <CardContent>
                <Typography variant="h6" sx={{ color: "#fff", fontWeight: 600, mb: 3 }}>
                  Report Preview
                </Typography>

                {reportData ? (
                  <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
                    {/* Summary Cards */}
                    <Grid container spacing={2}>
                      {reportData.leads && (
                        <Grid item xs={12} sm={6} md={4}>
                          <Paper sx={{ p: 2, bgcolor: "#0a0a0f", border: "1px solid rgba(255, 153, 0, 0.2)" }}>
                            <Typography variant="caption" sx={{ color: "#9ca3af" }}>
                              Total Leads
                            </Typography>
                            <Typography variant="h5" sx={{ color: "#FF9900", fontWeight: 700 }}>
                              {reportData.leads.total || 0}
                            </Typography>
                            {reportData.leads.growth !== undefined && (
                              <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, mt: 1 }}>
                                <TrendingUpIcon
                                  sx={{
                                    fontSize: 16,
                                    color: reportData.leads.growth >= 0 ? "#10B981" : "#EF4444",
                                  }}
                                />
                                <Typography
                                  variant="caption"
                                  sx={{
                                    color: reportData.leads.growth >= 0 ? "#10B981" : "#EF4444",
                                  }}
                                >
                                  {reportData.leads.growth >= 0 ? "+" : ""}
                                  {reportData.leads.growth?.toFixed(1) || 0}%
                                </Typography>
                              </Box>
                            )}
                          </Paper>
                        </Grid>
                      )}

                      {reportData.visitors?.pageViews && (
                        <Grid item xs={12} sm={6} md={4}>
                          <Paper sx={{ p: 2, bgcolor: "#0a0a0f", border: "1px solid rgba(139, 92, 246, 0.2)" }}>
                            <Typography variant="caption" sx={{ color: "#9ca3af" }}>
                              Page Views
                            </Typography>
                            <Typography variant="h5" sx={{ color: "#8B5CF6", fontWeight: 700 }}>
                              {reportData.visitors.pageViews.total || 0}
                            </Typography>
                          </Paper>
                        </Grid>
                      )}

                      {reportData.whatsapp?.messages && (
                        <Grid item xs={12} sm={6} md={4}>
                          <Paper sx={{ p: 2, bgcolor: "#0a0a0f", border: "1px solid rgba(37, 211, 102, 0.2)" }}>
                            <Typography variant="caption" sx={{ color: "#9ca3af" }}>
                              WhatsApp Messages
                            </Typography>
                            <Typography variant="h5" sx={{ color: "#25D366", fontWeight: 700 }}>
                              {reportData.whatsapp.messages.total || 0}
                            </Typography>
                          </Paper>
                        </Grid>
                      )}
                    </Grid>

                    {/* Report Info */}
                    <Paper sx={{ p: 2, bgcolor: "#0a0a0f", border: "1px solid rgba(255, 255, 255, 0.1)" }}>
                      <Typography variant="body2" sx={{ color: "#9ca3af", mb: 1 }}>
                        Report Configuration
                      </Typography>
                      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2 }}>
                        <Chip label={`Type: ${reportType}`} size="small" sx={{ bgcolor: "rgba(139, 92, 246, 0.2)", color: "#A78BFA" }} />
                        <Chip label={`Range: ${getDateRangeLabel()}`} size="small" sx={{ bgcolor: "rgba(255, 153, 0, 0.2)", color: "#FFD580" }} />
                        <Chip label={`Format: ${exportFormat.toUpperCase()}`} size="small" sx={{ bgcolor: "rgba(16, 185, 129, 0.2)", color: "#34D399" }} />
                      </Box>
                    </Paper>
                  </Box>
                ) : (
                  <Box sx={{ textAlign: "center", py: 4 }}>
                    <Typography variant="body2" sx={{ color: "#9ca3af" }}>
                      No report data available. Configure your report settings and click "Refresh Data".
                    </Typography>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
}

