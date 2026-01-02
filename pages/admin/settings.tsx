"use client";

import React, { useState, useEffect, useCallback, useTransition } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import {
  Container,
  Typography,
  Box,
  Grid,
  Card,
  CardContent,
  CircularProgress,
  Alert,
  TextField,
  Button,
  Switch,
  FormControlLabel,
  Divider,
  Snackbar,
  Paper,
  useTheme,
  useMediaQuery,
} from "@mui/material";
import {
  Settings as SettingsIcon,
  Save as SaveIcon,
  Refresh as RefreshIcon,
  Email as EmailIcon,
  Notifications as NotificationsIcon,
  Language as LanguageIcon,
  Phone as PhoneIcon,
  Business as BusinessIcon,
  ChevronRight as ChevronRightIcon,
  Home as HomeIcon,
} from "@mui/icons-material";
import { hasPermission } from "@/lib/permissions";
import Link from "next/link";

interface Settings {
  // General
  siteName?: string;
  siteDescription?: string;
  contactEmail?: string;
  contactPhone?: string;
  businessAddress?: string;
  
  // Email
  emailFromName?: string;
  emailFromAddress?: string;
  emailReplyTo?: string;
  
  // Notifications
  notifyOnNewLead?: string;
  notifyOnNewMessage?: string;
  notificationEmail?: string;
  notificationPhone?: string;
  
  // WhatsApp
  whatsappBusinessPhone?: string;
  whatsappAutoReplyEnabled?: string;
  whatsappAutoReplyMessage?: string;
  // Direct WhatsApp Auto-Reply
  whatsappDirectAutoReplyEnabled?: string;
  whatsappDirectAutoReplyMessage?: string;
  // Widget Auto-Reply
  whatsappWidgetAutoReplyEnabled?: string;
  whatsappWidgetAutoReplyMessage?: string;
  adminAssistantName?: string;
  
  // Other
  maintenanceMode?: string;
  allowRegistrations?: string;
  
  // Home Page Sections
  homePageShowPricingTiers?: string;
  homePageShowStats?: string;
  homePageShowCaseStudies?: string;
  homePageShowInsights?: string;
  homePageShowQuoteForm?: string;
  homePageShowWhatsAppWidget?: string;
  homePageShowAdditionalServices?: string;
}

export default function SettingsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [settings, setSettings] = useState<Settings>({});
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (status === "loading") return;

    if (status === "unauthenticated") {
      router.push("/admin-access");
      return;
    }

    const userRole = session?.user?.role as any;
    if (!hasPermission(userRole, "canManageSettings")) {
      router.push("/admin");
      return;
    }

    fetchSettings();
  }, [status, session, router]);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      setError("");
      
      const res = await fetch("/api/admin/settings", {
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!res.ok) {
        let errorMessage = `Failed to fetch settings (${res.status})`;
        try {
          const errorData = await res.json();
          errorMessage = errorData.message || errorMessage;
          console.error("Settings fetch error:", errorMessage, errorData);
        } catch (parseError) {
          // If response is not JSON, try to get text
          try {
            const textError = await res.text();
            console.error("Settings fetch error (non-JSON):", textError);
            errorMessage = textError || errorMessage;
          } catch (textError) {
            console.error("Settings fetch error (unable to parse):", res.status, res.statusText);
          }
        }
        throw new Error(errorMessage);
      }

      const data = await res.json();
      console.log("Settings loaded:", data);
      
      // Initialize home page section settings with defaults ONLY if they don't exist in database
      // Preserve existing values (including "false") from database - don't override them
      const settingsWithDefaults: Settings = {
        ...data,
        // Only set to "true" if the value is undefined, null, or empty string
        // Preserve "false" values explicitly
        homePageShowPricingTiers: (data.homePageShowPricingTiers === undefined || data.homePageShowPricingTiers === null || data.homePageShowPricingTiers === "") 
          ? "true" 
          : data.homePageShowPricingTiers,
        homePageShowStats: (data.homePageShowStats === undefined || data.homePageShowStats === null || data.homePageShowStats === "") 
          ? "true" 
          : data.homePageShowStats,
        homePageShowCaseStudies: (data.homePageShowCaseStudies === undefined || data.homePageShowCaseStudies === null || data.homePageShowCaseStudies === "") 
          ? "true" 
          : data.homePageShowCaseStudies,
        homePageShowInsights: (data.homePageShowInsights === undefined || data.homePageShowInsights === null || data.homePageShowInsights === "") 
          ? "true" 
          : data.homePageShowInsights,
        homePageShowQuoteForm: (data.homePageShowQuoteForm === undefined || data.homePageShowQuoteForm === null || data.homePageShowQuoteForm === "") 
          ? "true" 
          : data.homePageShowQuoteForm,
        homePageShowWhatsAppWidget: (data.homePageShowWhatsAppWidget === undefined || data.homePageShowWhatsAppWidget === null || data.homePageShowWhatsAppWidget === "") 
          ? "true" 
          : data.homePageShowWhatsAppWidget,
        homePageShowAdditionalServices: (data.homePageShowAdditionalServices === undefined || data.homePageShowAdditionalServices === null || data.homePageShowAdditionalServices === "") 
          ? "true" 
          : data.homePageShowAdditionalServices,
      };
      
      console.log("Settings with defaults:", settingsWithDefaults);
      
      // Wrap state update in startTransition to avoid hydration issues
      startTransition(() => {
        setSettings(settingsWithDefaults);
      });
    } catch (err: any) {
      console.error("Error in fetchSettings:", err);
      setError(err.message || "Failed to load settings");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError("");
      setSuccess("");

      console.log("Saving settings:", settings);

      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ settings }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        const errorMessage = errorData.message || `Failed to save settings (${res.status})`;
        console.error("Settings save error:", errorMessage, errorData);
        throw new Error(errorMessage);
      }

      const result = await res.json();
      console.log("Settings saved successfully:", result);
      console.log("Saved settings count:", result.count);
      console.log("Saved settings values:", result.saved);
      
      // Verify the saved settings match what we sent
      if (result.saved) {
        const homePageSettings = [
          "homePageShowPricingTiers",
          "homePageShowStats",
          "homePageShowCaseStudies",
          "homePageShowInsights",
          "homePageShowQuoteForm",
          "homePageShowWhatsAppWidget",
          "homePageShowAdditionalServices",
        ];
        
        homePageSettings.forEach((key) => {
          const sentValue = settings[key as keyof Settings];
          const savedValue = result.saved[key];
          if (sentValue !== undefined && sentValue !== savedValue) {
            console.warn(`⚠️ Setting ${key} mismatch! Sent: ${sentValue}, Saved: ${savedValue}`);
          } else {
            console.log(`✓ Setting ${key} verified: ${savedValue}`);
          }
        });
      }

      setSuccess(`Settings saved successfully! (${result.count || 'all'} settings updated)`);
      setTimeout(() => setSuccess(""), 5000);
      
      // Refresh settings after save to ensure sync
      await fetchSettings();
    } catch (err: any) {
      console.error("Error in handleSave:", err);
      setError(err.message || "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (key: keyof Settings, value: string | boolean) => {
    startTransition(() => {
      setSettings((prev) => {
        const newValue = typeof value === "boolean" 
          ? (value ? "true" : "false")
          : String(value);
        console.log(`Setting ${key} to ${newValue}`);
        return {
      ...prev,
          [key]: newValue,
        };
      });
    });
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
      <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 } }}>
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
              Settings
            </Typography>
          </Box>
        </Box>

        {/* Header */}
        <Box sx={{ mb: 4 }}>
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 2, flex: 1 }}>
              <Box
                sx={{
                  width: 56,
                  height: 56,
                  borderRadius: 2,
                  background: "linear-gradient(135deg, #3B82F6 0%, #60A5FA 100%)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: "0 4px 16px rgba(59, 130, 246, 0.4)",
                }}
              >
                <SettingsIcon sx={{ fontSize: 32, color: "#fff" }} />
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
                  Settings
                </Typography>
                <Typography variant="body2" sx={{ color: "#9ca3af" }}>
                  Manage site configuration and preferences
                </Typography>
              </Box>
            </Box>
            <Button
              variant="contained"
              startIcon={<SaveIcon />}
              onClick={handleSave}
              disabled={saving}
              sx={{
                background: "linear-gradient(135deg, #10B981 0%, #34D399 100%)",
                color: "#fff",
                fontWeight: 700,
                "&:hover": {
                  background: "linear-gradient(135deg, #34D399 0%, #10B981 100%)",
                  boxShadow: "0 4px 16px rgba(16, 185, 129, 0.4)",
                },
              }}
            >
              {saving ? "Saving..." : "Save All"}
            </Button>
          </Box>
        </Box>

        {error && (
          <Alert
            severity="error"
            sx={{
              mb: 3,
              bgcolor: "#1a1a24",
              color: "#fff",
              border: "1px solid rgba(239, 68, 68, 0.3)",
            }}
            onClose={() => setError("")}
          >
            {error}
          </Alert>
        )}

        <Grid container spacing={3}>
          {/* General Settings */}
          <Grid item xs={12} md={6}>
            <Card
              sx={{
                bgcolor: "#1a1a24",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                borderRadius: 2,
                height: "100%",
              }}
            >
              <CardContent>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 3 }}>
                  <LanguageIcon sx={{ color: "#3B82F6", fontSize: 24 }} />
                  <Typography variant="h6" sx={{ color: "#fff", fontWeight: 600 }}>
                    General Settings
                  </Typography>
                </Box>
                <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
                  <TextField
                    label="Site Name"
                    value={settings.siteName || ""}
                    onChange={(e) => handleChange("siteName", e.target.value)}
                    fullWidth
                    sx={{
                      "& .MuiOutlinedInput-root": {
                        bgcolor: "rgba(255, 255, 255, 0.05)",
                        color: "#fff",
                        "& fieldset": {
                          borderColor: "rgba(255, 255, 255, 0.1)",
                        },
                        "&:hover fieldset": {
                          borderColor: "rgba(255, 255, 255, 0.2)",
                        },
                        "&.Mui-focused fieldset": {
                          borderColor: "#3B82F6",
                        },
                      },
                      "& .MuiInputLabel-root": {
                        color: "#9ca3af",
                      },
                    }}
                  />
                  <TextField
                    label="Site Description"
                    value={settings.siteDescription || ""}
                    onChange={(e) => handleChange("siteDescription", e.target.value)}
                    fullWidth
                    multiline
                    rows={3}
                    sx={{
                      "& .MuiOutlinedInput-root": {
                        bgcolor: "rgba(255, 255, 255, 0.05)",
                        color: "#fff",
                        "& fieldset": {
                          borderColor: "rgba(255, 255, 255, 0.1)",
                        },
                        "&:hover fieldset": {
                          borderColor: "rgba(255, 255, 255, 0.2)",
                        },
                        "&.Mui-focused fieldset": {
                          borderColor: "#3B82F6",
                        },
                      },
                      "& .MuiInputLabel-root": {
                        color: "#9ca3af",
                      },
                    }}
                  />
                  <TextField
                    label="Contact Email"
                    type="email"
                    value={settings.contactEmail || ""}
                    onChange={(e) => handleChange("contactEmail", e.target.value)}
                    fullWidth
                    sx={{
                      "& .MuiOutlinedInput-root": {
                        bgcolor: "rgba(255, 255, 255, 0.05)",
                        color: "#fff",
                        "& fieldset": {
                          borderColor: "rgba(255, 255, 255, 0.1)",
                        },
                        "&:hover fieldset": {
                          borderColor: "rgba(255, 255, 255, 0.2)",
                        },
                        "&.Mui-focused fieldset": {
                          borderColor: "#3B82F6",
                        },
                      },
                      "& .MuiInputLabel-root": {
                        color: "#9ca3af",
                      },
                    }}
                  />
                  <TextField
                    label="Contact Phone"
                    value={settings.contactPhone || ""}
                    onChange={(e) => handleChange("contactPhone", e.target.value)}
                    fullWidth
                    sx={{
                      "& .MuiOutlinedInput-root": {
                        bgcolor: "rgba(255, 255, 255, 0.05)",
                        color: "#fff",
                        "& fieldset": {
                          borderColor: "rgba(255, 255, 255, 0.1)",
                        },
                        "&:hover fieldset": {
                          borderColor: "rgba(255, 255, 255, 0.2)",
                        },
                        "&.Mui-focused fieldset": {
                          borderColor: "#3B82F6",
                        },
                      },
                      "& .MuiInputLabel-root": {
                        color: "#9ca3af",
                      },
                    }}
                  />
                  <TextField
                    label="Business Address"
                    value={settings.businessAddress || ""}
                    onChange={(e) => handleChange("businessAddress", e.target.value)}
                    fullWidth
                    multiline
                    rows={2}
                    sx={{
                      "& .MuiOutlinedInput-root": {
                        bgcolor: "rgba(255, 255, 255, 0.05)",
                        color: "#fff",
                        "& fieldset": {
                          borderColor: "rgba(255, 255, 255, 0.1)",
                        },
                        "&:hover fieldset": {
                          borderColor: "rgba(255, 255, 255, 0.2)",
                        },
                        "&.Mui-focused fieldset": {
                          borderColor: "#3B82F6",
                        },
                      },
                      "& .MuiInputLabel-root": {
                        color: "#9ca3af",
                      },
                    }}
                  />
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* Email Settings */}
          <Grid item xs={12} md={6}>
            <Card
              sx={{
                bgcolor: "#1a1a24",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                borderRadius: 2,
                height: "100%",
              }}
            >
              <CardContent>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 3 }}>
                  <EmailIcon sx={{ color: "#10B981", fontSize: 24 }} />
                  <Typography variant="h6" sx={{ color: "#fff", fontWeight: 600 }}>
                    Email Settings
                  </Typography>
                </Box>
                <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
                  <TextField
                    label="From Name"
                    value={settings.emailFromName || ""}
                    onChange={(e) => handleChange("emailFromName", e.target.value)}
                    fullWidth
                    placeholder="LASTTE Digital Agency"
                    sx={{
                      "& .MuiOutlinedInput-root": {
                        bgcolor: "rgba(255, 255, 255, 0.05)",
                        color: "#fff",
                        "& fieldset": {
                          borderColor: "rgba(255, 255, 255, 0.1)",
                        },
                        "&:hover fieldset": {
                          borderColor: "rgba(255, 255, 255, 0.2)",
                        },
                        "&.Mui-focused fieldset": {
                          borderColor: "#10B981",
                        },
                      },
                      "& .MuiInputLabel-root": {
                        color: "#9ca3af",
                      },
                    }}
                  />
                  <TextField
                    label="From Email Address"
                    type="email"
                    value={settings.emailFromAddress || ""}
                    onChange={(e) => handleChange("emailFromAddress", e.target.value)}
                    fullWidth
                    placeholder="noreply@lastte.com"
                    sx={{
                      "& .MuiOutlinedInput-root": {
                        bgcolor: "rgba(255, 255, 255, 0.05)",
                        color: "#fff",
                        "& fieldset": {
                          borderColor: "rgba(255, 255, 255, 0.1)",
                        },
                        "&:hover fieldset": {
                          borderColor: "rgba(255, 255, 255, 0.2)",
                        },
                        "&.Mui-focused fieldset": {
                          borderColor: "#10B981",
                        },
                      },
                      "& .MuiInputLabel-root": {
                        color: "#9ca3af",
                      },
                    }}
                  />
                  <TextField
                    label="Reply-To Email"
                    type="email"
                    value={settings.emailReplyTo || ""}
                    onChange={(e) => handleChange("emailReplyTo", e.target.value)}
                    fullWidth
                    placeholder="support@lastte.com"
                    sx={{
                      "& .MuiOutlinedInput-root": {
                        bgcolor: "rgba(255, 255, 255, 0.05)",
                        color: "#fff",
                        "& fieldset": {
                          borderColor: "rgba(255, 255, 255, 0.1)",
                        },
                        "&:hover fieldset": {
                          borderColor: "rgba(255, 255, 255, 0.2)",
                        },
                        "&.Mui-focused fieldset": {
                          borderColor: "#10B981",
                        },
                      },
                      "& .MuiInputLabel-root": {
                        color: "#9ca3af",
                      },
                    }}
                  />
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* Notification Settings */}
          <Grid item xs={12} md={6}>
            <Card
              sx={{
                bgcolor: "#1a1a24",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                borderRadius: 2,
                height: "100%",
              }}
            >
              <CardContent>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 3 }}>
                  <NotificationsIcon sx={{ color: "#F59E0B", fontSize: 24 }} />
                  <Typography variant="h6" sx={{ color: "#fff", fontWeight: 600 }}>
                    Notification Settings
                  </Typography>
                </Box>
                <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={settings.notifyOnNewLead === "true"}
                        onChange={(e) => handleChange("notifyOnNewLead", e.target.checked)}
                        sx={{
                          "& .MuiSwitch-switchBase.Mui-checked": {
                            color: "#F59E0B",
                          },
                          "& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track": {
                            backgroundColor: "#F59E0B",
                          },
                        }}
                      />
                    }
                    label="Notify on New Lead"
                    sx={{ color: "#fff" }}
                  />
                  <FormControlLabel
                    control={
                      <Switch
                        checked={settings.notifyOnNewMessage === "true"}
                        onChange={(e) => handleChange("notifyOnNewMessage", e.target.checked)}
                        sx={{
                          "& .MuiSwitch-switchBase.Mui-checked": {
                            color: "#F59E0B",
                          },
                          "& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track": {
                            backgroundColor: "#F59E0B",
                          },
                        }}
                      />
                    }
                    label="Notify on New WhatsApp Message"
                    sx={{ color: "#fff" }}
                  />
                  <TextField
                    label="Notification Email"
                    type="email"
                    value={settings.notificationEmail || ""}
                    onChange={(e) => handleChange("notificationEmail", e.target.value)}
                    fullWidth
                    placeholder="admin@lastte.com"
                    sx={{
                      "& .MuiOutlinedInput-root": {
                        bgcolor: "rgba(255, 255, 255, 0.05)",
                        color: "#fff",
                        "& fieldset": {
                          borderColor: "rgba(255, 255, 255, 0.1)",
                        },
                        "&:hover fieldset": {
                          borderColor: "rgba(255, 255, 255, 0.2)",
                        },
                        "&.Mui-focused fieldset": {
                          borderColor: "#F59E0B",
                        },
                      },
                      "& .MuiInputLabel-root": {
                        color: "#9ca3af",
                      },
                    }}
                  />
                  <TextField
                    label="Notification Phone"
                    value={settings.notificationPhone || ""}
                    onChange={(e) => handleChange("notificationPhone", e.target.value)}
                    fullWidth
                    placeholder="+263713147736"
                    sx={{
                      "& .MuiOutlinedInput-root": {
                        bgcolor: "rgba(255, 255, 255, 0.05)",
                        color: "#fff",
                        "& fieldset": {
                          borderColor: "rgba(255, 255, 255, 0.1)",
                        },
                        "&:hover fieldset": {
                          borderColor: "rgba(255, 255, 255, 0.2)",
                        },
                        "&.Mui-focused fieldset": {
                          borderColor: "#F59E0B",
                        },
                      },
                      "& .MuiInputLabel-root": {
                        color: "#9ca3af",
                      },
                    }}
                  />
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* WhatsApp Settings */}
          <Grid item xs={12} md={6}>
            <Card
              sx={{
                bgcolor: "#1a1a24",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                borderRadius: 2,
                height: "100%",
              }}
            >
              <CardContent>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 3 }}>
                  <PhoneIcon sx={{ color: "#25D366", fontSize: 24 }} />
                  <Typography variant="h6" sx={{ color: "#fff", fontWeight: 600 }}>
                    WhatsApp Settings
                  </Typography>
                </Box>
                <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
                  <TextField
                    label="Business Phone Number"
                    value={settings.whatsappBusinessPhone || ""}
                    onChange={(e) => handleChange("whatsappBusinessPhone", e.target.value)}
                    fullWidth
                    placeholder="+263713147736"
                    sx={{
                      "& .MuiOutlinedInput-root": {
                        bgcolor: "rgba(255, 255, 255, 0.05)",
                        color: "#fff",
                        "& fieldset": {
                          borderColor: "rgba(255, 255, 255, 0.1)",
                        },
                        "&:hover fieldset": {
                          borderColor: "rgba(255, 255, 255, 0.2)",
                        },
                        "&.Mui-focused fieldset": {
                          borderColor: "#25D366",
                        },
                      },
                      "& .MuiInputLabel-root": {
                        color: "#9ca3af",
                      },
                    }}
                  />
                  <Divider sx={{ borderColor: "rgba(255, 255, 255, 0.1)", my: 1 }} />
                  
                  {/* Direct WhatsApp Auto-Reply */}
                  <Typography variant="subtitle2" sx={{ color: "#9ca3af", fontWeight: 600, mb: 1 }}>
                    Direct WhatsApp Auto-Reply
                  </Typography>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={settings.whatsappDirectAutoReplyEnabled === "true"}
                        onChange={(e) => handleChange("whatsappDirectAutoReplyEnabled", e.target.checked ? "true" : "false")}
                        sx={{
                          "& .MuiSwitch-switchBase.Mui-checked": {
                            color: "#25D366",
                          },
                          "& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track": {
                            backgroundColor: "#25D366",
                          },
                        }}
                      />
                    }
                    label="Enable for Direct WhatsApp"
                    sx={{ color: "#fff" }}
                  />
                  <TextField
                    label="Direct WhatsApp Auto-Reply Message"
                    value={settings.whatsappDirectAutoReplyMessage || ""}
                    onChange={(e) => handleChange("whatsappDirectAutoReplyMessage", e.target.value)}
                    fullWidth
                    multiline
                    rows={3}
                    placeholder="Thank you for contacting LASTTE! We've received your message and will get back to you shortly. 😊\n\nVisit us at: lastte.com\n^Admin"
                    helperText="Use ^Admin or ^{name} at the end to include admin name. {name} will be replaced with the admin's first name."
                    disabled={settings.whatsappDirectAutoReplyEnabled !== "true"}
                    sx={{
                      "& .MuiOutlinedInput-root": {
                        bgcolor: "rgba(255, 255, 255, 0.05)",
                        color: "#fff",
                        "& fieldset": {
                          borderColor: "rgba(255, 255, 255, 0.1)",
                        },
                        "&:hover fieldset": {
                          borderColor: "rgba(255, 255, 255, 0.2)",
                        },
                        "&.Mui-focused fieldset": {
                          borderColor: "#25D366",
                        },
                        "&.Mui-disabled": {
                          opacity: 0.5,
                        },
                      },
                      "& .MuiInputLabel-root": {
                        color: "#9ca3af",
                      },
                      "& .MuiFormHelperText-root": {
                        color: "#6b7280",
                      },
                    }}
                  />
                  
                  <Divider sx={{ borderColor: "rgba(255, 255, 255, 0.1)", my: 1 }} />
                  
                  {/* Widget Auto-Reply */}
                  <Typography variant="subtitle2" sx={{ color: "#9ca3af", fontWeight: 600, mb: 1 }}>
                    Website Chat (Widget) Auto-Reply
                  </Typography>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={settings.whatsappWidgetAutoReplyEnabled === "true"}
                        onChange={(e) => handleChange("whatsappWidgetAutoReplyEnabled", e.target.checked ? "true" : "false")}
                        sx={{
                          "& .MuiSwitch-switchBase.Mui-checked": {
                            color: "#25D366",
                          },
                          "& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track": {
                            backgroundColor: "#25D366",
                          },
                        }}
                      />
                    }
                    label="Enable for Website Chat"
                    sx={{ color: "#fff" }}
                  />
                  <TextField
                    label="Widget Auto-Reply Message"
                    value={settings.whatsappWidgetAutoReplyMessage || ""}
                    onChange={(e) => handleChange("whatsappWidgetAutoReplyMessage", e.target.value)}
                    fullWidth
                    multiline
                    rows={3}
                    placeholder="Thank you for contacting us! We've received your message and will get back to you shortly. 😊\n^Admin"
                    helperText="Use ^Admin or ^{name} at the end to include admin name. {name} will be replaced with the admin's first name."
                    disabled={settings.whatsappWidgetAutoReplyEnabled !== "true"}
                    sx={{
                      "& .MuiOutlinedInput-root": {
                        bgcolor: "rgba(255, 255, 255, 0.05)",
                        color: "#fff",
                        "& fieldset": {
                          borderColor: "rgba(255, 255, 255, 0.1)",
                        },
                        "&:hover fieldset": {
                          borderColor: "rgba(255, 255, 255, 0.2)",
                        },
                        "&.Mui-focused fieldset": {
                          borderColor: "#25D366",
                        },
                        "&.Mui-disabled": {
                          opacity: 0.5,
                        },
                      },
                      "& .MuiInputLabel-root": {
                        color: "#9ca3af",
                      },
                      "& .MuiFormHelperText-root": {
                        color: "#6b7280",
                      },
                    }}
                  />
                  <TextField
                    label="Admin Assistant Name"
                    value={settings.adminAssistantName || ""}
                    onChange={(e) => handleChange("adminAssistantName", e.target.value)}
                    fullWidth
                    placeholder="Admin"
                    helperText="This name will appear at the bottom of admin messages (^name format)"
                    sx={{
                      "& .MuiOutlinedInput-root": {
                        bgcolor: "rgba(255, 255, 255, 0.05)",
                        color: "#fff",
                        "& fieldset": {
                          borderColor: "rgba(255, 255, 255, 0.1)",
                        },
                        "&:hover fieldset": {
                          borderColor: "rgba(255, 255, 255, 0.2)",
                        },
                        "&.Mui-focused fieldset": {
                          borderColor: "#25D366",
                        },
                      },
                      "& .MuiInputLabel-root": {
                        color: "#9ca3af",
                      },
                      "& .MuiFormHelperText-root": {
                        color: "#6b7280",
                      },
                    }}
                  />
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* System Settings */}
          <Grid item xs={12} md={6}>
            <Card
              sx={{
                bgcolor: "#1a1a24",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                borderRadius: 2,
                height: "100%",
              }}
            >
              <CardContent>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 3 }}>
                  <BusinessIcon sx={{ color: "#8B5CF6", fontSize: 24 }} />
                  <Typography variant="h6" sx={{ color: "#fff", fontWeight: 600 }}>
                    System Settings
                  </Typography>
                </Box>
                <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={settings.maintenanceMode === "true"}
                        onChange={(e) => handleChange("maintenanceMode", e.target.checked)}
                        sx={{
                          "& .MuiSwitch-switchBase.Mui-checked": {
                            color: "#EF4444",
                          },
                          "& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track": {
                            backgroundColor: "#EF4444",
                          },
                        }}
                      />
                    }
                    label="Maintenance Mode"
                    sx={{ color: "#fff" }}
                  />
                  <FormControlLabel
                    control={
                      <Switch
                        checked={settings.allowRegistrations === "true"}
                        onChange={(e) => handleChange("allowRegistrations", e.target.checked)}
                        sx={{
                          "& .MuiSwitch-switchBase.Mui-checked": {
                            color: "#10B981",
                          },
                          "& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track": {
                            backgroundColor: "#10B981",
                          },
                        }}
                      />
                    }
                    label="Allow User Registrations"
                    sx={{ color: "#fff" }}
                  />
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* Home Page Sections */}
          <Grid item xs={12}>
            <Card
              sx={{
                bgcolor: "#1a1a24",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                borderRadius: 2,
              }}
            >
              <CardContent>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 3 }}>
                  <HomeIcon sx={{ color: "#FF9900", fontSize: 24 }} />
                  <Typography variant="h6" sx={{ color: "#fff", fontWeight: 600 }}>
                    Home Page Sections
                  </Typography>
                </Box>
                <Typography
                  variant="body2"
                  sx={{ color: "#9ca3af", mb: 3 }}
                >
                  Control which sections are displayed on the home page
                </Typography>
                <Grid container spacing={3}>
                  <Grid item xs={12} sm={6} md={4}>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={settings.homePageShowPricingTiers !== "false"}
                          onChange={(e) => handleChange("homePageShowPricingTiers", e.target.checked)}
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
                      label="Pricing Tiers"
                      sx={{ color: "#fff" }}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} md={4}>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={settings.homePageShowStats !== "false"}
                          onChange={(e) => handleChange("homePageShowStats", e.target.checked)}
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
                      label="Stats Section"
                      sx={{ color: "#fff" }}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} md={4}>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={settings.homePageShowCaseStudies !== "false"}
                          onChange={(e) => handleChange("homePageShowCaseStudies", e.target.checked)}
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
                      label="Featured Case Studies"
                      sx={{ color: "#fff" }}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} md={4}>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={settings.homePageShowInsights !== "false"}
                          onChange={(e) => handleChange("homePageShowInsights", e.target.checked)}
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
                      label="Featured Insights"
                      sx={{ color: "#fff" }}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} md={4}>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={settings.homePageShowQuoteForm !== "false"}
                          onChange={(e) => handleChange("homePageShowQuoteForm", e.target.checked)}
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
                      label="Quote Form"
                      sx={{ color: "#fff" }}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} md={4}>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={settings.homePageShowWhatsAppWidget !== "false"}
                          onChange={(e) => handleChange("homePageShowWhatsAppWidget", e.target.checked)}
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
                      label="WhatsApp Widget"
                      sx={{ color: "#fff" }}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} md={4}>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={settings.homePageShowAdditionalServices !== "false"}
                          onChange={(e) => handleChange("homePageShowAdditionalServices", e.target.checked)}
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
                      label="Additional Services"
                      sx={{ color: "#fff" }}
                    />
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Snackbar
          open={!!success}
          autoHideDuration={3000}
          onClose={() => setSuccess("")}
          anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        >
          <Alert
            severity="success"
            sx={{
              bgcolor: "#10B981",
              color: "#fff",
            }}
            onClose={() => setSuccess("")}
          >
            {success}
          </Alert>
        </Snackbar>
      </Container>
    </Box>
  );
}

