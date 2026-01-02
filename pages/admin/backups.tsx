"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { hasPermission } from "@/lib/permissions";
import {
  Container,
  Typography,
  Box,
  Paper,
  Button,
  CircularProgress,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Snackbar,
  useTheme,
} from "@mui/material";
import {
  ArrowBack as ArrowBackIcon,
  Backup as BackupIcon,
  Download as DownloadIcon,
  Delete as DeleteIcon,
  Refresh as RefreshIcon,
  CheckCircle as CheckCircleIcon,
  Schedule as ScheduleIcon,
  Restore as RestoreIcon,
  Settings as SettingsIcon,
  AutoAwesome as AutoAwesomeIcon,
  Storage as StorageIcon,
  Info as InfoIcon,
  Security as SecurityIcon,
} from "@mui/icons-material";
import {
  Switch,
  FormControlLabel,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Divider,
  Card,
  CardContent,
  Grid,
  Stack,
  Tooltip,
} from "@mui/material";

interface Backup {
  filename: string;
  size: number;
  sizeBytes: number;
  createdAt: string;
  modifiedAt: string;
  isCompressed: boolean;
  isJson?: boolean;
}

export default function AdminBackupsPage() {
  const { data: session, status } = useSession();
  const theme = useTheme();
  const [backups, setBackups] = useState<Backup[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    filename: string | null;
  }>({ open: false, filename: null });
  const [restoreDialog, setRestoreDialog] = useState<{
    open: boolean;
    filename: string | null;
  }>({ open: false, filename: null });
  const [restoring, setRestoring] = useState(false);
  const [clearExisting, setClearExisting] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [autoBackupEnabled, setAutoBackupEnabled] = useState(false);
  const [autoBackupSchedule, setAutoBackupSchedule] = useState("daily");
  const [autoBackupTime, setAutoBackupTime] = useState("02:00");
  const [settingsDialog, setSettingsDialog] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [lastRefreshTime, setLastRefreshTime] = useState<Date | null>(null);

  useEffect(() => {
    if (status === "loading") {
      setCheckingSession(true);
      return;
    }

    if (status === "unauthenticated") {
      window.location.href = "/admin-access";
      return;
    }

    const userRole = session?.user?.role as any;
    if (status === "authenticated" && !hasPermission(userRole, "canViewBackups")) {
      window.location.href = "/admin-access";
      return;
    }

    setCheckingSession(false);
  }, [status, session]);

  // Memoize fetchBackups to prevent stale closures in setInterval
  const fetchBackups = useCallback(async (showLoading = false) => {
    try {
      if (showLoading) {
        setLoading(true);
      }
      setError("");
      const res = await fetch("/api/backups", {
        credentials: "include",
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || "Failed to fetch backups");
      }
      const data = await res.json();
      setBackups(data);
      setLastRefreshTime(new Date()); // Update last refresh time
      
      // Debug log in development
      if (process.env.NODE_ENV === "development" && !showLoading) {
        console.log("🔄 Auto-refresh: Backups list updated", new Date().toLocaleTimeString());
      }
    } catch (err: any) {
      // Only show error on manual refresh, not auto-refresh
      if (showLoading) {
        setError(err.message || "Failed to load backups");
      } else {
        // Silent error for auto-refresh, but log in development
        if (process.env.NODE_ENV === "development") {
          console.warn("Auto-refresh error (silent):", err.message);
        }
      }
    } finally {
      if (showLoading) {
        setLoading(false);
      }
    }
  }, []); // Empty deps since we only use setters

  // Load backup settings from API
  const fetchBackupSettings = useCallback(async () => {
    try {
      const res = await fetch("/api/settings/backup", {
        credentials: "include",
      });
      if (res.ok) {
        const data = await res.json();
        setAutoBackupEnabled(data.enabled || false);
        setAutoBackupSchedule(data.schedule || "daily");
        setAutoBackupTime(data.time || "02:00");
      } else {
        // Fallback to localStorage if API fails
        const savedEnabled = localStorage.getItem("autoBackupEnabled") === "true";
        const savedSchedule = localStorage.getItem("autoBackupSchedule") || "daily";
        const savedTime = localStorage.getItem("autoBackupTime") || "02:00";
        setAutoBackupEnabled(savedEnabled);
        setAutoBackupSchedule(savedSchedule);
        setAutoBackupTime(savedTime);
      }
    } catch (err) {
      // Fallback to localStorage
      const savedEnabled = localStorage.getItem("autoBackupEnabled") === "true";
      const savedSchedule = localStorage.getItem("autoBackupSchedule") || "daily";
      const savedTime = localStorage.getItem("autoBackupTime") || "02:00";
      setAutoBackupEnabled(savedEnabled);
      setAutoBackupSchedule(savedSchedule);
      setAutoBackupTime(savedTime);
    }
  }, []);

  useEffect(() => {
    if (!checkingSession && status === "authenticated") {
      // Load auto-backup settings from API
      fetchBackupSettings();

      // Initial load with loading indicator
      fetchBackups(true);
      
      // Auto-refresh backups list every 5 seconds (silent refresh)
      const interval = setInterval(() => {
        fetchBackups(false); // Silent refresh, no loading indicator
      }, 5000); // Refresh every 5 seconds

      // Debug log in development
      if (process.env.NODE_ENV === "development") {
        console.log("✅ Auto-refresh started: refreshing every 5 seconds");
      }

      return () => {
        clearInterval(interval);
        if (process.env.NODE_ENV === "development") {
          console.log("🛑 Auto-refresh stopped");
        }
      };
    }
  }, [checkingSession, status, fetchBackups, fetchBackupSettings]);

  const handleCreateBackup = async () => {
    try {
      setCreating(true);
      setError("");
      setSuccess("");

      const res = await fetch("/api/backups", {
        method: "POST",
        credentials: "include",
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to create backup");
      }

      const data = await res.json();
      const expectedFilename = data.filename;
      
      // Show initial message
      setSuccess(`Backup started: ${expectedFilename}. Creating...`);

      // Poll for backup to appear in the list
      let attempts = 0;
      const maxAttempts = 30; // 30 attempts = 15 seconds max
      const pollInterval = setInterval(async () => {
        attempts++;
        
        // Refresh backups silently
        try {
          const res = await fetch("/api/backups", {
            credentials: "include",
          });
          if (res.ok) {
            const backups = await res.json();
            const newBackup = backups.find((b: Backup) => b.filename === expectedFilename);
            
            if (newBackup) {
              clearInterval(pollInterval);
              // Update success message with actual backup details
              setSuccess(
                `✅ Backup created: ${newBackup.filename} (${formatSize(newBackup.size)})`
              );
              // Update backups list
              setBackups(backups);
            } else if (attempts >= maxAttempts) {
              clearInterval(pollInterval);
              setSuccess(
                `Backup started: ${expectedFilename}. It may take a moment to appear.`
              );
            }
          }
        } catch (err) {
          // Silent error, just continue polling
        }
      }, 500); // Poll every 500ms

      // Cleanup interval after max attempts
      setTimeout(() => {
        clearInterval(pollInterval);
      }, maxAttempts * 500);
    } catch (err: any) {
      setError(err.message || "Failed to create backup");
    } finally {
      setCreating(false);
    }
  };

  const handleDownload = (filename: string) => {
    const url = `/api/backups/download?filename=${encodeURIComponent(filename)}`;
    window.open(url, "_blank");
  };

  const handleDeleteClick = (filename: string) => {
    setDeleteDialog({ open: true, filename });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteDialog.filename) return;

    try {
      setError("");
      const res = await fetch(
        `/api/backups?filename=${encodeURIComponent(deleteDialog.filename)}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to delete backup");
      }

      setSuccess("Backup deleted successfully");
      setDeleteDialog({ open: false, filename: null });
      fetchBackups(false); // Silent refresh after delete
    } catch (err: any) {
      setError(err.message || "Failed to delete backup");
      setDeleteDialog({ open: false, filename: null });
    }
  };

  const handleRestoreClick = (filename: string) => {
    // Only allow restoring JSON backups
    if (!filename.endsWith(".json")) {
      setError("Only JSON backups can be restored. SQL backups require manual restoration.");
      return;
    }
    setRestoreDialog({ open: true, filename });
  };

  const handleRestoreConfirm = async () => {
    if (!restoreDialog.filename) return;

    try {
      setRestoring(true);
      setError("");
      setSuccess("");

      const res = await fetch("/api/backups/restore", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          filename: restoreDialog.filename,
          clearExisting: clearExisting,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to restore backup");
      }

      const data = await res.json();
      const results = data.results || {};
      const summary = Object.entries(results)
        .filter(([_, count]: [string, any]) => count > 0)
        .map(([key, count]: [string, any]) => `${key}: ${count}`)
        .join(", ");

      setSuccess(
        `Backup restored successfully! ${summary || "No data restored."}`
      );
      setRestoreDialog({ open: false, filename: null });
      setClearExisting(false);
      
      // Refresh after a delay to show updated data
      setTimeout(() => {
        fetchBackups(false);
      }, 1000);
    } catch (err: any) {
      setError(err.message || "Failed to restore backup");
    } finally {
      setRestoring(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatSize = (sizeMB: number) => {
    if (sizeMB < 1) {
      return `${(sizeMB * 1024).toFixed(0)} KB`;
    }
    return `${sizeMB.toFixed(2)} MB`;
  };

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
  if (!hasPermission(userRole, "canViewBackups")) {
    return (
      <Container maxWidth="lg" sx={{ py: 8 }}>
        <Alert severity="error">Access denied. You don't have permission to view backups.</Alert>
      </Container>
    );
  }

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "#0a0a0f", pt: "80px", pb: 10 }}>
      <Container maxWidth="lg" sx={{ py: 4 }}>
        {/* Header */}
        <Box sx={{ mb: 4, display: "flex", alignItems: "center", gap: 2 }}>
          <Button
            component={Link}
            href="/admin"
            startIcon={<ArrowBackIcon />}
            sx={{
              color: "#9ca3af",
              "&:hover": {
                bgcolor: "rgba(255, 255, 255, 0.05)",
              },
            }}
          >
            Back to Dashboard
          </Button>
        </Box>

        <Box sx={{ mb: 4, textAlign: "center" }}>
          <Box
            sx={{
              width: 80,
              height: 80,
              borderRadius: "50%",
              background: "linear-gradient(135deg, #3B82F6 0%, #60A5FA 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              mx: "auto",
              mb: 3,
              boxShadow: "0 8px 32px rgba(59, 130, 246, 0.3)",
            }}
          >
            <BackupIcon sx={{ fontSize: 48, color: "#fff" }} />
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
            Database Backups
          </Typography>
          <Typography variant="h6" sx={{ color: "#9ca3af", maxWidth: "600px", mx: "auto" }}>
            Create, download, and manage your database backups
          </Typography>
        </Box>

        {/* Statistics Cards */}
        {backups.length > 0 && (
          <Grid container spacing={3} sx={{ mb: 4 }}>
            <Grid item xs={12} sm={6} md={3}>
              <Card
                sx={{
                  bgcolor: "#1a1a24",
                  border: "1px solid rgba(59, 130, 246, 0.3)",
                  borderRadius: 2,
                  height: "100%",
                }}
              >
                <CardContent>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}>
                    <BackupIcon sx={{ color: "#3B82F6", fontSize: 24 }} />
                    <Typography variant="h6" sx={{ color: "#ffffff", fontWeight: 700 }}>
                      Total Backups
                    </Typography>
                  </Box>
                  <Typography variant="h4" sx={{ color: "#60A5FA", fontWeight: 700 }}>
                    {backups.length}
                  </Typography>
                  <Typography variant="caption" sx={{ color: "#9ca3af" }}>
                    {backups.filter((b) => b.isJson).length} JSON, {backups.filter((b) => !b.isJson).length} SQL
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Card
                sx={{
                  bgcolor: "#1a1a24",
                  border: "1px solid rgba(16, 185, 129, 0.3)",
                  borderRadius: 2,
                  height: "100%",
                }}
              >
                <CardContent>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}>
                    <StorageIcon sx={{ color: "#10b981", fontSize: 24 }} />
                    <Typography variant="h6" sx={{ color: "#ffffff", fontWeight: 700 }}>
                      Total Size
                    </Typography>
                  </Box>
                  <Typography variant="h4" sx={{ color: "#34D399", fontWeight: 700 }}>
                    {formatSize(backups.reduce((sum, b) => sum + b.size, 0))}
                  </Typography>
                  <Typography variant="caption" sx={{ color: "#9ca3af" }}>
                    {backups.reduce((sum, b) => sum + b.sizeBytes, 0).toLocaleString()} bytes
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Card
                sx={{
                  bgcolor: "#1a1a24",
                  border: "1px solid rgba(255, 153, 0, 0.3)",
                  borderRadius: 2,
                  height: "100%",
                }}
              >
                <CardContent>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}>
                    <ScheduleIcon sx={{ color: "#FF9900", fontSize: 24 }} />
                    <Typography variant="h6" sx={{ color: "#ffffff", fontWeight: 700 }}>
                      Last Backup
                    </Typography>
                  </Box>
                  <Typography variant="body1" sx={{ color: "#FFD580", fontWeight: 600, mb: 0.5 }}>
                    {backups.length > 0
                      ? formatDate(backups[0].createdAt)
                      : "Never"}
                  </Typography>
                  <Typography variant="caption" sx={{ color: "#9ca3af" }}>
                    {backups.length > 0
                      ? `${Math.floor((Date.now() - new Date(backups[0].createdAt).getTime()) / (1000 * 60 * 60))} hours ago`
                      : "No backups yet"}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Card
                sx={{
                  bgcolor: "#1a1a24",
                  border: "1px solid rgba(139, 92, 246, 0.3)",
                  borderRadius: 2,
                  height: "100%",
                }}
              >
                <CardContent>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}>
                    <SecurityIcon sx={{ color: "#8B5CF6", fontSize: 24 }} />
                    <Typography variant="h6" sx={{ color: "#ffffff", fontWeight: 700 }}>
                      Backup Version
                    </Typography>
                  </Box>
                  <Typography variant="h4" sx={{ color: "#A78BFA", fontWeight: 700 }}>
                    v1.2
                  </Typography>
                  <Typography variant="caption" sx={{ color: "#9ca3af" }}>
                    14 data types included
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        )}

        {/* Actions */}
        <Box sx={{ mb: 4, display: "flex", gap: 2, justifyContent: "center", flexWrap: "wrap" }}>
          <Button
            variant="contained"
            startIcon={creating ? <CircularProgress size={20} /> : <BackupIcon />}
            onClick={handleCreateBackup}
            disabled={creating}
            sx={{
              background: "linear-gradient(135deg, #3B82F6 0%, #60A5FA 100%)",
              color: "#fff",
              fontWeight: 700,
              px: 4,
              py: 1.5,
              "&:hover": {
                background: "linear-gradient(135deg, #60A5FA 0%, #3B82F6 100%)",
                boxShadow: "0 4px 16px rgba(59, 130, 246, 0.4)",
              },
              "&:disabled": {
                background: "rgba(59, 130, 246, 0.3)",
              },
            }}
          >
            {creating ? "Creating Backup..." : "Create New Backup"}
          </Button>
          <Button
            variant="outlined"
            startIcon={autoBackupEnabled ? <AutoAwesomeIcon /> : <SettingsIcon />}
            onClick={() => setSettingsDialog(true)}
            sx={{
              borderColor: autoBackupEnabled ? "#10b981" : "#3B82F6",
              color: autoBackupEnabled ? "#10b981" : "#3B82F6",
              fontWeight: 600,
              px: 4,
              py: 1.5,
              "&:hover": {
                borderColor: autoBackupEnabled ? "#059669" : "#60A5FA",
                color: autoBackupEnabled ? "#059669" : "#60A5FA",
                bgcolor: autoBackupEnabled ? "rgba(16, 185, 129, 0.1)" : "rgba(59, 130, 246, 0.1)",
              },
            }}
          >
            {autoBackupEnabled ? "Auto-Backup: ON" : "Auto-Backup Settings"}
          </Button>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={() => fetchBackups(true)}
            disabled={loading}
            sx={{
              borderColor: "#3B82F6",
              color: "#3B82F6",
              fontWeight: 600,
              px: 4,
              py: 1.5,
              "&:hover": {
                borderColor: "#60A5FA",
                color: "#60A5FA",
                bgcolor: "rgba(59, 130, 246, 0.1)",
              },
            }}
          >
            Refresh
          </Button>
        </Box>

        {/* Auto-refresh indicator */}
        {lastRefreshTime && (
          <Box
            sx={{
              mb: 2,
              textAlign: "center",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 1,
            }}
          >
            <Chip
              icon={<RefreshIcon sx={{ fontSize: 16, color: "#10b981 !important" }} />}
              label={`Auto-refreshing every 5s • Last: ${lastRefreshTime.toLocaleTimeString()}`}
              size="small"
              sx={{
                bgcolor: "rgba(16, 185, 129, 0.1)",
                color: "#10b981",
                border: "1px solid rgba(16, 185, 129, 0.3)",
                fontSize: "0.75rem",
                "& .MuiChip-icon": {
                  color: "#10b981",
                },
              }}
            />
          </Box>
        )}

        {/* Alerts */}
        {error && (
          <Alert
            severity="error"
            onClose={() => setError("")}
            sx={{
              mb: 3,
              bgcolor: "#1a1a24",
              color: "#fff",
              border: "1px solid rgba(255, 0, 0, 0.3)",
            }}
          >
            {error}
          </Alert>
        )}

        {success && (
          <Alert
            severity="success"
            onClose={() => setSuccess("")}
            sx={{
              mb: 3,
              bgcolor: "#1a1a24",
              color: "#fff",
              border: "1px solid rgba(34, 197, 94, 0.3)",
            }}
          >
            {success}
          </Alert>
        )}

        {/* Backups Table */}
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
                <TableCell sx={{ color: "#ffffff", fontWeight: 700 }}>
                  Filename
                </TableCell>
                <TableCell sx={{ color: "#ffffff", fontWeight: 700 }}>
                  Size
                </TableCell>
                <TableCell sx={{ color: "#ffffff", fontWeight: 700 }}>
                  Created
                </TableCell>
                <TableCell sx={{ color: "#ffffff", fontWeight: 700 }}>
                  Type
                </TableCell>
                <TableCell sx={{ color: "#ffffff", fontWeight: 700 }}>
                  Status
                </TableCell>
                <TableCell align="right" sx={{ color: "#ffffff", fontWeight: 700 }}>
                  Actions
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading && backups.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                    <CircularProgress sx={{ color: "#3B82F6" }} />
                  </TableCell>
                </TableRow>
              ) : backups.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 4, color: "#9ca3af" }}>
                    <BackupIcon sx={{ fontSize: 48, mb: 2, opacity: 0.5 }} />
                    <Typography variant="body1">No backups found</Typography>
                    <Typography variant="body2" sx={{ mt: 1 }}>
                      Create your first backup to get started
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                backups.map((backup) => (
                  <TableRow key={backup.filename} hover>
                    <TableCell sx={{ color: "#ffffff" }}>
                      <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                        <BackupIcon sx={{ fontSize: 20, color: "#3B82F6" }} />
                        <Box>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {backup.filename}
                          </Typography>
                          {backup.isCompressed && (
                            <Chip
                              label="Compressed"
                              size="small"
                              sx={{
                                bgcolor: "rgba(59, 130, 246, 0.2)",
                                color: "#60A5FA",
                                fontSize: "0.65rem",
                                height: 18,
                                mt: 0.5,
                              }}
                            />
                          )}
                        </Box>
                      </Box>
                    </TableCell>
                    <TableCell sx={{ color: "#9ca3af" }}>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {formatSize(backup.size)}
                      </Typography>
                      <Typography variant="caption" sx={{ color: "#6b7280", display: "block" }}>
                        {backup.sizeBytes.toLocaleString()} bytes
                      </Typography>
                    </TableCell>
                    <TableCell sx={{ color: "#9ca3af" }}>
                      <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                        <ScheduleIcon sx={{ fontSize: 16, opacity: 0.7 }} />
                        <Box>
                          <Typography variant="body2">
                            {formatDate(backup.createdAt)}
                          </Typography>
                          <Typography variant="caption" sx={{ color: "#6b7280", display: "block" }}>
                            {Math.floor((Date.now() - new Date(backup.createdAt).getTime()) / (1000 * 60 * 60))}h ago
                          </Typography>
                        </Box>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                        {backup.isJson ? (
                          <Tooltip title="JSON format - Can be restored via UI">
                            <Chip
                              label="JSON"
                              size="small"
                              sx={{
                                bgcolor: "rgba(16, 185, 129, 0.2)",
                                color: "#34D399",
                                fontSize: "0.7rem",
                                height: 22,
                                border: "1px solid rgba(16, 185, 129, 0.3)",
                              }}
                            />
                          </Tooltip>
                        ) : (
                          <Tooltip title="SQL format - Requires manual restoration">
                            <Chip
                              label="SQL"
                              size="small"
                              sx={{
                                bgcolor: "rgba(59, 130, 246, 0.2)",
                                color: "#60A5FA",
                                fontSize: "0.7rem",
                                height: 22,
                                border: "1px solid rgba(59, 130, 246, 0.3)",
                              }}
                            />
                          </Tooltip>
                        )}
                        {backup.isJson && (
                          <Tooltip title="Includes all 14 data types (v1.2)">
                            <Chip
                              icon={<InfoIcon sx={{ fontSize: 14 }} />}
                              label="v1.2"
                              size="small"
                              sx={{
                                bgcolor: "rgba(139, 92, 246, 0.2)",
                                color: "#A78BFA",
                                fontSize: "0.65rem",
                                height: 22,
                                border: "1px solid rgba(139, 92, 246, 0.3)",
                              }}
                            />
                          </Tooltip>
                        )}
                      </Stack>
                    </TableCell>
                    <TableCell>
                      <Chip
                        icon={<CheckCircleIcon />}
                        label="Ready"
                        size="small"
                        sx={{
                          bgcolor: "rgba(34, 197, 94, 0.2)",
                          color: "#4ade80",
                          border: "1px solid rgba(34, 197, 94, 0.3)",
                        }}
                      />
                    </TableCell>
                    <TableCell align="right">
                      <Box sx={{ display: "flex", gap: 1, justifyContent: "flex-end" }}>
                        {backup.isJson && (
                          <IconButton
                            size="small"
                            onClick={() => handleRestoreClick(backup.filename)}
                            sx={{
                              color: "#10b981",
                              "&:hover": {
                                bgcolor: "rgba(16, 185, 129, 0.1)",
                              },
                            }}
                            title="Restore backup"
                          >
                            <RestoreIcon />
                          </IconButton>
                        )}
                        <IconButton
                          size="small"
                          onClick={() => handleDownload(backup.filename)}
                          sx={{
                            color: "#3B82F6",
                            "&:hover": {
                              bgcolor: "rgba(59, 130, 246, 0.1)",
                            },
                          }}
                          title="Download backup"
                        >
                          <DownloadIcon />
                        </IconButton>
                        <IconButton
                          size="small"
                          onClick={() => handleDeleteClick(backup.filename)}
                          sx={{
                            color: "#ef4444",
                            "&:hover": {
                              bgcolor: "rgba(239, 68, 68, 0.1)",
                            },
                          }}
                          title="Delete backup"
                        >
                          <DeleteIcon />
                        </IconButton>
                      </Box>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>

        {/* Information Cards */}
        <Grid container spacing={3} sx={{ mt: 4 }}>
          <Grid item xs={12} md={6}>
            <Card
              sx={{
                bgcolor: "#1a1a24",
                border: "1px solid rgba(59, 130, 246, 0.3)",
                borderRadius: 2,
                borderLeft: "4px solid #3B82F6",
                height: "100%",
              }}
            >
              <CardContent>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
                  <InfoIcon sx={{ color: "#3B82F6", fontSize: 24 }} />
                  <Typography variant="h6" sx={{ color: "#ffffff", fontWeight: 700 }}>
                    What's Backed Up
                  </Typography>
                </Box>
                <Typography variant="body2" sx={{ color: "#9ca3af", mb: 1.5 }}>
                  <strong style={{ color: "#60A5FA" }}>Version 1.2</strong> includes all 14 data types:
                </Typography>
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5, mb: 1.5 }}>
                  {[
                    "Users",
                    "Leads",
                    "Clients",
                    "Projects",
                    "Case Studies",
                    "Insights",
                    "Team Members",
                    "WhatsApp",
                    "Pricing Tiers",
                    "Services",
                    "Settings",
                    "Activity Logs",
                    "Page Views",
                  ].map((item) => (
                    <Chip
                      key={item}
                      label={item}
                      size="small"
                      sx={{
                        bgcolor: "rgba(59, 130, 246, 0.1)",
                        color: "#60A5FA",
                        fontSize: "0.7rem",
                        height: 24,
                        border: "1px solid rgba(59, 130, 246, 0.2)",
                      }}
                    />
                  ))}
                </Box>
                <Typography variant="caption" sx={{ color: "#6b7280", fontStyle: "italic" }}>
                  Note: WhatsApp messages, activity logs, and page views are limited to 10,000 most recent records
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={6}>
            <Card
              sx={{
                bgcolor: "#1a1a24",
                border: "1px solid rgba(16, 185, 129, 0.3)",
                borderRadius: 2,
                borderLeft: "4px solid #10b981",
                height: "100%",
              }}
            >
              <CardContent>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
                  <BackupIcon sx={{ color: "#10b981", fontSize: 24 }} />
                  <Typography variant="h6" sx={{ color: "#ffffff", fontWeight: 700 }}>
                    Backup Tips
                  </Typography>
                </Box>
                <Stack spacing={1}>
                  <Typography variant="body2" sx={{ color: "#9ca3af", display: "flex", alignItems: "start", gap: 1 }}>
                    <CheckCircleIcon sx={{ fontSize: 16, color: "#10b981", mt: 0.5, flexShrink: 0 }} />
                    <span>Create backups regularly, especially before major changes</span>
                  </Typography>
                  <Typography variant="body2" sx={{ color: "#9ca3af", display: "flex", alignItems: "start", gap: 1 }}>
                    <CheckCircleIcon sx={{ fontSize: 16, color: "#10b981", mt: 0.5, flexShrink: 0 }} />
                    <span>Download backups to your local machine for extra safety</span>
                  </Typography>
                  <Typography variant="body2" sx={{ color: "#9ca3af", display: "flex", alignItems: "start", gap: 1 }}>
                    <CheckCircleIcon sx={{ fontSize: 16, color: "#10b981", mt: 0.5, flexShrink: 0 }} />
                    <span>Keep at least 7 days of backups for recovery options</span>
                  </Typography>
                  <Typography variant="body2" sx={{ color: "#9ca3af", display: "flex", alignItems: "start", gap: 1 }}>
                    <CheckCircleIcon sx={{ fontSize: 16, color: "#10b981", mt: 0.5, flexShrink: 0 }} />
                    <span>Test restore procedures periodically to ensure backups work</span>
                  </Typography>
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Container>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteDialog.open}
        onClose={() => setDeleteDialog({ open: false, filename: null })}
        PaperProps={{
          sx: {
            bgcolor: "#1a1a24",
            border: "1px solid rgba(255, 255, 255, 0.1)",
          },
        }}
      >
        <DialogTitle sx={{ color: "#ffffff" }}>Delete Backup?</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ color: "#9ca3af" }}>
            Are you sure you want to delete "{deleteDialog.filename}"? This
            action cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ p: 2, borderTop: "1px solid rgba(255, 255, 255, 0.1)" }}>
          <Button
            onClick={() => setDeleteDialog({ open: false, filename: null })}
            sx={{ color: "#9ca3af" }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleDeleteConfirm}
            variant="contained"
            sx={{
              bgcolor: "#ef4444",
              color: "#fff",
              "&:hover": {
                bgcolor: "#dc2626",
              },
            }}
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>

      {/* Restore Confirmation Dialog */}
      <Dialog
        open={restoreDialog.open}
        onClose={() => {
          setRestoreDialog({ open: false, filename: null });
          setClearExisting(false);
        }}
        PaperProps={{
          sx: {
            bgcolor: "#1a1a24",
            border: "1px solid rgba(255, 255, 255, 0.1)",
          },
        }}
      >
        <DialogTitle sx={{ color: "#ffffff", display: "flex", alignItems: "center", gap: 1 }}>
          <RestoreIcon sx={{ color: "#10b981" }} />
          Restore Backup?
        </DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ color: "#9ca3af", mb: 2 }}>
            Are you sure you want to restore from "{restoreDialog.filename}"?
          </DialogContentText>
          <Box
            sx={{
              p: 2,
              bgcolor: "#0a0a0f",
              borderRadius: 1,
              border: "1px solid rgba(255, 255, 255, 0.1)",
              mb: 2,
            }}
          >
            <Typography variant="body2" sx={{ color: "#ffffff", fontWeight: 600, mb: 1 }}>
              ⚠️ Warning
            </Typography>
            <Typography variant="body2" sx={{ color: "#9ca3af", mb: 2 }}>
              Restoring will add data from the backup to your database. If you
              choose to clear existing data, all current data will be deleted
              before restoring.
            </Typography>
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1,
                p: 1.5,
                bgcolor: "rgba(239, 68, 68, 0.1)",
                borderRadius: 1,
                border: "1px solid rgba(239, 68, 68, 0.3)",
              }}
            >
              <input
                type="checkbox"
                id="clearExisting"
                checked={clearExisting}
                onChange={(e) => setClearExisting(e.target.checked)}
                style={{ cursor: "pointer" }}
              />
              <label
                htmlFor="clearExisting"
                style={{
                  color: "#ef4444",
                  cursor: "pointer",
                  fontWeight: 600,
                  fontSize: "0.875rem",
                }}
              >
                Clear all existing data before restoring
              </label>
            </Box>
            <Typography variant="caption" sx={{ color: "#9ca3af", mt: 1, display: "block" }}>
              Note: Users are preserved to maintain admin access. Other data
              will be restored or cleared based on your selection.
            </Typography>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2, borderTop: "1px solid rgba(255, 255, 255, 0.1)" }}>
          <Button
            onClick={() => {
              setRestoreDialog({ open: false, filename: null });
              setClearExisting(false);
            }}
            sx={{ color: "#9ca3af" }}
            disabled={restoring}
          >
            Cancel
          </Button>
          <Button
            onClick={handleRestoreConfirm}
            variant="contained"
            disabled={restoring}
            startIcon={restoring ? <CircularProgress size={16} /> : <RestoreIcon />}
            sx={{
              bgcolor: "#10b981",
              color: "#fff",
              "&:hover": {
                bgcolor: "#059669",
              },
              "&:disabled": {
                bgcolor: "rgba(16, 185, 129, 0.3)",
              },
            }}
          >
            {restoring ? "Restoring..." : "Restore"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Auto-Backup Settings Dialog */}
      <Dialog
        open={settingsDialog}
        onClose={() => setSettingsDialog(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: {
            bgcolor: "#1a1a24",
            border: "1px solid rgba(255, 255, 255, 0.1)",
          },
        }}
      >
        <DialogTitle sx={{ color: "#ffffff", display: "flex", alignItems: "center", gap: 1 }}>
          <SettingsIcon sx={{ color: "#3B82F6" }} />
          Auto-Backup Settings
        </DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            <FormControlLabel
              control={
                <Switch
                  checked={autoBackupEnabled}
                  onChange={(e) => setAutoBackupEnabled(e.target.checked)}
                  sx={{
                    "& .MuiSwitch-switchBase.Mui-checked": {
                      color: "#10b981",
                    },
                    "& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track": {
                      backgroundColor: "#10b981",
                    },
                  }}
                />
              }
              label={
                <Typography sx={{ color: "#ffffff", fontWeight: 600 }}>
                  Enable Automatic Backups
                </Typography>
              }
            />
            <Typography variant="caption" sx={{ color: "#9ca3af", display: "block", mt: 1, mb: 3 }}>
              Automatically create backups on a schedule
            </Typography>

            {autoBackupEnabled && (
              <>
                <Divider sx={{ my: 3, borderColor: "rgba(255, 255, 255, 0.1)" }} />
                
                <FormControl fullWidth sx={{ mb: 3 }}>
                  <InputLabel sx={{ color: "#9ca3af" }}>Schedule</InputLabel>
                  <Select
                    value={autoBackupSchedule}
                    onChange={(e) => setAutoBackupSchedule(e.target.value)}
                    sx={{
                      color: "#ffffff",
                      "& .MuiOutlinedInput-notchedOutline": {
                        borderColor: "rgba(255, 255, 255, 0.1)",
                      },
                      "&:hover .MuiOutlinedInput-notchedOutline": {
                        borderColor: "rgba(255, 255, 255, 0.2)",
                      },
                      "& .MuiSvgIcon-root": {
                        color: "#9ca3af",
                      },
                    }}
                  >
                    <MenuItem value="daily">Daily</MenuItem>
                    <MenuItem value="weekly">Weekly (Sunday)</MenuItem>
                    <MenuItem value="monthly">Monthly (1st of month)</MenuItem>
                  </Select>
                </FormControl>

                <TextField
                  fullWidth
                  type="time"
                  label="Time"
                  value={autoBackupTime}
                  onChange={(e) => setAutoBackupTime(e.target.value)}
                  InputLabelProps={{ sx: { color: "#9ca3af" } }}
                  sx={{
                    mb: 3,
                    "& .MuiOutlinedInput-root": {
                      color: "#ffffff",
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
                  }}
                />

                <Box
                  sx={{
                    p: 2,
                    bgcolor: "#0a0a0f",
                    borderRadius: 1,
                    border: "1px solid rgba(59, 130, 246, 0.3)",
                    mb: 2,
                  }}
                >
                  <Typography variant="body2" sx={{ color: "#ffffff", fontWeight: 600, mb: 1 }}>
                    📋 Current Schedule
                  </Typography>
                  <Typography variant="caption" sx={{ color: "#9ca3af", display: "block", mb: 1 }}>
                    Frequency: <strong style={{ color: "#60A5FA" }}>{autoBackupSchedule === "daily" ? "Daily" : autoBackupSchedule === "weekly" ? "Weekly (Sunday)" : "Monthly (1st)"}</strong>
                  </Typography>
                  <Typography variant="caption" sx={{ color: "#9ca3af", display: "block" }}>
                    Time: <strong style={{ color: "#60A5FA" }}>{autoBackupTime} UTC</strong>
                  </Typography>
                </Box>

                <Box
                  sx={{
                    p: 2,
                    bgcolor: "#0a0a0f",
                    borderRadius: 1,
                    border: "1px solid rgba(59, 130, 246, 0.3)",
                  }}
                >
                  <Typography variant="body2" sx={{ color: "#ffffff", fontWeight: 600, mb: 1 }}>
                    📋 Setup Instructions
                  </Typography>
                  <Typography variant="caption" sx={{ color: "#9ca3af", display: "block", mb: 1 }}>
                    To enable automatic backups, you need to:
                  </Typography>
                  <Typography variant="caption" sx={{ color: "#9ca3af", display: "block", mb: 1 }}>
                    1. Set <code style={{ color: "#60A5FA" }}>CRON_SECRET</code> in your environment variables
                  </Typography>
                  <Typography variant="caption" sx={{ color: "#9ca3af", display: "block", mb: 1 }}>
                    2. For Vercel: Update <code style={{ color: "#60A5FA" }}>vercel.json</code> with your schedule:
                  </Typography>
                  <Box
                    component="pre"
                    sx={{
                      p: 1.5,
                      bgcolor: "#1a1a24",
                      borderRadius: 1,
                      fontSize: "0.75rem",
                      color: "#60A5FA",
                      overflow: "auto",
                      mb: 1,
                      border: "1px solid rgba(59, 130, 246, 0.2)",
                    }}
                  >
                    {`{
  "crons": [{
    "path": "/api/cron/backup",
    "schedule": "${(() => {
                      const [hours, minutes] = autoBackupTime.split(":");
                      if (autoBackupSchedule === "daily") {
                        return `${minutes} ${hours} * * *`;
                      } else if (autoBackupSchedule === "weekly") {
                        return `${minutes} ${hours} * * 0`;
                      } else {
                        return `${minutes} ${hours} 1 * *`;
                      }
                    })()}"
  }]
}`}
                  </Box>
                  <Typography variant="caption" sx={{ color: "#9ca3af", display: "block", mb: 1 }}>
                    3. For external cron services: Call <code style={{ color: "#60A5FA" }}>/api/cron/backup?secret=YOUR_SECRET</code>
                  </Typography>
                  <Typography variant="caption" sx={{ color: "#ef4444", display: "block", mt: 1, fontStyle: "italic" }}>
                    ⚠️ Note: After changing the schedule, update vercel.json and redeploy for changes to take effect.
                  </Typography>
                </Box>
              </>
            )}
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2, borderTop: "1px solid rgba(255, 255, 255, 0.1)" }}>
          <Button
            onClick={() => setSettingsDialog(false)}
            sx={{ color: "#9ca3af" }}
          >
            Cancel
          </Button>
          <Button
            onClick={async () => {
              setSavingSettings(true);
              try {
                // Save settings to database via API
                const res = await fetch("/api/settings/backup", {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                  },
                  credentials: "include",
                  body: JSON.stringify({
                    enabled: autoBackupEnabled,
                    schedule: autoBackupSchedule,
                    time: autoBackupTime,
                  }),
                });

                if (!res.ok) {
                  const errorData = await res.json().catch(() => ({}));
                  throw new Error(errorData.message || "Failed to save settings");
                }

                // Also save to localStorage as backup
                localStorage.setItem("autoBackupEnabled", String(autoBackupEnabled));
                localStorage.setItem("autoBackupSchedule", autoBackupSchedule);
                localStorage.setItem("autoBackupTime", autoBackupTime);

                setSuccess("Auto-backup settings saved!");
                setSettingsDialog(false);
              } catch (err: any) {
                setError(err.message || "Failed to save settings");
              } finally {
                setSavingSettings(false);
              }
            }}
            variant="contained"
            disabled={savingSettings}
            startIcon={savingSettings ? <CircularProgress size={16} /> : <CheckCircleIcon />}
            sx={{
              bgcolor: "#3B82F6",
              color: "#fff",
              "&:hover": {
                bgcolor: "#60A5FA",
              },
            }}
          >
            {savingSettings ? "Saving..." : "Save Settings"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

