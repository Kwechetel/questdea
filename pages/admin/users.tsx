"use client";

import React, { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Container,
  Typography,
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  CircularProgress,
  Alert,
  Button,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Snackbar,
  Card,
  CardContent,
  Grid,
} from "@mui/material";
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  AdminPanelSettings as AdminPanelSettingsIcon,
} from "@mui/icons-material";
import { Role } from "@prisma/client";
import { getPermissions, hasPermission } from "@/lib/permissions";

interface User {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  createdAt: string;
  updatedAt: string;
}

export default function UsersPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [createDialog, setCreateDialog] = useState(false);
  const [editDialog, setEditDialog] = useState<User | null>(null);
  const [deleteDialog, setDeleteDialog] = useState<User | null>(null);
  const [saving, setSaving] = useState(false);

  // Form state
  const [formData, setFormData] = useState<{
    name: string;
    email: string;
    phone: string;
    password: string;
    role: Role;
  }>({
    name: "",
    email: "",
    phone: "",
    password: "",
    role: Role.VIEWER,
  });

  useEffect(() => {
    if (status === "loading") return;

    if (status === "unauthenticated") {
      router.push("/admin-access");
      return;
    }

    const userRole = session?.user?.role as any;
    if (!hasPermission(userRole, "canManageUsers")) {
      router.push("/admin");
      return;
    }

    fetchUsers();
  }, [status, session, router]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await fetch("/api/users", {
        credentials: "include",
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || "Failed to fetch users");
      }
      const data = await res.json();
      setUsers(data);
    } catch (err: any) {
      setError(err.message || "Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setFormData({
      name: "",
      email: "",
      phone: "",
      password: "",
      role: Role.VIEWER,
    });
    setCreateDialog(true);
  };

  const handleEdit = (user: User) => {
    setFormData({
      name: user.name,
      email: user.email,
      phone: user.phone || "",
      password: "",
      role: user.role,
    });
    setEditDialog(user);
  };

  const handleDelete = (user: User) => {
    setDeleteDialog(user);
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError("");

      const url = editDialog
        ? `/api/users/${editDialog.id}`
        : "/api/users";
      const method = editDialog ? "PUT" : "POST";

      const body: any = {
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim() || null,
        role: formData.role, // This should be a Role enum value
      };

      // Debug logging
      if (process.env.NODE_ENV === "development") {
        console.log("📤 Sending user data:", {
          name: body.name,
          email: body.email,
          role: body.role,
          roleType: typeof body.role,
        });
      }

      // Password is required for new users, optional for edits
      if (!editDialog) {
        if (!formData.password || formData.password.trim() === "") {
          throw new Error("Password is required for new users");
        }
        body.password = formData.password;
      } else if (formData.password && formData.password.trim() !== "") {
        // Only include password in update if it's provided and not empty
        body.password = formData.password;
      }

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || "Failed to save user");
      }

      setSuccess(editDialog ? "User updated successfully" : "User created successfully");
      setCreateDialog(false);
      setEditDialog(null);
      fetchUsers();
    } catch (err: any) {
      setError(err.message || "Failed to save user");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteDialog) return;

    try {
      setSaving(true);
      setError("");

      const res = await fetch(`/api/users/${deleteDialog.id}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || "Failed to delete user");
      }

      setSuccess("User deleted successfully");
      setDeleteDialog(null);
      fetchUsers();
    } catch (err: any) {
      setError(err.message || "Failed to delete user");
    } finally {
      setSaving(false);
    }
  };

  const getRoleColor = (role: Role) => {
    switch (role) {
      case Role.ADMIN:
        return "#8B5CF6";
      case Role.MODERATOR:
        return "#3B82F6";
      case Role.EDITOR:
        return "#10B981";
      case Role.VIEWER:
        return "#F59E0B";
      case Role.CLIENT:
        return "#6B7280";
      default:
        return "#6B7280";
    }
  };

  const getRoleLabel = (role: Role) => {
    return role.charAt(0) + role.slice(1).toLowerCase();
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

  const userRole = session?.user?.role as any;
  if (!hasPermission(userRole, "canManageUsers")) {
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
            Access denied. Admin role required to manage users.
          </Alert>
        </Container>
      </Box>
    );
  }

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "#0a0a0f", pt: "80px", pb: 10 }}>
      <Container maxWidth="lg" sx={{ py: 4 }}>
        {/* Header */}
        <Box
          sx={{
            mb: 4,
            display: "flex",
            flexDirection: { xs: "column", sm: "row" },
            justifyContent: "space-between",
            alignItems: { xs: "flex-start", sm: "center" },
            gap: { xs: 2, sm: 0 },
          }}
        >
          <Box sx={{ flex: 1 }}>
            <Typography
              variant="h4"
              sx={{
                fontWeight: 700,
                color: "#ffffff",
                mb: 1,
              }}
            >
              User Management
            </Typography>
            <Typography variant="body2" sx={{ color: "#9ca3af" }}>
              Create and manage admin accounts with role-based access
            </Typography>
          </Box>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleCreate}
            sx={{
              background: "linear-gradient(135deg, #8B5CF6 0%, #A78BFA 100%)",
              color: "#fff",
              fontWeight: 700,
              whiteSpace: "nowrap",
              minWidth: { xs: "100%", sm: "auto" },
              "&:hover": {
                background: "linear-gradient(135deg, #A78BFA 0%, #8B5CF6 100%)",
                boxShadow: "0 4px 16px rgba(139, 92, 246, 0.4)",
              },
            }}
          >
            Create User
          </Button>
        </Box>

        {/* Stats Cards */}
        <Grid container spacing={2} sx={{ mb: 4 }}>
          <Grid item xs={6} sm={3}>
            <Card sx={{ bgcolor: "#1a1a24", border: "1px solid rgba(255, 255, 255, 0.1)" }}>
              <CardContent>
                <Typography variant="h4" sx={{ color: "#ffffff", fontWeight: 700 }}>
                  {users.length}
                </Typography>
                <Typography variant="body2" sx={{ color: "#9ca3af" }}>
                  Total Users
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={6} sm={3}>
            <Card sx={{ bgcolor: "#1a1a24", border: "1px solid rgba(255, 255, 255, 0.1)" }}>
              <CardContent>
                <Typography variant="h4" sx={{ color: "#8B5CF6", fontWeight: 700 }}>
                  {users.filter((u) => u.role === Role.ADMIN).length}
                </Typography>
                <Typography variant="body2" sx={{ color: "#9ca3af" }}>
                  Admins
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={6} sm={3}>
            <Card sx={{ bgcolor: "#1a1a24", border: "1px solid rgba(255, 255, 255, 0.1)" }}>
              <CardContent>
                <Typography variant="h4" sx={{ color: "#3B82F6", fontWeight: 700 }}>
                  {users.filter((u) => u.role === Role.MODERATOR).length}
                </Typography>
                <Typography variant="body2" sx={{ color: "#9ca3af" }}>
                  Moderators
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={6} sm={3}>
            <Card sx={{ bgcolor: "#1a1a24", border: "1px solid rgba(255, 255, 255, 0.1)" }}>
              <CardContent>
                <Typography variant="h4" sx={{ color: "#10B981", fontWeight: 700 }}>
                  {users.filter((u) => u.role === Role.EDITOR || u.role === Role.VIEWER).length}
                </Typography>
                <Typography variant="body2" sx={{ color: "#9ca3af" }}>
                  Editors/Viewers
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Users Table */}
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
                <TableCell sx={{ color: "#9ca3af", fontWeight: 600 }}>Name</TableCell>
                <TableCell sx={{ color: "#9ca3af", fontWeight: 600 }}>Email</TableCell>
                <TableCell sx={{ color: "#9ca3af", fontWeight: 600 }}>Phone</TableCell>
                <TableCell sx={{ color: "#9ca3af", fontWeight: 600 }}>Role</TableCell>
                <TableCell sx={{ color: "#9ca3af", fontWeight: 600 }}>Created</TableCell>
                <TableCell sx={{ color: "#9ca3af", fontWeight: 600 }} align="right">
                  Actions
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.id} sx={{ "&:hover": { bgcolor: "rgba(255, 255, 255, 0.05)" } }}>
                  <TableCell sx={{ color: "#ffffff" }}>{user.name}</TableCell>
                  <TableCell sx={{ color: "#9ca3af" }}>{user.email}</TableCell>
                  <TableCell sx={{ color: "#9ca3af" }}>{user.phone || "-"}</TableCell>
                  <TableCell>
                    <Chip
                      label={getRoleLabel(user.role)}
                      size="small"
                      sx={{
                        bgcolor: getRoleColor(user.role),
                        color: "#fff",
                        fontWeight: 600,
                      }}
                    />
                  </TableCell>
                  <TableCell sx={{ color: "#9ca3af" }}>
                    {new Date(user.createdAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell align="right">
                    <IconButton
                      size="small"
                      onClick={() => handleEdit(user)}
                      sx={{ color: "#3B82F6", mr: 1 }}
                    >
                      <EditIcon fontSize="small" />
                    </IconButton>
                    <IconButton
                      size="small"
                      onClick={() => handleDelete(user)}
                      disabled={user.id === session?.user?.id}
                      sx={{ color: "#ef4444" }}
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>

        {/* Create/Edit Dialog */}
        <Dialog
          open={createDialog || editDialog !== null}
          onClose={() => {
            setCreateDialog(false);
            setEditDialog(null);
          }}
          maxWidth="sm"
          fullWidth
          PaperProps={{
            sx: {
              bgcolor: "#1a1a24",
              border: "1px solid rgba(255, 255, 255, 0.1)",
            },
          }}
        >
          <DialogTitle sx={{ color: "#ffffff" }}>
            {editDialog ? "Edit User" : "Create New User"}
          </DialogTitle>
          <DialogContent>
            <TextField
              fullWidth
              label="Name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              margin="normal"
              sx={{
                "& .MuiOutlinedInput-root": {
                  color: "#ffffff",
                  "& fieldset": { borderColor: "rgba(255, 255, 255, 0.1)" },
                },
                "& .MuiInputLabel-root": { color: "#9ca3af" },
              }}
            />
            <TextField
              fullWidth
              label="Email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              margin="normal"
              sx={{
                "& .MuiOutlinedInput-root": {
                  color: "#ffffff",
                  "& fieldset": { borderColor: "rgba(255, 255, 255, 0.1)" },
                },
                "& .MuiInputLabel-root": { color: "#9ca3af" },
              }}
            />
            <TextField
              fullWidth
              label="Phone Number"
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              margin="normal"
              placeholder="+1234567890"
              sx={{
                "& .MuiOutlinedInput-root": {
                  color: "#ffffff",
                  "& fieldset": { borderColor: "rgba(255, 255, 255, 0.1)" },
                },
                "& .MuiInputLabel-root": { color: "#9ca3af" },
              }}
            />
            <TextField
              fullWidth
              label={editDialog ? "New Password (leave empty to keep current)" : "Password"}
              type="password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              margin="normal"
              required={!editDialog}
              sx={{
                "& .MuiOutlinedInput-root": {
                  color: "#ffffff",
                  "& fieldset": { borderColor: "rgba(255, 255, 255, 0.1)" },
                },
                "& .MuiInputLabel-root": { color: "#9ca3af" },
              }}
            />
            <FormControl fullWidth margin="normal">
              <InputLabel sx={{ color: "#9ca3af" }}>Role</InputLabel>
              <Select
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value as Role })}
                sx={{
                  color: "#ffffff",
                  "& .MuiOutlinedInput-notchedOutline": {
                    borderColor: "rgba(255, 255, 255, 0.1)",
                  },
                  "& .MuiSvgIcon-root": { color: "#9ca3af" },
                }}
              >
                <MenuItem value={Role.ADMIN}>Admin</MenuItem>
                <MenuItem value={Role.MODERATOR}>Moderator</MenuItem>
                <MenuItem value={Role.EDITOR}>Editor</MenuItem>
                <MenuItem value={Role.VIEWER}>Viewer</MenuItem>
                <MenuItem value={Role.CLIENT}>Client</MenuItem>
              </Select>
            </FormControl>
          </DialogContent>
          <DialogActions sx={{ p: 2, borderTop: "1px solid rgba(255, 255, 255, 0.1)" }}>
            <Button
              onClick={() => {
                setCreateDialog(false);
                setEditDialog(null);
              }}
              sx={{ color: "#9ca3af" }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              variant="contained"
              disabled={saving || !formData.name || !formData.email || (!editDialog && !formData.password)}
              sx={{
                bgcolor: "#8B5CF6",
                color: "#fff",
                "&:hover": { bgcolor: "#7C3AED" },
              }}
            >
              {saving ? "Saving..." : editDialog ? "Update" : "Create"}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog
          open={deleteDialog !== null}
          onClose={() => setDeleteDialog(null)}
          PaperProps={{
            sx: {
              bgcolor: "#1a1a24",
              border: "1px solid rgba(255, 255, 255, 0.1)",
            },
          }}
        >
          <DialogTitle sx={{ color: "#ffffff" }}>Delete User</DialogTitle>
          <DialogContent>
            <Typography sx={{ color: "#9ca3af" }}>
              Are you sure you want to delete <strong>{deleteDialog?.name}</strong>? This action
              cannot be undone.
            </Typography>
          </DialogContent>
          <DialogActions sx={{ p: 2, borderTop: "1px solid rgba(255, 255, 255, 0.1)" }}>
            <Button onClick={() => setDeleteDialog(null)} sx={{ color: "#9ca3af" }}>
              Cancel
            </Button>
            <Button
              onClick={handleDeleteConfirm}
              variant="contained"
              disabled={saving}
              sx={{
                bgcolor: "#ef4444",
                color: "#fff",
                "&:hover": { bgcolor: "#dc2626" },
              }}
            >
              {saving ? "Deleting..." : "Delete"}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Snackbars */}
        <Snackbar
          open={!!error}
          autoHideDuration={6000}
          onClose={() => setError("")}
          anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        >
          <Alert severity="error" sx={{ bgcolor: "#1a1a24", color: "#fff" }}>
            {error}
          </Alert>
        </Snackbar>
        <Snackbar
          open={!!success}
          autoHideDuration={6000}
          onClose={() => setSuccess("")}
          anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        >
          <Alert severity="success" sx={{ bgcolor: "#1a1a24", color: "#fff" }}>
            {success}
          </Alert>
        </Snackbar>
      </Container>
    </Box>
  );
}

