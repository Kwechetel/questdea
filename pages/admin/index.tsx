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
  useTheme,
  Chip,
  Stack,
} from "@mui/material";
import {
  People as PeopleIcon,
  Folder as FolderIcon,
  Dashboard as DashboardIcon,
  Article as ArticleIcon,
  Chat as ChatIcon,
  Backup as BackupIcon,
  AdminPanelSettings as AdminPanelSettingsIcon,
  BarChart as BarChartIcon,
  Storage as DatabaseIcon,
  Settings as SettingsIcon,
  History as HistoryIcon,
  AccountCircle as AccountCircleIcon,
  Assessment as AssessmentIcon,
  AttachMoney as AttachMoneyIcon,
  Extension as ExtensionIcon,
} from "@mui/icons-material";
import { getPermissions, rolePermissions, Permission } from "@/lib/permissions";
import { Role } from "@prisma/client";

export default function AdminDashboard() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const theme = useTheme();
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    if (status === "loading") {
      setCheckingSession(true);
      return;
    }

    if (status === "unauthenticated") {
      window.location.href = "/admin-access";
      return;
    }

    // Check if user has any admin access (not CLIENT)
    const userRole = session?.user?.role as any;
    const hasAdminAccess = userRole && userRole !== "CLIENT";
    
    if (status === "authenticated" && !hasAdminAccess) {
      window.location.href = "/admin-access";
      return;
    }

    setCheckingSession(false);
  }, [status, session]);

  if (checkingSession || status === "loading") {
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

  const userRole = session?.user?.role as any;
  const permissions = userRole ? getPermissions(userRole) : null;
  
  // Helper function to get roles that can access a permission
  const getAccessRoles = (permissionKey: keyof Permission): Role[] => {
    const roles: Role[] = [];
    Object.values(Role).forEach((role) => {
      if (rolePermissions[role] && rolePermissions[role][permissionKey]) {
        roles.push(role);
      }
    });
    return roles;
  };

  // Helper function to format role name for display
  const formatRoleName = (role: Role): string => {
    return role.charAt(0) + role.slice(1).toLowerCase();
  };
  
  // Check if user has any admin access (not CLIENT)
  if (!permissions || userRole === "CLIENT") {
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
            Access denied. Admin access required.
          </Alert>
        </Container>
      </Box>
    );
  }

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "#0a0a0f", pt: "80px", pb: 10 }}>
      <Container maxWidth="lg" sx={{ py: 6 }}>
        <Box sx={{ mb: 6, textAlign: "center" }}>
          <Box
            sx={{
              width: 80,
              height: 80,
              borderRadius: "50%",
              background: "linear-gradient(135deg, #FF9900 0%, #FFD580 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              mx: "auto",
              mb: 3,
              boxShadow: "0 8px 32px rgba(255, 153, 0, 0.3)",
            }}
          >
            <DashboardIcon
              sx={{
                fontSize: 48,
                color: "#1A1A2E",
              }}
            />
          </Box>
          <Typography
            variant="h3"
            sx={{
              fontWeight: 700,
              color: "#ffffff",
              mb: 2,
              fontSize: { xs: "2rem", md: "3rem" },
            }}
          >
            Admin Dashboard
          </Typography>
          <Typography
            variant="h6"
            sx={{ color: "#9ca3af", maxWidth: "600px", mx: "auto" }}
          >
            Manage leads and case studies
          </Typography>
        </Box>

        <Grid container spacing={3}>
          {/* Analytics Dashboard Card */}
          {permissions.canViewAnalytics && (
            <Grid item xs={12} sm={6} md={4}>
              <Card
                sx={{
                  height: "100%",
                  borderRadius: 3,
                  bgcolor: "#1a1a24",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
                  transition:
                    "transform 0.2s, box-shadow 0.2s, border-color 0.2s",
                  "&:hover": {
                    transform: "translateY(-4px)",
                    boxShadow: "0 12px 48px rgba(139, 92, 246, 0.2)",
                    borderColor: "rgba(139, 92, 246, 0.3)",
                  },
                }}
              >
                <CardContent sx={{ p: 2.5 }}>
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      mb: 2,
                    }}
                  >
                    <Box
                      sx={{
                        width: 48,
                        height: 48,
                        borderRadius: 1.5,
                        background:
                          "linear-gradient(135deg, #8B5CF6 0%, #A78BFA 100%)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        mr: 1.5,
                        boxShadow: "0 4px 16px rgba(139, 92, 246, 0.4)",
                      }}
                    >
                      <BarChartIcon sx={{ fontSize: 24, color: "#fff" }} />
                    </Box>
                    <Box>
                      <Typography
                        variant="h6"
                        sx={{
                          fontWeight: 700,
                          color: "#ffffff",
                          mb: 0.25,
                          fontSize: "1rem",
                        }}
                      >
                        Analytics Dashboard
                      </Typography>
                      <Typography
                        variant="body2"
                        sx={{ color: "#9ca3af", fontSize: "0.75rem" }}
                      >
                        View platform statistics and metrics
                      </Typography>
                    </Box>
                  </Box>
                  <Stack direction="row" spacing={0.5} sx={{ mb: 1.5, flexWrap: "wrap", gap: 0.5 }}>
                    {getAccessRoles("canViewAnalytics").map((role) => (
                      <Chip
                        key={role}
                        label={formatRoleName(role)}
                        size="small"
                        sx={{
                          height: 20,
                          fontSize: "0.65rem",
                          bgcolor: role === Role.ADMIN ? "rgba(139, 92, 246, 0.2)" : "rgba(255, 255, 255, 0.1)",
                          color: role === Role.ADMIN ? "#A78BFA" : "#9ca3af",
                          border: "1px solid",
                          borderColor: role === Role.ADMIN ? "rgba(139, 92, 246, 0.3)" : "rgba(255, 255, 255, 0.1)",
                        }}
                      />
                    ))}
                  </Stack>
                  <Typography
                    variant="body2"
                    sx={{ color: "#9ca3af", fontSize: "0.8rem", mb: 1.5 }}
                  >
                    Comprehensive overview of leads, content, WhatsApp activity, and platform metrics with visual charts and trends.
                  </Typography>
                </CardContent>
                <CardActions sx={{ p: 2, pt: 0 }}>
                  <Button
                    component={Link}
                    href="/admin/analytics"
                    variant="contained"
                    fullWidth
                    sx={{
                      background:
                        "linear-gradient(135deg, #8B5CF6 0%, #A78BFA 100%)",
                      color: "#fff",
                      fontWeight: 700,
                      py: 1,
                      fontSize: "0.875rem",
                      "&:hover": {
                        background:
                          "linear-gradient(135deg, #A78BFA 0%, #8B5CF6 100%)",
                        boxShadow: "0 4px 16px rgba(139, 92, 246, 0.4)",
                      },
                    }}
                  >
                    View Analytics
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          )}

          {/* Leads Management Card */}
          {permissions.canViewLeads && (
            <Grid item xs={12} sm={6} md={4}>
            <Card
              sx={{
                height: "100%",
                borderRadius: 3,
                bgcolor: "#1a1a24",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
                transition:
                  "transform 0.2s, box-shadow 0.2s, border-color 0.2s",
                "&:hover": {
                  transform: "translateY(-4px)",
                  boxShadow: "0 12px 48px rgba(255, 153, 0, 0.2)",
                  borderColor: "rgba(255, 153, 0, 0.3)",
                },
              }}
            >
              <CardContent sx={{ p: 2.5 }}>
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    mb: 2,
                  }}
                >
                  <Box
                    sx={{
                      width: 48,
                      height: 48,
                      borderRadius: 1.5,
                      background:
                        "linear-gradient(135deg, #FF9900 0%, #FFD580 100%)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      mr: 1.5,
                      boxShadow: "0 4px 16px rgba(255, 153, 0, 0.4)",
                    }}
                  >
                    <PeopleIcon sx={{ fontSize: 24, color: "#1A1A2E" }} />
                  </Box>
                  <Box>
                    <Typography
                      variant="h6"
                      sx={{
                        fontWeight: 700,
                        color: "#ffffff",
                        mb: 0.25,
                        fontSize: "1rem",
                      }}
                    >
                      Leads Management
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{ color: "#9ca3af", fontSize: "0.75rem" }}
                    >
                      View and manage all incoming leads
                    </Typography>
                  </Box>
                </Box>
                <Stack direction="row" spacing={0.5} sx={{ mb: 1.5, flexWrap: "wrap", gap: 0.5 }}>
                  {getAccessRoles("canViewLeads").map((role) => (
                    <Chip
                      key={role}
                      label={formatRoleName(role)}
                      size="small"
                      sx={{
                        height: 20,
                        fontSize: "0.65rem",
                        bgcolor: role === Role.ADMIN ? "rgba(255, 153, 0, 0.2)" : "rgba(255, 255, 255, 0.1)",
                        color: role === Role.ADMIN ? "#FF9900" : "#9ca3af",
                        border: "1px solid",
                        borderColor: role === Role.ADMIN ? "rgba(255, 153, 0, 0.3)" : "rgba(255, 255, 255, 0.1)",
                      }}
                    />
                  ))}
                </Stack>
                <Typography
                  variant="body2"
                  sx={{ color: "#9ca3af", fontSize: "0.8rem", mb: 1.5 }}
                >
                  Manage quote requests, update lead status, and track
                  conversions.
                </Typography>
              </CardContent>
              <CardActions sx={{ p: 2, pt: 0 }}>
                <Button
                  component={Link}
                  href="/admin/leads"
                  variant="contained"
                  fullWidth
                  sx={{
                    background:
                      "linear-gradient(135deg, #FF9900 0%, #FFD580 100%)",
                    color: "#1A1A2E",
                    fontWeight: 700,
                    py: 1,
                    fontSize: "0.875rem",
                    "&:hover": {
                      background:
                        "linear-gradient(135deg, #FFD580 0%, #FF9900 100%)",
                      boxShadow: "0 4px 16px rgba(255, 153, 0, 0.4)",
                    },
                  }}
                >
                  Manage Leads
                </Button>
              </CardActions>
            </Card>
          </Grid>
          )}

          {/* Case Studies Management Card */}
          {permissions.canViewCaseStudies && (
            <Grid item xs={12} sm={6} md={4}>
            <Card
              sx={{
                height: "100%",
                borderRadius: 3,
                bgcolor: "#1a1a24",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
                transition:
                  "transform 0.2s, box-shadow 0.2s, border-color 0.2s",
                "&:hover": {
                  transform: "translateY(-4px)",
                  boxShadow: "0 12px 48px rgba(255, 153, 0, 0.2)",
                  borderColor: "rgba(255, 153, 0, 0.3)",
                },
              }}
            >
              <CardContent sx={{ p: 2.5 }}>
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    mb: 2,
                  }}
                >
                  <Box
                    sx={{
                      width: 48,
                      height: 48,
                      borderRadius: 1.5,
                      background:
                        "linear-gradient(135deg, #1A1A2E 0%, #2a2a3e 100%)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      mr: 1.5,
                      boxShadow: "0 4px 16px rgba(26, 26, 46, 0.4)",
                    }}
                  >
                    <FolderIcon sx={{ fontSize: 24, color: "#FF9900" }} />
                  </Box>
                  <Box>
                    <Typography
                      variant="h6"
                      sx={{
                        fontWeight: 700,
                        color: "#ffffff",
                        mb: 0.25,
                        fontSize: "1rem",
                      }}
                    >
                      Case Studies
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{ color: "#9ca3af", fontSize: "0.75rem" }}
                    >
                      Manage portfolio case studies
                    </Typography>
                  </Box>
                </Box>
                <Stack direction="row" spacing={0.5} sx={{ mb: 1.5, flexWrap: "wrap", gap: 0.5 }}>
                  {getAccessRoles("canViewCaseStudies").map((role) => (
                    <Chip
                      key={role}
                      label={formatRoleName(role)}
                      size="small"
                      sx={{
                        height: 20,
                        fontSize: "0.65rem",
                        bgcolor: role === Role.ADMIN ? "rgba(255, 153, 0, 0.2)" : "rgba(255, 255, 255, 0.1)",
                        color: role === Role.ADMIN ? "#FF9900" : "#9ca3af",
                        border: "1px solid",
                        borderColor: role === Role.ADMIN ? "rgba(255, 153, 0, 0.3)" : "rgba(255, 255, 255, 0.1)",
                      }}
                    />
                  ))}
                </Stack>
                <Typography
                  variant="body2"
                  sx={{ color: "#9ca3af", fontSize: "0.8rem", mb: 1.5 }}
                >
                  Create, edit, and publish case studies for your portfolio.
                </Typography>
              </CardContent>
              <CardActions sx={{ p: 2, pt: 0 }}>
                <Button
                  component={Link}
                  href="/admin/case-studies"
                  variant="contained"
                  fullWidth
                  sx={{
                    background:
                      "linear-gradient(135deg, #1A1A2E 0%, #2a2a3e 100%)",
                    color: "#FF9900",
                    fontWeight: 700,
                    py: 1.5,
                    "&:hover": {
                      background:
                        "linear-gradient(135deg, #2a2a3e 0%, #1A1A2E 100%)",
                      boxShadow: "0 4px 16px rgba(26, 26, 46, 0.4)",
                    },
                  }}
                >
                  Manage Case Studies
                </Button>
              </CardActions>
            </Card>
          </Grid>
          )}

          {/* Insights Management Card */}
          {permissions.canViewInsights && (
            <Grid item xs={12} sm={6} md={4}>
            <Card
              sx={{
                height: "100%",
                borderRadius: 3,
                bgcolor: "#1a1a24",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
                transition:
                  "transform 0.2s, box-shadow 0.2s, border-color 0.2s",
                "&:hover": {
                  transform: "translateY(-4px)",
                  boxShadow: "0 12px 48px rgba(212, 175, 55, 0.2)",
                  borderColor: "rgba(212, 175, 55, 0.3)",
                },
              }}
            >
              <CardContent sx={{ p: 2.5 }}>
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    mb: 2,
                  }}
                >
                  <Box
                    sx={{
                      width: 48,
                      height: 48,
                      borderRadius: 1.5,
                      background:
                        "linear-gradient(135deg, #D4AF37 0%, #FFD700 100%)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      mr: 1.5,
                      boxShadow: "0 4px 16px rgba(212, 175, 55, 0.4)",
                    }}
                  >
                    <ArticleIcon sx={{ fontSize: 24, color: "#1A1A2E" }} />
                  </Box>
                  <Box>
                    <Typography
                      variant="h6"
                      sx={{
                        fontWeight: 700,
                        color: "#ffffff",
                        mb: 0.25,
                        fontSize: "1rem",
                      }}
                    >
                      Insights
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{ color: "#9ca3af", fontSize: "0.75rem" }}
                    >
                      Manage blog articles and insights
                    </Typography>
                  </Box>
                </Box>
                <Stack direction="row" spacing={0.5} sx={{ mb: 1.5, flexWrap: "wrap", gap: 0.5 }}>
                  {getAccessRoles("canViewInsights").map((role) => (
                    <Chip
                      key={role}
                      label={formatRoleName(role)}
                      size="small"
                      sx={{
                        height: 20,
                        fontSize: "0.65rem",
                        bgcolor: role === Role.ADMIN ? "rgba(255, 153, 0, 0.2)" : "rgba(255, 255, 255, 0.1)",
                        color: role === Role.ADMIN ? "#FF9900" : "#9ca3af",
                        border: "1px solid",
                        borderColor: role === Role.ADMIN ? "rgba(255, 153, 0, 0.3)" : "rgba(255, 255, 255, 0.1)",
                      }}
                    />
                  ))}
                </Stack>
                <Typography
                  variant="body2"
                  sx={{ color: "#9ca3af", fontSize: "0.8rem", mb: 1.5 }}
                >
                  Create, edit, and publish insights articles. Share technical
                  knowledge and thought leadership content.
                </Typography>
              </CardContent>
              <CardActions sx={{ p: 2, pt: 0 }}>
                <Button
                  component={Link}
                  href="/admin/insights"
                  variant="contained"
                  fullWidth
                  sx={{
                    background:
                      "linear-gradient(135deg, #D4AF37 0%, #FFD700 100%)",
                    color: "#1A1A2E",
                    fontWeight: 700,
                    py: 1.5,
                    "&:hover": {
                      background:
                        "linear-gradient(135deg, #FFD700 0%, #D4AF37 100%)",
                      boxShadow: "0 4px 16px rgba(212, 175, 55, 0.4)",
                    },
                  }}
                >
                  Manage Insights
                </Button>
              </CardActions>
            </Card>
          </Grid>
          )}

          {/* Team Members Management Card */}
          {permissions.canViewTeamMembers && (
            <Grid item xs={12} sm={6} md={4}>
            <Card
              sx={{
                height: "100%",
                borderRadius: 3,
                bgcolor: "#1a1a24",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
                transition:
                  "transform 0.2s, box-shadow 0.2s, border-color 0.2s",
                "&:hover": {
                  transform: "translateY(-4px)",
                  boxShadow: "0 12px 48px rgba(255, 153, 0, 0.2)",
                  borderColor: "rgba(255, 153, 0, 0.3)",
                },
              }}
            >
              <CardContent sx={{ p: 2.5 }}>
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    mb: 2,
                  }}
                >
                  <Box
                    sx={{
                      width: 48,
                      height: 48,
                      borderRadius: 1.5,
                      background:
                        "linear-gradient(135deg, #FF9900 0%, #FFD580 100%)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      mr: 1.5,
                      boxShadow: "0 4px 16px rgba(255, 153, 0, 0.4)",
                    }}
                  >
                    <PeopleIcon sx={{ fontSize: 24, color: "#1A1A2E" }} />
                  </Box>
                  <Box>
                    <Typography
                      variant="h6"
                      sx={{
                        fontWeight: 700,
                        color: "#ffffff",
                        mb: 0.25,
                        fontSize: "1rem",
                      }}
                    >
                      Team Members
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{ color: "#9ca3af", fontSize: "0.75rem" }}
                    >
                      Manage team members
                    </Typography>
                  </Box>
                </Box>
                <Stack direction="row" spacing={0.5} sx={{ mb: 1.5, flexWrap: "wrap", gap: 0.5 }}>
                  {getAccessRoles("canViewTeamMembers").map((role) => (
                    <Chip
                      key={role}
                      label={formatRoleName(role)}
                      size="small"
                      sx={{
                        height: 20,
                        fontSize: "0.65rem",
                        bgcolor: role === Role.ADMIN ? "rgba(255, 153, 0, 0.2)" : "rgba(255, 255, 255, 0.1)",
                        color: role === Role.ADMIN ? "#FF9900" : "#9ca3af",
                        border: "1px solid",
                        borderColor: role === Role.ADMIN ? "rgba(255, 153, 0, 0.3)" : "rgba(255, 255, 255, 0.1)",
                      }}
                    />
                  ))}
                </Stack>
                <Typography
                  variant="body2"
                  sx={{ color: "#9ca3af", fontSize: "0.8rem", mb: 1.5 }}
                >
                  Add, edit, and manage team members displayed on the about
                  page.
                </Typography>
              </CardContent>
              <CardActions sx={{ p: 2, pt: 0 }}>
                <Button
                  component={Link}
                  href="/admin/team-members"
                  variant="contained"
                  fullWidth
                  sx={{
                    background:
                      "linear-gradient(135deg, #FF9900 0%, #FFD580 100%)",
                    color: "#1A1A2E",
                    fontWeight: 700,
                    py: 1.5,
                    "&:hover": {
                      background:
                        "linear-gradient(135deg, #FFD580 0%, #FF9900 100%)",
                      boxShadow: "0 4px 16px rgba(255, 153, 0, 0.4)",
                    },
                  }}
                >
                  Manage Team
                </Button>
              </CardActions>
            </Card>
          </Grid>
          )}

          {/* WhatsApp Chat Card */}
          {permissions.canViewWhatsApp && (
            <Grid item xs={12} sm={6} md={4}>
            <Card
              sx={{
                height: "100%",
                borderRadius: 3,
                bgcolor: "#1a1a24",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
                transition:
                  "transform 0.2s, box-shadow 0.2s, border-color 0.2s",
                "&:hover": {
                  transform: "translateY(-4px)",
                  boxShadow: "0 12px 48px rgba(37, 211, 102, 0.2)",
                  borderColor: "rgba(37, 211, 102, 0.3)",
                },
              }}
            >
              <CardContent sx={{ p: 2.5 }}>
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    mb: 2,
                  }}
                >
                  <Box
                    sx={{
                      width: 48,
                      height: 48,
                      borderRadius: 1.5,
                      background:
                        "linear-gradient(135deg, #25D366 0%, #128C7E 100%)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      mr: 1.5,
                      boxShadow: "0 4px 16px rgba(37, 211, 102, 0.4)",
                    }}
                  >
                    <ChatIcon sx={{ fontSize: 24, color: "#fff" }} />
                  </Box>
                  <Box>
                    <Typography
                      variant="h6"
                      sx={{
                        fontWeight: 700,
                        color: "#ffffff",
                        mb: 0.25,
                        fontSize: "1rem",
                      }}
                    >
                      WhatsApp Chat
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{ color: "#9ca3af", fontSize: "0.75rem" }}
                    >
                      Chat with your clients
                    </Typography>
                  </Box>
                </Box>
                <Stack direction="row" spacing={0.5} sx={{ mb: 1.5, flexWrap: "wrap", gap: 0.5 }}>
                  {getAccessRoles("canViewWhatsApp").map((role) => (
                    <Chip
                      key={role}
                      label={formatRoleName(role)}
                      size="small"
                      sx={{
                        height: 20,
                        fontSize: "0.65rem",
                        bgcolor: role === Role.ADMIN ? "rgba(255, 153, 0, 0.2)" : "rgba(255, 255, 255, 0.1)",
                        color: role === Role.ADMIN ? "#FF9900" : "#9ca3af",
                        border: "1px solid",
                        borderColor: role === Role.ADMIN ? "rgba(255, 153, 0, 0.3)" : "rgba(255, 255, 255, 0.1)",
                      }}
                    />
                  ))}
                </Stack>
                <Typography
                  variant="body2"
                  sx={{ color: "#9ca3af", fontSize: "0.8rem", mb: 1.5 }}
                >
                  Receive and respond to client messages via WhatsApp. View
                  conversation history and manage chats.
                </Typography>
              </CardContent>
              <CardActions sx={{ p: 2, pt: 0 }}>
                <Button
                  component={Link}
                  href="/admin/whatsapp-chat"
                  variant="contained"
                  fullWidth
                  sx={{
                    background:
                      "linear-gradient(135deg, #25D366 0%, #128C7E 100%)",
                    color: "#fff",
                    fontWeight: 700,
                    py: 1.5,
                    "&:hover": {
                      background:
                        "linear-gradient(135deg, #128C7E 0%, #25D366 100%)",
                      boxShadow: "0 4px 16px rgba(37, 211, 102, 0.4)",
                    },
                  }}
                >
                  Open Chat
                </Button>
              </CardActions>
            </Card>
          </Grid>
          )}

          {/* WhatsApp Contacts Card */}
          {permissions.canViewWhatsApp && (
            <Grid item xs={12} sm={6} md={4}>
            <Card
              sx={{
                height: "100%",
                borderRadius: 3,
                bgcolor: "#1a1a24",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
                transition:
                  "transform 0.2s, box-shadow 0.2s, border-color 0.2s",
                "&:hover": {
                  transform: "translateY(-4px)",
                  boxShadow: "0 12px 48px rgba(255, 153, 0, 0.2)",
                  borderColor: "rgba(255, 153, 0, 0.3)",
                },
              }}
            >
              <CardContent sx={{ p: 2.5 }}>
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    mb: 2,
                  }}
                >
                  <Box
                    sx={{
                      width: 48,
                      height: 48,
                      borderRadius: 1.5,
                      background:
                        "linear-gradient(135deg, #FF9900 0%, #FFD580 100%)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      mr: 1.5,
                      boxShadow: "0 4px 16px rgba(255, 153, 0, 0.4)",
                    }}
                  >
                    <PeopleIcon sx={{ fontSize: 24, color: "#1A1A2E" }} />
                  </Box>
                  <Box>
                    <Typography
                      variant="h6"
                      sx={{
                        fontWeight: 700,
                        color: "#ffffff",
                        mb: 0.25,
                        fontSize: "1rem",
                      }}
                    >
                      WhatsApp Contacts
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{ color: "#9ca3af", fontSize: "0.75rem" }}
                    >
                      Manage contacts
                    </Typography>
                  </Box>
                </Box>
                <Stack direction="row" spacing={0.5} sx={{ mb: 1.5, flexWrap: "wrap", gap: 0.5 }}>
                  {getAccessRoles("canViewWhatsApp").map((role) => (
                    <Chip
                      key={role}
                      label={formatRoleName(role)}
                      size="small"
                      sx={{
                        height: 20,
                        fontSize: "0.65rem",
                        bgcolor: role === Role.ADMIN ? "rgba(255, 153, 0, 0.2)" : "rgba(255, 255, 255, 0.1)",
                        color: role === Role.ADMIN ? "#FF9900" : "#9ca3af",
                        border: "1px solid",
                        borderColor: role === Role.ADMIN ? "rgba(255, 153, 0, 0.3)" : "rgba(255, 255, 255, 0.1)",
                      }}
                    />
                  ))}
                </Stack>
                <Typography
                  variant="body2"
                  sx={{ color: "#9ca3af", fontSize: "0.8rem", mb: 1.5 }}
                >
                  View, edit, and manage all your WhatsApp contacts. Add new
                  contacts and organize your contact list.
                </Typography>
              </CardContent>
              <CardActions sx={{ p: 2, pt: 0 }}>
                <Button
                  component={Link}
                  href="/admin/whatsapp-contacts"
                  variant="contained"
                  fullWidth
                  sx={{
                    background:
                      "linear-gradient(135deg, #FF9900 0%, #FFD580 100%)",
                    color: "#1A1A2E",
                    fontWeight: 700,
                    py: 1.5,
                    "&:hover": {
                      background:
                        "linear-gradient(135deg, #FFD580 0%, #FF9900 100%)",
                      boxShadow: "0 4px 16px rgba(255, 153, 0, 0.4)",
                    },
                  }}
                >
                  Manage Contacts
                </Button>
              </CardActions>
            </Card>
          </Grid>
          )}

          {/* Users Management Card - Only for ADMIN */}
          {permissions.canManageUsers && (
            <Grid item xs={12} sm={6} md={4}>
              <Card
                sx={{
                  height: "100%",
                  borderRadius: 3,
                  bgcolor: "#1a1a24",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
                  transition:
                    "transform 0.2s, box-shadow 0.2s, border-color 0.2s",
                  "&:hover": {
                    transform: "translateY(-4px)",
                    boxShadow: "0 12px 48px rgba(139, 92, 246, 0.2)",
                    borderColor: "rgba(139, 92, 246, 0.3)",
                  },
                }}
              >
                <CardContent sx={{ p: 2.5 }}>
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      mb: 2,
                    }}
                  >
                    <Box
                      sx={{
                        width: 48,
                        height: 48,
                        borderRadius: 1.5,
                        background:
                          "linear-gradient(135deg, #8B5CF6 0%, #A78BFA 100%)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        mr: 1.5,
                        boxShadow: "0 4px 16px rgba(139, 92, 246, 0.4)",
                      }}
                    >
                      <AdminPanelSettingsIcon sx={{ fontSize: 24, color: "#fff" }} />
                    </Box>
                    <Box>
                      <Typography
                        variant="h6"
                        sx={{
                          fontWeight: 700,
                          color: "#ffffff",
                          mb: 0.25,
                          fontSize: "1rem",
                        }}
                      >
                        User Management
                      </Typography>
                      <Typography
                        variant="body2"
                        sx={{ color: "#9ca3af", fontSize: "0.75rem" }}
                      >
                        Manage admin accounts
                      </Typography>
                    </Box>
                  </Box>
                  <Stack direction="row" spacing={0.5} sx={{ mb: 1.5, flexWrap: "wrap", gap: 0.5 }}>
                    {getAccessRoles("canManageUsers").map((role) => (
                      <Chip
                        key={role}
                        label={formatRoleName(role)}
                        size="small"
                        sx={{
                          height: 20,
                          fontSize: "0.65rem",
                          bgcolor: role === Role.ADMIN ? "rgba(255, 153, 0, 0.2)" : "rgba(255, 255, 255, 0.1)",
                          color: role === Role.ADMIN ? "#FF9900" : "#9ca3af",
                          border: "1px solid",
                          borderColor: role === Role.ADMIN ? "rgba(255, 153, 0, 0.3)" : "rgba(255, 255, 255, 0.1)",
                        }}
                      />
                    ))}
                  </Stack>
                  <Typography
                    variant="body2"
                    sx={{ color: "#9ca3af", fontSize: "0.8rem", mb: 1.5 }}
                  >
                    Create, edit, and manage admin accounts. Assign roles and
                    control access permissions.
                  </Typography>
                </CardContent>
                <CardActions sx={{ p: 2, pt: 0 }}>
                  <Button
                    component={Link}
                    href="/admin/users"
                    variant="contained"
                    fullWidth
                    sx={{
                      background:
                        "linear-gradient(135deg, #8B5CF6 0%, #A78BFA 100%)",
                      color: "#fff",
                      fontWeight: 700,
                      py: 1.5,
                      "&:hover": {
                        background:
                          "linear-gradient(135deg, #A78BFA 0%, #8B5CF6 100%)",
                        boxShadow: "0 4px 16px rgba(139, 92, 246, 0.4)",
                      },
                    }}
                  >
                    Manage Users
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          )}

          {/* Database Management Card */}
          {permissions.canViewDatabase && (
            <Grid item xs={12} sm={6} md={4}>
              <Card
                sx={{
                  height: "100%",
                  borderRadius: 3,
                  bgcolor: "#1a1a24",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
                  transition:
                    "transform 0.2s, box-shadow 0.2s, border-color 0.2s",
                  "&:hover": {
                    transform: "translateY(-4px)",
                    boxShadow: "0 12px 48px rgba(16, 185, 129, 0.2)",
                    borderColor: "rgba(16, 185, 129, 0.3)",
                  },
                }}
              >
                <CardContent sx={{ p: 2.5 }}>
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      mb: 2,
                    }}
                  >
                    <Box
                      sx={{
                        width: 48,
                        height: 48,
                        borderRadius: 1.5,
                        background:
                          "linear-gradient(135deg, #10B981 0%, #34D399 100%)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        mr: 1.5,
                        boxShadow: "0 4px 16px rgba(16, 185, 129, 0.4)",
                      }}
                    >
                      <DatabaseIcon sx={{ fontSize: 24, color: "#fff" }} />
                    </Box>
                    <Box>
                      <Typography
                        variant="h6"
                        sx={{
                          fontWeight: 700,
                          color: "#ffffff",
                          mb: 0.25,
                          fontSize: "1rem",
                        }}
                      >
                        Database Management
                      </Typography>
                      <Typography
                        variant="body2"
                        sx={{ color: "#9ca3af", fontSize: "0.75rem" }}
                      >
                        Monitor database health and statistics
                      </Typography>
                    </Box>
                  </Box>
                  <Stack direction="row" spacing={0.5} sx={{ mb: 1.5, flexWrap: "wrap", gap: 0.5 }}>
                    {getAccessRoles("canViewDatabase").map((role) => (
                      <Chip
                        key={role}
                        label={formatRoleName(role)}
                        size="small"
                        sx={{
                          height: 20,
                          fontSize: "0.65rem",
                          bgcolor: role === Role.ADMIN ? "rgba(16, 185, 129, 0.2)" : "rgba(255, 255, 255, 0.1)",
                          color: role === Role.ADMIN ? "#34D399" : "#9ca3af",
                          border: "1px solid",
                          borderColor: role === Role.ADMIN ? "rgba(16, 185, 129, 0.3)" : "rgba(255, 255, 255, 0.1)",
                        }}
                      />
                    ))}
                  </Stack>
                  <Typography
                    variant="body2"
                    sx={{ color: "#9ca3af", fontSize: "0.8rem", mb: 1.5 }}
                  >
                    View connection status, table statistics, database size, and recent activity metrics.
                  </Typography>
                </CardContent>
                <CardActions sx={{ p: 2, pt: 0 }}>
                  <Button
                    component={Link}
                    href="/admin/database"
                    variant="contained"
                    fullWidth
                    sx={{
                      background:
                        "linear-gradient(135deg, #10B981 0%, #34D399 100%)",
                      color: "#fff",
                      fontWeight: 700,
                      py: 1,
                      fontSize: "0.875rem",
                      "&:hover": {
                        background:
                          "linear-gradient(135deg, #34D399 0%, #10B981 100%)",
                        boxShadow: "0 4px 16px rgba(16, 185, 129, 0.4)",
                      },
                    }}
                  >
                    View Database
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          )}

          {/* Activity Log Card */}
          {permissions.canViewActivityLogs && (
            <Grid item xs={12} sm={6} md={4}>
              <Card
                sx={{
                  height: "100%",
                  borderRadius: 3,
                  bgcolor: "#1a1a24",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
                  transition:
                    "transform 0.2s, box-shadow 0.2s, border-color 0.2s",
                  "&:hover": {
                    transform: "translateY(-4px)",
                    boxShadow: "0 12px 48px rgba(245, 158, 11, 0.2)",
                    borderColor: "rgba(245, 158, 11, 0.3)",
                  },
                }}
              >
                <CardContent sx={{ p: 2.5 }}>
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      mb: 2,
                    }}
                  >
                    <Box
                      sx={{
                        width: 48,
                        height: 48,
                        borderRadius: 1.5,
                        background:
                          "linear-gradient(135deg, #F59E0B 0%, #FBBF24 100%)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        mr: 1.5,
                        boxShadow: "0 4px 16px rgba(245, 158, 11, 0.4)",
                      }}
                    >
                      <HistoryIcon sx={{ fontSize: 24, color: "#fff" }} />
                    </Box>
                    <Box>
                      <Typography
                        variant="h6"
                        sx={{
                          fontWeight: 700,
                          color: "#ffffff",
                          mb: 0.25,
                          fontSize: "1rem",
                        }}
                      >
                        Activity Log
                      </Typography>
                      <Typography
                        variant="body2"
                        sx={{ color: "#9ca3af", fontSize: "0.75rem" }}
                      >
                        Track admin actions and events
                      </Typography>
                    </Box>
                  </Box>
                  <Stack direction="row" spacing={0.5} sx={{ mb: 1.5, flexWrap: "wrap", gap: 0.5 }}>
                    {getAccessRoles("canViewActivityLogs").map((role) => (
                      <Chip
                        key={role}
                        label={formatRoleName(role)}
                        size="small"
                        sx={{
                          height: 20,
                          fontSize: "0.65rem",
                          bgcolor: role === Role.ADMIN ? "rgba(245, 158, 11, 0.2)" : "rgba(255, 255, 255, 0.1)",
                          color: role === Role.ADMIN ? "#FBBF24" : "#9ca3af",
                          border: "1px solid",
                          borderColor: role === Role.ADMIN ? "rgba(245, 158, 11, 0.3)" : "rgba(255, 255, 255, 0.1)",
                        }}
                      />
                    ))}
                  </Stack>
                  <Typography
                    variant="body2"
                    sx={{ color: "#9ca3af", fontSize: "0.8rem", mb: 1.5 }}
                  >
                    View comprehensive audit trail of all admin actions, user activities, and system events for security and accountability.
                  </Typography>
                </CardContent>
                <CardActions sx={{ p: 2, pt: 0 }}>
                  <Button
                    component={Link}
                    href="/admin/activity-logs"
                    variant="contained"
                    fullWidth
                    sx={{
                      background:
                        "linear-gradient(135deg, #F59E0B 0%, #FBBF24 100%)",
                      color: "#fff",
                      fontWeight: 700,
                      py: 1,
                      fontSize: "0.875rem",
                      "&:hover": {
                        background:
                          "linear-gradient(135deg, #FBBF24 0%, #F59E0B 100%)",
                        boxShadow: "0 4px 16px rgba(245, 158, 11, 0.4)",
                      },
                    }}
                  >
                    View Activity Log
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          )}

          {/* Reports & Export Card */}
          {permissions.canViewAnalytics && (
            <Grid item xs={12} sm={6} md={4}>
              <Card
                sx={{
                  height: "100%",
                  borderRadius: 3,
                  bgcolor: "#1a1a24",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
                  transition:
                    "transform 0.2s, box-shadow 0.2s, border-color 0.2s",
                  "&:hover": {
                    transform: "translateY(-4px)",
                    boxShadow: "0 12px 48px rgba(139, 92, 246, 0.2)",
                    borderColor: "rgba(139, 92, 246, 0.3)",
                  },
                }}
              >
                <CardContent sx={{ p: 2.5 }}>
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      mb: 2,
                    }}
                  >
                    <Box
                      sx={{
                        width: 48,
                        height: 48,
                        borderRadius: 1.5,
                        background:
                          "linear-gradient(135deg, #8B5CF6 0%, #A78BFA 100%)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        mr: 1.5,
                        boxShadow: "0 4px 16px rgba(139, 92, 246, 0.4)",
                      }}
                    >
                      <AssessmentIcon sx={{ fontSize: 24, color: "#fff" }} />
                    </Box>
                    <Box>
                      <Typography
                        variant="h6"
                        sx={{
                          fontWeight: 700,
                          color: "#ffffff",
                          mb: 0.25,
                          fontSize: "1rem",
                        }}
                      >
                        Reports & Export
                      </Typography>
                      <Typography
                        variant="body2"
                        sx={{ color: "#9ca3af", fontSize: "0.75rem" }}
                      >
                        Business Intelligence Reports
                      </Typography>
                    </Box>
                  </Box>
                  <Stack direction="row" spacing={0.5} sx={{ mb: 1.5, flexWrap: "wrap", gap: 0.5 }}>
                    {getAccessRoles("canViewAnalytics").map((role) => (
                      <Chip
                        key={role}
                        label={formatRoleName(role)}
                        size="small"
                        sx={{
                          height: 20,
                          fontSize: "0.65rem",
                          bgcolor: role === Role.ADMIN ? "rgba(139, 92, 246, 0.2)" : "rgba(255, 255, 255, 0.1)",
                          color: role === Role.ADMIN ? "#A78BFA" : "#9ca3af",
                          border: "1px solid",
                          borderColor: role === Role.ADMIN ? "rgba(139, 92, 246, 0.3)" : "rgba(255, 255, 255, 0.1)",
                        }}
                      />
                    ))}
                  </Stack>
                  <Typography
                    variant="body2"
                    sx={{ color: "#9ca3af", fontSize: "0.8rem", mb: 1.5 }}
                  >
                    Generate comprehensive business intelligence reports with customizable date ranges, export to PDF or CSV formats.
                  </Typography>
                </CardContent>
                <CardActions sx={{ p: 2, pt: 0 }}>
                  <Button
                    component={Link}
                    href="/admin/reports"
                    variant="contained"
                    fullWidth
                    sx={{
                      background:
                        "linear-gradient(135deg, #8B5CF6 0%, #A78BFA 100%)",
                      color: "#fff",
                      fontWeight: 700,
                      py: 1,
                      fontSize: "0.875rem",
                      "&:hover": {
                        background:
                          "linear-gradient(135deg, #A78BFA 0%, #8B5CF6 100%)",
                        boxShadow: "0 4px 16px rgba(139, 92, 246, 0.4)",
                      },
                    }}
                  >
                    View Reports
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          )}

          {/* Pricing Tiers Card */}
          {permissions.canManageSettings && (
            <Grid item xs={12} sm={6} md={4}>
              <Card
                sx={{
                  height: "100%",
                  borderRadius: 3,
                  bgcolor: "#1a1a24",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
                  transition:
                    "transform 0.2s, box-shadow 0.2s, border-color 0.2s",
                  "&:hover": {
                    transform: "translateY(-4px)",
                    boxShadow: "0 12px 48px rgba(255, 153, 0, 0.2)",
                    borderColor: "rgba(255, 153, 0, 0.3)",
                  },
                }}
              >
                <CardContent sx={{ p: 2.5 }}>
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      mb: 2,
                    }}
                  >
                    <Box
                      sx={{
                        width: 48,
                        height: 48,
                        borderRadius: 1.5,
                        background:
                          "linear-gradient(135deg, #FF9900 0%, #FFD580 100%)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        mr: 1.5,
                        boxShadow: "0 4px 16px rgba(255, 153, 0, 0.4)",
                      }}
                    >
                      <AttachMoneyIcon sx={{ fontSize: 24, color: "#1A1A2E" }} />
                    </Box>
                    <Box>
                      <Typography
                        variant="h6"
                        sx={{
                          fontWeight: 700,
                          color: "#ffffff",
                          mb: 0.25,
                          fontSize: "1rem",
                        }}
                      >
                        Pricing Tiers
                      </Typography>
                      <Typography
                        variant="body2"
                        sx={{ color: "#9ca3af", fontSize: "0.75rem" }}
                      >
                        Manage service pricing tiers
                      </Typography>
                    </Box>
                  </Box>
                  <Stack direction="row" spacing={0.5} sx={{ mb: 1.5, flexWrap: "wrap", gap: 0.5 }}>
                    {getAccessRoles("canManageSettings").map((role) => (
                      <Chip
                        key={role}
                        label={formatRoleName(role)}
                        size="small"
                        sx={{
                          height: 20,
                          fontSize: "0.65rem",
                          bgcolor: role === Role.ADMIN ? "rgba(255, 153, 0, 0.2)" : "rgba(255, 255, 255, 0.1)",
                          color: role === Role.ADMIN ? "#FFD580" : "#9ca3af",
                          border: "1px solid",
                          borderColor: role === Role.ADMIN ? "rgba(255, 153, 0, 0.3)" : "rgba(255, 255, 255, 0.1)",
                        }}
                      />
                    ))}
                  </Stack>
                  <Typography
                    variant="body2"
                    sx={{ color: "#9ca3af", fontSize: "0.8rem", mb: 1.5 }}
                  >
                    Create, edit, and manage your service pricing tiers displayed on the home page.
                  </Typography>
                </CardContent>
                <CardActions sx={{ p: 2, pt: 0 }}>
                  <Button
                    component={Link}
                    href="/admin/pricing-tiers"
                    variant="contained"
                    fullWidth
                    sx={{
                      background:
                        "linear-gradient(135deg, #FF9900 0%, #FFD580 100%)",
                      color: "#1A1A2E",
                      fontWeight: 700,
                      py: 1,
                      fontSize: "0.875rem",
                      "&:hover": {
                        background:
                          "linear-gradient(135deg, #FFD580 0%, #FF9900 100%)",
                        boxShadow: "0 4px 16px rgba(255, 153, 0, 0.4)",
                      },
                    }}
                  >
                    Manage Pricing Tiers
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          )}

          {/* Settings Card */}
          {permissions.canManageSettings && (
            <Grid item xs={12} sm={6} md={4}>
              <Card
                sx={{
                  height: "100%",
                  borderRadius: 3,
                  bgcolor: "#1a1a24",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
                  transition:
                    "transform 0.2s, box-shadow 0.2s, border-color 0.2s",
                  "&:hover": {
                    transform: "translateY(-4px)",
                    boxShadow: "0 12px 48px rgba(59, 130, 246, 0.2)",
                    borderColor: "rgba(59, 130, 246, 0.3)",
                  },
                }}
              >
                <CardContent sx={{ p: 2.5 }}>
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      mb: 2,
                    }}
                  >
                    <Box
                      sx={{
                        width: 48,
                        height: 48,
                        borderRadius: 1.5,
                        background:
                          "linear-gradient(135deg, #3B82F6 0%, #60A5FA 100%)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        mr: 1.5,
                        boxShadow: "0 4px 16px rgba(59, 130, 246, 0.4)",
                      }}
                    >
                      <SettingsIcon sx={{ fontSize: 24, color: "#fff" }} />
                    </Box>
                    <Box>
                      <Typography
                        variant="h6"
                        sx={{
                          fontWeight: 700,
                          color: "#ffffff",
                          mb: 0.25,
                          fontSize: "1rem",
                        }}
                      >
                        Settings
                      </Typography>
                      <Typography
                        variant="body2"
                        sx={{ color: "#9ca3af", fontSize: "0.75rem" }}
                      >
                        Configure site settings
                      </Typography>
                    </Box>
                  </Box>
                  <Stack direction="row" spacing={0.5} sx={{ mb: 1.5, flexWrap: "wrap", gap: 0.5 }}>
                    {getAccessRoles("canManageSettings").map((role) => (
                      <Chip
                        key={role}
                        label={formatRoleName(role)}
                        size="small"
                        sx={{
                          height: 20,
                          fontSize: "0.65rem",
                          bgcolor: role === Role.ADMIN ? "rgba(255, 153, 0, 0.2)" : "rgba(255, 255, 255, 0.1)",
                          color: role === Role.ADMIN ? "#FF9900" : "#9ca3af",
                          border: "1px solid",
                          borderColor: role === Role.ADMIN ? "rgba(255, 153, 0, 0.3)" : "rgba(255, 255, 255, 0.1)",
                        }}
                      />
                    ))}
                  </Stack>
                  <Typography
                    variant="body2"
                    sx={{ color: "#9ca3af", fontSize: "0.8rem", mb: 1.5 }}
                  >
                    Manage site configuration, email settings, notifications, WhatsApp settings, and system preferences.
                  </Typography>
                </CardContent>
                <CardActions sx={{ p: 2, pt: 0 }}>
                  <Button
                    component={Link}
                    href="/admin/settings"
                    variant="contained"
                    fullWidth
                    sx={{
                      background:
                        "linear-gradient(135deg, #3B82F6 0%, #60A5FA 100%)",
                      color: "#fff",
                      fontWeight: 700,
                      py: 1,
                      fontSize: "0.875rem",
                      "&:hover": {
                        background:
                          "linear-gradient(135deg, #60A5FA 0%, #3B82F6 100%)",
                        boxShadow: "0 4px 16px rgba(59, 130, 246, 0.4)",
                      },
                    }}
                  >
                    Manage Settings
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          )}

          {/* My Profile Card - Available to all authenticated users */}
          {status === "authenticated" && (
            <Grid item xs={12} sm={6} md={4}>
              <Card
                sx={{
                  height: "100%",
                  borderRadius: 3,
                  bgcolor: "#1a1a24",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
                  transition:
                    "transform 0.2s, box-shadow 0.2s, border-color 0.2s",
                  "&:hover": {
                    transform: "translateY(-4px)",
                    boxShadow: "0 12px 48px rgba(16, 185, 129, 0.2)",
                    borderColor: "rgba(16, 185, 129, 0.3)",
                  },
                }}
              >
                <CardContent sx={{ p: 2.5 }}>
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      mb: 2,
                    }}
                  >
                    <Box
                      sx={{
                        width: 48,
                        height: 48,
                        borderRadius: 1.5,
                        background:
                          "linear-gradient(135deg, #10B981 0%, #34D399 100%)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        mr: 1.5,
                        boxShadow: "0 4px 16px rgba(16, 185, 129, 0.4)",
                      }}
                    >
                      <AccountCircleIcon sx={{ fontSize: 24, color: "#fff" }} />
                    </Box>
                    <Box>
                      <Typography
                        variant="h6"
                        sx={{
                          fontWeight: 700,
                          color: "#ffffff",
                          mb: 0.25,
                          fontSize: "1rem",
                        }}
                      >
                        My Profile
                      </Typography>
                      <Typography
                        variant="body2"
                        sx={{ color: "#9ca3af", fontSize: "0.75rem" }}
                      >
                        Manage your account settings
                      </Typography>
                    </Box>
                  </Box>
                  <Stack direction="row" spacing={0.5} sx={{ mb: 1.5, flexWrap: "wrap", gap: 0.5 }}>
                    <Chip
                      label="All Users"
                      size="small"
                      sx={{
                        height: 20,
                        fontSize: "0.65rem",
                        bgcolor: "rgba(16, 185, 129, 0.2)",
                        color: "#34D399",
                        border: "1px solid",
                        borderColor: "rgba(16, 185, 129, 0.3)",
                      }}
                    />
                  </Stack>
                  <Typography
                    variant="body2"
                    sx={{ color: "#9ca3af", fontSize: "0.8rem", mb: 1.5 }}
                  >
                    View your account information, update your password, and manage your personal settings.
                  </Typography>
                </CardContent>
                <CardActions sx={{ p: 2, pt: 0 }}>
                  <Button
                    component={Link}
                    href="/admin/profile"
                    variant="contained"
                    fullWidth
                    sx={{
                      background:
                        "linear-gradient(135deg, #10B981 0%, #34D399 100%)",
                      color: "#fff",
                      fontWeight: 700,
                      py: 1,
                      fontSize: "0.875rem",
                      "&:hover": {
                        background:
                          "linear-gradient(135deg, #34D399 0%, #10B981 100%)",
                        boxShadow: "0 4px 16px rgba(16, 185, 129, 0.4)",
                      },
                    }}
                  >
                    View Profile
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          )}

          {/* Database Backups Card */}
          {permissions.canViewBackups && (
            <Grid item xs={12} sm={6} md={4}>
              <Card
              sx={{
                height: "100%",
                borderRadius: 3,
                bgcolor: "#1a1a24",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
                transition:
                  "transform 0.2s, box-shadow 0.2s, border-color 0.2s",
                "&:hover": {
                  transform: "translateY(-4px)",
                  boxShadow: "0 12px 48px rgba(59, 130, 246, 0.2)",
                  borderColor: "rgba(59, 130, 246, 0.3)",
                },
              }}
            >
              <CardContent sx={{ p: 2.5 }}>
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    mb: 2,
                  }}
                >
                  <Box
                    sx={{
                      width: 48,
                      height: 48,
                      borderRadius: 1.5,
                      background:
                        "linear-gradient(135deg, #3B82F6 0%, #60A5FA 100%)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      mr: 1.5,
                      boxShadow: "0 4px 16px rgba(59, 130, 246, 0.4)",
                    }}
                  >
                    <BackupIcon sx={{ fontSize: 24, color: "#fff" }} />
                  </Box>
                  <Box>
                    <Typography
                      variant="h6"
                      sx={{
                        fontWeight: 700,
                        color: "#ffffff",
                        mb: 0.25,
                        fontSize: "1rem",
                      }}
                    >
                      Database Backups
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{ color: "#9ca3af", fontSize: "0.75rem" }}
                    >
                      Manage database backups
                    </Typography>
                  </Box>
                </Box>
                <Stack direction="row" spacing={0.5} sx={{ mb: 1.5, flexWrap: "wrap", gap: 0.5 }}>
                  {getAccessRoles("canViewBackups").map((role) => (
                    <Chip
                      key={role}
                      label={formatRoleName(role)}
                      size="small"
                      sx={{
                        height: 20,
                        fontSize: "0.65rem",
                        bgcolor: role === Role.ADMIN ? "rgba(255, 153, 0, 0.2)" : "rgba(255, 255, 255, 0.1)",
                        color: role === Role.ADMIN ? "#FF9900" : "#9ca3af",
                        border: "1px solid",
                        borderColor: role === Role.ADMIN ? "rgba(255, 153, 0, 0.3)" : "rgba(255, 255, 255, 0.1)",
                      }}
                    />
                  ))}
                </Stack>
                <Typography
                  variant="body2"
                  sx={{ color: "#9ca3af", fontSize: "0.8rem", mb: 1.5 }}
                >
                  Create, download, and manage database backups. Ensure your
                  data is safe and recoverable.
                </Typography>
              </CardContent>
              <CardActions sx={{ p: 2, pt: 0 }}>
                <Button
                  component={Link}
                  href="/admin/backups"
                  variant="contained"
                  fullWidth
                  sx={{
                    background:
                      "linear-gradient(135deg, #3B82F6 0%, #60A5FA 100%)",
                    color: "#fff",
                    fontWeight: 700,
                    py: 1.5,
                    "&:hover": {
                      background:
                        "linear-gradient(135deg, #60A5FA 0%, #3B82F6 100%)",
                      boxShadow: "0 4px 16px rgba(59, 130, 246, 0.4)",
                    },
                  }}
                >
                  Manage Backups
                </Button>
              </CardActions>
            </Card>
          </Grid>
          )}
        </Grid>

        <Box sx={{ mt: 6, textAlign: "center" }}>
          <Button
            component={Link}
            href="/"
            variant="outlined"
            sx={{
              borderColor: "#FF9900",
              color: "#FF9900",
              fontWeight: 600,
              px: 4,
              py: 1.5,
              "&:hover": {
                borderColor: "#FFD580",
                color: "#FFD580",
                backgroundColor: "rgba(255,153,0,0.1)",
                boxShadow: "0 4px 16px rgba(255, 153, 0, 0.2)",
              },
            }}
          >
            Back to Home
          </Button>
        </Box>
      </Container>
    </Box>
  );
}
