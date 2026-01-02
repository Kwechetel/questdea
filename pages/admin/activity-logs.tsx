"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import {
  Container,
  Typography,
  Box,
  Card,
  CardContent,
  CircularProgress,
  Alert,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  TextField,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  Chip,
  useTheme,
  useMediaQuery,
  IconButton,
  Tooltip,
  Button,
} from "@mui/material";
import {
  History as HistoryIcon,
  Search as SearchIcon,
  FilterList as FilterListIcon,
  Refresh as RefreshIcon,
  Person as PersonIcon,
  CalendarToday as CalendarTodayIcon,
  ChevronRight as ChevronRightIcon,
} from "@mui/icons-material";
import { hasPermission } from "@/lib/permissions";
import Link from "next/link";

// Define all activity types (fallback for when Prisma client hasn't been regenerated)
const ACTIVITY_TYPES = {
  USER_LOGIN: "USER_LOGIN",
  USER_LOGOUT: "USER_LOGOUT",
  USER_CREATED: "USER_CREATED",
  USER_UPDATED: "USER_UPDATED",
  USER_DELETED: "USER_DELETED",
  LEAD_CREATED: "LEAD_CREATED",
  LEAD_UPDATED: "LEAD_UPDATED",
  LEAD_DELETED: "LEAD_DELETED",
  LEAD_STATUS_CHANGED: "LEAD_STATUS_CHANGED",
  CASE_STUDY_CREATED: "CASE_STUDY_CREATED",
  CASE_STUDY_UPDATED: "CASE_STUDY_UPDATED",
  CASE_STUDY_DELETED: "CASE_STUDY_DELETED",
  CASE_STUDY_PUBLISHED: "CASE_STUDY_PUBLISHED",
  CASE_STUDY_UNPUBLISHED: "CASE_STUDY_UNPUBLISHED",
  INSIGHT_CREATED: "INSIGHT_CREATED",
  INSIGHT_UPDATED: "INSIGHT_UPDATED",
  INSIGHT_DELETED: "INSIGHT_DELETED",
  INSIGHT_PUBLISHED: "INSIGHT_PUBLISHED",
  INSIGHT_UNPUBLISHED: "INSIGHT_UNPUBLISHED",
  TEAM_MEMBER_CREATED: "TEAM_MEMBER_CREATED",
  TEAM_MEMBER_UPDATED: "TEAM_MEMBER_UPDATED",
  TEAM_MEMBER_DELETED: "TEAM_MEMBER_DELETED",
  WHATSAPP_MESSAGE_SENT: "WHATSAPP_MESSAGE_SENT",
  WHATSAPP_MESSAGE_EDITED: "WHATSAPP_MESSAGE_EDITED",
  WHATSAPP_CONTACT_ARCHIVED: "WHATSAPP_CONTACT_ARCHIVED",
  WHATSAPP_CONTACT_UNARCHIVED: "WHATSAPP_CONTACT_UNARCHIVED",
  WHATSAPP_CONTACT_PINNED: "WHATSAPP_CONTACT_PINNED",
  WHATSAPP_CONTACT_UNPINNED: "WHATSAPP_CONTACT_UNPINNED",
  SETTINGS_UPDATED: "SETTINGS_UPDATED",
  BACKUP_CREATED: "BACKUP_CREATED",
  BACKUP_DELETED: "BACKUP_DELETED",
  PASSWORD_CHANGED: "PASSWORD_CHANGED",
} as const;

// Use the fallback ActivityType (will be replaced by Prisma enum after migration)
const ActivityType = ACTIVITY_TYPES;

interface ActivityLog {
  id: string;
  userId: string | null;
  userName: string | null;
  userEmail: string | null;
  activityType: string;
  description: string;
  metadata: any;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export default function ActivityLogsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 50,
    total: 0,
    totalPages: 0,
  });
  const [filters, setFilters] = useState({
    activityType: "all",
    userId: "all",
    startDate: "",
    endDate: "",
    search: "",
  });
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const refreshIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const fetchLogs = useCallback(async (showLoading = true, isSilentRefresh = false) => {
    try {
      if (showLoading) {
        setLoading(true);
      } else if (isSilentRefresh) {
        setIsRefreshing(true);
      }
      setError("");

      const params = new URLSearchParams({
        page: pagination.page.toString(),
        limit: pagination.limit.toString(),
        ...(filters.activityType !== "all" && { activityType: filters.activityType }),
        ...(filters.userId !== "all" && { userId: filters.userId }),
        ...(filters.startDate && { startDate: filters.startDate }),
        ...(filters.endDate && { endDate: filters.endDate }),
        ...(filters.search && { search: filters.search }),
      });

      const res = await fetch(`/api/admin/activity-logs?${params.toString()}`, {
        credentials: "include",
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || "Failed to fetch activity logs");
      }

      const data = await res.json();
      setLogs(data.logs);
      setPagination(data.pagination);
      setLastUpdated(new Date());
    } catch (err: any) {
      setError(err.message || "Failed to load activity logs");
    } finally {
      if (showLoading) {
        setLoading(false);
      } else if (isSilentRefresh) {
        setIsRefreshing(false);
      }
    }
  }, [pagination.page, pagination.limit, filters]);

  useEffect(() => {
    if (status === "loading") return;

    if (status === "unauthenticated") {
      router.push("/admin-access");
      return;
    }

    const userRole = session?.user?.role as any;
    if (!hasPermission(userRole, "canViewActivityLogs")) {
      router.push("/admin");
      return;
    }

    // Initial fetch
    fetchLogs();

    // Set up auto-refresh every 30 seconds
    refreshIntervalRef.current = setInterval(() => {
      fetchLogs(false, true);
    }, 30000);

    return () => {
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
        refreshIntervalRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, session?.user?.role, fetchLogs]);

  const handleFilterChange = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPagination((prev) => ({ ...prev, page: 1 })); // Reset to first page
  };

  const handlePageChange = (_event: unknown, newPage: number) => {
    setPagination((prev) => ({ ...prev, page: newPage + 1 }));
  };

  const handleRowsPerPageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setPagination((prev) => ({
      ...prev,
      limit: parseInt(event.target.value, 10),
      page: 1,
    }));
  };

  useEffect(() => {
    fetchLogs();
  }, [pagination.page, pagination.limit, filters, fetchLogs]);

  const getActivityTypeColor = (type: string): string => {
    if (type.includes("CREATED")) return "#10B981";
    if (type.includes("UPDATED") || type.includes("CHANGED")) return "#3B82F6";
    if (type.includes("DELETED")) return "#EF4444";
    if (type.includes("LOGIN")) return "#10B981";
    if (type.includes("LOGOUT")) return "#6B7280";
    if (type.includes("PUBLISHED")) return "#8B5CF6";
    return "#9ca3af";
  };

  const formatActivityType = (type: string): string => {
    return type
      .split("_")
      .map((word) => word.charAt(0) + word.slice(1).toLowerCase())
      .join(" ");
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
              Activity Log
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
                  background: "linear-gradient(135deg, #F59E0B 0%, #FBBF24 100%)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: "0 4px 16px rgba(245, 158, 11, 0.4)",
                  flexShrink: 0,
                }}
              >
                <HistoryIcon sx={{ fontSize: { xs: 28, sm: 32 }, color: "#fff" }} />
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
                  Activity Log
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
                  Track all admin actions and system events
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
                    color: "#F59E0B",
                    flexShrink: 0,
                  }}
                />
              )}
              <Tooltip title="Refresh">
                <IconButton
                  onClick={() => fetchLogs(false, true)}
                  sx={{
                    color: "#F59E0B",
                    flexShrink: 0,
                    "&:hover": {
                      bgcolor: "rgba(245, 158, 11, 0.1)",
                    },
                  }}
                >
                  <RefreshIcon />
                </IconButton>
              </Tooltip>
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

        {/* Filters */}
        <Card
          sx={{
            bgcolor: "#1a1a24",
            border: "1px solid rgba(255, 255, 255, 0.1)",
            borderRadius: 2,
            mb: 3,
          }}
        >
          <CardContent>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 2 }}>
              <FilterListIcon sx={{ color: "#F59E0B", fontSize: 20 }} />
              <Typography variant="h6" sx={{ color: "#fff", fontWeight: 600 }}>
                Filters
              </Typography>
            </Box>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(4, 1fr)" },
                gap: 2,
              }}
            >
              <TextField
                label="Search"
                value={filters.search}
                onChange={(e) => handleFilterChange("search", e.target.value)}
                placeholder="Search description, user name, or email..."
                InputProps={{
                  startAdornment: <SearchIcon sx={{ color: "#9ca3af", mr: 1, fontSize: 20 }} />,
                }}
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
              <FormControl fullWidth>
                <InputLabel sx={{ color: "#9ca3af" }}>Activity Type</InputLabel>
                <Select
                  value={filters.activityType}
                  onChange={(e) => handleFilterChange("activityType", e.target.value)}
                  label="Activity Type"
                  sx={{
                    bgcolor: "rgba(255, 255, 255, 0.05)",
                    color: "#fff",
                    "& .MuiOutlinedInput-notchedOutline": {
                      borderColor: "rgba(255, 255, 255, 0.1)",
                    },
                    "&:hover .MuiOutlinedInput-notchedOutline": {
                      borderColor: "rgba(255, 255, 255, 0.2)",
                    },
                    "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
                      borderColor: "#F59E0B",
                    },
                    "& .MuiSvgIcon-root": {
                      color: "#9ca3af",
                    },
                  }}
                >
                  <MenuItem value="all">All Types</MenuItem>
                  {Object.values(ActivityType).map((type) => (
                    <MenuItem key={type} value={type}>
                      {formatActivityType(type)}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <TextField
                label="Start Date"
                type="date"
                value={filters.startDate}
                onChange={(e) => handleFilterChange("startDate", e.target.value)}
                InputLabelProps={{ shrink: true }}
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
                label="End Date"
                type="date"
                value={filters.endDate}
                onChange={(e) => handleFilterChange("endDate", e.target.value)}
                InputLabelProps={{ shrink: true }}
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

        {/* Activity Logs Table */}
        <Card
          sx={{
            bgcolor: "#1a1a24",
            border: "1px solid rgba(255, 255, 255, 0.1)",
            borderRadius: 2,
            overflow: "hidden",
          }}
        >
          <CardContent sx={{ p: 0 }}>
            <TableContainer
              sx={{
                overflowX: "auto",
                "&::-webkit-scrollbar": {
                  height: "8px",
                },
                "&::-webkit-scrollbar-track": {
                  bgcolor: "rgba(255, 255, 255, 0.05)",
                },
                "&::-webkit-scrollbar-thumb": {
                  bgcolor: "rgba(255, 255, 255, 0.2)",
                  borderRadius: "4px",
                  "&:hover": {
                    bgcolor: "rgba(255, 255, 255, 0.3)",
                  },
                },
              }}
            >
              <Table sx={{ minWidth: 650 }}>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ color: "#9ca3af", fontWeight: 600, whiteSpace: "nowrap" }}>
                      Time
                    </TableCell>
                    <TableCell sx={{ color: "#9ca3af", fontWeight: 600, whiteSpace: "nowrap" }}>
                      User
                    </TableCell>
                    <TableCell sx={{ color: "#9ca3af", fontWeight: 600, whiteSpace: "nowrap" }}>
                      Activity
                    </TableCell>
                    <TableCell sx={{ color: "#9ca3af", fontWeight: 600 }}>Description</TableCell>
                    <TableCell
                      sx={{
                        color: "#9ca3af",
                        fontWeight: 600,
                        whiteSpace: "nowrap",
                        display: { xs: "none", md: "table-cell" },
                      }}
                    >
                      IP Address
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {logs.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} align="center" sx={{ color: "#9ca3af", py: 4 }}>
                        No activity logs found
                      </TableCell>
                    </TableRow>
                  ) : (
                    logs.map((log) => (
                      <TableRow
                        key={log.id}
                        sx={{
                          "&:hover": { bgcolor: "rgba(255, 255, 255, 0.05)" },
                        }}
                      >
                        <TableCell sx={{ color: "#fff", whiteSpace: "nowrap" }}>
                          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                            <CalendarTodayIcon
                              sx={{ fontSize: 16, color: "#6b7280", display: { xs: "none", sm: "block" } }}
                            />
                            <Typography
                              variant="body2"
                              sx={{
                                fontSize: { xs: "0.75rem", sm: "0.875rem" },
                              }}
                            >
                              {new Date(log.createdAt).toLocaleString()}
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell sx={{ color: "#fff", whiteSpace: "nowrap" }}>
                          {log.userName ? (
                            <Box>
                              <Typography
                                variant="body2"
                                sx={{
                                  fontWeight: 600,
                                  fontSize: { xs: "0.75rem", sm: "0.875rem" },
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  maxWidth: { xs: "100px", sm: "none" },
                                }}
                              >
                                {log.userName}
                              </Typography>
                              {log.userEmail && (
                                <Typography
                                  variant="caption"
                                  sx={{
                                    color: "#6b7280",
                                    fontSize: { xs: "0.7rem", sm: "0.75rem" },
                                    display: "block",
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                    maxWidth: { xs: "100px", sm: "none" },
                                  }}
                                >
                                  {log.userEmail}
                                </Typography>
                              )}
                            </Box>
                          ) : (
                            <Typography
                              variant="body2"
                              sx={{ color: "#6b7280", fontSize: { xs: "0.75rem", sm: "0.875rem" } }}
                            >
                              System
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell sx={{ whiteSpace: "nowrap" }}>
                          <Chip
                            label={formatActivityType(log.activityType)}
                            size="small"
                            sx={{
                              bgcolor: `${getActivityTypeColor(log.activityType)}20`,
                              color: getActivityTypeColor(log.activityType),
                              fontWeight: 600,
                              fontSize: { xs: "0.65rem", sm: "0.75rem" },
                              height: { xs: 20, sm: 24 },
                            }}
                          />
                        </TableCell>
                        <TableCell
                          sx={{
                            color: "#fff",
                            maxWidth: { xs: "200px", sm: "300px", md: "400px" },
                            wordBreak: "break-word",
                            overflowWrap: "break-word",
                          }}
                        >
                          <Typography
                            variant="body2"
                            sx={{
                              fontSize: { xs: "0.75rem", sm: "0.875rem" },
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: { xs: "normal", sm: "nowrap" },
                              display: { xs: "-webkit-box", sm: "block" },
                              WebkitLineClamp: { xs: 2, sm: 1 },
                              WebkitBoxOrient: { xs: "vertical", sm: "horizontal" },
                              maxHeight: { xs: "2.5em", sm: "none" },
                            }}
                            title={log.description}
                          >
                            {log.description}
                          </Typography>
                        </TableCell>
                        <TableCell
                          sx={{
                            color: "#6b7280",
                            fontSize: { xs: "0.7rem", sm: "0.875rem" },
                            display: { xs: "none", md: "table-cell" },
                            whiteSpace: "nowrap",
                          }}
                        >
                          {log.ipAddress || "N/A"}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
            <TablePagination
              component="div"
              count={pagination.total}
              page={pagination.page - 1}
              onPageChange={handlePageChange}
              rowsPerPage={pagination.limit}
              onRowsPerPageChange={handleRowsPerPageChange}
              rowsPerPageOptions={[25, 50, 100]}
              sx={{
                color: "#fff",
                borderTop: "1px solid rgba(255, 255, 255, 0.1)",
                "& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows": {
                  color: "#fff",
                },
                "& .MuiIconButton-root": {
                  color: "#F59E0B",
                  "&:disabled": {
                    color: "#6b7280",
                  },
                },
              }}
            />
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
}

