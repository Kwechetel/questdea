"use client";

import React, { useState, useEffect, useTransition } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { hasPermission } from "@/lib/permissions";
import {
  Container,
  Typography,
  Box,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  IconButton,
  CircularProgress,
  Alert,
  Switch,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Snackbar,
  Grid,
  TextField,
  FormControlLabel,
} from "@mui/material";
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
  Save as SaveIcon,
  Cancel as CancelIcon,
  Title as TitleIcon,
  Palette as PaletteIcon,
  List as ListIcon,
  Description as DescriptionIcon,
  Info as InfoIcon,
  AttachMoney as AttachMoneyIcon,
  ChevronRight as ChevronRightIcon,
} from "@mui/icons-material";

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
  createdAt: string;
  updatedAt: string;
}

export default function AdditionalServicesPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [services, setServices] = useState<AdditionalService[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editingService, setEditingService] = useState<AdditionalService | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [serviceToDelete, setServiceToDelete] = useState<string | null>(null);
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: "success" | "error";
  }>({ open: false, message: "", severity: "success" });
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (status === "loading") return;

    if (status === "unauthenticated") {
      router.push("/admin-access");
      return;
    }

    const userRole = session?.user?.role as any;
    if (status === "authenticated" && hasPermission(userRole, "canViewContent")) {
      fetchServices();
    } else if (status === "authenticated" && !hasPermission(userRole, "canViewContent")) {
      router.push("/admin");
    }
  }, [status, session, router]);

  const fetchServices = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/additional-services?admin=true", {
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error("Failed to fetch additional services");
      }
      const data = await response.json();
      setServices(data);
      setError("");
    } catch (err: any) {
      setError(err.message || "Failed to load additional services");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleActive = async (id: string, currentIsActive: boolean) => {
    try {
      const response = await fetch(`/api/additional-services/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ isActive: !currentIsActive }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || "Failed to update active status");
      }

      setServices((prev) =>
        prev.map((service) =>
          service.id === id ? { ...service, isActive: !currentIsActive } : service
        )
      );
      setSnackbar({
        open: true,
        message: `Service ${!currentIsActive ? "activated" : "deactivated"}`,
        severity: "success",
      });
    } catch (err: any) {
      setSnackbar({
        open: true,
        message: err.message || "Failed to update active status",
        severity: "error",
      });
      console.error(err);
    }
  };

  const handleEdit = (service: AdditionalService) => {
    setEditingService({ ...service });
  };

  const handleSaveEdit = async () => {
    if (!editingService) return;
    try {
      const response = await fetch(`/api/additional-services/${editingService.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(editingService),
      });
      if (!response.ok) throw new Error("Failed to update service");
      const updated = await response.json();
      setServices((prev) =>
        prev.map((service) => (service.id === editingService.id ? updated : service))
      );
      setEditingService(null);
      setSnackbar({
        open: true,
        message: "Service updated successfully",
        severity: "success",
      });
    } catch (err: any) {
      setSnackbar({
        open: true,
        message: err.message || "Failed to update service",
        severity: "error",
      });
      console.error(err);
    }
  };

  const handleDeleteClick = (id: string) => {
    setServiceToDelete(id);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!serviceToDelete) return;

    try {
      const response = await fetch(`/api/additional-services/${serviceToDelete}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Failed to delete service");
      }

      setServices((prev) => prev.filter((service) => service.id !== serviceToDelete));
      setSnackbar({
        open: true,
        message: "Service deleted successfully",
        severity: "success",
      });
      setDeleteDialogOpen(false);
      setServiceToDelete(null);
    } catch (err: any) {
      setSnackbar({
        open: true,
        message: err.message || "Failed to delete service",
        severity: "error",
      });
      console.error(err);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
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

  const userRole = session?.user?.role as any;
  if (!hasPermission(userRole, "canViewContent")) {
    return (
      <Container maxWidth="lg" sx={{ py: 8 }}>
        <Alert severity="error">Access denied. You don't have permission to view additional services.</Alert>
      </Container>
    );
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
              sx={{ minWidth: "auto", p: 0, color: "text.secondary" }}
            >
              Admin
            </Button>
            <ChevronRightIcon sx={{ color: "text.secondary", fontSize: 20 }} />
            <Typography
              variant="body2"
              sx={{ color: "#FFD580", fontWeight: 600, fontSize: "0.875rem" }}
            >
              Additional Services
            </Typography>
          </Box>
        </Box>

        {/* Header */}
        <Box
          sx={{
            mb: 4,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 2,
          }}
        >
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
              Additional Services
            </Typography>
            <Typography variant="body2" sx={{ color: "#9ca3af" }}>
              Manage additional services displayed on the home page ({services.length} total)
            </Typography>
          </Box>
          {hasPermission(userRole, "canManageContent") && (
            <Button
              component={Link}
              href="/admin/additional-services/new"
              variant="contained"
              startIcon={<AddIcon />}
              sx={{
                bgcolor: "#8B5CF6",
                color: "#fff",
                fontWeight: 700,
                "&:hover": {
                  bgcolor: "#A78BFA",
                },
              }}
            >
              New Service
            </Button>
          )}
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 3, bgcolor: "#1a1a24", color: "#fff", border: "1px solid rgba(239, 68, 68, 0.3)" }} onClose={() => setError("")}>
            {error}
          </Alert>
        )}

        <TableContainer
          component={Paper}
          sx={{
            bgcolor: "#1a1a24",
            border: "1px solid rgba(255,255,255,0.1)",
            maxHeight: "calc(100vh - 300px)",
            overflowY: "auto",
            "&::-webkit-scrollbar": {
              width: "10px",
            },
            "&::-webkit-scrollbar-track": {
              background: "rgba(10, 10, 15, 0.5)",
              borderRadius: "10px",
            },
            "&::-webkit-scrollbar-thumb": {
              background: "linear-gradient(180deg, rgba(255, 153, 0, 0.4) 0%, rgba(255, 213, 128, 0.4) 100%)",
              borderRadius: "10px",
              border: "2px solid rgba(10, 10, 15, 0.5)",
              backgroundClip: "padding-box",
              transition: "all 0.2s ease",
              "&:hover": {
                background: "linear-gradient(180deg, rgba(255, 153, 0, 0.6) 0%, rgba(255, 213, 128, 0.6) 100%)",
                backgroundClip: "padding-box",
              },
            },
            scrollbarWidth: "thin",
            scrollbarColor: "rgba(255, 153, 0, 0.4) rgba(10, 10, 15, 0.5)",
          }}
        >
          <Table>
            <TableHead>
              <TableRow>
                <TableCell sx={{ color: "#9ca3af", fontWeight: 700 }}>Icon</TableCell>
                <TableCell sx={{ color: "#9ca3af", fontWeight: 700 }}>Title</TableCell>
                <TableCell sx={{ color: "#9ca3af", fontWeight: 700 }}>Price</TableCell>
                <TableCell sx={{ color: "#9ca3af", fontWeight: 700 }}>Features</TableCell>
                <TableCell sx={{ color: "#9ca3af", fontWeight: 700 }}>Status</TableCell>
                <TableCell sx={{ color: "#9ca3af", fontWeight: 700 }}>Order</TableCell>
                <TableCell sx={{ color: "#9ca3af", fontWeight: 700 }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {services.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ color: "#9ca3af", py: 4 }}>
                    No additional services found. Create your first one!
                  </TableCell>
                </TableRow>
              ) : (
                services.map((service) => (
                  <TableRow key={service.id} hover>
                    <TableCell sx={{ color: "#fff", fontSize: "1.5rem" }}>
                      {service.icon || "📦"}
                    </TableCell>
                    <TableCell sx={{ color: "#fff", fontWeight: 600 }}>{service.title}</TableCell>
                    <TableCell sx={{ color: "#fff" }} dangerouslySetInnerHTML={{ __html: service.price }} />
                    <TableCell sx={{ color: "#9ca3af" }}>{service.features.length} features</TableCell>
                    <TableCell>
                      <Chip
                        label={service.isActive ? "Active" : "Inactive"}
                        color={service.isActive ? "success" : "default"}
                        size="small"
                      />
                    </TableCell>
                    <TableCell sx={{ color: "#fff" }}>{service.order}</TableCell>
                    <TableCell>
                      <Box sx={{ display: "flex", gap: 1 }}>
                        <IconButton
                          size="small"
                          onClick={() => handleToggleActive(service.id, service.isActive)}
                          sx={{ color: service.isActive ? "#9ca3af" : "#10B981" }}
                        >
                          {service.isActive ? <VisibilityOffIcon /> : <VisibilityIcon />}
                        </IconButton>
                        <IconButton
                          size="small"
                          onClick={() => handleEdit(service)}
                          sx={{ color: "#8B5CF6" }}
                        >
                          <EditIcon />
                        </IconButton>
                        <IconButton
                          size="small"
                          onClick={() => handleDeleteClick(service.id)}
                          sx={{ color: "#EF4444" }}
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

        {/* Edit Dialog */}
        {editingService && (
          <Dialog
            open={!!editingService}
            onClose={() => setEditingService(null)}
            maxWidth="md"
            fullWidth
            PaperProps={{
              sx: {
                bgcolor: "#1a1a24",
                color: "#fff",
                borderRadius: 3,
                border: "1px solid rgba(139, 92, 246, 0.2)",
              },
            }}
          >
            {/* Custom Header */}
            <Box
              sx={{
                background: "linear-gradient(135deg, #8B5CF6 0%, #A78BFA 100%)",
                p: 3,
                display: "flex",
                alignItems: "center",
                gap: 2,
              }}
            >
              <Box
                sx={{
                  width: 56,
                  height: 56,
                  borderRadius: 2,
                  bgcolor: "rgba(26, 26, 46, 0.2)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  backdropFilter: "blur(10px)",
                }}
              >
                <EditIcon sx={{ fontSize: 28, color: "#fff" }} />
              </Box>
              <Box sx={{ flex: 1 }}>
                <Typography
                  variant="h5"
                  sx={{
                    fontWeight: 700,
                    color: "#fff",
                    mb: 0.5,
                  }}
                >
                  Edit Additional Service
                </Typography>
                <Typography variant="body2" sx={{ color: "rgba(255, 255, 255, 0.9)" }}>
                  {editingService.title}
                </Typography>
              </Box>
            </Box>

            <DialogContent
              sx={{
                p: 0,
                overflowY: "auto",
                maxHeight: "calc(100vh - 200px)",
                "&::-webkit-scrollbar": {
                  width: "10px",
                },
                "&::-webkit-scrollbar-track": {
                  background: "rgba(26, 26, 36, 0.5)",
                  borderRadius: "10px",
                },
                "&::-webkit-scrollbar-thumb": {
                  background: "linear-gradient(180deg, rgba(139, 92, 246, 0.4) 0%, rgba(167, 139, 250, 0.4) 100%)",
                  borderRadius: "10px",
                  border: "2px solid rgba(26, 26, 36, 0.5)",
                  backgroundClip: "padding-box",
                  transition: "all 0.2s ease",
                  "&:hover": {
                    background: "linear-gradient(180deg, rgba(139, 92, 246, 0.6) 0%, rgba(167, 139, 250, 0.6) 100%)",
                    backgroundClip: "padding-box",
                  },
                },
                scrollbarWidth: "thin",
                scrollbarColor: "rgba(139, 92, 246, 0.4) rgba(26, 26, 36, 0.5)",
              }}
            >
              <Box sx={{ p: 3 }}>
                {/* Basic Information Section */}
                <Box sx={{ mb: 4 }}>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
                    <TitleIcon sx={{ color: "#8B5CF6", fontSize: 20 }} />
                    <Typography variant="h6" sx={{ color: "#fff", fontWeight: 600 }}>
                      Basic Information
                    </Typography>
                  </Box>
                  <Grid container spacing={2}>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        label="Title"
                        value={editingService.title}
                        onChange={(e) => setEditingService({ ...editingService, title: e.target.value })}
                        sx={{
                          "& .MuiOutlinedInput-root": {
                            color: "#fff",
                            "& fieldset": { borderColor: "rgba(255, 255, 255, 0.2)" },
                            "&:hover fieldset": { borderColor: "rgba(139, 92, 246, 0.5)" },
                            "&.Mui-focused fieldset": { borderColor: "#8B5CF6" },
                          },
                          "& .MuiInputLabel-root": { color: "#9ca3af" },
                          "& .MuiInputLabel-root.Mui-focused": { color: "#8B5CF6" },
                        }}
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        label="Price"
                        value={editingService.price}
                        onChange={(e) => setEditingService({ ...editingService, price: e.target.value })}
                        helperText="HTML allowed (e.g., &lt;br /&gt; for line breaks)"
                        InputProps={{
                          startAdornment: (
                            <Box sx={{ mr: 1, display: "flex", alignItems: "center" }}>
                              <AttachMoneyIcon sx={{ color: "#8B5CF6", fontSize: 20 }} />
                            </Box>
                          ),
                        }}
                        sx={{
                          "& .MuiOutlinedInput-root": {
                            color: "#fff",
                            "& fieldset": { borderColor: "rgba(255, 255, 255, 0.2)" },
                            "&:hover fieldset": { borderColor: "rgba(139, 92, 246, 0.5)" },
                            "&.Mui-focused fieldset": { borderColor: "#8B5CF6" },
                          },
                          "& .MuiInputLabel-root": { color: "#9ca3af" },
                          "& .MuiInputLabel-root.Mui-focused": { color: "#8B5CF6" },
                          "& .MuiFormHelperText-root": { color: "#6b7280" },
                        }}
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        label="Description"
                        value={editingService.description}
                        onChange={(e) => setEditingService({ ...editingService, description: e.target.value })}
                        multiline
                        rows={3}
                        sx={{
                          "& .MuiOutlinedInput-root": {
                            color: "#fff",
                            "& fieldset": { borderColor: "rgba(255, 255, 255, 0.2)" },
                            "&:hover fieldset": { borderColor: "rgba(139, 92, 246, 0.5)" },
                            "&.Mui-focused fieldset": { borderColor: "#8B5CF6" },
                          },
                          "& .MuiInputLabel-root": { color: "#9ca3af" },
                          "& .MuiInputLabel-root.Mui-focused": { color: "#8B5CF6" },
                        }}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        label="Icon (Emoji)"
                        value={editingService.icon || ""}
                        onChange={(e) => setEditingService({ ...editingService, icon: e.target.value || null })}
                        placeholder="🎨"
                        helperText="Optional emoji icon"
                        sx={{
                          "& .MuiOutlinedInput-root": {
                            color: "#fff",
                            "& fieldset": { borderColor: "rgba(255, 255, 255, 0.2)" },
                            "&:hover fieldset": { borderColor: "rgba(139, 92, 246, 0.5)" },
                            "&.Mui-focused fieldset": { borderColor: "#8B5CF6" },
                          },
                          "& .MuiInputLabel-root": { color: "#9ca3af" },
                          "& .MuiInputLabel-root.Mui-focused": { color: "#8B5CF6" },
                          "& .MuiFormHelperText-root": { color: "#6b7280" },
                        }}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        label="Display Order"
                        type="number"
                        value={editingService.order}
                        onChange={(e) => setEditingService({ ...editingService, order: parseInt(e.target.value) || 0 })}
                        sx={{
                          "& .MuiOutlinedInput-root": {
                            color: "#fff",
                            "& fieldset": { borderColor: "rgba(255, 255, 255, 0.2)" },
                            "&:hover fieldset": { borderColor: "rgba(139, 92, 246, 0.5)" },
                            "&.Mui-focused fieldset": { borderColor: "#8B5CF6" },
                          },
                          "& .MuiInputLabel-root": { color: "#9ca3af" },
                          "& .MuiInputLabel-root.Mui-focused": { color: "#8B5CF6" },
                        }}
                      />
                    </Grid>
                  </Grid>
                </Box>

                <Box sx={{ height: 1, bgcolor: "rgba(255, 255, 255, 0.1)", my: 3 }} />

                {/* Features Section */}
                <Box sx={{ mb: 4 }}>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
                    <ListIcon sx={{ color: "#8B5CF6", fontSize: 20 }} />
                    <Typography variant="h6" sx={{ color: "#fff", fontWeight: 600 }}>
                      Features
                    </Typography>
                  </Box>
                  <TextField
                    fullWidth
                    label="Features List"
                    value={editingService.features.join("\n")}
                    onChange={(e) =>
                      setEditingService({
                        ...editingService,
                        features: e.target.value.split("\n").filter((f) => f.trim()),
                      })
                    }
                    multiline
                    rows={6}
                    helperText="Enter one feature per line"
                    sx={{
                      "& .MuiOutlinedInput-root": {
                        color: "#fff",
                        "& fieldset": { borderColor: "rgba(255, 255, 255, 0.2)" },
                        "&:hover fieldset": { borderColor: "rgba(139, 92, 246, 0.5)" },
                        "&.Mui-focused fieldset": { borderColor: "#8B5CF6" },
                      },
                      "& .MuiInputLabel-root": { color: "#9ca3af" },
                      "& .MuiInputLabel-root.Mui-focused": { color: "#8B5CF6" },
                      "& .MuiFormHelperText-root": { color: "#6b7280" },
                    }}
                  />
                </Box>

                <Box sx={{ height: 1, bgcolor: "rgba(255, 255, 255, 0.1)", my: 3 }} />

                {/* Styling Section */}
                <Box sx={{ mb: 4 }}>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
                    <PaletteIcon sx={{ color: "#8B5CF6", fontSize: 20 }} />
                    <Typography variant="h6" sx={{ color: "#fff", fontWeight: 600 }}>
                      Styling
                    </Typography>
                  </Box>
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={6}>
                      <Box sx={{ position: "relative" }}>
                        <TextField
                          fullWidth
                          label="Primary Color"
                          value={editingService.color}
                          onChange={(e) => setEditingService({ ...editingService, color: e.target.value })}
                          sx={{
                            "& .MuiOutlinedInput-root": {
                              color: "#fff",
                              "& fieldset": { borderColor: "rgba(255, 255, 255, 0.2)" },
                              "&:hover fieldset": { borderColor: "rgba(139, 92, 246, 0.5)" },
                              "&.Mui-focused fieldset": { borderColor: "#8B5CF6" },
                            },
                            "& .MuiInputLabel-root": { color: "#9ca3af" },
                            "& .MuiInputLabel-root.Mui-focused": { color: "#8B5CF6" },
                          }}
                        />
                        <Box
                          sx={{
                            position: "absolute",
                            right: 12,
                            top: "50%",
                            transform: "translateY(-50%)",
                            width: 32,
                            height: 32,
                            borderRadius: 1,
                            bgcolor: editingService.color,
                            border: "2px solid rgba(255, 255, 255, 0.2)",
                            pointerEvents: "none",
                          }}
                        />
                      </Box>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <Box sx={{ position: "relative" }}>
                        <TextField
                          fullWidth
                          label="Dark Color"
                          value={editingService.colorDark}
                          onChange={(e) => setEditingService({ ...editingService, colorDark: e.target.value })}
                          sx={{
                            "& .MuiOutlinedInput-root": {
                              color: "#fff",
                              "& fieldset": { borderColor: "rgba(255, 255, 255, 0.2)" },
                              "&:hover fieldset": { borderColor: "rgba(139, 92, 246, 0.5)" },
                              "&.Mui-focused fieldset": { borderColor: "#8B5CF6" },
                            },
                            "& .MuiInputLabel-root": { color: "#9ca3af" },
                            "& .MuiInputLabel-root.Mui-focused": { color: "#8B5CF6" },
                          }}
                        />
                        <Box
                          sx={{
                            position: "absolute",
                            right: 12,
                            top: "50%",
                            transform: "translateY(-50%)",
                            width: 32,
                            height: 32,
                            borderRadius: 1,
                            bgcolor: editingService.colorDark,
                            border: "2px solid rgba(255, 255, 255, 0.2)",
                            pointerEvents: "none",
                          }}
                        />
                      </Box>
                    </Grid>
                  </Grid>
                </Box>

                <Box sx={{ height: 1, bgcolor: "rgba(255, 255, 255, 0.1)", my: 3 }} />

                {/* Additional Information Section */}
                <Box>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
                    <InfoIcon sx={{ color: "#8B5CF6", fontSize: 20 }} />
                    <Typography variant="h6" sx={{ color: "#fff", fontWeight: 600 }}>
                      Additional Information
                    </Typography>
                  </Box>
                  <Grid container spacing={2}>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        label="Deliverables"
                        value={editingService.deliverables || ""}
                        onChange={(e) => setEditingService({ ...editingService, deliverables: e.target.value || null })}
                        placeholder="Optional"
                        sx={{
                          "& .MuiOutlinedInput-root": {
                            color: "#fff",
                            "& fieldset": { borderColor: "rgba(255, 255, 255, 0.2)" },
                            "&:hover fieldset": { borderColor: "rgba(139, 92, 246, 0.5)" },
                            "&.Mui-focused fieldset": { borderColor: "#8B5CF6" },
                          },
                          "& .MuiInputLabel-root": { color: "#9ca3af" },
                          "& .MuiInputLabel-root.Mui-focused": { color: "#8B5CF6" },
                        }}
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        label="Best For"
                        value={editingService.bestFor || ""}
                        onChange={(e) => setEditingService({ ...editingService, bestFor: e.target.value || null })}
                        placeholder="Optional"
                        sx={{
                          "& .MuiOutlinedInput-root": {
                            color: "#fff",
                            "& fieldset": { borderColor: "rgba(255, 255, 255, 0.2)" },
                            "&:hover fieldset": { borderColor: "rgba(139, 92, 246, 0.5)" },
                            "&.Mui-focused fieldset": { borderColor: "#8B5CF6" },
                          },
                          "& .MuiInputLabel-root": { color: "#9ca3af" },
                          "& .MuiInputLabel-root.Mui-focused": { color: "#8B5CF6" },
                        }}
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        label="Outcome"
                        value={editingService.outcome || ""}
                        onChange={(e) => setEditingService({ ...editingService, outcome: e.target.value || null })}
                        placeholder="Optional"
                        multiline
                        rows={2}
                        sx={{
                          "& .MuiOutlinedInput-root": {
                            color: "#fff",
                            "& fieldset": { borderColor: "rgba(255, 255, 255, 0.2)" },
                            "&:hover fieldset": { borderColor: "rgba(139, 92, 246, 0.5)" },
                            "&.Mui-focused fieldset": { borderColor: "#8B5CF6" },
                          },
                          "& .MuiInputLabel-root": { color: "#9ca3af" },
                          "& .MuiInputLabel-root.Mui-focused": { color: "#8B5CF6" },
                        }}
                      />
                    </Grid>
                  </Grid>
                </Box>
              </Box>
            </DialogContent>
            <DialogActions
              sx={{
                p: 3,
                pt: 2,
                borderTop: "1px solid rgba(255, 255, 255, 0.1)",
                bgcolor: "#0f0f1a",
              }}
            >
              <Button
                onClick={() => setEditingService(null)}
                startIcon={<CancelIcon />}
                sx={{
                  color: "#9ca3af",
                  fontWeight: 600,
                  "&:hover": {
                    bgcolor: "rgba(156, 163, 175, 0.1)",
                  },
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={handleSaveEdit}
                variant="contained"
                startIcon={<SaveIcon />}
                sx={{
                  bgcolor: "#8B5CF6",
                  color: "#fff",
                  fontWeight: 700,
                  px: 3,
                  "&:hover": {
                    bgcolor: "#A78BFA",
                    boxShadow: "0 4px 16px rgba(139, 92, 246, 0.4)",
                  },
                }}
              >
                Save Changes
              </Button>
            </DialogActions>
          </Dialog>
        )}

        {/* Delete Confirmation Dialog */}
        <Dialog
          open={deleteDialogOpen}
          onClose={() => setDeleteDialogOpen(false)}
          PaperProps={{
            sx: {
              bgcolor: "#1a1a24",
              color: "#fff",
              border: "1px solid rgba(255, 255, 255, 0.1)",
            },
          }}
        >
          <DialogTitle sx={{ color: "#EF4444" }}>Confirm Deletion</DialogTitle>
          <DialogContent>
            <DialogContentText sx={{ color: "#9ca3af" }}>
              Are you sure you want to delete this additional service? This action cannot be undone.
            </DialogContentText>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDeleteDialogOpen(false)} sx={{ color: "#fff" }}>
              Cancel
            </Button>
            <Button onClick={handleDeleteConfirm} autoFocus sx={{ color: "#EF4444" }}>
              Delete
            </Button>
          </DialogActions>
        </Dialog>

        <Snackbar
          open={snackbar.open}
          autoHideDuration={6000}
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        >
          <Alert
            onClose={() => setSnackbar({ ...snackbar, open: false })}
            severity={snackbar.severity}
            sx={{ width: "100%" }}
          >
            {snackbar.message}
          </Alert>
        </Snackbar>
      </Container>
    </Box>
  );
}

