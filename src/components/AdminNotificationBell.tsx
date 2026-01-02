"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  IconButton,
  Badge,
  Menu,
  MenuItem,
  Typography,
  Box,
  Divider,
  CircularProgress,
  Tooltip,
} from "@mui/material";
import {
  Notifications as NotificationsIcon,
  PersonAdd as PersonAddIcon,
  Chat as ChatIcon,
  WhatsApp as WhatsAppIcon,
} from "@mui/icons-material";

interface NotificationCounts {
  newLeads: number;
  widgetMessages: number;
  whatsappMessages: number;
  total: number;
}

export default function AdminNotificationBell() {
  const router = useRouter();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [counts, setCounts] = useState<NotificationCounts>({
    newLeads: 0,
    widgetMessages: 0,
    whatsappMessages: 0,
    total: 0,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Dragging state
  const [position, setPosition] = useState<{ x: number; y: number } | null>(
    null
  ); // Will be calculated from bottom/right
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const buttonRef = useRef<HTMLButtonElement>(null);

  const fetchNotifications = useCallback(async () => {
    try {
      setError("");
      const response = await fetch("/api/admin/notifications", {
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Failed to fetch notifications");
      }

      const data = await response.json();
      setCounts(data);
    } catch (err: any) {
      setError(err.message || "Failed to load notifications");
      // Silently fail - don't show error to user
      console.error("Notification fetch error:", err);
    }
  }, []);

  // Load saved position from localStorage or use default
  useEffect(() => {
    const savedPosition = localStorage.getItem("notificationBellPosition");
    if (savedPosition) {
      try {
        const pos = JSON.parse(savedPosition);
        setPosition(pos);
      } catch (e) {
        console.error("Failed to parse saved position:", e);
        // Default to bottom-right
        setPosition({ x: window.innerWidth - 80, y: window.innerHeight - 80 });
      }
    } else {
      // Default to bottom-right
      setPosition({ x: window.innerWidth - 80, y: window.innerHeight - 80 });
    }
  }, []);

  // Initial fetch
  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // Auto-refresh every 10 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      fetchNotifications();
    }, 10000); // Refresh every 10 seconds

    return () => clearInterval(interval);
  }, [fetchNotifications]);

  // Handle drag start (mouse)
  const handleMouseDown = (e: React.MouseEvent<HTMLButtonElement>) => {
    // Only start dragging if clicking on the button itself, not the badge
    if ((e.target as HTMLElement).closest(".MuiBadge-badge")) {
      return;
    }

    if (!position) return;

    e.preventDefault();
    setIsDragging(true);
    setDragStart({
      x: e.clientX - position.x,
      y: e.clientY - position.y,
    });
  };

  // Handle drag start (touch)
  const handleTouchStart = (e: React.TouchEvent<HTMLButtonElement>) => {
    // Only start dragging if touching the button itself, not the badge
    if ((e.target as HTMLElement).closest(".MuiBadge-badge")) {
      return;
    }

    if (!position) return;

    e.preventDefault();
    const touch = e.touches[0];
    setIsDragging(true);
    setDragStart({
      x: touch.clientX - position.x,
      y: touch.clientY - position.y,
    });
  };

  // Handle drag (mouse and touch)
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging || !position) return;

      const newX = e.clientX - dragStart.x;
      const newY = e.clientY - dragStart.y;

      // Constrain to viewport
      const maxX = window.innerWidth - 56; // Button width
      const maxY = window.innerHeight - 56; // Button height

      const constrainedPos = {
        x: Math.max(0, Math.min(newX, maxX)),
        y: Math.max(0, Math.min(newY, maxY)),
      };

      setPosition(constrainedPos);
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!isDragging || !position) return;

      e.preventDefault(); // Prevent scrolling while dragging
      const touch = e.touches[0];

      const newX = touch.clientX - dragStart.x;
      const newY = touch.clientY - dragStart.y;

      // Constrain to viewport
      const maxX = window.innerWidth - 56; // Button width
      const maxY = window.innerHeight - 56; // Button height

      const constrainedPos = {
        x: Math.max(0, Math.min(newX, maxX)),
        y: Math.max(0, Math.min(newY, maxY)),
      };

      setPosition(constrainedPos);
    };

    const handleMouseUp = () => {
      if (isDragging && position) {
        setIsDragging(false);
        // Save position to localStorage
        const maxX = window.innerWidth - 56;
        const maxY = window.innerHeight - 56;
        const currentPos = {
          x: Math.max(0, Math.min(position.x, maxX)),
          y: Math.max(0, Math.min(position.y, maxY)),
        };
        localStorage.setItem(
          "notificationBellPosition",
          JSON.stringify(currentPos)
        );
      }
    };

    const handleTouchEnd = () => {
      if (isDragging && position) {
        setIsDragging(false);
        // Save position to localStorage
        const maxX = window.innerWidth - 56;
        const maxY = window.innerHeight - 56;
        const currentPos = {
          x: Math.max(0, Math.min(position.x, maxX)),
          y: Math.max(0, Math.min(position.y, maxY)),
        };
        localStorage.setItem(
          "notificationBellPosition",
          JSON.stringify(currentPos)
        );
      }
    };

    if (isDragging) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
      document.addEventListener("touchmove", handleTouchMove, {
        passive: false,
      });
      document.addEventListener("touchend", handleTouchEnd);
    }

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
      document.removeEventListener("touchmove", handleTouchMove);
      document.removeEventListener("touchend", handleTouchEnd);
    };
  }, [isDragging, dragStart, position]);

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    // Don't open menu if we just finished dragging
    if (isDragging) {
      return;
    }

    setAnchorEl(event.currentTarget);
    // Refresh when opening menu
    fetchNotifications();
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleNavigate = (path: string) => {
    handleClose();
    router.push(path);
  };

  const open = Boolean(anchorEl);

  if (!position) {
    return null; // Don't render until position is calculated
  }

  // Hide notification bell if there are no notifications
  if (counts.total === 0) {
    return null;
  }

  return (
    <>
      <Tooltip title="Notifications - Drag to move">
        <IconButton
          ref={buttonRef}
          onClick={handleClick}
          onMouseDown={handleMouseDown}
          onTouchStart={handleTouchStart}
          sx={{
            position: "fixed",
            left: `${position.x}px`,
            top: `${position.y}px`,
            zIndex: 1300,
            width: 56,
            height: 56,
            bgcolor: "#FF9900",
            color: "#1A1A2E",
            boxShadow: "0 4px 16px rgba(255, 153, 0, 0.4)",
            cursor: isDragging ? "grabbing" : "grab",
            "&:hover": {
              bgcolor: "#FFD580",
              boxShadow: "0 6px 20px rgba(255, 153, 0, 0.6)",
            },
            transition: isDragging ? "none" : "all 0.3s ease",
            userSelect: "none",
            touchAction: "none",
          }}
        >
          <Badge
            badgeContent={counts.total}
            color="error"
            sx={{
              "& .MuiBadge-badge": {
                bgcolor: "#EF4444",
                color: "#fff",
                fontWeight: 700,
                fontSize: "0.75rem",
                minWidth: 20,
                height: 20,
              },
            }}
          >
            <NotificationsIcon />
          </Badge>
        </IconButton>
      </Tooltip>

      <Menu
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        anchorOrigin={{
          vertical: "top",
          horizontal: "left",
        }}
        transformOrigin={{
          vertical: "bottom",
          horizontal: "right",
        }}
        PaperProps={{
          sx: {
            mt: -1,
            minWidth: 280,
            maxWidth: 320,
            bgcolor: "#1a1a24",
            border: "1px solid rgba(255, 153, 0, 0.2)",
            borderRadius: 2,
            boxShadow: "0 8px 32px rgba(0, 0, 0, 0.4)",
          },
        }}
      >
        <Box sx={{ p: 2, pb: 1 }}>
          <Typography
            variant="h6"
            sx={{
              color: "#fff",
              fontWeight: 700,
              fontSize: "1rem",
              display: "flex",
              alignItems: "center",
              gap: 1,
            }}
          >
            <NotificationsIcon sx={{ fontSize: 20, color: "#FF9900" }} />
            Notifications
          </Typography>
        </Box>

        <Divider sx={{ borderColor: "rgba(255, 255, 255, 0.1)" }} />

        {loading ? (
          <Box sx={{ p: 3, display: "flex", justifyContent: "center" }}>
            <CircularProgress size={24} sx={{ color: "#FF9900" }} />
          </Box>
        ) : (
          <>
            <MenuItem
              onClick={() => handleNavigate("/admin/leads")}
              disabled={counts.newLeads === 0}
              sx={{
                py: 1.5,
                px: 2,
                "&:hover": {
                  bgcolor: "rgba(255, 153, 0, 0.1)",
                },
                "&.Mui-disabled": {
                  opacity: 0.5,
                },
              }}
            >
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 2,
                  width: "100%",
                }}
              >
                <Box
                  sx={{
                    width: 40,
                    height: 40,
                    borderRadius: 1,
                    bgcolor: "rgba(59, 130, 246, 0.2)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <PersonAddIcon sx={{ color: "#3B82F6", fontSize: 20 }} />
                </Box>
                <Box sx={{ flex: 1 }}>
                  <Typography
                    sx={{
                      color: "#fff",
                      fontWeight: 600,
                      fontSize: "0.875rem",
                    }}
                  >
                    New Leads
                  </Typography>
                  <Typography sx={{ color: "#9ca3af", fontSize: "0.75rem" }}>
                    {counts.newLeads === 0
                      ? "No new leads"
                      : `${counts.newLeads} new lead${
                          counts.newLeads !== 1 ? "s" : ""
                        }`}
                  </Typography>
                </Box>
                {counts.newLeads > 0 && (
                  <Box
                    sx={{
                      bgcolor: "#EF4444",
                      color: "#fff",
                      borderRadius: "50%",
                      width: 24,
                      height: 24,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "0.75rem",
                      fontWeight: 700,
                    }}
                  >
                    {counts.newLeads}
                  </Box>
                )}
              </Box>
            </MenuItem>

            <MenuItem
              onClick={() =>
                handleNavigate("/admin/whatsapp-chat?source=widget")
              }
              disabled={counts.widgetMessages === 0}
              sx={{
                py: 1.5,
                px: 2,
                "&:hover": {
                  bgcolor: "rgba(139, 92, 246, 0.1)",
                },
                "&.Mui-disabled": {
                  opacity: 0.5,
                },
              }}
            >
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 2,
                  width: "100%",
                }}
              >
                <Box
                  sx={{
                    width: 40,
                    height: 40,
                    borderRadius: 1,
                    bgcolor: "rgba(139, 92, 246, 0.2)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <ChatIcon sx={{ color: "#8B5CF6", fontSize: 20 }} />
                </Box>
                <Box sx={{ flex: 1 }}>
                  <Typography
                    sx={{
                      color: "#fff",
                      fontWeight: 600,
                      fontSize: "0.875rem",
                    }}
                  >
                    Widget Messages
                  </Typography>
                  <Typography sx={{ color: "#9ca3af", fontSize: "0.75rem" }}>
                    {counts.widgetMessages === 0
                      ? "No new messages"
                      : `${counts.widgetMessages} unread message${
                          counts.widgetMessages !== 1 ? "s" : ""
                        }`}
                  </Typography>
                </Box>
                {counts.widgetMessages > 0 && (
                  <Box
                    sx={{
                      bgcolor: "#EF4444",
                      color: "#fff",
                      borderRadius: "50%",
                      width: 24,
                      height: 24,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "0.75rem",
                      fontWeight: 700,
                    }}
                  >
                    {counts.widgetMessages}
                  </Box>
                )}
              </Box>
            </MenuItem>

            <MenuItem
              onClick={() => handleNavigate("/admin/whatsapp-chat")}
              disabled={counts.whatsappMessages === 0}
              sx={{
                py: 1.5,
                px: 2,
                "&:hover": {
                  bgcolor: "rgba(16, 185, 129, 0.1)",
                },
                "&.Mui-disabled": {
                  opacity: 0.5,
                },
              }}
            >
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 2,
                  width: "100%",
                }}
              >
                <Box
                  sx={{
                    width: 40,
                    height: 40,
                    borderRadius: 1,
                    bgcolor: "rgba(16, 185, 129, 0.2)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <WhatsAppIcon sx={{ color: "#10b981", fontSize: 20 }} />
                </Box>
                <Box sx={{ flex: 1 }}>
                  <Typography
                    sx={{
                      color: "#fff",
                      fontWeight: 600,
                      fontSize: "0.875rem",
                    }}
                  >
                    WhatsApp Messages
                  </Typography>
                  <Typography sx={{ color: "#9ca3af", fontSize: "0.75rem" }}>
                    {counts.whatsappMessages === 0
                      ? "No new messages"
                      : `${counts.whatsappMessages} unread message${
                          counts.whatsappMessages !== 1 ? "s" : ""
                        }`}
                  </Typography>
                </Box>
                {counts.whatsappMessages > 0 && (
                  <Box
                    sx={{
                      bgcolor: "#EF4444",
                      color: "#fff",
                      borderRadius: "50%",
                      width: 24,
                      height: 24,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "0.75rem",
                      fontWeight: 700,
                    }}
                  >
                    {counts.whatsappMessages}
                  </Box>
                )}
              </Box>
            </MenuItem>

            {counts.total === 0 && (
              <>
                <Divider sx={{ borderColor: "rgba(255, 255, 255, 0.1)" }} />
                <Box sx={{ p: 2, textAlign: "center" }}>
                  <Typography sx={{ color: "#9ca3af", fontSize: "0.875rem" }}>
                    No new notifications
                  </Typography>
                </Box>
              </>
            )}
          </>
        )}
      </Menu>
    </>
  );
}
