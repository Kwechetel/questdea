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
  TextField,
  CircularProgress,
  Alert,
  Paper,
  Switch,
  FormControlLabel,
  Chip,
  Stack,
  Snackbar,
  Grid,
} from "@mui/material";
import {
  Save as SaveIcon,
  ChevronRight as ChevronRightIcon,
  Numbers as NumbersIcon,
} from "@mui/icons-material";

interface FormData {
  tierNumber: number | "";
  title: string;
  price: string;
  description: string;
  features: string[];
  deliverables: string;
  bestFor: string;
  outcome: string;
  color: string;
  colorDark: string;
  isActive: boolean;
  order: number | "";
}

export default function NewPricingTierPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [formData, setFormData] = useState<FormData>({
    tierNumber: "",
    title: "",
    price: "",
    description: "",
    features: [],
    color: "#FF9900",
    colorDark: "#FF9900",
    deliverables: "",
    bestFor: "",
    outcome: "",
    isActive: true,
    order: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: "success" | "error";
  }>({ open: false, message: "", severity: "success" });
  const [newFeature, setNewFeature] = useState("");
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (status === "loading") return;

    if (status === "unauthenticated") {
      router.push("/admin-access");
      return;
    }

    const userRole = session?.user?.role as any;
    if (status === "authenticated" && hasPermission(userRole, "canManageContent")) {
      setLoading(false);
    } else if (status === "authenticated" && !hasPermission(userRole, "canManageContent")) {
      router.push("/admin");
    }
  }, [status, session, router]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type, checked } = e.target as HTMLInputElement;
    startTransition(() => {
      setFormData((prev) => ({
        ...prev,
        [name]:
          type === "checkbox"
            ? checked
            : name === "tierNumber" || name === "order"
            ? parseInt(value) || ""
            : value,
      }));
    });
  };

  const handleAddFeature = () => {
    if (newFeature.trim() !== "") {
      startTransition(() => {
        setFormData((prev) => ({
          ...prev,
          features: [...prev.features, newFeature.trim()],
        }));
        setNewFeature("");
      });
    }
  };

  const handleRemoveFeature = (featureToRemove: string) => {
    startTransition(() => {
      setFormData((prev) => ({
        ...prev,
        features: prev.features.filter((feature) => feature !== featureToRemove),
      }));
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");

    try {
      const payload = {
        ...formData,
        tierNumber: Number(formData.tierNumber) || 1,
        order: Number(formData.order) || 0,
        deliverables: formData.deliverables || null,
        bestFor: formData.bestFor || null,
        outcome: formData.outcome || null,
      };

      const response = await fetch("/api/pricing-tiers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || "Failed to create pricing tier");
      }

      setSnackbar({ open: true, message: "Pricing tier created successfully!", severity: "success" });
      router.push("/admin/pricing-tiers");
    } catch (err: any) {
      setError(err.message || "Failed to create pricing tier");
      console.error(err);
    } finally {
      setSaving(false);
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
  if (!hasPermission(userRole, "canManageContent")) {
    return (
      <Container maxWidth="lg" sx={{ py: 8 }}>
        <Alert severity="error">Access denied. You don't have permission to create pricing tiers.</Alert>
      </Container>
    );
  }

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "#0a0a0f", pt: "80px", pb: 10 }}>
      <Container maxWidth="md" sx={{ py: { xs: 4, md: 6 } }}>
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
            <Button
              component={Link}
              href="/admin/pricing-tiers"
              variant="text"
              sx={{ minWidth: "auto", p: 0, color: "text.secondary" }}
            >
              Pricing Tiers
            </Button>
            <ChevronRightIcon sx={{ color: "text.secondary", fontSize: 20 }} />
            <Typography
              variant="body2"
              sx={{ color: "#FFD580", fontWeight: 600, fontSize: "0.875rem" }}
            >
              New Tier
            </Typography>
          </Box>
        </Box>

        {/* Header */}
        <Box sx={{ mb: 4 }}>
          <Typography
            variant="h4"
            sx={{
              fontWeight: 700,
              color: "#fff",
              mb: 0.5,
              fontSize: { xs: "1.75rem", md: "2rem" },
            }}
          >
            Create New Pricing Tier
          </Typography>
          <Typography variant="body2" sx={{ color: "#9ca3af" }}>
            Add a new pricing tier to showcase on the home page.
          </Typography>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 3, bgcolor: "#1a1a24", color: "#fff", border: "1px solid rgba(239, 68, 68, 0.3)" }} onClose={() => setError("")}>
            {error}
          </Alert>
        )}

        <Paper
          component="form"
          onSubmit={handleSubmit}
          sx={{
            p: { xs: 3, md: 4 },
            bgcolor: "#1a1a24",
            border: "1px solid rgba(255, 255, 255, 0.1)",
            borderRadius: 2,
          }}
        >
          <Grid container spacing={3}>
            <Grid item xs={12} sm={6}>
              <TextField
                label="Tier Number"
                name="tierNumber"
                type="number"
                value={formData.tierNumber}
                onChange={handleChange}
                fullWidth
                required
                inputProps={{ min: 1, max: 5 }}
                helperText="Must be between 1 and 5"
                InputProps={{
                  startAdornment: (
                    <Box sx={{ mr: 1, display: "flex", alignItems: "center" }}>
                      <NumbersIcon sx={{ color: "#FF9900", fontSize: 20 }} />
                    </Box>
                  ),
                }}
                sx={{
                  "& .MuiOutlinedInput-root": {
                    bgcolor: "rgba(255, 255, 255, 0.05)",
                    color: "#fff",
                    "& fieldset": { borderColor: "rgba(255, 255, 255, 0.1)" },
                    "&:hover fieldset": { borderColor: "rgba(255, 255, 255, 0.2)" },
                    "&.Mui-focused fieldset": { borderColor: "#FF9900" },
                  },
                  "& .MuiInputLabel-root": { color: "#9ca3af" },
                  "& .MuiFormHelperText-root": { color: "#6b7280" },
                }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                label="Order (for display)"
                name="order"
                type="number"
                value={formData.order}
                onChange={handleChange}
                fullWidth
                helperText="Lower number appears first"
                InputProps={{ inputProps: { min: 0 } }}
                sx={{
                  "& .MuiOutlinedInput-root": {
                    bgcolor: "rgba(255, 255, 255, 0.05)",
                    color: "#fff",
                    "& fieldset": { borderColor: "rgba(255, 255, 255, 0.1)" },
                    "&:hover fieldset": { borderColor: "rgba(255, 255, 255, 0.2)" },
                    "&.Mui-focused fieldset": { borderColor: "#FF9900" },
                  },
                  "& .MuiInputLabel-root": { color: "#9ca3af" },
                  "& .MuiFormHelperText-root": { color: "#6b7280" },
                }}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                label="Title"
                name="title"
                value={formData.title}
                onChange={handleChange}
                fullWidth
                required
                sx={{
                  "& .MuiOutlinedInput-root": {
                    bgcolor: "rgba(255, 255, 255, 0.05)",
                    color: "#fff",
                    "& fieldset": { borderColor: "rgba(255, 255, 255, 0.1)" },
                    "&:hover fieldset": { borderColor: "rgba(255, 255, 255, 0.2)" },
                    "&.Mui-focused fieldset": { borderColor: "#FF9900" },
                  },
                  "& .MuiInputLabel-root": { color: "#9ca3af" },
                }}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                label="Price (e.g., From $300 – $800)"
                name="price"
                value={formData.price}
                onChange={handleChange}
                fullWidth
                required
                helperText="HTML tags like <br /> are supported for line breaks"
                sx={{
                  "& .MuiOutlinedInput-root": {
                    bgcolor: "rgba(255, 255, 255, 0.05)",
                    color: "#fff",
                    "& fieldset": { borderColor: "rgba(255, 255, 255, 0.1)" },
                    "&:hover fieldset": { borderColor: "rgba(255, 255, 255, 0.2)" },
                    "&.Mui-focused fieldset": { borderColor: "#FF9900" },
                  },
                  "& .MuiInputLabel-root": { color: "#9ca3af" },
                  "& .MuiFormHelperText-root": { color: "#6b7280" },
                }}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                label="Description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                fullWidth
                multiline
                rows={2}
                required
                sx={{
                  "& .MuiOutlinedInput-root": {
                    bgcolor: "rgba(255, 255, 255, 0.05)",
                    color: "#fff",
                    "& fieldset": { borderColor: "rgba(255, 255, 255, 0.1)" },
                    "&:hover fieldset": { borderColor: "rgba(255, 255, 255, 0.2)" },
                    "&.Mui-focused fieldset": { borderColor: "#FF9900" },
                  },
                  "& .MuiInputLabel-root": { color: "#9ca3af" },
                }}
              />
            </Grid>
            <Grid item xs={12}>
              <Typography variant="h6" sx={{ color: "#fff", mb: 1 }}>Features</Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 2 }}>
                {formData.features.map((feature, index) => (
                  <Chip
                    key={index}
                    label={feature}
                    onDelete={() => handleRemoveFeature(feature)}
                    sx={{
                      bgcolor: "rgba(255, 153, 0, 0.2)",
                      color: "#FFD580",
                      "& .MuiChip-deleteIcon": {
                        color: "#FFD580",
                        "&:hover": {
                          color: "#fff",
                        },
                      },
                    }}
                  />
                ))}
              </Stack>
              <Box sx={{ display: "flex", gap: 1 }}>
                <TextField
                  label="Add Feature"
                  value={newFeature}
                  onChange={(e) => setNewFeature(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddFeature();
                    }
                  }}
                  fullWidth
                  sx={{
                    "& .MuiOutlinedInput-root": {
                      bgcolor: "rgba(255, 255, 255, 0.05)",
                      color: "#fff",
                      "& fieldset": { borderColor: "rgba(255, 255, 255, 0.1)" },
                      "&:hover fieldset": { borderColor: "rgba(255, 255, 255, 0.2)" },
                      "&.Mui-focused fieldset": { borderColor: "#FF9900" },
                    },
                    "& .MuiInputLabel-root": { color: "#9ca3af" },
                  }}
                />
                <Button
                  variant="contained"
                  onClick={handleAddFeature}
                  sx={{
                    bgcolor: "#FF9900",
                    color: "#1A1A2E",
                    fontWeight: 700,
                    "&:hover": { bgcolor: "#FFD580" },
                  }}
                >
                  Add
                </Button>
              </Box>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                label="Card Color (Hex)"
                name="color"
                value={formData.color}
                onChange={handleChange}
                fullWidth
                required
                helperText="e.g., #FF9900"
                sx={{
                  "& .MuiOutlinedInput-root": {
                    bgcolor: "rgba(255, 255, 255, 0.05)",
                    color: "#fff",
                    "& fieldset": { borderColor: "rgba(255, 255, 255, 0.1)" },
                    "&:hover fieldset": { borderColor: "rgba(255, 255, 255, 0.2)" },
                    "&.Mui-focused fieldset": { borderColor: "#FF9900" },
                  },
                  "& .MuiInputLabel-root": { color: "#9ca3af" },
                  "& .MuiFormHelperText-root": { color: "#6b7280" },
                }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                label="Card Dark Color (Hex)"
                name="colorDark"
                value={formData.colorDark}
                onChange={handleChange}
                fullWidth
                required
                helperText="e.g., #FF9900"
                sx={{
                  "& .MuiOutlinedInput-root": {
                    bgcolor: "rgba(255, 255, 255, 0.05)",
                    color: "#fff",
                    "& fieldset": { borderColor: "rgba(255, 255, 255, 0.1)" },
                    "&:hover fieldset": { borderColor: "rgba(255, 255, 255, 0.2)" },
                    "&.Mui-focused fieldset": { borderColor: "#FF9900" },
                  },
                  "& .MuiInputLabel-root": { color: "#9ca3af" },
                  "& .MuiFormHelperText-root": { color: "#6b7280" },
                }}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                label="Deliverables (Optional)"
                name="deliverables"
                value={formData.deliverables}
                onChange={handleChange}
                fullWidth
                multiline
                rows={2}
                helperText="What will the client receive?"
                sx={{
                  "& .MuiOutlinedInput-root": {
                    bgcolor: "rgba(255, 255, 255, 0.05)",
                    color: "#fff",
                    "& fieldset": { borderColor: "rgba(255, 255, 255, 0.1)" },
                    "&:hover fieldset": { borderColor: "rgba(255, 255, 255, 0.2)" },
                    "&.Mui-focused fieldset": { borderColor: "#FF9900" },
                  },
                  "& .MuiInputLabel-root": { color: "#9ca3af" },
                  "& .MuiFormHelperText-root": { color: "#6b7280" },
                }}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                label="Best For (Optional)"
                name="bestFor"
                value={formData.bestFor}
                onChange={handleChange}
                fullWidth
                multiline
                rows={2}
                helperText="Who is this tier best suited for?"
                sx={{
                  "& .MuiOutlinedInput-root": {
                    bgcolor: "rgba(255, 255, 255, 0.05)",
                    color: "#fff",
                    "& fieldset": { borderColor: "rgba(255, 255, 255, 0.1)" },
                    "&:hover fieldset": { borderColor: "rgba(255, 255, 255, 0.2)" },
                    "&.Mui-focused fieldset": { borderColor: "#FF9900" },
                  },
                  "& .MuiInputLabel-root": { color: "#9ca3af" },
                  "& .MuiFormHelperText-root": { color: "#6b7280" },
                }}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                label="Outcome (Optional)"
                name="outcome"
                value={formData.outcome}
                onChange={handleChange}
                fullWidth
                multiline
                rows={2}
                helperText="What is the expected outcome for the client?"
                sx={{
                  "& .MuiOutlinedInput-root": {
                    bgcolor: "rgba(255, 255, 255, 0.05)",
                    color: "#fff",
                    "& fieldset": { borderColor: "rgba(255, 255, 255, 0.1)" },
                    "&:hover fieldset": { borderColor: "rgba(255, 255, 255, 0.2)" },
                    "&.Mui-focused fieldset": { borderColor: "#FF9900" },
                  },
                  "& .MuiInputLabel-root": { color: "#9ca3af" },
                  "& .MuiFormHelperText-root": { color: "#6b7280" },
                }}
              />
            </Grid>
            <Grid item xs={12}>
              <FormControlLabel
                control={
                  <Switch
                    checked={formData.isActive}
                    onChange={handleChange}
                    name="isActive"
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
                label="Active (Show on public site)"
                sx={{ color: "#fff" }}
              />
            </Grid>
            <Grid item xs={12}>
              <Button
                type="submit"
                variant="contained"
                startIcon={saving ? <CircularProgress size={20} color="inherit" /> : <SaveIcon />}
                disabled={saving || isPending}
                sx={{
                  bgcolor: "#FF9900",
                  color: "#1A1A2E",
                  fontWeight: 700,
                  py: 1.5,
                  "&:hover": {
                    bgcolor: "#FFD580",
                  },
                }}
              >
                {saving ? "Creating..." : "Create Pricing Tier"}
              </Button>
            </Grid>
          </Grid>
        </Paper>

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

