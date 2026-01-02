"use client";

import React, { useState, useEffect, useTransition, useMemo } from "react";
import { useSession, signOut } from "next-auth/react";
// Knowledge Hub link added
import {
  AppBar,
  Toolbar,
  Typography,
  Box,
  Button,
  IconButton,
  Drawer,
  List,
  ListItem,
  useMediaQuery,
  useTheme,
  Avatar,
  Menu,
  MenuItem,
  Divider,
  Chip,
} from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import DashboardIcon from "@mui/icons-material/Dashboard";
import LogoutIcon from "@mui/icons-material/Logout";
import AccountCircleIcon from "@mui/icons-material/AccountCircle";
import PersonIcon from "@mui/icons-material/Person";
import PeopleIcon from "@mui/icons-material/People";
import FolderIcon from "@mui/icons-material/Folder";
import ArticleIcon from "@mui/icons-material/Article";
import ChatIcon from "@mui/icons-material/Chat";
import BackupIcon from "@mui/icons-material/Backup";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import ContactsIcon from "@mui/icons-material/Contacts";
import InfoIcon from "@mui/icons-material/Info";
import BarChartIcon from "@mui/icons-material/BarChart";
import StorageIcon from "@mui/icons-material/Storage";
import SettingsIcon from "@mui/icons-material/Settings";
import HistoryIcon from "@mui/icons-material/History";
import AttachMoneyIcon from "@mui/icons-material/AttachMoney";
import ExtensionIcon from "@mui/icons-material/Extension";
import { getPermissions, hasPermission } from "@/lib/permissions";
import { Role } from "@prisma/client";
import logo from "../assets/logo.png";
import Link from "next/link";

const Navbar = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [pageLoaded, setPageLoaded] = useState(false);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const { data: session, status } = useSession();

  // Only use session data after mount to prevent hydration mismatches
  // Defer all session-dependent values until after mount
  const isAdmin =
    isMounted && status !== "loading" && session?.user?.role === "ADMIN";
  const isAuthenticated = isMounted && status !== "loading" && !!session;
  const userRole =
    isMounted && status !== "loading" ? session?.user?.role : null;
  const userName =
    isMounted && status !== "loading" ? session?.user?.name : null;
  const userEmail =
    isMounted && status !== "loading" ? session?.user?.email : null;

  useEffect(() => {
    // Use startTransition to defer mount state update
    if (!isMounted) {
      startTransition(() => {
        setIsMounted(true);
      });
    }
  }, [isMounted]);

  // Detect when page is fully loaded
  useEffect(() => {
    if (typeof window !== "undefined") {
      const handleLoad = () => {
        // Small delay to ensure everything is rendered
        setTimeout(() => {
          startTransition(() => {
            setPageLoaded(true);
          });
        }, 300);
      };

      if (document.readyState === "complete") {
        handleLoad();
      } else {
        window.addEventListener("load", handleLoad);
        return () => window.removeEventListener("load", handleLoad);
      }
    }
  }, []);

  // Memoize permission calculations to prevent unnecessary re-renders
  const { hasAdminAccess, permissions } = useMemo(() => {
    if (!isMounted || !userRole || userRole === "CLIENT") {
      return { hasAdminAccess: false, permissions: null };
    }
    try {
      const role = userRole as Role;
      const perms = getPermissions(role);
      return { hasAdminAccess: true, permissions: perms };
    } catch {
      return { hasAdminAccess: false, permissions: null };
    }
  }, [isMounted, userRole]);

  const handleLogout = async () => {
    setAnchorEl(null);
    await signOut({ callbackUrl: "/" });
  };

  const handleProfileMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleProfileMenuClose = () => {
    setAnchorEl(null);
  };

  const handleDrawerToggle = () => {
    if (!isMounted) return;
    startTransition(() => {
      setMobileOpen(!mobileOpen);
    });
  };

  const handleDrawerClose = () => {
    if (!isMounted) return;
    startTransition(() => {
      setMobileOpen(false);
    });
  };

  // Get user initials for avatar
  const getInitials = (name: string | null | undefined) => {
    if (!name) return "U";
    const parts = name.trim().split(" ");
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
    return (
      parts[0].charAt(0) + parts[parts.length - 1].charAt(0)
    ).toUpperCase();
  };

  // Format role name for display
  const formatRoleName = (role: string | null | undefined) => {
    if (!role) return "";
    return role.charAt(0) + role.slice(1).toLowerCase();
  };

  // Get role description
  const getRoleDescription = (role: string | null | undefined): string => {
    if (!role) return "";
    const roleDescriptions: Record<string, string> = {
      ADMIN: "Full access to all features and settings",
      MODERATOR: "Can manage content and communications",
      EDITOR: "Can create and edit content",
      VIEWER: "Read-only access to dashboard",
      CLIENT: "Access to client portal and projects",
    };
    return roleDescriptions[role] || "User account";
  };

  // Only render session-dependent content after mount
  const drawer = (
    <Box
      sx={{
        width: 260,
        bgcolor: "#050816",
        height: "100%",
        color: "#fff",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      <Box sx={{ p: 2, display: "flex", alignItems: "center", flexShrink: 0 }}>
        <Link
          href="/"
          onClick={handleDrawerClose}
          style={{
            display: "flex",
            alignItems: "center",
            textDecoration: "none",
          }}
        >
          <img
            src={
              typeof logo === "string"
                ? logo
                : (logo as any)?.src || String(logo)
            }
            alt="LASTTE Logo"
            style={{ height: 32, marginRight: 8 }}
          />
          <Typography
            variant="h6"
            style={{
              color: "#fff",
              fontWeight: 700,
              fontSize: 18,
              letterSpacing: "0.08em",
            }}
          >
            LASTTE
          </Typography>
        </Link>
      </Box>
      {isMounted && (
        <List
          sx={{
            flex: 1,
            overflowY: "auto",
            overflowX: "hidden",
            padding: 0,
            margin: 0,
            bgcolor: "#050816",
            "&::-webkit-scrollbar": {
              width: "6px",
            },
            "&::-webkit-scrollbar-track": {
              background: "#050816",
            },
            "&::-webkit-scrollbar-thumb": {
              background: "rgba(255, 153, 0, 0.3)",
              borderRadius: "3px",
              "&:hover": {
                background: "rgba(255, 153, 0, 0.5)",
              },
            },
          }}
        >
          {!isAuthenticated && (
            <>
              <ListItem
                sx={{ justifyContent: "center", mb: 1, padding: "8px 16px" }}
              >
                <Button
                  fullWidth
                  component={Link}
                  href="/work"
                  onClick={handleDrawerClose}
                  sx={{
                    backgroundColor: "transparent",
                    color: "#fff",
                    fontWeight: 700,
                    fontSize: 16,
                    padding: "10px 0",
                    textTransform: "none",
                    "&:hover": {
                      backgroundColor: "rgba(255,213,128,0.12)",
                    },
                    mb: 1,
                  }}
                >
                  Portfolio
                </Button>
              </ListItem>
              <ListItem
                sx={{ justifyContent: "center", mb: 1, padding: "8px 16px" }}
              >
                <Button
                  fullWidth
                  component={Link}
                  href="/insights"
                  onClick={handleDrawerClose}
                  sx={{
                    backgroundColor: "transparent",
                    color: "#fff",
                    fontWeight: 700,
                    fontSize: 16,
                    padding: "10px 0",
                    textTransform: "none",
                    "&:hover": {
                      backgroundColor: "rgba(255,213,128,0.12)",
                    },
                    mb: 1,
                  }}
                >
                  Insights
                </Button>
              </ListItem>
              <ListItem
                sx={{ justifyContent: "center", mb: 1, padding: "8px 16px" }}
              >
                <Button
                  fullWidth
                  component={Link}
                  href="/services"
                  onClick={handleDrawerClose}
                  sx={{
                    backgroundColor: "transparent",
                    color: "#fff",
                    fontWeight: 700,
                    fontSize: 16,
                    padding: "10px 0",
                    textTransform: "none",
                    "&:hover": {
                      backgroundColor: "rgba(255,213,128,0.12)",
                    },
                    mb: 1,
                  }}
                >
                  Services
                </Button>
              </ListItem>
              <ListItem
                sx={{ justifyContent: "center", mb: 1, padding: "8px 16px" }}
              >
                <Button
                  fullWidth
                  component={Link}
                  href="/about"
                  onClick={handleDrawerClose}
                  sx={{
                    backgroundColor: "transparent",
                    color: "#fff",
                    fontWeight: 700,
                    fontSize: 16,
                    padding: "10px 0",
                    textTransform: "none",
                    "&:hover": {
                      backgroundColor: "rgba(255,213,128,0.12)",
                    },
                    mb: 2,
                  }}
                >
                  About
                </Button>
              </ListItem>
              <ListItem
                sx={{ justifyContent: "center", mb: 1, padding: "8px 16px" }}
              >
                <Button
                  fullWidth
                  component={Link}
                  href="/client-login"
                  onClick={handleDrawerClose}
                  sx={{
                    borderRadius: 2,
                    backgroundColor: "rgba(255, 153, 0, 0.1)",
                    color: "#FFD580",
                    fontWeight: 700,
                    fontSize: 14,
                    padding: "10px 0",
                    textTransform: "none",
                    border: "1px solid rgba(255, 213, 128, 0.3)",
                    "&:hover": {
                      borderColor: "#FF9900",
                      color: "#FF9900",
                      backgroundColor: "rgba(255, 153, 0, 0.15)",
                    },
                  }}
                >
                  Client Login
                </Button>
              </ListItem>
              <ListItem sx={{ padding: "8px 16px" }}>
                <Button
                  fullWidth
                  component={Link}
                  href="/contact"
                  onClick={handleDrawerClose}
                  variant="outlined"
                  sx={{
                    borderRadius: 999,
                    borderColor: "#FFD580",
                    color: "#FFD580",
                    fontWeight: 700,
                    fontSize: 16,
                    padding: "10px 0",
                    textTransform: "none",
                    "&:hover": {
                      borderColor: "#FF9900",
                      color: "#FF9900",
                    },
                    mb: isAdmin ? 1 : 0,
                  }}
                >
                  Contact
                </Button>
              </ListItem>
            </>
          )}
          {isAuthenticated && (
            <>
              <ListItem
                sx={{ justifyContent: "center", mb: 1, padding: "16px" }}
              >
                <Box
                  sx={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    width: "100%",
                  }}
                >
                  <Avatar
                    sx={{
                      width: 64,
                      height: 64,
                      bgcolor: "#FF9900",
                      color: "#1A1A2E",
                      fontWeight: 700,
                      fontSize: 24,
                      mb: 1.5,
                      border: "2px solid rgba(255, 153, 0, 0.3)",
                    }}
                  >
                    {getInitials(userName as string)}
                  </Avatar>
                  <Typography
                    variant="body1"
                    sx={{
                      fontWeight: 700,
                      color: "#fff",
                      fontSize: 16,
                      mb: 0.5,
                    }}
                  >
                    {userName || "User"}
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{
                      color: "rgba(255, 255, 255, 0.7)",
                      fontSize: 12,
                      mb: 1,
                    }}
                  >
                    {userEmail || ""}
                  </Typography>
                  {userRole && (
                    <>
                      <Chip
                        label={formatRoleName(userRole as string)}
                        size="small"
                        sx={{
                          bgcolor: "rgba(255, 153, 0, 0.15)",
                          color: "#FFD580",
                          fontWeight: 600,
                          fontSize: 11,
                          height: 24,
                          border: "1px solid rgba(255, 153, 0, 0.3)",
                          mb: 1,
                        }}
                      />
                      <Typography
                        variant="caption"
                        sx={{
                          color: "rgba(255, 255, 255, 0.6)",
                          fontSize: 11,
                          textAlign: "center",
                          lineHeight: 1.4,
                          px: 2,
                          mb: 2,
                        }}
                      >
                        {getRoleDescription(userRole as string)}
                      </Typography>
                    </>
                  )}
                </Box>
              </ListItem>
              {hasAdminAccess && permissions && (
                <>
                  <ListItem sx={{ padding: "8px 16px" }}>
                    <Button
                      fullWidth
                      component={Link}
                      href="/admin"
                      onClick={handleDrawerClose}
                      startIcon={<DashboardIcon />}
                      sx={{
                        borderRadius: 2,
                        background:
                          "linear-gradient(135deg, #FF9900 0%, #FFD580 100%)",
                        color: "#1A1A2E",
                        fontWeight: 700,
                        fontSize: 14,
                        padding: "10px 0",
                        textTransform: "none",
                        boxShadow: "0 4px 12px rgba(255, 153, 0, 0.3)",
                        border: "1px solid rgba(255, 153, 0, 0.2)",
                        "&:hover": {
                          background:
                            "linear-gradient(135deg, #FFD580 0%, #FF9900 100%)",
                          boxShadow: "0 6px 20px rgba(255, 153, 0, 0.4)",
                          transform: "translateY(-1px)",
                        },
                        transition: "all 0.2s ease",
                        mb: 1,
                      }}
                    >
                      Dashboard
                    </Button>
                  </ListItem>
                  {permissions.canViewLeads && (
                    <ListItem sx={{ padding: "8px 16px" }}>
                      <Button
                        fullWidth
                        component={Link}
                        href="/admin/leads"
                        onClick={handleDrawerClose}
                        startIcon={<PeopleIcon />}
                        sx={{
                          borderRadius: 2,
                          backgroundColor: "rgba(255, 153, 0, 0.1)",
                          color: "#FFD580",
                          fontWeight: 600,
                          fontSize: 14,
                          padding: "10px 0",
                          textTransform: "none",
                          border: "1px solid rgba(255, 153, 0, 0.2)",
                          "&:hover": {
                            backgroundColor: "rgba(255, 153, 0, 0.15)",
                            borderColor: "rgba(255, 153, 0, 0.3)",
                          },
                          mb: 1,
                        }}
                      >
                        Leads
                      </Button>
                    </ListItem>
                  )}
                  {permissions.canViewCaseStudies && (
                    <ListItem sx={{ padding: "8px 16px" }}>
                      <Button
                        fullWidth
                        component={Link}
                        href="/admin/case-studies"
                        onClick={handleDrawerClose}
                        startIcon={<FolderIcon />}
                        sx={{
                          borderRadius: 2,
                          backgroundColor: "rgba(255, 153, 0, 0.1)",
                          color: "#FFD580",
                          fontWeight: 600,
                          fontSize: 14,
                          padding: "10px 0",
                          textTransform: "none",
                          border: "1px solid rgba(255, 153, 0, 0.2)",
                          "&:hover": {
                            backgroundColor: "rgba(255, 153, 0, 0.15)",
                            borderColor: "rgba(255, 153, 0, 0.3)",
                          },
                          mb: 1,
                        }}
                      >
                        Case Studies
                      </Button>
                    </ListItem>
                  )}
                  {permissions.canViewInsights && (
                    <ListItem sx={{ padding: "8px 16px" }}>
                      <Button
                        fullWidth
                        component={Link}
                        href="/admin/insights"
                        onClick={handleDrawerClose}
                        startIcon={<ArticleIcon />}
                        sx={{
                          borderRadius: 2,
                          backgroundColor: "rgba(255, 153, 0, 0.1)",
                          color: "#FFD580",
                          fontWeight: 600,
                          fontSize: 14,
                          padding: "10px 0",
                          textTransform: "none",
                          border: "1px solid rgba(255, 153, 0, 0.2)",
                          "&:hover": {
                            backgroundColor: "rgba(255, 153, 0, 0.15)",
                            borderColor: "rgba(255, 153, 0, 0.3)",
                          },
                          mb: 1,
                        }}
                      >
                        Insights
                      </Button>
                    </ListItem>
                  )}
                  {permissions.canViewTeamMembers && (
                    <ListItem sx={{ padding: "8px 16px" }}>
                      <Button
                        fullWidth
                        component={Link}
                        href="/admin/team-members"
                        onClick={handleDrawerClose}
                        startIcon={<PeopleIcon />}
                        sx={{
                          borderRadius: 2,
                          backgroundColor: "rgba(255, 153, 0, 0.1)",
                          color: "#FFD580",
                          fontWeight: 600,
                          fontSize: 14,
                          padding: "10px 0",
                          textTransform: "none",
                          border: "1px solid rgba(255, 153, 0, 0.2)",
                          "&:hover": {
                            backgroundColor: "rgba(255, 153, 0, 0.15)",
                            borderColor: "rgba(255, 153, 0, 0.3)",
                          },
                          mb: 1,
                        }}
                      >
                        Team Members
                      </Button>
                    </ListItem>
                  )}
                  {permissions.canViewWhatsApp && (
                    <ListItem sx={{ padding: "8px 16px" }}>
                      <Button
                        fullWidth
                        component={Link}
                        href="/admin/whatsapp-chat"
                        onClick={handleDrawerClose}
                        startIcon={<ChatIcon />}
                        sx={{
                          borderRadius: 2,
                          backgroundColor: "rgba(255, 153, 0, 0.1)",
                          color: "#FFD580",
                          fontWeight: 600,
                          fontSize: 14,
                          padding: "10px 0",
                          textTransform: "none",
                          border: "1px solid rgba(255, 153, 0, 0.2)",
                          "&:hover": {
                            backgroundColor: "rgba(255, 153, 0, 0.15)",
                            borderColor: "rgba(255, 153, 0, 0.3)",
                          },
                          mb: 1,
                        }}
                      >
                        WhatsApp Chat
                      </Button>
                    </ListItem>
                  )}
                  {permissions.canViewWhatsApp && (
                    <ListItem sx={{ padding: "8px 16px" }}>
                      <Button
                        fullWidth
                        component={Link}
                        href="/admin/whatsapp-contacts"
                        onClick={handleDrawerClose}
                        startIcon={<ContactsIcon />}
                        sx={{
                          borderRadius: 2,
                          backgroundColor: "rgba(255, 153, 0, 0.1)",
                          color: "#FFD580",
                          fontWeight: 600,
                          fontSize: 14,
                          padding: "10px 0",
                          textTransform: "none",
                          border: "1px solid rgba(255, 153, 0, 0.2)",
                          "&:hover": {
                            backgroundColor: "rgba(255, 153, 0, 0.15)",
                            borderColor: "rgba(255, 153, 0, 0.3)",
                          },
                          mb: 1,
                        }}
                      >
                        WhatsApp Contacts
                      </Button>
                    </ListItem>
                  )}
                  {permissions.canViewBackups && (
                    <ListItem sx={{ padding: "8px 16px" }}>
                      <Button
                        fullWidth
                        component={Link}
                        href="/admin/backups"
                        onClick={handleDrawerClose}
                        startIcon={<BackupIcon />}
                        sx={{
                          borderRadius: 2,
                          backgroundColor: "rgba(255, 153, 0, 0.1)",
                          color: "#FFD580",
                          fontWeight: 600,
                          fontSize: 14,
                          padding: "10px 0",
                          textTransform: "none",
                          border: "1px solid rgba(255, 153, 0, 0.2)",
                          "&:hover": {
                            backgroundColor: "rgba(255, 153, 0, 0.15)",
                            borderColor: "rgba(255, 153, 0, 0.3)",
                          },
                          mb: 1,
                        }}
                      >
                        Backups
                      </Button>
                    </ListItem>
                  )}
                  {permissions.canViewUsers && (
                    <ListItem sx={{ padding: "8px 16px" }}>
                      <Button
                        fullWidth
                        component={Link}
                        href="/admin/users"
                        onClick={handleDrawerClose}
                        startIcon={<AdminPanelSettingsIcon />}
                        sx={{
                          borderRadius: 2,
                          backgroundColor: "rgba(255, 153, 0, 0.1)",
                          color: "#FFD580",
                          fontWeight: 600,
                          fontSize: 14,
                          padding: "10px 0",
                          textTransform: "none",
                          border: "1px solid rgba(255, 153, 0, 0.2)",
                          "&:hover": {
                            backgroundColor: "rgba(255, 153, 0, 0.15)",
                            borderColor: "rgba(255, 153, 0, 0.3)",
                          },
                          mb: 1,
                        }}
                      >
                        Users Management
                      </Button>
                    </ListItem>
                  )}
                  {permissions.canViewActivityLogs && (
                    <ListItem sx={{ padding: "8px 16px" }}>
                      <Button
                        fullWidth
                        component={Link}
                        href="/admin/activity-logs"
                        onClick={handleDrawerClose}
                        startIcon={<HistoryIcon />}
                        sx={{
                          borderRadius: 2,
                          backgroundColor: "rgba(255, 153, 0, 0.1)",
                          color: "#FFD580",
                          fontWeight: 600,
                          fontSize: 14,
                          padding: "10px 0",
                          textTransform: "none",
                          border: "1px solid rgba(255, 153, 0, 0.2)",
                          "&:hover": {
                            backgroundColor: "rgba(255, 153, 0, 0.15)",
                            borderColor: "rgba(255, 153, 0, 0.3)",
                          },
                          mb: 1,
                        }}
                      >
                        Activity Log
                      </Button>
                    </ListItem>
                  )}
                  {permissions.canViewAnalytics && (
                    <ListItem sx={{ padding: "8px 16px" }}>
                      <Button
                        fullWidth
                        component={Link}
                        href="/admin/analytics"
                        onClick={handleDrawerClose}
                        startIcon={<BarChartIcon />}
                        sx={{
                          borderRadius: 2,
                          backgroundColor: "rgba(255, 153, 0, 0.1)",
                          color: "#FFD580",
                          fontWeight: 600,
                          fontSize: 14,
                          padding: "10px 0",
                          textTransform: "none",
                          border: "1px solid rgba(255, 153, 0, 0.2)",
                          "&:hover": {
                            backgroundColor: "rgba(255, 153, 0, 0.15)",
                            borderColor: "rgba(255, 153, 0, 0.3)",
                          },
                          mb: 1,
                        }}
                      >
                        Analytics
                      </Button>
                    </ListItem>
                  )}
                  {permissions.canViewDatabase && (
                    <ListItem sx={{ padding: "8px 16px" }}>
                      <Button
                        fullWidth
                        component={Link}
                        href="/admin/database"
                        onClick={handleDrawerClose}
                        startIcon={<StorageIcon />}
                        sx={{
                          borderRadius: 2,
                          backgroundColor: "rgba(255, 153, 0, 0.1)",
                          color: "#FFD580",
                          fontWeight: 600,
                          fontSize: 14,
                          padding: "10px 0",
                          textTransform: "none",
                          border: "1px solid rgba(255, 153, 0, 0.2)",
                          "&:hover": {
                            backgroundColor: "rgba(255, 153, 0, 0.15)",
                            borderColor: "rgba(255, 153, 0, 0.3)",
                          },
                          mb: 1,
                        }}
                      >
                        Database
                      </Button>
                    </ListItem>
                  )}
                  {permissions.canManageSettings && (
                    <>
                      <ListItem sx={{ padding: "8px 16px" }}>
                        <Button
                          fullWidth
                          component={Link}
                          href="/admin/pricing-tiers"
                          onClick={handleDrawerClose}
                          startIcon={<AttachMoneyIcon />}
                          sx={{
                            borderRadius: 2,
                            backgroundColor: "rgba(255, 153, 0, 0.1)",
                            color: "#FFD580",
                            fontWeight: 600,
                            fontSize: 14,
                            padding: "10px 0",
                            textTransform: "none",
                            border: "1px solid rgba(255, 153, 0, 0.2)",
                            "&:hover": {
                              backgroundColor: "rgba(255, 153, 0, 0.15)",
                              borderColor: "rgba(255, 153, 0, 0.3)",
                            },
                            mb: 1,
                          }}
                        >
                          Pricing Tiers
                        </Button>
                      </ListItem>
                      <ListItem sx={{ padding: "8px 16px" }}>
                        <Button
                          fullWidth
                          component={Link}
                          href="/admin/additional-services"
                          onClick={handleDrawerClose}
                          startIcon={<ExtensionIcon />}
                          sx={{
                            borderRadius: 2,
                            backgroundColor: "rgba(139, 92, 246, 0.1)",
                            color: "#A78BFA",
                            fontWeight: 600,
                            fontSize: 14,
                            padding: "10px 0",
                            textTransform: "none",
                            border: "1px solid rgba(139, 92, 246, 0.2)",
                            "&:hover": {
                              backgroundColor: "rgba(139, 92, 246, 0.15)",
                              borderColor: "rgba(139, 92, 246, 0.3)",
                            },
                            mb: 1,
                          }}
                        >
                          Additional Services
                        </Button>
                      </ListItem>
                    <ListItem sx={{ padding: "8px 16px" }}>
                      <Button
                        fullWidth
                        component={Link}
                        href="/admin/settings"
                        onClick={handleDrawerClose}
                        startIcon={<SettingsIcon />}
                        sx={{
                          borderRadius: 2,
                          backgroundColor: "rgba(255, 153, 0, 0.1)",
                          color: "#FFD580",
                          fontWeight: 600,
                          fontSize: 14,
                          padding: "10px 0",
                          textTransform: "none",
                          border: "1px solid rgba(255, 153, 0, 0.2)",
                          "&:hover": {
                            backgroundColor: "rgba(255, 153, 0, 0.15)",
                            borderColor: "rgba(255, 153, 0, 0.3)",
                          },
                          mb: 1,
                        }}
                      >
                        Settings
                      </Button>
                    </ListItem>
                    </>
                  )}
                </>
              )}
              {userRole === "CLIENT" && (
                <ListItem sx={{ padding: "8px 16px" }}>
                  <Button
                    fullWidth
                    component={Link}
                    href="/client"
                    onClick={handleDrawerClose}
                    startIcon={<DashboardIcon />}
                    sx={{
                      borderRadius: 2,
                      background:
                        "linear-gradient(135deg, #FF9900 0%, #FFD580 100%)",
                      color: "#1A1A2E",
                      fontWeight: 700,
                      fontSize: 14,
                      padding: "10px 0",
                      textTransform: "none",
                      boxShadow: "0 4px 12px rgba(255, 153, 0, 0.3)",
                      border: "1px solid rgba(255, 153, 0, 0.2)",
                      "&:hover": {
                        background:
                          "linear-gradient(135deg, #FFD580 0%, #FF9900 100%)",
                        boxShadow: "0 6px 20px rgba(255, 153, 0, 0.4)",
                        transform: "translateY(-1px)",
                      },
                      transition: "all 0.2s ease",
                      mb: 1,
                    }}
                  >
                    Client Portal
                  </Button>
                </ListItem>
              )}
              <ListItem sx={{ padding: "8px 16px" }}>
                <Button
                  fullWidth
                  component={Link}
                  href="/admin/profile"
                  onClick={handleDrawerClose}
                  startIcon={<AccountCircleIcon />}
                  sx={{
                    borderRadius: 2,
                    backgroundColor: "rgba(16, 185, 129, 0.1)",
                    color: "#34D399",
                    fontWeight: 600,
                    fontSize: 14,
                    padding: "10px 0",
                    textTransform: "none",
                    border: "1px solid rgba(16, 185, 129, 0.2)",
                    "&:hover": {
                      backgroundColor: "rgba(16, 185, 129, 0.15)",
                      borderColor: "rgba(16, 185, 129, 0.3)",
                    },
                    mb: 1,
                  }}
                >
                  My Profile
                </Button>
              </ListItem>
              <ListItem sx={{ padding: "8px 16px" }}>
                <Button
                  fullWidth
                  onClick={() => {
                    handleDrawerClose();
                    handleLogout();
                  }}
                  startIcon={<LogoutIcon />}
                  sx={{
                    borderRadius: 999,
                    backgroundColor: "rgba(255, 255, 255, 0.1)",
                    color: "#fff",
                    fontWeight: 700,
                    fontSize: 16,
                    padding: "10px 0",
                    textTransform: "none",
                    border: "1px solid rgba(255, 255, 255, 0.2)",
                    "&:hover": {
                      backgroundColor: "rgba(255, 255, 255, 0.15)",
                      borderColor: "rgba(255, 255, 255, 0.3)",
                    },
                  }}
                >
                  Logout
                </Button>
              </ListItem>
            </>
          )}
        </List>
      )}
    </Box>
  );

  // Determine position: fixed on mobile until page loads, then static with transition
  const getPosition = () => {
    if (!isMobile) return "fixed";
    return pageLoaded ? "static" : "fixed";
  };

  return (
    <AppBar
      position={getPosition()}
      sx={{
        backgroundColor: "rgba(5, 8, 22, 0.9)",
        backdropFilter: "blur(12px)",
        boxShadow: "0 1px 0 rgba(255,255,255,0.06)",
        height: "64px",
        padding: 0,
        margin: 0,
        zIndex: 1000,
        ...(isMobile && {
          transition: pageLoaded
            ? "position 0.8s cubic-bezier(0.4, 0, 0.2, 1), top 0.8s cubic-bezier(0.4, 0, 0.2, 1), transform 0.8s cubic-bezier(0.4, 0, 0.2, 1)"
            : "none",
        }),
      }}
    >
      <Toolbar
        style={{
          justifyContent: "space-between",
          minHeight: "64px",
          padding: "0 16px",
          margin: 0,
        }}
      >
        <Box display="flex" alignItems="center">
          <Link
            href="/"
            style={{
              display: "flex",
              alignItems: "center",
              textDecoration: "none",
            }}
          >
            <img
              src={
                typeof logo === "string"
                  ? logo
                  : (logo as any)?.src || String(logo)
              }
              alt="LASTTE Logo"
              style={{
                height: isMobile ? 30 : 32,
                marginRight: 10,
              }}
            />
            <Typography
              variant="h6"
              style={{
                color: "#fff",
                fontWeight: 700,
                fontSize: isMobile ? 16 : 18,
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                textDecoration: "none",
              }}
            >
              LASTTE
            </Typography>
          </Link>
        </Box>
        {isMobile ? (
          <IconButton
            color="inherit"
            aria-label="open drawer"
            edge="end"
            onClick={handleDrawerToggle}
            sx={{ color: "#fff" }}
          >
            <MenuIcon />
          </IconButton>
        ) : isMounted ? (
          <Box display="flex" gap={2} alignItems="center">
            {!isAuthenticated && (
              <>
                <Button
                  component={Link}
                  href="/work"
                  sx={{
                    backgroundColor: "transparent",
                    color: "#fff",
                    fontWeight: 700,
                    fontSize: 16,
                    padding: "8px 20px",
                    textTransform: "none",
                    "&:hover": {
                      backgroundColor: "rgba(255,213,128,0.12)",
                    },
                  }}
                >
                  Portfolio
                </Button>
                <Button
                  component={Link}
                  href="/insights"
                  sx={{
                    backgroundColor: "transparent",
                    color: "#fff",
                    fontWeight: 700,
                    fontSize: 16,
                    padding: "8px 20px",
                    textTransform: "none",
                    "&:hover": {
                      backgroundColor: "rgba(255,213,128,0.12)",
                    },
                  }}
                >
                  Insights
                </Button>
                <Button
                  component={Link}
                  href="/services"
                  sx={{
                    backgroundColor: "transparent",
                    color: "#fff",
                    fontWeight: 700,
                    fontSize: 16,
                    padding: "8px 20px",
                    textTransform: "none",
                    "&:hover": {
                      backgroundColor: "rgba(255,213,128,0.12)",
                    },
                  }}
                >
                  Services
                </Button>
                <Button
                  component={Link}
                  href="/about"
                  sx={{
                    backgroundColor: "transparent",
                    color: "#fff",
                    fontWeight: 700,
                    fontSize: 16,
                    padding: "8px 20px",
                    textTransform: "none",
                    "&:hover": {
                      backgroundColor: "rgba(255,213,128,0.12)",
                    },
                  }}
                >
                  About
                </Button>
                <Button
                  component={Link}
                  href="/client-login"
                  sx={{
                    backgroundColor: "transparent",
                    color: "#fff",
                    fontWeight: 700,
                    fontSize: 16,
                    padding: "8px 20px",
                    textTransform: "none",
                    "&:hover": {
                      backgroundColor: "rgba(255,213,128,0.12)",
                    },
                  }}
                >
                  Client Login
                </Button>
                <Button
                  component={Link}
                  href="/contact"
                  variant="outlined"
                  sx={{
                    borderRadius: 999,
                    borderColor: "#FFD580",
                    color: "#FFD580",
                    fontWeight: 700,
                    fontSize: 16,
                    padding: "8px 20px",
                    textTransform: "none",
                    "&:hover": {
                      borderColor: "#FF9900",
                      color: "#FF9900",
                    },
                  }}
                >
                  Contact
                </Button>
              </>
            )}
            {isAuthenticated && (
              <Box>
                <IconButton
                  onClick={handleProfileMenuOpen}
                  sx={{
                    padding: "4px",
                    "&:hover": {
                      backgroundColor: "rgba(255, 153, 0, 0.1)",
                    },
                  }}
                >
                  <Avatar
                    sx={{
                      width: 40,
                      height: 40,
                      bgcolor: "#FF9900",
                      color: "#1A1A2E",
                      fontWeight: 700,
                      fontSize: 16,
                      border: "2px solid rgba(255, 153, 0, 0.3)",
                      "&:hover": {
                        borderColor: "#FF9900",
                        boxShadow: "0 0 12px rgba(255, 153, 0, 0.4)",
                      },
                      transition: "all 0.2s ease",
                    }}
                  >
                    {getInitials(userName as string)}
                  </Avatar>
                </IconButton>
                <Menu
                  anchorEl={anchorEl}
                  open={Boolean(anchorEl)}
                  onClose={handleProfileMenuClose}
                  anchorOrigin={{
                    vertical: "bottom",
                    horizontal: "right",
                  }}
                  transformOrigin={{
                    vertical: "top",
                    horizontal: "right",
                  }}
                  PaperProps={{
                    sx: {
                      mt: 1.5,
                      minWidth: 280,
                      maxWidth: 280,
                      maxHeight: "80vh", // Allow scrolling when content exceeds viewport
                      bgcolor: "#1A1A2E",
                      border: "1px solid rgba(255, 153, 0, 0.2)",
                      boxShadow: "0 8px 24px rgba(0, 0, 0, 0.4)",
                      overflow: "hidden",
                      display: "flex",
                      flexDirection: "column",
                      padding: 0,
                      "& .MuiList-root": {
                        bgcolor: "#1A1A2E",
                        padding: 0,
                        margin: 0,
                        overflowY: "auto",
                        overflowX: "hidden",
                        // Custom scrollbar styling
                        "&::-webkit-scrollbar": {
                          width: "6px",
                        },
                        "&::-webkit-scrollbar-track": {
                          background: "rgba(255, 255, 255, 0.05)",
                        },
                        "&::-webkit-scrollbar-thumb": {
                          background: "rgba(255, 153, 0, 0.3)",
                          borderRadius: "3px",
                          "&:hover": {
                            background: "rgba(255, 153, 0, 0.5)",
                          },
                        },
                        // Firefox scrollbar
                        scrollbarWidth: "thin",
                        scrollbarColor:
                          "rgba(255, 153, 0, 0.3) rgba(255, 255, 255, 0.05)",
                      },
                      "& .MuiMenu-list": {
                        bgcolor: "#1A1A2E",
                        padding: 0,
                        margin: 0,
                        maxHeight: "100%",
                        overflowY: "auto",
                        overflowX: "hidden",
                      },
                      "& .MuiMenuItem-root": {
                        color: "#fff",
                        bgcolor: "transparent",
                        margin: 0,
                        "&:hover": {
                          bgcolor: "rgba(255, 153, 0, 0.1)",
                        },
                        "&:last-child": {
                          bgcolor: "#1A1A2E",
                          marginBottom: 0,
                          paddingBottom: "12px",
                        },
                      },
                    },
                  }}
                  MenuListProps={{
                    sx: {
                      bgcolor: "#1A1A2E",
                      padding: 0,
                      margin: 0,
                      maxHeight: "calc(80vh - 120px)", // Account for header section
                      overflowY: "auto",
                      overflowX: "hidden",
                      // Custom scrollbar styling
                      "&::-webkit-scrollbar": {
                        width: "6px",
                      },
                      "&::-webkit-scrollbar-track": {
                        background: "rgba(255, 255, 255, 0.05)",
                      },
                      "&::-webkit-scrollbar-thumb": {
                        background: "rgba(255, 153, 0, 0.3)",
                        borderRadius: "3px",
                        "&:hover": {
                          background: "rgba(255, 153, 0, 0.5)",
                        },
                      },
                      // Firefox scrollbar
                      scrollbarWidth: "thin",
                      scrollbarColor:
                        "rgba(255, 153, 0, 0.3) rgba(255, 255, 255, 0.05)",
                      "&:last-child": {
                        paddingBottom: 0,
                      },
                    },
                  }}
                >
                  <Box sx={{ px: 2, py: 1.5, bgcolor: "#1A1A2E", margin: 0 }}>
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1.5,
                        mb: 1,
                      }}
                    >
                      <Avatar
                        sx={{
                          width: 48,
                          height: 48,
                          bgcolor: "#FF9900",
                          color: "#1A1A2E",
                          fontWeight: 700,
                          fontSize: 18,
                        }}
                      >
                        {getInitials(userName as string)}
                      </Avatar>
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography
                          variant="body1"
                          sx={{
                            fontWeight: 700,
                            color: "#fff",
                            fontSize: 15,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {userName || "User"}
                        </Typography>
                        <Typography
                          variant="body2"
                          sx={{
                            color: "rgba(255, 255, 255, 0.7)",
                            fontSize: 12,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                            mt: 0.5,
                          }}
                        >
                          {userEmail || ""}
                        </Typography>
                      </Box>
                    </Box>
                    {userRole && (
                      <>
                        <Chip
                          label={formatRoleName(userRole as string)}
                          size="small"
                          sx={{
                            bgcolor: "rgba(255, 153, 0, 0.15)",
                            color: "#FFD580",
                            fontWeight: 600,
                            fontSize: 11,
                            height: 24,
                            border: "1px solid rgba(255, 153, 0, 0.3)",
                            mb: 1,
                          }}
                        />
                        <Typography
                          variant="caption"
                          sx={{
                            color: "rgba(255, 255, 255, 0.6)",
                            fontSize: 11,
                            display: "block",
                            lineHeight: 1.4,
                          }}
                        >
                          {getRoleDescription(userRole as string)}
                        </Typography>
                      </>
                    )}
                  </Box>
                  <Divider
                    sx={{ borderColor: "rgba(255, 255, 255, 0.1)", my: 1 }}
                  />
                  {hasAdminAccess && permissions && (
                    <>
                      <MenuItem
                        component={Link}
                        href="/admin"
                        onClick={handleProfileMenuClose}
                        sx={{
                          py: 1.5,
                          px: 2,
                        }}
                      >
                        <DashboardIcon
                          sx={{ mr: 1.5, fontSize: 20, color: "#FFD580" }}
                        />
                        <Typography sx={{ fontWeight: 600 }}>
                          Dashboard
                        </Typography>
                      </MenuItem>
                      {permissions.canViewAnalytics && (
                        <MenuItem
                          component={Link}
                          href="/admin/analytics"
                          onClick={handleProfileMenuClose}
                          sx={{ py: 1.5, px: 2 }}
                        >
                          <BarChartIcon
                            sx={{ mr: 1.5, fontSize: 20, color: "#FFD580" }}
                          />
                          <Typography sx={{ fontWeight: 600 }}>
                            Analytics
                          </Typography>
                        </MenuItem>
                      )}
                      {permissions.canViewDatabase && (
                        <MenuItem
                          component={Link}
                          href="/admin/database"
                          onClick={handleProfileMenuClose}
                          sx={{ py: 1.5, px: 2 }}
                        >
                          <StorageIcon
                            sx={{ mr: 1.5, fontSize: 20, color: "#FFD580" }}
                          />
                          <Typography sx={{ fontWeight: 600 }}>
                            Database
                          </Typography>
                        </MenuItem>
                      )}
                      {permissions.canManageSettings && (
                        <>
                          <MenuItem
                            component={Link}
                            href="/admin/pricing-tiers"
                            onClick={handleProfileMenuClose}
                            sx={{ py: 1.5, px: 2 }}
                          >
                            <AttachMoneyIcon
                              sx={{ mr: 1.5, fontSize: 20, color: "#FFD580" }}
                            />
                            <Typography sx={{ fontWeight: 600 }}>
                              Pricing Tiers
                            </Typography>
                          </MenuItem>
                          <MenuItem
                            component={Link}
                            href="/admin/additional-services"
                            onClick={handleProfileMenuClose}
                            sx={{ py: 1.5, px: 2 }}
                          >
                            <ExtensionIcon
                              sx={{ mr: 1.5, fontSize: 20, color: "#FFD580" }}
                            />
                            <Typography sx={{ fontWeight: 600 }}>
                              Additional Services
                            </Typography>
                          </MenuItem>
                        <MenuItem
                          component={Link}
                          href="/admin/settings"
                          onClick={handleProfileMenuClose}
                          sx={{ py: 1.5, px: 2 }}
                        >
                          <SettingsIcon
                            sx={{ mr: 1.5, fontSize: 20, color: "#FFD580" }}
                          />
                          <Typography sx={{ fontWeight: 600 }}>
                            Settings
                          </Typography>
                        </MenuItem>
                        </>
                      )}
                      {permissions.canViewActivityLogs && (
                        <MenuItem
                          component={Link}
                          href="/admin/activity-logs"
                          onClick={handleProfileMenuClose}
                          sx={{ py: 1.5, px: 2 }}
                        >
                          <HistoryIcon
                            sx={{ mr: 1.5, fontSize: 20, color: "#FFD580" }}
                          />
                          <Typography sx={{ fontWeight: 600 }}>
                            Activity Log
                          </Typography>
                        </MenuItem>
                      )}
                      {permissions.canViewLeads && (
                        <MenuItem
                          component={Link}
                          href="/admin/leads"
                          onClick={handleProfileMenuClose}
                          sx={{ py: 1.5, px: 2 }}
                        >
                          <PeopleIcon
                            sx={{ mr: 1.5, fontSize: 20, color: "#FFD580" }}
                          />
                          <Typography sx={{ fontWeight: 600 }}>
                            Leads
                          </Typography>
                        </MenuItem>
                      )}
                      {permissions.canViewCaseStudies && (
                        <MenuItem
                          component={Link}
                          href="/admin/case-studies"
                          onClick={handleProfileMenuClose}
                          sx={{ py: 1.5, px: 2 }}
                        >
                          <FolderIcon
                            sx={{ mr: 1.5, fontSize: 20, color: "#FFD580" }}
                          />
                          <Typography sx={{ fontWeight: 600 }}>
                            Case Studies
                          </Typography>
                        </MenuItem>
                      )}
                      {permissions.canViewInsights && (
                        <MenuItem
                          component={Link}
                          href="/admin/insights"
                          onClick={handleProfileMenuClose}
                          sx={{ py: 1.5, px: 2 }}
                        >
                          <ArticleIcon
                            sx={{ mr: 1.5, fontSize: 20, color: "#FFD580" }}
                          />
                          <Typography sx={{ fontWeight: 600 }}>
                            Insights
                          </Typography>
                        </MenuItem>
                      )}
                      {permissions.canViewTeamMembers && (
                        <MenuItem
                          component={Link}
                          href="/admin/team-members"
                          onClick={handleProfileMenuClose}
                          sx={{ py: 1.5, px: 2 }}
                        >
                          <PeopleIcon
                            sx={{ mr: 1.5, fontSize: 20, color: "#FFD580" }}
                          />
                          <Typography sx={{ fontWeight: 600 }}>
                            Team Members
                          </Typography>
                        </MenuItem>
                      )}
                      {permissions.canViewWhatsApp && (
                        <MenuItem
                          component={Link}
                          href="/admin/whatsapp-chat"
                          onClick={handleProfileMenuClose}
                          sx={{ py: 1.5, px: 2 }}
                        >
                          <ChatIcon
                            sx={{ mr: 1.5, fontSize: 20, color: "#FFD580" }}
                          />
                          <Typography sx={{ fontWeight: 600 }}>
                            WhatsApp Chat
                          </Typography>
                        </MenuItem>
                      )}
                      {permissions.canViewWhatsApp && (
                        <MenuItem
                          component={Link}
                          href="/admin/whatsapp-contacts"
                          onClick={handleProfileMenuClose}
                          sx={{ py: 1.5, px: 2 }}
                        >
                          <ContactsIcon
                            sx={{ mr: 1.5, fontSize: 20, color: "#FFD580" }}
                          />
                          <Typography sx={{ fontWeight: 600 }}>
                            WhatsApp Contacts
                          </Typography>
                        </MenuItem>
                      )}
                      {permissions.canViewBackups && (
                        <MenuItem
                          component={Link}
                          href="/admin/backups"
                          onClick={handleProfileMenuClose}
                          sx={{ py: 1.5, px: 2 }}
                        >
                          <BackupIcon
                            sx={{ mr: 1.5, fontSize: 20, color: "#FFD580" }}
                          />
                          <Typography sx={{ fontWeight: 600 }}>
                            Backups
                          </Typography>
                        </MenuItem>
                      )}
                      {permissions.canViewUsers && (
                        <MenuItem
                          component={Link}
                          href="/admin/users"
                          onClick={handleProfileMenuClose}
                          sx={{ py: 1.5, px: 2 }}
                        >
                          <AdminPanelSettingsIcon
                            sx={{ mr: 1.5, fontSize: 20, color: "#FFD580" }}
                          />
                          <Typography sx={{ fontWeight: 600 }}>
                            Users Management
                          </Typography>
                        </MenuItem>
                      )}
                      <Divider
                        sx={{ borderColor: "rgba(255, 255, 255, 0.1)", my: 1 }}
                      />
                    </>
                  )}
                  {userRole === "CLIENT" && (
                    <>
                      <MenuItem
                        component={Link}
                        href="/client"
                        onClick={handleProfileMenuClose}
                        sx={{ py: 1.5, px: 2 }}
                      >
                        <DashboardIcon
                          sx={{ mr: 1.5, fontSize: 20, color: "#FFD580" }}
                        />
                        <Typography sx={{ fontWeight: 600 }}>
                          Client Portal
                        </Typography>
                      </MenuItem>
                      <Divider
                        sx={{ borderColor: "rgba(255, 255, 255, 0.1)", my: 1 }}
                      />
                    </>
                  )}
                  <MenuItem
                    component={Link}
                    href="/admin/profile"
                    onClick={handleProfileMenuClose}
                    sx={{ py: 1.5, px: 2 }}
                  >
                    <AccountCircleIcon
                      sx={{ mr: 1.5, fontSize: 20, color: "#FFD580" }}
                    />
                    <Typography sx={{ fontWeight: 600 }}>My Profile</Typography>
                  </MenuItem>
                  <Divider
                    sx={{ borderColor: "rgba(255, 255, 255, 0.1)", my: 1 }}
                  />
                  <MenuItem
                    onClick={handleLogout}
                    sx={{
                      py: 1.5,
                      px: 2,
                      color: "rgba(255, 255, 255, 0.8)",
                      bgcolor: "#1A1A2E",
                      margin: 0,
                      "&:last-child": {
                        marginBottom: 0,
                        paddingBottom: "12px",
                      },
                    }}
                  >
                    <LogoutIcon sx={{ mr: 1.5, fontSize: 20 }} />
                    <Typography sx={{ fontWeight: 600 }}>Logout</Typography>
                  </MenuItem>
                </Menu>
              </Box>
            )}
          </Box>
        ) : null}
      </Toolbar>
      <Drawer
        anchor="right"
        open={mobileOpen}
        onClose={handleDrawerToggle}
        ModalProps={{
          keepMounted: true, // Better open performance on mobile
        }}
        sx={{
          display: { xs: "block", sm: "none" },
          "& .MuiDrawer-paper": {
            boxSizing: "border-box",
            width: 250,
            bgcolor: "#050816",
            padding: 0,
            margin: 0,
            overflow: "hidden",
          },
        }}
      >
        {drawer}
      </Drawer>
    </AppBar>
  );
};

export default Navbar;
