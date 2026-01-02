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
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Snackbar,
  Grid,
  TextField,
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
  Info as InfoIcon,
  AttachMoney as AttachMoneyIcon,
  ChevronRight as ChevronRightIcon,
  Numbers as NumbersIcon,
} from "@mui/icons-material";

interface PricingTier {
  id: string;
  tierNumber: number;
  title: string;
  price: string;
  description: string;
  features: string[];
  deliverables: string | null;
  bestFor: string | null;
  outcome: string | null;
  color: string;
  colorDark: string;
  isActive: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export default function PricingTiersPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [tiers, setTiers] = useState<PricingTier[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editingTier, setEditingTier] = useState<PricingTier | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [tierToDelete, setTierToDelete] = useState<string | null>(null);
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
      fetchTiers();
    } else if (status === "authenticated" && !hasPermission(userRole, "canViewContent")) {
      router.push("/admin");
    }
  }, [status, session, router]);

  const fetchTiers = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/pricing-tiers?admin=true", {
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error("Failed to fetch pricing tiers");
      }
      const data = await response.json();
      setTiers(data);
      setError("");
    } catch (err: any) {
      setError(err.message || "Failed to load pricing tiers");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleActive = async (id: string, currentIsActive: boolean) => {
    try {
      const response = await fetch(`/api/pricing-tiers/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ isActive: !currentIsActive }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || "Failed to update active status");
      }

      setTiers((prev) =>
        prev.map((tier) =>
          tier.id === id ? { ...tier, isActive: !currentIsActive } : tier
        )
      );
      setSnackbar({
        open: true,
        message: `Tier ${!currentIsActive ? "activated" : "deactivated"}`,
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

  const handleEdit = (tier: PricingTier) => {
    setEditingTier({ ...tier });
  };

  const handleSaveEdit = async () => {
    if (!editingTier) return;
    try {
      const response = await fetch(`/api/pricing-tiers/${editingTier.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(editingTier),
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || "Failed to update tier");
      }
      const updated = await response.json();
      setTiers((prev) =>
        prev.map((tier) => (tier.id === editingTier.id ? updated : tier))
      );
      setEditingTier(null);
      setSnackbar({
        open: true,
        message: "Pricing tier updated successfully",
        severity: "success",
      });
    } catch (err: any) {
      setSnackbar({
        open: true,
        message: err.message || "Failed to update tier",
        severity: "error",
      });
      console.error(err);
    }
  };

  const handleDeleteClick = (id: string) => {
    setTierToDelete(id);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!tierToDelete) return;

    try {
      const response = await fetch(`/api/pricing-tiers/${tierToDelete}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Failed to delete tier");
      }

      setTiers((prev) => prev.filter((tier) => tier.id !== tierToDelete));
      setSnackbar({
        open: true,
        message: "Pricing tier deleted successfully",
        severity: "success",
      });
      setDeleteDialogOpen(false);
      setTierToDelete(null);
    } catch (err: any) {
      setSnackbar({
        open: true,
        message: err.message || "Failed to delete tier",
        severity: "error",
      });
      console.error(err);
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

  const userRole = session?.user?.role as any;
  if (!hasPermission(userRole, "canViewContent")) {
    return (
      <Container maxWidth="lg" sx={{ py: 8 }}>
        <Alert severity="error">Access denied. You don't have permission to view pricing tiers.</Alert>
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
              Pricing Tiers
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
              Pricing Tiers
            </Typography>
            <Typography variant="body2" sx={{ color: "#9ca3af" }}>
              Manage pricing tiers displayed on the home page ({tiers.length} total)
            </Typography>
          </Box>
          {hasPermission(userRole, "canManageContent") && (
            <Button
              component={Link}
              href="/admin/pricing-tiers/new"
              variant="contained"
              startIcon={<AddIcon />}
              sx={{
                bgcolor: "#FF9900",
                color: "#1A1A2E",
                fontWeight: 700,
                "&:hover": {
                  bgcolor: "#FFD580",
                },
              }}
            >
              New Tier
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
                <TableCell sx={{ color: "#9ca3af", fontWeight: 700 }}>Tier #</TableCell>
                <TableCell sx={{ color: "#9ca3af", fontWeight: 700 }}>Title</TableCell>
                <TableCell sx={{ color: "#9ca3af", fontWeight: 700 }}>Price</TableCell>
                <TableCell sx={{ color: "#9ca3af", fontWeight: 700 }}>Features</TableCell>
                <TableCell sx={{ color: "#9ca3af", fontWeight: 700 }}>Status</TableCell>
                <TableCell sx={{ color: "#9ca3af", fontWeight: 700 }}>Order</TableCell>
                <TableCell sx={{ color: "#9ca3af", fontWeight: 700 }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {tiers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ color: "#9ca3af", py: 4 }}>
                    No pricing tiers found. Create your first one!
                  </TableCell>
                </TableRow>
              ) : (
                tiers.map((tier) => (
                  <TableRow key={tier.id} hover>
                    <TableCell sx={{ color: "#FFD580", fontWeight: 700, fontSize: "1.1rem" }}>
                      {tier.tierNumber}
                    </TableCell>
                    <TableCell sx={{ color: "#fff", fontWeight: 600 }}>{tier.title}</TableCell>
                    <TableCell sx={{ color: "#fff" }} dangerouslySetInnerHTML={{ __html: tier.price }} />
                    <TableCell sx={{ color: "#9ca3af" }}>{tier.features.length} features</TableCell>
                    <TableCell>
                      <Chip
                        label={tier.isActive ? "Active" : "Inactive"}
                        color={tier.isActive ? "success" : "default"}
                        size="small"
                      />
                    </TableCell>
                    <TableCell sx={{ color: "#fff" }}>{tier.order}</TableCell>
                    <TableCell>
                      <Box sx={{ display: "flex", gap: 1 }}>
                        <IconButton
                          size="small"
                          onClick={() => handleToggleActive(tier.id, tier.isActive)}
                          sx={{ color: tier.isActive ? "#9ca3af" : "#10B981" }}
                        >
                          {tier.isActive ? <VisibilityOffIcon /> : <VisibilityIcon />}
                        </IconButton>
                        <IconButton
                          size="small"
                          onClick={() => handleEdit(tier)}
                          sx={{ color: "#FF9900" }}
                        >
                          <EditIcon />
                        </IconButton>
                        <IconButton
                          size="small"
                          onClick={() => handleDeleteClick(tier.id)}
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
        {editingTier && (
          <Dialog
            open={!!editingTier}
            onClose={() => setEditingTier(null)}
            maxWidth="md"
            fullWidth
            PaperProps={{
              sx: {
                bgcolor: "#1a1a24",
                color: "#fff",
                borderRadius: 3,
                border: "1px solid rgba(255, 153, 0, 0.2)",
              },
            }}
          >
            {/* Custom Header */}
            <Box
              sx={{
                background: "linear-gradient(135deg, #FF9900 0%, #FFD580 100%)",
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
                  Edit Pricing Tier
                </Typography>
                <Typography variant="body2" sx={{ color: "rgba(255, 255, 255, 0.9)" }}>
                  {editingTier.title} (Tier {editingTier.tierNumber})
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
                  background: "linear-gradient(180deg, rgba(255, 153, 0, 0.4) 0%, rgba(255, 213, 128, 0.4) 100%)",
                  borderRadius: "10px",
                  border: "2px solid rgba(26, 26, 36, 0.5)",
                  backgroundClip: "padding-box",
                  transition: "all 0.2s ease",
                  "&:hover": {
                    background: "linear-gradient(180deg, rgba(255, 153, 0, 0.6) 0%, rgba(255, 213, 128, 0.6) 100%)",
                    backgroundClip: "padding-box",
                  },
                },
                scrollbarWidth: "thin",
                scrollbarColor: "rgba(255, 153, 0, 0.4) rgba(26, 26, 36, 0.5)",
              }}
            >
              <Box sx={{ p: 3 }}>
                {/* Basic Information Section */}
                <Box sx={{ mb: 4 }}>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
                    <TitleIcon sx={{ color: "#FF9900", fontSize: 20 }} />
                    <Typography variant="h6" sx={{ color: "#fff", fontWeight: 600 }}>
                      Basic Information
                    </Typography>
                  </Box>
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        label="Tier Number"
                        type="number"
                        value={editingTier.tierNumber}
                        onChange={(e) => setEditingTier({ ...editingTier, tierNumber: parseInt(e.target.value) || 1 })}
                        inputProps={{ min: 1, max: 5 }}
                        InputProps={{
                          startAdornment: (
                            <Box sx={{ mr: 1, display: "flex", alignItems: "center" }}>
                              <NumbersIcon sx={{ color: "#FF9900", fontSize: 20 }} />
                            </Box>
                          ),
                        }}
                        sx={{
                          "& .MuiOutlinedInput-root": {
                            color: "#fff",
                            "& fieldset": { borderColor: "rgba(255, 255, 255, 0.2)" },
                            "&:hover fieldset": { borderColor: "rgba(255, 153, 0, 0.5)" },
                            "&.Mui-focused fieldset": { borderColor: "#FF9900" },
                          },
                          "& .MuiInputLabel-root": { color: "#9ca3af" },
                          "& .MuiInputLabel-root.Mui-focused": { color: "#FF9900" },
                        }}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        label="Display Order"
                        type="number"
                        value={editingTier.order}
                        onChange={(e) => setEditingTier({ ...editingTier, order: parseInt(e.target.value) || 0 })}
                        sx={{
                          "& .MuiOutlinedInput-root": {
                            color: "#fff",
                            "& fieldset": { borderColor: "rgba(255, 255, 255, 0.2)" },
                            "&:hover fieldset": { borderColor: "rgba(255, 153, 0, 0.5)" },
                            "&.Mui-focused fieldset": { borderColor: "#FF9900" },
                          },
                          "& .MuiInputLabel-root": { color: "#9ca3af" },
                          "& .MuiInputLabel-root.Mui-focused": { color: "#FF9900" },
                        }}
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        label="Title"
                        value={editingTier.title}
                        onChange={(e) => setEditingTier({ ...editingTier, title: e.target.value })}
                        sx={{
                          "& .MuiOutlinedInput-root": {
                            color: "#fff",
                            "& fieldset": { borderColor: "rgba(255, 255, 255, 0.2)" },
                            "&:hover fieldset": { borderColor: "rgba(255, 153, 0, 0.5)" },
                            "&.Mui-focused fieldset": { borderColor: "#FF9900" },
                          },
                          "& .MuiInputLabel-root": { color: "#9ca3af" },
                          "& .MuiInputLabel-root.Mui-focused": { color: "#FF9900" },
                        }}
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        label="Price"
                        value={editingTier.price}
                        onChange={(e) => setEditingTier({ ...editingTier, price: e.target.value })}
                        helperText="HTML allowed (e.g., &lt;br /&gt; for line breaks)"
                        InputProps={{
                          startAdornment: (
                            <Box sx={{ mr: 1, display: "flex", alignItems: "center" }}>
                              <AttachMoneyIcon sx={{ color: "#FF9900", fontSize: 20 }} />
                            </Box>
                          ),
                        }}
                        sx={{
                          "& .MuiOutlinedInput-root": {
                            color: "#fff",
                            "& fieldset": { borderColor: "rgba(255, 255, 255, 0.2)" },
                            "&:hover fieldset": { borderColor: "rgba(255, 153, 0, 0.5)" },
                            "&.Mui-focused fieldset": { borderColor: "#FF9900" },
                          },
                          "& .MuiInputLabel-root": { color: "#9ca3af" },
                          "& .MuiInputLabel-root.Mui-focused": { color: "#FF9900" },
                          "& .MuiFormHelperText-root": { color: "#6b7280" },
                        }}
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        label="Description"
                        value={editingTier.description}
                        onChange={(e) => setEditingTier({ ...editingTier, description: e.target.value })}
                        multiline
                        rows={3}
                        sx={{
                          "& .MuiOutlinedInput-root": {
                            color: "#fff",
                            "& fieldset": { borderColor: "rgba(255, 255, 255, 0.2)" },
                            "&:hover fieldset": { borderColor: "rgba(255, 153, 0, 0.5)" },
                            "&.Mui-focused fieldset": { borderColor: "#FF9900" },
                          },
                          "& .MuiInputLabel-root": { color: "#9ca3af" },
                          "& .MuiInputLabel-root.Mui-focused": { color: "#FF9900" },
                        }}
                      />
                    </Grid>
                  </Grid>
                </Box>

                <Box sx={{ height: 1, bgcolor: "rgba(255, 255, 255, 0.1)", my: 3 }} />

                {/* Features Section */}
                <Box sx={{ mb: 4 }}>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
                    <ListIcon sx={{ color: "#FF9900", fontSize: 20 }} />
                    <Typography variant="h6" sx={{ color: "#fff", fontWeight: 600 }}>
                      Features
                    </Typography>
                  </Box>
                  <TextField
                    fullWidth
                    label="Features List"
                    value={editingTier.features.join("\n")}
                    onChange={(e) =>
                      setEditingTier({
                        ...editingTier,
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
                        "&:hover fieldset": { borderColor: "rgba(255, 153, 0, 0.5)" },
                        "&.Mui-focused fieldset": { borderColor: "#FF9900" },
                      },
                      "& .MuiInputLabel-root": { color: "#9ca3af" },
                      "& .MuiInputLabel-root.Mui-focused": { color: "#FF9900" },
                      "& .MuiFormHelperText-root": { color: "#6b7280" },
                    }}
                  />
                </Box>

                <Box sx={{ height: 1, bgcolor: "rgba(255, 255, 255, 0.1)", my: 3 }} />

                {/* Styling Section */}
                <Box sx={{ mb: 4 }}>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
                    <PaletteIcon sx={{ color: "#FF9900", fontSize: 20 }} />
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
                          value={editingTier.color}
                          onChange={(e) => setEditingTier({ ...editingTier, color: e.target.value })}
                          sx={{
                            "& .MuiOutlinedInput-root": {
                              color: "#fff",
                              "& fieldset": { borderColor: "rgba(255, 255, 255, 0.2)" },
                              "&:hover fieldset": { borderColor: "rgba(255, 153, 0, 0.5)" },
                              "&.Mui-focused fieldset": { borderColor: "#FF9900" },
                            },
                            "& .MuiInputLabel-root": { color: "#9ca3af" },
                            "& .MuiInputLabel-root.Mui-focused": { color: "#FF9900" },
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
                            bgcolor: editingTier.color,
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
                          value={editingTier.colorDark}
                          onChange={(e) => setEditingTier({ ...editingTier, colorDark: e.target.value })}
                          sx={{
                            "& .MuiOutlinedInput-root": {
                              color: "#fff",
                              "& fieldset": { borderColor: "rgba(255, 255, 255, 0.2)" },
                              "&:hover fieldset": { borderColor: "rgba(255, 153, 0, 0.5)" },
                              "&.Mui-focused fieldset": { borderColor: "#FF9900" },
                            },
                            "& .MuiInputLabel-root": { color: "#9ca3af" },
                            "& .MuiInputLabel-root.Mui-focused": { color: "#FF9900" },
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
                            bgcolor: editingTier.colorDark,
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
                    <InfoIcon sx={{ color: "#FF9900", fontSize: 20 }} />
                    <Typography variant="h6" sx={{ color: "#fff", fontWeight: 600 }}>
                      Additional Information
                    </Typography>
                  </Box>
                  <Grid container spacing={2}>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        label="Deliverables"
                        value={editingTier.deliverables || ""}
                        onChange={(e) => setEditingTier({ ...editingTier, deliverables: e.target.value || null })}
                        placeholder="Optional"
                        sx={{
                          "& .MuiOutlinedInput-root": {
                            color: "#fff",
                            "& fieldset": { borderColor: "rgba(255, 255, 255, 0.2)" },
                            "&:hover fieldset": { borderColor: "rgba(255, 153, 0, 0.5)" },
                            "&.Mui-focused fieldset": { borderColor: "#FF9900" },
                          },
                          "& .MuiInputLabel-root": { color: "#9ca3af" },
                          "& .MuiInputLabel-root.Mui-focused": { color: "#FF9900" },
                        }}
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        label="Best For"
                        value={editingTier.bestFor || ""}
                        onChange={(e) => setEditingTier({ ...editingTier, bestFor: e.target.value || null })}
                        placeholder="Optional"
                        sx={{
                          "& .MuiOutlinedInput-root": {
                            color: "#fff",
                            "& fieldset": { borderColor: "rgba(255, 255, 255, 0.2)" },
                            "&:hover fieldset": { borderColor: "rgba(255, 153, 0, 0.5)" },
                            "&.Mui-focused fieldset": { borderColor: "#FF9900" },
                          },
                          "& .MuiInputLabel-root": { color: "#9ca3af" },
                          "& .MuiInputLabel-root.Mui-focused": { color: "#FF9900" },
                        }}
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        label="Outcome"
                        value={editingTier.outcome || ""}
                        onChange={(e) => setEditingTier({ ...editingTier, outcome: e.target.value || null })}
                        placeholder="Optional"
                        multiline
                        rows={2}
                        sx={{
                          "& .MuiOutlinedInput-root": {
                            color: "#fff",
                            "& fieldset": { borderColor: "rgba(255, 255, 255, 0.2)" },
                            "&:hover fieldset": { borderColor: "rgba(255, 153, 0, 0.5)" },
                            "&.Mui-focused fieldset": { borderColor: "#FF9900" },
                          },
                          "& .MuiInputLabel-root": { color: "#9ca3af" },
                          "& .MuiInputLabel-root.Mui-focused": { color: "#FF9900" },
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
                onClick={() => setEditingTier(null)}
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
                  bgcolor: "#FF9900",
                  color: "#1A1A2E",
                  fontWeight: 700,
                  px: 3,
                  "&:hover": {
                    bgcolor: "#FFD580",
                    boxShadow: "0 4px 16px rgba(255, 153, 0, 0.4)",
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
              Are you sure you want to delete this pricing tier? This action cannot be undone.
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

