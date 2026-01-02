"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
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
  Paper,
  Chip,
  useTheme,
  useMediaQuery,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
} from "@mui/material";
import {
  Storage as StorageIcon,
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
  Refresh as RefreshIcon,
  TableChart as TableChartIcon,
  TrendingUp as TrendingUpIcon,
  People as PeopleIcon,
  Message as MessageIcon,
  Visibility as VisibilityIcon,
  PersonAdd as PersonAddIcon,
  ChevronRight as ChevronRightIcon,
} from "@mui/icons-material";
import { hasPermission } from "@/lib/permissions";
import Link from "next/link";

interface DatabaseStatus {
  connection: {
    status: "connected" | "disconnected" | "error";
    responseTime: number;
    timestamp: string;
  };
  database: {
    size: string | null;
    sizeBytes: number;
    provider: string;
    url: string;
  };
  pool: {
    activeConnections: number;
    idleConnections: number;
    totalConnections: number;
  };
  tables: Record<string, { count: number; size?: string }>;
  activity: {
    last24Hours: {
      newLeads: number;
      newMessages: number;
      newPageViews: number;
      newUsers: number;
    };
  };
}

export default function DatabasePage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dbStatus, setDbStatus] = useState<DatabaseStatus | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const refreshIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const fetchDatabaseStatus = useCallback(async (showLoading = true, isSilentRefresh = false) => {
    try {
      if (showLoading) {
        setLoading(true);
      } else if (isSilentRefresh) {
        setIsRefreshing(true);
      }
      setError("");
      const res = await fetch("/api/admin/database/status", {
        credentials: "include",
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || "Failed to fetch database status");
      }

      const data = await res.json();
      setDbStatus(data);
      setLastUpdated(new Date());
    } catch (err: any) {
      setError(err.message || "Failed to load database status");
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
    if (!hasPermission(userRole, "canViewDatabase")) {
      router.push("/admin");
      return;
    }

    // Initial fetch
    fetchDatabaseStatus();

    // Set up auto-refresh every 30 seconds
    refreshIntervalRef.current = setInterval(() => {
      fetchDatabaseStatus(false, true);
    }, 30000);

    return () => {
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
        refreshIntervalRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, session?.user?.role, fetchDatabaseStatus]);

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

  if (!dbStatus) {
    return null;
  }

  const StatCard = ({
    title,
    value,
    subtitle,
    icon,
    color,
  }: {
    title: string;
    value: string | number;
    subtitle?: string;
    icon: React.ReactNode;
    color: string;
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
              Database Management
            </Typography>
          </Box>
        </Box>

        {/* Header */}
        <Box sx={{ mb: 4 }}>
          <Box
            sx={{
              display: "flex",
              flexDirection: { xs: "column", sm: "row" },
              gap: { xs: 2, sm: 3 },
              mb: 2,
            }}
          >
            {/* Icon and Title Section */}
            <Box
              sx={{
                display: "flex",
                alignItems: { xs: "flex-start", sm: "center" },
                gap: 2,
                flex: 1,
                minWidth: 0,
              }}
            >
              <Box
                sx={{
                  width: { xs: 48, sm: 56 },
                  height: { xs: 48, sm: 56 },
                  borderRadius: 2,
                  background: "linear-gradient(135deg, #10B981 0%, #34D399 100%)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: "0 4px 16px rgba(16, 185, 129, 0.4)",
                  flexShrink: 0,
                }}
              >
                <StorageIcon sx={{ fontSize: { xs: 28, sm: 32 }, color: "#fff" }} />
              </Box>
              <Box sx={{ minWidth: 0, flex: 1, overflow: "hidden" }}>
                <Typography
                  variant="h4"
                  sx={{
                    fontWeight: 700,
                    color: "#fff",
                    mb: 0.5,
                    fontSize: { xs: "1.5rem", sm: "1.75rem", md: "2rem" },
                    lineHeight: 1.2,
                    wordBreak: "break-word",
                  }}
                >
                  Database Management
                </Typography>
                <Typography
                  variant="body2"
                  sx={{
                    color: "#9ca3af",
                    fontSize: { xs: "0.875rem", sm: "0.9375rem" },
                    lineHeight: 1.4,
                    wordBreak: "break-word",
                  }}
                >
                  Monitor database health, statistics, and performance
                </Typography>
              </Box>
            </Box>

            {/* Status and Updated Section */}
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1.5,
                flexShrink: 0,
                justifyContent: { xs: "flex-start", sm: "flex-end" },
                width: { xs: "100%", sm: "auto" },
                pt: { xs: 0, sm: 0 },
              }}
            >
              {isRefreshing && (
                <CircularProgress
                  size={20}
                  sx={{
                    color: "#10B981",
                    flexShrink: 0,
                  }}
                />
              )}
              {lastUpdated && (
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 0.5,
                    px: { xs: 1, sm: 0 },
                    py: { xs: 0.5, sm: 0 },
                    borderRadius: 1,
                    bgcolor: { xs: "rgba(255, 255, 255, 0.05)", sm: "transparent" },
                  }}
                >
                  <Typography
                    variant="caption"
                    sx={{
                      color: "#6b7280",
                      fontSize: { xs: "0.7rem", sm: "0.75rem" },
                      whiteSpace: "nowrap",
                    }}
                  >
                    <Box
                      component="span"
                      sx={{
                        display: { xs: "none", sm: "inline" },
                      }}
                    >
                      Updated{" "}
                    </Box>
                    <Box
                      component="span"
                      sx={{
                        display: { xs: "inline", sm: "none" },
                      }}
                    >
                      Upd.{" "}
                    </Box>
                    {lastUpdated.toLocaleTimeString()}
                  </Typography>
                </Box>
              )}
            </Box>
          </Box>
        </Box>

        {/* Connection Status */}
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
            Connection Status
          </Typography>
          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={12} sm={6} md={4}>
              <Paper
                sx={{
                  p: 3,
                  bgcolor: "#1a1a24",
                  border: `1px solid ${
                    dbStatus.connection.status === "connected"
                      ? "rgba(16, 185, 129, 0.3)"
                      : "rgba(239, 68, 68, 0.3)"
                  }`,
                  borderRadius: 2,
                }}
              >
                <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 2 }}>
                  {dbStatus.connection.status === "connected" ? (
                    <CheckCircleIcon sx={{ color: "#10B981", fontSize: 32 }} />
                  ) : (
                    <ErrorIcon sx={{ color: "#EF4444", fontSize: 32 }} />
                  )}
                  <Box>
                    <Typography variant="h6" sx={{ color: "#fff", fontWeight: 700, mb: 0.5 }}>
                      {dbStatus.connection.status === "connected" ? "Connected" : "Disconnected"}
                    </Typography>
                    <Typography variant="body2" sx={{ color: "#9ca3af" }}>
                      Response Time: {dbStatus.connection.responseTime}ms
                    </Typography>
                  </Box>
                </Box>
                <Chip
                  label={dbStatus.database.provider}
                  size="small"
                  sx={{
                    bgcolor: "rgba(16, 185, 129, 0.2)",
                    color: "#10B981",
                    fontWeight: 600,
                  }}
                />
              </Paper>
            </Grid>
            <Grid item xs={12} sm={6} md={4}>
              <StatCard
                title="Database Size"
                value={dbStatus.database.size || "Unknown"}
                subtitle={dbStatus.database.url}
                icon={<StorageIcon />}
                color="#3B82F6"
              />
            </Grid>
            <Grid item xs={12} sm={6} md={4}>
              <Paper
                sx={{
                  p: 3,
                  bgcolor: "#1a1a24",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  borderRadius: 2,
                }}
              >
                <Typography variant="body2" sx={{ color: "#9ca3af", mb: 1.5 }}>
                  Connection Pool
                </Typography>
                <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                  <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                    <Typography variant="body2" sx={{ color: "#fff" }}>
                      Active:
                    </Typography>
                    <Typography variant="body2" sx={{ color: "#10B981", fontWeight: 600 }}>
                      {dbStatus.pool.activeConnections}
                    </Typography>
                  </Box>
                  <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                    <Typography variant="body2" sx={{ color: "#fff" }}>
                      Idle:
                    </Typography>
                    <Typography variant="body2" sx={{ color: "#9ca3af", fontWeight: 600 }}>
                      {dbStatus.pool.idleConnections}
                    </Typography>
                  </Box>
                  <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                    <Typography variant="body2" sx={{ color: "#fff" }}>
                      Total:
                    </Typography>
                    <Typography variant="body2" sx={{ color: "#fff", fontWeight: 600 }}>
                      {dbStatus.pool.totalConnections}
                    </Typography>
                  </Box>
                </Box>
              </Paper>
            </Grid>
          </Grid>
        </Box>

        {/* Table Statistics */}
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
            Table Statistics
          </Typography>
          <TableContainer
            component={Paper}
            sx={{
              bgcolor: "#1a1a24",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              borderRadius: 2,
            }}
          >
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ color: "#9ca3af", fontWeight: 600 }}>Table Name</TableCell>
                  <TableCell align="right" sx={{ color: "#9ca3af", fontWeight: 600 }}>
                    Record Count
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {Object.entries(dbStatus.tables).map(([table, stats]) => (
                  <TableRow key={table} sx={{ "&:hover": { bgcolor: "rgba(255, 255, 255, 0.05)" } }}>
                    <TableCell sx={{ color: "#fff" }}>
                      <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                        <TableChartIcon sx={{ fontSize: 18, color: "#6b7280" }} />
                        {table.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())}
                      </Box>
                    </TableCell>
                    <TableCell align="right" sx={{ color: "#fff", fontWeight: 600 }}>
                      {stats.count.toLocaleString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>

        {/* Recent Activity */}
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
            Recent Activity (Last 24 Hours)
          </Typography>
          <Grid container spacing={2}>
            <Grid item xs={6} sm={3}>
              <StatCard
                title="New Leads"
                value={dbStatus.activity.last24Hours.newLeads}
                icon={<PeopleIcon />}
                color="#FF9900"
              />
            </Grid>
            <Grid item xs={6} sm={3}>
              <StatCard
                title="New Messages"
                value={dbStatus.activity.last24Hours.newMessages}
                icon={<MessageIcon />}
                color="#25D366"
              />
            </Grid>
            <Grid item xs={6} sm={3}>
              <StatCard
                title="Page Views"
                value={dbStatus.activity.last24Hours.newPageViews}
                icon={<VisibilityIcon />}
                color="#8B5CF6"
              />
            </Grid>
            <Grid item xs={6} sm={3}>
              <StatCard
                title="New Users"
                value={dbStatus.activity.last24Hours.newUsers}
                icon={<PersonAddIcon />}
                color="#3B82F6"
              />
            </Grid>
          </Grid>
        </Box>
      </Container>
    </Box>
  );
}

