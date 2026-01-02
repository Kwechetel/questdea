"use client";

import React, { useState, useEffect } from "react";
import { signIn, useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import {
  Container,
  Box,
  Typography,
  TextField,
  Button,
  Alert,
  CircularProgress,
  useTheme,
  useMediaQuery,
  Paper,
  InputAdornment,
  IconButton,
} from "@mui/material";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import PersonIcon from "@mui/icons-material/Person";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";

export default function ClientLoginPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);

  // Get callbackUrl from query params
  const getCallbackUrl = () => {
    if (typeof window !== "undefined") {
      const urlParams = new URLSearchParams(window.location.search);
      const callbackUrl = urlParams.get("callbackUrl");
      return callbackUrl ? decodeURIComponent(callbackUrl) : "/client";
    }
    return "/client";
  };

  // Check for Configuration error in URL
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const errorParam = urlParams.get("error");
    if (errorParam === "Configuration") {
      setError(
        "Server configuration error: NEXTAUTH_SECRET is missing. Please contact the administrator."
      );
    }
  }, []);

  useEffect(() => {
    if (status === "loading") {
      setCheckingSession(true);
      return;
    }

    if (status === "authenticated" && session) {
      // Check if user is a client
      const userRole = session.user?.role;
      if (userRole === "CLIENT") {
        router.push("/client");
      } else if (userRole === "ADMIN" || userRole === "MODERATOR" || userRole === "EDITOR" || userRole === "VIEWER") {
        // Redirect admin users to admin dashboard
        router.push("/admin");
      }
    } else {
      setCheckingSession(false);
    }
  }, [status, session, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const callbackUrl = getCallbackUrl();
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
        callbackUrl,
      });

      if (result?.error) {
        setError(result.error);
        setLoading(false);
      } else if (result?.ok) {
        // Check user role and redirect accordingly
        const userRole = session?.user?.role;
        if (userRole === "CLIENT") {
          router.push("/client");
        } else {
          router.push("/admin");
        }
      }
    } catch (err: any) {
      setError(err.message || "An error occurred during login");
      setLoading(false);
    }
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

  return (
    <Box
      sx={{
        minHeight: "100vh",
        bgcolor: "#0a0a0f",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        pt: { xs: "80px", sm: 0 },
        pb: 4,
      }}
    >
      <Container maxWidth="sm">
        <Paper
          elevation={0}
          sx={{
            p: { xs: 3, sm: 5 },
            bgcolor: "#1a1a24",
            border: "1px solid rgba(255, 255, 255, 0.1)",
            borderRadius: 3,
            boxShadow: "0 8px 32px rgba(0, 0, 0, 0.4)",
          }}
        >
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              mb: 4,
            }}
          >
            <Box
              sx={{
                width: 64,
                height: 64,
                borderRadius: "50%",
                background: "linear-gradient(135deg, #FF9900 0%, #FFD580 100%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                mb: 2,
                boxShadow: "0 4px 16px rgba(255, 153, 0, 0.3)",
              }}
            >
              <PersonIcon sx={{ fontSize: 32, color: "#1A1A2E" }} />
            </Box>
            <Typography
              variant="h4"
              sx={{
                fontWeight: 700,
                color: "#ffffff",
                mb: 1,
                textAlign: "center",
              }}
            >
              Client Login
            </Typography>
            <Typography
              variant="body2"
              sx={{ color: "#9ca3af", textAlign: "center" }}
            >
              Access your client portal
            </Typography>
          </Box>

          {error && (
            <Alert
              severity="error"
              sx={{
                mb: 3,
                bgcolor: "rgba(239, 68, 68, 0.1)",
                color: "#ef4444",
                border: "1px solid rgba(239, 68, 68, 0.3)",
              }}
            >
              {error}
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit}>
            <TextField
              fullWidth
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              margin="normal"
              autoComplete="email"
              sx={{
                "& .MuiOutlinedInput-root": {
                  color: "#ffffff",
                  "& fieldset": {
                    borderColor: "rgba(255, 255, 255, 0.1)",
                  },
                  "&:hover fieldset": {
                    borderColor: "rgba(255, 255, 255, 0.2)",
                  },
                  "&.Mui-focused fieldset": {
                    borderColor: "#FF9900",
                  },
                },
                "& .MuiInputLabel-root": {
                  color: "#9ca3af",
                },
                "& .MuiInputLabel-root.Mui-focused": {
                  color: "#FF9900",
                },
              }}
            />
            <TextField
              fullWidth
              label="Password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              margin="normal"
              autoComplete="current-password"
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      aria-label="toggle password visibility"
                      onClick={() => setShowPassword(!showPassword)}
                      edge="end"
                      sx={{
                        color: "#9ca3af",
                        "&:hover": {
                          bgcolor: "rgba(255, 255, 255, 0.05)",
                          color: "#FF9900",
                        },
                      }}
                    >
                      {showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
              sx={{
                "& .MuiOutlinedInput-root": {
                  color: "#ffffff",
                  "& fieldset": {
                    borderColor: "rgba(255, 255, 255, 0.1)",
                  },
                  "&:hover fieldset": {
                    borderColor: "rgba(255, 255, 255, 0.2)",
                  },
                  "&.Mui-focused fieldset": {
                    borderColor: "#FF9900",
                  },
                },
                "& .MuiInputLabel-root": {
                  color: "#9ca3af",
                },
                "& .MuiInputLabel-root.Mui-focused": {
                  color: "#FF9900",
                },
              }}
            />
            <Button
              type="submit"
              fullWidth
              variant="contained"
              disabled={loading}
              sx={{
                mt: 3,
                mb: 2,
                py: 1.5,
                background: "linear-gradient(135deg, #FF9900 0%, #FFD580 100%)",
                color: "#1A1A2E",
                fontWeight: 700,
                fontSize: 16,
                textTransform: "none",
                borderRadius: 2,
                boxShadow: "0 4px 16px rgba(255, 153, 0, 0.3)",
                "&:hover": {
                  background: "linear-gradient(135deg, #FFD580 0%, #FF9900 100%)",
                  boxShadow: "0 6px 20px rgba(255, 153, 0, 0.4)",
                },
                "&:disabled": {
                  background: "rgba(255, 153, 0, 0.3)",
                  color: "rgba(26, 26, 46, 0.5)",
                },
              }}
            >
              {loading ? (
                <CircularProgress size={24} sx={{ color: "#1A1A2E" }} />
              ) : (
                "Sign In"
              )}
            </Button>
          </Box>

          <Box sx={{ mt: 3, textAlign: "center" }}>
            <Typography variant="body2" sx={{ color: "#9ca3af" }}>
              Need admin access?{" "}
              <Button
                component="a"
                href="/admin-access"
                sx={{
                  color: "#FF9900",
                  textTransform: "none",
                  fontWeight: 600,
                  "&:hover": {
                    textDecoration: "underline",
                  },
                }}
              >
                Admin Login
              </Button>
            </Typography>
          </Box>
        </Paper>
      </Container>
    </Box>
  );
}

