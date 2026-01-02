"use client";

import React, {
  useState,
  useEffect,
  useRef,
  useTransition,
  useMemo,
} from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { hasPermission } from "@/lib/permissions";
import {
  Container,
  Typography,
  Box,
  Paper,
  TextField,
  Button,
  CircularProgress,
  Alert,
  Avatar,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Divider,
  Chip,
  useTheme,
  useMediaQuery,
  IconButton,
  InputAdornment,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText as MuiListItemText,
  Tooltip,
  Switch,
  FormControlLabel,
} from "@mui/material";
import {
  Send as SendIcon,
  ArrowBack as ArrowBackIcon,
  Chat as ChatIcon,
  Phone as PhoneIcon,
  MoreVert as MoreVertIcon,
  AttachFile as AttachFileIcon,
  EmojiEmotions as EmojiEmotionsIcon,
  CheckCircle as CheckCircleIcon,
  DoneAll as DoneAllIcon,
  Search as SearchIcon,
  PersonAdd as PersonAddIcon,
  UploadFile as UploadFileIcon,
  Edit as EditIcon,
  PushPin as PushPinIcon,
  Delete as DeleteIcon,
  MarkEmailRead as MarkEmailReadIcon,
  MarkEmailUnread as MarkEmailUnreadIcon,
  Add as AddIcon,
  AccountCircle as AccountCircleIcon,
  Refresh as RefreshIcon,
  Language as LanguageIcon,
  ContentCopy as ContentCopyIcon,
  Archive as ArchiveIcon,
  Unarchive as UnarchiveIcon,
} from "@mui/icons-material";

interface Conversation {
  phoneNumber: string;
  contactName: string | null;
  lastMessage: string;
  lastMessageType: string;
  lastMessageDirection: string;
  lastMessageTime: string;
  unreadCount: number;
  totalMessages: number;
  isPinned: boolean;
  isArchived: boolean;
  lastReadAt: string | null;
  source?: string; // "whatsapp" or "widget"
}

interface Message {
  id: string;
  messageId: string;
  from: string;
  to: string;
  text: string | null;
  type: string;
  direction: string;
  status: string | null;
  source?: string | null; // "widget_client", "admin", "whatsapp"
  timestamp: string;
  createdAt: string;
}

// Parse WhatsApp formatting and return React elements
const parseWhatsAppFormatting = (
  text: string,
  skipQuoteCheck: boolean = false,
  isAdminMessage: boolean = false
): React.ReactNode => {
  if (!text) return text;

  const parts: React.ReactNode[] = [];
  let key = 0;

  // Extract admin name signature (^name) from the end of the message if it's an admin message
  let messageText = text;
  let adminNameSignature: string | null = null;

  if (isAdminMessage) {
    const namePattern = /\n\^([^\n]+)$/;
    const nameMatch = messageText.match(namePattern);
    if (nameMatch) {
      adminNameSignature = nameMatch[1];
      messageText = messageText.replace(namePattern, ""); // Remove the name from main text
    }
  }

  // Regex patterns for WhatsApp formatting
  // Order matters: code blocks first, then bold/italic/strikethrough
  const patterns = [
    {
      // Code blocks: ```text```
      regex: /```([^`]+)```/g,
      render: (match: string, content: string) => (
        <Box
          key={key++}
          component="span"
          sx={{
            fontFamily: "monospace",
            backgroundColor: "rgba(255, 255, 255, 0.1)",
            padding: "2px 4px",
            borderRadius: "3px",
            fontSize: "0.85em",
          }}
        >
          {content}
        </Box>
      ),
    },
    {
      // Bold: *text*
      regex: /\*([^*]+)\*/g,
      render: (match: string, content: string) => (
        <Box key={key++} component="strong" sx={{ fontWeight: 700 }}>
          {content}
        </Box>
      ),
    },
    {
      // Italic: _text_
      regex: /_([^_]+)_/g,
      render: (match: string, content: string) => (
        <Box key={key++} component="em" sx={{ fontStyle: "italic" }}>
          {content}
        </Box>
      ),
    },
    {
      // Strikethrough: ~text~
      regex: /~([^~]+)~/g,
      render: (match: string, content: string) => (
        <Box
          key={key++}
          component="span"
          sx={{ textDecoration: "line-through", opacity: 0.7 }}
        >
          {content}
        </Box>
      ),
    },
  ];

  // Check if text starts with quote marker: > text (at line start)
  // Only check if not already in recursive call
  if (!skipQuoteCheck) {
    const lines = messageText.split("\n");
    if (lines.length > 0 && lines[0].trim().startsWith(">")) {
      // First line is a quote, rest is normal text
      const quoteText = lines[0].replace(/^>\s*/, "");
      const remainingText = lines.slice(1).join("\n");

      const quoteContent = quoteText
        ? parseWhatsAppFormatting(quoteText, true, false)
        : quoteText;
      const remainingContent = remainingText
        ? parseWhatsAppFormatting(remainingText, true, false)
        : remainingText;

      // Add admin name signature at the bottom if present
      if (adminNameSignature) {
        return (
          <>
            <Box
              sx={{
                borderLeft: "3px solid rgba(255, 153, 0, 0.5)",
                paddingLeft: 1.5,
                marginLeft: 0.5,
                marginBottom: 0.5,
                fontStyle: "italic",
                opacity: 0.9,
              }}
            >
              {quoteContent}
            </Box>
            {remainingContent}
            <Box
              component="div"
              sx={{
                display: "block",
                mt: 0.75,
                pt: 0.5,
                borderTop: "1px solid rgba(255, 255, 255, 0.1)",
                fontSize: "0.75rem",
                color: "rgba(255, 255, 255, 0.6)",
                fontStyle: "italic",
                fontWeight: 400,
              }}
            >
              ^{adminNameSignature}
            </Box>
          </>
        );
      }

      return (
        <>
          <Box
            sx={{
              borderLeft: "3px solid rgba(255, 153, 0, 0.5)",
              paddingLeft: 1.5,
              marginLeft: 0.5,
              marginBottom: 0.5,
              fontStyle: "italic",
              opacity: 0.9,
            }}
          >
            {quoteContent}
          </Box>
          {remainingContent}
        </>
      );
    }
  }

  // Find all matches with their positions
  const matches: Array<{
    start: number;
    end: number;
    pattern: (typeof patterns)[0];
    match: RegExpMatchArray;
  }> = [];

  patterns.forEach((pattern) => {
    const regex = new RegExp(pattern.regex.source, "g");
    let match;
    while ((match = regex.exec(messageText)) !== null) {
      matches.push({
        start: match.index,
        end: match.index + match[0].length,
        pattern,
        match,
      });
    }
  });

  // Sort matches by position
  matches.sort((a, b) => a.start - b.start);

  // Remove overlapping matches (keep first match)
  const nonOverlappingMatches: typeof matches = [];
  for (let i = 0; i < matches.length; i++) {
    const current = matches[i];
    const overlaps = nonOverlappingMatches.some(
      (existing) =>
        (current.start >= existing.start && current.start < existing.end) ||
        (current.end > existing.start && current.end <= existing.end) ||
        (current.start <= existing.start && current.end >= existing.end)
    );
    if (!overlaps) {
      nonOverlappingMatches.push(current);
    }
  }

  // Build parts array
  let lastIndex = 0;
  nonOverlappingMatches.forEach((matchInfo) => {
    // Add text before match
    if (matchInfo.start > lastIndex) {
      const beforeText = messageText.substring(lastIndex, matchInfo.start);
      if (beforeText) {
        parts.push(beforeText);
      }
    }

    // Add formatted content
    const content = matchInfo.match[1];
    parts.push(matchInfo.pattern.render(matchInfo.match[0], content));

    lastIndex = matchInfo.end;
  });

  // Add remaining text
  if (lastIndex < messageText.length) {
    const remainingText = messageText.substring(lastIndex);
    if (remainingText) {
      parts.push(remainingText);
    }
  }

  // If no matches found, return message text (without admin name)
  if (parts.length === 0) {
    parts.push(messageText);
  }

  // Add admin name signature at the bottom if present
  if (adminNameSignature) {
    return (
      <>
        {parts}
        <Box
          component="div"
          sx={{
            display: "block",
            mt: 0.75,
            pt: 0.5,
            borderTop: "1px solid rgba(255, 255, 255, 0.1)",
            fontSize: "0.75rem",
            color: "rgba(255, 255, 255, 0.6)",
            fontStyle: "italic",
            fontWeight: 400,
          }}
        >
          ^{adminNameSignature}
        </Box>
      </>
    );
  }

  return <>{parts}</>;
};

export default function WhatsAppChatPage() {
  const { data: session, status } = useSession();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<
    string | null
  >(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(false); // Start as false to prevent hydration issues
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [archivedConversations, setArchivedConversations] = useState<
    Conversation[]
  >([]);
  const [showAddContact, setShowAddContact] = useState(false);
  const [editingContact, setEditingContact] = useState<string | null>(null);
  const [contactForm, setContactForm] = useState({
    name: "",
    email: "",
    notes: "",
  });
  const [menuAnchor, setMenuAnchor] = useState<null | HTMLElement>(null);
  const [menuConversation, setMenuConversation] = useState<string | null>(null);
  const [conversationMenuPosition, setConversationMenuPosition] = useState<{
    top: number;
    left: number;
  } | null>(null);
  const conversationsListRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const [showNewConversation, setShowNewConversation] = useState(false);
  const [newConversationPhone, setNewConversationPhone] = useState("");
  const [newConversationName, setNewConversationName] = useState("");
  const [isMounted, setIsMounted] = useState(false);
  const [isPending, startTransition] = useTransition();
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const previousConversationsRef = useRef<Conversation[]>([]);
  const [updatingSources, setUpdatingSources] = useState(false);
  const [messageMenuAnchor, setMessageMenuAnchor] =
    useState<null | HTMLElement>(null);
  const [messageMenuPosition, setMessageMenuPosition] = useState<{
    top: number;
    left: number;
  } | null>(null);
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null);
  const [editingMessage, setEditingMessage] = useState<Message | null>(null);
  const [editMessageText, setEditMessageText] = useState("");

  // Track when component is mounted (after hydration)
  useEffect(() => {
    // Use setTimeout to ensure this runs after hydration
    const timer = setTimeout(() => {
      setIsMounted(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!isMounted) return;

    startTransition(() => {
      if (status === "loading") {
        setCheckingSession(true);
        return;
      }

      if (status === "unauthenticated") {
        window.location.href = "/admin-access";
        return;
      }

      // Check if user has WhatsApp view permission
      const userRole = session?.user?.role as any;
      if (
        status === "authenticated" &&
        !hasPermission(userRole, "canViewWhatsApp")
      ) {
        window.location.href = "/admin-access";
        return;
      }

      setCheckingSession(false);
    });
  }, [status, session, isMounted]);

  useEffect(() => {
    if (!isMounted || checkingSession || status === "loading") return;

    // Check for phone parameter in URL
    const urlParams = new URLSearchParams(window.location.search);
    const phoneParam = urlParams.get("phone");

    // Initial load with loading indicator
    startTransition(() => {
      fetchConversations(true);
    });

    // If phone parameter exists, select that conversation after conversations load
    if (phoneParam) {
      const normalizedPhone = decodeURIComponent(phoneParam).replace(
        /\s+/g,
        ""
      );
      // Wait a bit for conversations to load, then select
      setTimeout(() => {
        startTransition(() => {
          setSelectedConversation(normalizedPhone);
        });
      }, 500);
    }

    // Refresh conversations every 60 seconds (reduced frequency, no loading indicator)
    const interval = setInterval(() => {
      fetchConversations(false); // Silent refresh without loading indicator
    }, 60000);
    return () => clearInterval(interval);
  }, [checkingSession, status, isMounted]);

  useEffect(() => {
    if (!isMounted || !selectedConversation) return;

    startTransition(() => {
      fetchMessages(selectedConversation);
    });

    // Refresh messages every 10 seconds when conversation is selected
    const interval = setInterval(() => {
      startTransition(() => {
        fetchMessages(selectedConversation);
      });
    }, 10000);
    return () => clearInterval(interval);
  }, [selectedConversation, isMounted]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const fetchConversations = async (showLoading = false) => {
    if (!isMounted) return;

    if (showLoading) {
      startTransition(() => {
        setLoading(true);
      });
    }

    try {
      const res = await fetch("/api/whatsapp/conversations", {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to fetch conversations");
      const data = await res.json();

      startTransition(() => {
        previousConversationsRef.current = data;
        setConversations(data);
        setError("");
        if (showLoading) {
          setLoading(false);
        }
      });
    } catch (err: any) {
      startTransition(() => {
        setError(err.message || "Failed to load conversations");
        if (showLoading) {
          setLoading(false);
        }
      });
    }
  };

  const fetchArchivedConversations = async () => {
    if (!isMounted) return;

    try {
      const res = await fetch("/api/whatsapp/conversations?archived=true", {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to fetch archived conversations");
      const data = await res.json();

      startTransition(() => {
        setArchivedConversations(data);
      });
    } catch (err: any) {
      console.error("Error fetching archived conversations:", err);
    }
  };

  // Fetch archived conversations when toggle is enabled
  useEffect(() => {
    if (!isMounted) return;

    if (showArchived) {
      fetchArchivedConversations();
      // Refresh archived list periodically
      const interval = setInterval(() => {
        fetchArchivedConversations();
      }, 60000);
      return () => clearInterval(interval);
    }
  }, [showArchived, isMounted]);

  // Auto-toggle to WBA Chat when coming from leads
  useEffect(() => {
    if (!isMounted || !selectedConversation || conversations.length === 0) return;

    // Check if we came from leads page
    const urlParams = new URLSearchParams(window.location.search);
    const fromLeads = urlParams.get("from") === "leads";

    if (fromLeads) {
      const conversation =
        conversations.find((c) => c.phoneNumber === selectedConversation) ||
        archivedConversations.find((c) => c.phoneNumber === selectedConversation);

      // If conversation exists and source is not "widget", toggle it to "widget"
      if (conversation && conversation.source !== "widget") {
        const updateSource = async () => {
          try {
            const res = await fetch(
              `/api/whatsapp/conversations/${encodeURIComponent(selectedConversation)}`,
              {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({ source: "widget" }),
              }
            );

            if (res.ok) {
              // Refresh conversations to reflect the change
              fetchConversations(false);
              if (showArchived) {
                fetchArchivedConversations();
              }
              // Remove the from=leads parameter from URL to avoid retriggering
              urlParams.delete("from");
              const newUrl = `${window.location.pathname}${urlParams.toString() ? `?${urlParams.toString()}` : ""}`;
              window.history.replaceState({}, "", newUrl);
            }
          } catch (err) {
            console.error("Error updating conversation source:", err);
          }
        };
        updateSource();
      } else if (conversation && conversation.source === "widget") {
        // Already set to widget, just remove the parameter
        urlParams.delete("from");
        const newUrl = `${window.location.pathname}${urlParams.toString() ? `?${urlParams.toString()}` : ""}`;
        window.history.replaceState({}, "", newUrl);
      } else if (!conversation) {
        // Conversation doesn't exist yet, create it with widget source
        const createWithWidgetSource = async () => {
          try {
            const res = await fetch(
              `/api/whatsapp/conversations/${encodeURIComponent(selectedConversation)}`,
              {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({ source: "widget" }),
              }
            );

            if (res.ok) {
              // Refresh conversations to show the new one
              fetchConversations(false);
              if (showArchived) {
                fetchArchivedConversations();
              }
              // Remove the from=leads parameter from URL to avoid retriggering
              urlParams.delete("from");
              const newUrl = `${window.location.pathname}${urlParams.toString() ? `?${urlParams.toString()}` : ""}`;
              window.history.replaceState({}, "", newUrl);
            }
          } catch (err) {
            console.error("Error creating conversation with widget source:", err);
            // Remove parameter even on error to avoid retriggering
            urlParams.delete("from");
            const newUrl = `${window.location.pathname}${urlParams.toString() ? `?${urlParams.toString()}` : ""}`;
            window.history.replaceState({}, "", newUrl);
          }
        };
        createWithWidgetSource();
      }
    }
  }, [selectedConversation, isMounted, conversations, archivedConversations, showArchived, fetchConversations, fetchArchivedConversations]);

  const fetchMessages = async (phoneNumber: string) => {
    try {
      const res = await fetch(
        `/api/whatsapp/messages?phone=${encodeURIComponent(phoneNumber)}`,
        {
          credentials: "include",
        }
      );

      if (!res.ok) {
        let errorData: any = {
          message: "Unknown error",
          error: "UNKNOWN_ERROR",
        };

        // Try to parse error response, but handle cases where response isn't valid JSON
        try {
          const text = await res.text();
          if (text && text.trim()) {
            try {
              errorData = JSON.parse(text);
            } catch (parseError) {
              // If JSON parsing fails, use the text as the message
              errorData = {
                message: text || `Failed to fetch messages (${res.status})`,
              };
            }
          } else {
            // Empty response body
            errorData = { message: `Failed to fetch messages (${res.status})` };
          }
        } catch (textError) {
          // If even text() fails, use default error
          console.error("Failed to read error response:", textError);
          errorData = { message: `Failed to fetch messages (${res.status})` };
        }

        console.error("Failed to fetch messages:", res.status, errorData);

        // Handle database connection errors gracefully
        if (
          res.status === 503 &&
          (errorData.error === "DATABASE_CONNECTION_ERROR" ||
            errorData.message?.includes("Database connection"))
        ) {
          startTransition(() => {
            setError(
              "Database connection issue. Please try again in a moment."
            );
            setMessages([]);
          });
          return;
        }

        // For other errors (including 500), show the error message but don't throw
        // This prevents the component from crashing
        const errorMessage =
          errorData.message || `Failed to fetch messages (${res.status})`;
        startTransition(() => {
          setError(errorMessage);
          // Keep existing messages instead of clearing them on error
        });
        return;
      }

      const data = await res.json();

      // Debug: Log message data to check for emojis (only log once per fetch, not on every refresh)
      if (data.length > 0 && process.env.NODE_ENV === "development") {
        const firstMessage = data[0];
        if (firstMessage.text) {
          const emojiRegex =
            /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]|[\u{1F600}-\u{1F64F}]|[\u{1F680}-\u{1F6FF}]|[\u{1F1E0}-\u{1F1FF}]/gu;
          if (emojiRegex.test(firstMessage.text)) {
            console.log(
              "✅ Emojis found in fetched message:",
              firstMessage.text
            );
          }
        }
      }

      // Clear any previous errors on successful fetch
      setError("");

      startTransition(() => {
        setMessages(data);
      });

      // Mark conversation as read when opening
      try {
        await fetch(
          `/api/whatsapp/conversations/${encodeURIComponent(phoneNumber)}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ markAsRead: true }),
          }
        );
        // Refresh conversations to update unread count (silent refresh)
        fetchConversations(false);
      } catch (err) {
        // Silently fail - not critical
        console.error("Error marking as read:", err);
      }
    } catch (err: any) {
      console.error("Error fetching messages:", err);
      // Set error message for non-database connection errors
      // (database connection errors are already handled above)
      if (err.message && !err.message.includes("Database connection")) {
        setError(err.message || "Failed to fetch messages. Please try again.");
      }
      // Set empty messages array on error to prevent UI issues
      startTransition(() => {
        setMessages([]);
      });
    }
  };

  // Handle typing status updates
  const handleTypingStatus = async (isTyping: boolean) => {
    if (!selectedConversation) return;

    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }

    // If typing, send status immediately
    if (isTyping) {
      try {
        await fetch("/api/whatsapp/typing-status", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            phone: selectedConversation,
            isTyping: true,
          }),
        });
      } catch (err) {
        // Silently fail - typing status is not critical
        console.error("Error sending typing status:", err);
      }

      // Set timeout to clear typing status after 3 seconds of inactivity
      typingTimeoutRef.current = setTimeout(() => {
        handleTypingStatus(false);
      }, 3000);
    } else {
      // Not typing - clear status
      try {
        await fetch("/api/whatsapp/typing-status", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            phone: selectedConversation,
            isTyping: false,
          }),
        });
      } catch (err) {
        // Silently fail
        console.error("Error clearing typing status:", err);
      }
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedConversation || sending) return;

    // Clear typing status when sending
    handleTypingStatus(false);

    setSending(true);
    setError("");

    try {
      const res = await fetch("/api/whatsapp/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          to: selectedConversation,
          message: newMessage,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to send message");
      }

      setNewMessage("");
      // Refresh messages
      await fetchMessages(selectedConversation);
      fetchConversations(false); // Silent refresh after sending message
    } catch (err: any) {
      setError(err.message || "Failed to send message");
    } finally {
      setSending(false);
    }
  };

  const formatPhoneNumber = (phone: string) => {
    if (phone.startsWith("+")) {
      return phone;
    }
    return `+${phone}`;
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const hours = date.getHours();
    const minutes = date.getMinutes();
    return `${hours.toString().padStart(2, "0")}:${minutes
      .toString()
      .padStart(2, "0")}`;
  };

  const formatDate = (timestamp: string) => {
    const date = new Date(timestamp);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return "Today";
    } else if (date.toDateString() === yesterday.toDateString()) {
      return "Yesterday";
    } else {
      return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
    }
  };

  const getMessageStatusIcon = (status: string | null, direction: string) => {
    if (direction !== "OUTGOING") return null;

    switch (status?.toUpperCase()) {
      case "SENT":
        return (
          <CheckCircleIcon
            sx={{ fontSize: 16, color: "#ffffff", opacity: 0.6 }}
          />
        );
      case "DELIVERED":
        return (
          <DoneAllIcon sx={{ fontSize: 16, color: "#ffffff", opacity: 0.6 }} />
        );
      case "READ":
        return <DoneAllIcon sx={{ fontSize: 16, color: "#ffffff" }} />;
      default:
        return (
          <CheckCircleIcon
            sx={{ fontSize: 16, color: "#ffffff", opacity: 0.6 }}
          />
        );
    }
  };

  // Sort conversations: widget conversations first, then WhatsApp, then by pinned and last message time
  const sortedConversations = useMemo(() => {
    return [...conversations].sort((a, b) => {
      // First, separate by source: widget conversations first
      // Handle undefined/null source values (default to "whatsapp")
      const aSource = a.source || "whatsapp";
      const bSource = b.source || "whatsapp";

      // Debug logging (remove in production)
      if (process.env.NODE_ENV === "development" && conversations.length > 0) {
        console.log("Sorting conversations:", {
          a: { phone: a.phoneNumber, source: aSource },
          b: { phone: b.phoneNumber, source: bSource },
        });
      }

      if (aSource === "widget" && bSource !== "widget") return -1;
      if (aSource !== "widget" && bSource === "widget") return 1;

      // Then by pinned status
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;

      // Then by last message time (most recent first)
      return (
        new Date(b.lastMessageTime).getTime() -
        new Date(a.lastMessageTime).getTime()
      );
    });
  }, [conversations]);

  // Sort archived conversations
  const sortedArchivedConversations = useMemo(() => {
    return [...archivedConversations].sort((a, b) => {
      // Sort by last message time (most recent first)
      return (
        new Date(b.lastMessageTime).getTime() -
        new Date(a.lastMessageTime).getTime()
      );
    });
  }, [archivedConversations]);

  // Use archived or active conversations based on toggle
  const conversationsToDisplay = showArchived
    ? sortedArchivedConversations
    : sortedConversations;

  // Filter conversations: non-admin users only see widget conversations
  // Get user role for filtering
  const currentUserRole = session?.user?.role as any;
  const isAdmin = currentUserRole === "ADMIN";
  const roleFilteredConversations = isAdmin
    ? conversationsToDisplay
    : conversationsToDisplay.filter(
        (conv) => (conv.source || "whatsapp") === "widget"
      );

  const filteredConversations = roleFilteredConversations.filter(
    (conv) =>
      conv.phoneNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (conv.contactName &&
        conv.contactName.toLowerCase().includes(searchQuery.toLowerCase())) ||
      conv.lastMessage.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleAddContact = async () => {
    if (!selectedConversation || !contactForm.name.trim()) return;

    try {
      // Normalize phone number to match database format
      let normalizedPhone = selectedConversation.replace(/\s+/g, "");
      if (!normalizedPhone.startsWith("+")) {
        normalizedPhone = `+${normalizedPhone}`;
      }

      const res = await fetch("/api/whatsapp/contacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          phoneNumber: normalizedPhone,
          name: contactForm.name,
          email: contactForm.email || null,
          notes: contactForm.notes || null,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to add contact");
      }

      setShowAddContact(false);
      setContactForm({ name: "", email: "", notes: "" });
      // Refresh conversations to show the new contact name
      fetchConversations(false); // Silent refresh after adding contact
    } catch (err: any) {
      setError(err.message || "Failed to add contact");
    }
  };

  const handleUpdateContact = async () => {
    if (!editingContact || !contactForm.name.trim()) return;

    try {
      const res = await fetch(
        `/api/whatsapp/contacts/${encodeURIComponent(editingContact)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            name: contactForm.name,
            email: contactForm.email || null,
            notes: contactForm.notes || null,
          }),
        }
      );

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to update contact");
      }

      setEditingContact(null);
      setContactForm({ name: "", email: "", notes: "" });
      fetchConversations(false); // Silent refresh after updating contact
    } catch (err: any) {
      setError(err.message || "Failed to update contact");
    }
  };

  const handleImportCSV = async (csvContent: string) => {
    try {
      const res = await fetch("/api/whatsapp/contacts/import-csv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ csvContent }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to import CSV");
      }

      const data = await res.json();
      fetchConversations(false); // Silent refresh after import
      alert(
        `Import completed: ${data.results.created} created, ${data.results.updated} updated`
      );
    } catch (err: any) {
      setError(err.message || "Failed to import CSV");
    }
  };

  const handleMenuOpen = (
    event: React.MouseEvent<HTMLElement>,
    phoneNumber: string
  ) => {
    event.stopPropagation();

    // Menu dimensions
    const menuWidth = 200;
    const menuHeight = 180;

    // Get button position
    const buttonRect = event.currentTarget.getBoundingClientRect();
    const buttonRight = buttonRect.right;
    const buttonTop = buttonRect.top;

    // Check if chat container exists and get its bounds
    let usePosition = false;
    let menuLeft = buttonRight;
    let menuTop = buttonTop;

    if (chatContainerRef.current) {
      const chatRect = chatContainerRef.current.getBoundingClientRect();
      const chatLeft = chatRect.left;

      // Check if menu would overlap with chat container
      // Menu opens to the right of button by default
      if (menuLeft + menuWidth > chatLeft) {
        // Menu would overlap, position it to the left of button instead
        usePosition = true;
        menuLeft = buttonRect.left - menuWidth - 10; // 10px spacing

        // Get conversations list container bounds for final positioning
        if (conversationsListRef.current) {
          const containerRect =
            conversationsListRef.current.getBoundingClientRect();
          const padding = 8;

          // Ensure menu stays within conversations list
          if (menuLeft < containerRect.left + padding) {
            menuLeft = containerRect.left + padding;
          }

          // Ensure menu doesn't overflow right
          if (menuLeft + menuWidth > containerRect.right - padding) {
            menuLeft = containerRect.right - menuWidth - padding;
          }

          // Ensure menu doesn't overflow vertically
          if (menuTop + menuHeight > containerRect.bottom - padding) {
            menuTop = containerRect.bottom - menuHeight - padding;
          }
          if (menuTop < containerRect.top + padding) {
            menuTop = containerRect.top + padding;
          }
        }
      }
    }

    if (usePosition) {
      setConversationMenuPosition({
        top: menuTop,
        left: menuLeft,
      });
      setMenuAnchor(event.currentTarget); // Keep for reference
    } else {
      setMenuAnchor(event.currentTarget);
      setConversationMenuPosition(null); // Use element-based anchoring
    }

    setMenuConversation(phoneNumber);
  };

  const handleConversationContextMenu = (
    event: React.MouseEvent<HTMLElement>,
    phoneNumber: string
  ) => {
    event.preventDefault();
    event.stopPropagation();

    // Menu dimensions (approximate)
    const menuWidth = 200;
    const menuHeight = 180; // Approximate height for menu items

    // Get conversations list container bounds
    if (!conversationsListRef.current) {
      return;
    }

    const containerRect = conversationsListRef.current.getBoundingClientRect();
    const containerTop = containerRect.top;
    const containerLeft = containerRect.left;
    const containerBottom = containerRect.bottom;
    const containerRight = containerRect.right;

    // Get mouse position relative to viewport
    const mouseX = event.clientX;
    const mouseY = event.clientY;

    // Try to find the three-dot button in the clicked ListItem
    const listItem = event.currentTarget.closest(
      '[role="button"]'
    ) as HTMLElement;
    let buttonRect: DOMRect | null = null;

    if (listItem) {
      // Find the IconButton (three-dot button) within the ListItem
      // Look for button with SVG (MoreVert icon) or any button in the right-side area
      const buttons = listItem.querySelectorAll("button");
      for (const button of buttons) {
        // Check if button contains an SVG (likely the three-dot icon)
        if (button.querySelector("svg")) {
          buttonRect = button.getBoundingClientRect();
          break;
        }
      }
    }

    // Padding from container edges
    const padding = 8;
    // Button spacing to avoid overlap
    const buttonPadding = 10;

    // Calculate initial menu position (at mouse click)
    let menuLeft = mouseX;
    let menuTop = mouseY;

    // Check if right-click is near the three-dot button and adjust position
    if (buttonRect) {
      const buttonLeft = buttonRect.left;
      const buttonRight = buttonRect.right;
      const buttonTop = buttonRect.top;
      const buttonBottom = buttonRect.bottom;

      // Check if click is within or near button area
      const isNearButton =
        mouseX >= buttonLeft - buttonPadding &&
        mouseX <= buttonRight + buttonPadding &&
        mouseY >= buttonTop - buttonPadding &&
        mouseY <= buttonBottom + buttonPadding;

      if (isNearButton) {
        // Position menu to the left of the button to avoid overlap
        menuLeft = buttonLeft - menuWidth - buttonPadding;
        menuTop = buttonTop;

        // If menu would overflow left, position it to the right of button instead
        if (menuLeft < containerLeft + padding) {
          menuLeft = buttonRight + buttonPadding;
        }

        // If still overlapping horizontally, position above or below
        if (
          menuLeft + menuWidth > buttonLeft - buttonPadding &&
          menuLeft < buttonRight + buttonPadding
        ) {
          // Position above button
          menuTop = buttonTop - menuHeight - buttonPadding;
          menuLeft = buttonRight - menuWidth;

          // If above doesn't fit, position below
          if (menuTop < containerTop + padding) {
            menuTop = buttonBottom + buttonPadding;
          }
        }
      }
    }

    // Ensure menu doesn't overflow right edge
    if (menuLeft + menuWidth > containerRight - padding) {
      menuLeft = containerRight - menuWidth - padding;
      if (menuLeft < containerLeft + padding) {
        menuLeft = containerLeft + padding;
      }
    }

    // Ensure menu doesn't overflow left edge
    if (menuLeft < containerLeft + padding) {
      menuLeft = containerLeft + padding;
      if (menuLeft + menuWidth > containerRight - padding) {
        menuLeft = Math.max(containerLeft + padding, mouseX - menuWidth);
      }
    }

    // Ensure menu doesn't overflow bottom edge
    if (menuTop + menuHeight > containerBottom - padding) {
      menuTop = containerBottom - menuHeight - padding;
      if (menuTop < containerTop + padding) {
        menuTop = containerTop + padding;
      }
    }

    // Ensure menu doesn't overflow top edge
    if (menuTop < containerTop + padding) {
      menuTop = containerTop + padding;
      if (menuTop + menuHeight > containerBottom - padding) {
        menuTop = Math.max(containerTop + padding, mouseY - menuHeight);
      }
    }

    // Final bounds check
    menuLeft = Math.max(
      containerLeft + padding,
      Math.min(menuLeft, containerRight - menuWidth - padding)
    );
    menuTop = Math.max(
      containerTop + padding,
      Math.min(menuTop, containerBottom - menuHeight - padding)
    );

    // Set position and conversation
    setConversationMenuPosition({
      top: menuTop,
      left: menuLeft,
    });
    setMenuAnchor(event.currentTarget); // Keep for reference
    setMenuConversation(phoneNumber);
  };

  const handleMenuClose = () => {
    setMenuAnchor(null);
    setMenuConversation(null);
    setConversationMenuPosition(null);
  };

  const handleUpdateContactSources = async () => {
    if (
      !confirm(
        "This will update all existing contacts without a source field to 'whatsapp'. Continue?"
      )
    ) {
      return;
    }

    setUpdatingSources(true);
    try {
      const res = await fetch("/api/admin/update-contact-sources", {
        method: "POST",
        credentials: "include",
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || "Failed to update contact sources");
      }

      const data = await res.json();
      alert(
        `✅ Success! Updated ${data.summary.updated} contacts.\n\nSummary:\n- Widget: ${data.summary.widget}\n- WhatsApp: ${data.summary.whatsapp}\n- Total: ${data.summary.total}`
      );

      // Refresh conversations to see the changes
      fetchConversations(true);
    } catch (err: any) {
      alert(`❌ Error: ${err.message}`);
    } finally {
      setUpdatingSources(false);
    }
  };

  const handleDeleteConversation = async () => {
    if (!menuConversation) return;

    if (
      !confirm(
        `Are you sure you want to delete all messages with ${formatPhoneNumber(
          menuConversation
        )}? This action cannot be undone.`
      )
    ) {
      handleMenuClose();
      return;
    }

    try {
      const res = await fetch(
        `/api/whatsapp/conversations/${encodeURIComponent(menuConversation)}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || "Failed to delete conversation");
      }

      const data = await res.json();

      // Remove from local state
      setConversations(
        conversations.filter((c) => c.phoneNumber !== menuConversation)
      );

      // Also remove from archived conversations if it exists there
      setArchivedConversations(
        archivedConversations.filter((c) => c.phoneNumber !== menuConversation)
      );

      // If deleted conversation was selected, clear selection
      if (selectedConversation === menuConversation) {
        setSelectedConversation(null);
        setMessages([]);
      }

      handleMenuClose();
      fetchConversations(false); // Silent refresh after delete
      if (showArchived) {
        fetchArchivedConversations(); // Refresh archived list if showing
      }
    } catch (err: any) {
      console.error("Error deleting conversation:", err);
      alert(err.message || "Failed to delete conversation");
    }
  };

  const handleTogglePin = async () => {
    if (!menuConversation) return;

    const conversation = conversations.find(
      (c) => c.phoneNumber === menuConversation
    );
    if (!conversation) return;

    try {
      const res = await fetch(
        `/api/whatsapp/conversations/${encodeURIComponent(menuConversation)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ isPinned: !conversation.isPinned }),
        }
      );

      if (!res.ok) throw new Error("Failed to update conversation");

      handleMenuClose();
      fetchConversations(false); // Silent refresh after pin toggle
    } catch (err: any) {
      console.error("Error toggling pin:", err);
      alert("Failed to update conversation");
    }
  };

  const handleMarkAsRead = async () => {
    if (!menuConversation) return;

    try {
      const res = await fetch(
        `/api/whatsapp/conversations/${encodeURIComponent(menuConversation)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ markAsRead: true }),
        }
      );

      if (!res.ok) throw new Error("Failed to mark as read");

      handleMenuClose();
      fetchConversations(false); // Silent refresh after marking as read
    } catch (err: any) {
      console.error("Error marking as read:", err);
      alert("Failed to mark conversation as read");
    }
  };

  const handleToggleArchive = async () => {
    if (!menuConversation) return;

    const conversation =
      conversations.find((c) => c.phoneNumber === menuConversation) ||
      archivedConversations.find((c) => c.phoneNumber === menuConversation);
    if (!conversation) return;

    try {
      const res = await fetch(
        `/api/whatsapp/conversations/${encodeURIComponent(menuConversation)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ isArchived: !conversation.isArchived }),
        }
      );

      if (!res.ok) throw new Error("Failed to update conversation");

      handleMenuClose();
      fetchConversations(false); // Silent refresh after archive toggle
      if (showArchived) {
        fetchArchivedConversations(); // Refresh archived list if showing
      }
    } catch (err: any) {
      console.error("Error toggling archive:", err);
      alert("Failed to update conversation");
    }
  };

  const handleToggleSource = async () => {
    if (!menuConversation) return;

    const conversation =
      conversations.find((c) => c.phoneNumber === menuConversation) ||
      archivedConversations.find((c) => c.phoneNumber === menuConversation);
    if (!conversation) return;

    // Toggle between "widget" and "whatsapp"
    const newSource = conversation.source === "widget" ? "whatsapp" : "widget";

    try {
      const res = await fetch(
        `/api/whatsapp/conversations/${encodeURIComponent(menuConversation)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ source: newSource }),
        }
      );

      if (!res.ok) throw new Error("Failed to update conversation source");

      handleMenuClose();
      fetchConversations(false); // Silent refresh after source toggle
      if (showArchived) {
        fetchArchivedConversations(); // Refresh archived list if showing
      }
    } catch (err: any) {
      console.error("Error toggling source:", err);
      alert("Failed to update conversation source");
    }
  };

  const handleNewConversation = async () => {
    if (!newConversationPhone.trim()) {
      alert("Please enter a phone number");
      return;
    }

    try {
      const res = await fetch("/api/whatsapp/conversations/new", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          phoneNumber: newConversationPhone.trim(),
          name: newConversationName.trim() || undefined,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || "Failed to create conversation");
      }

      setShowNewConversation(false);
      setNewConversationPhone("");
      setNewConversationName("");
      fetchConversations(false); // Silent refresh after creating conversation

      // Optionally select the new conversation
      const data = await res.json();
      if (data.contact) {
        setSelectedConversation(data.contact.phoneNumber);
        fetchMessages(data.contact.phoneNumber);
      }
    } catch (err: any) {
      console.error("Error creating conversation:", err);
      alert(err.message || "Failed to create conversation");
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      handleImportCSV(content);
    };
    reader.readAsText(file);
  };

  const handleMessageContextMenu = (
    event: React.MouseEvent<HTMLElement>,
    message: Message
  ) => {
    event.preventDefault();
    event.stopPropagation();

    // Menu dimensions (approximate - will be measured more accurately)
    const menuWidth = 220; // Slightly larger to account for padding
    const menuHeight = 160; // Approximate height for 3 menu items with padding

    // Get messages container bounds
    if (!messagesContainerRef.current) {
      return; // Can't position without container reference
    }

    const containerRect = messagesContainerRef.current.getBoundingClientRect();
    const containerTop = containerRect.top;
    const containerLeft = containerRect.left;
    const containerBottom = containerRect.bottom;
    const containerRight = containerRect.right;
    const containerWidth = containerRect.width;
    const containerHeight = containerRect.height;

    // Get mouse position relative to viewport
    const mouseX = event.clientX;
    const mouseY = event.clientY;

    // Padding from container edges
    const padding = 8;

    // Calculate initial menu position (at mouse click)
    let menuLeft = mouseX;
    let menuTop = mouseY;

    // Ensure menu doesn't overflow right edge
    if (menuLeft + menuWidth > containerRight - padding) {
      menuLeft = containerRight - menuWidth - padding;
      // If still too wide for container, align to left edge
      if (menuLeft < containerLeft + padding) {
        menuLeft = containerLeft + padding;
      }
    }

    // Ensure menu doesn't overflow left edge
    if (menuLeft < containerLeft + padding) {
      menuLeft = containerLeft + padding;
      // If still too wide, try positioning to the left of cursor
      if (menuLeft + menuWidth > containerRight - padding) {
        menuLeft = Math.max(containerLeft + padding, mouseX - menuWidth);
      }
    }

    // Ensure menu doesn't overflow bottom edge
    if (menuTop + menuHeight > containerBottom - padding) {
      menuTop = containerBottom - menuHeight - padding;
      // If still too tall, align to top edge
      if (menuTop < containerTop + padding) {
        menuTop = containerTop + padding;
      }
    }

    // Ensure menu doesn't overflow top edge
    if (menuTop < containerTop + padding) {
      menuTop = containerTop + padding;
      // If still too tall, try positioning above cursor
      if (menuTop + menuHeight > containerBottom - padding) {
        menuTop = Math.max(containerTop + padding, mouseY - menuHeight);
      }
    }

    // Final bounds check - ensure menu is completely within container
    menuLeft = Math.max(
      containerLeft + padding,
      Math.min(menuLeft, containerRight - menuWidth - padding)
    );
    menuTop = Math.max(
      containerTop + padding,
      Math.min(menuTop, containerBottom - menuHeight - padding)
    );

    // Set position at calculated location (guaranteed within bounds)
    setMessageMenuPosition({
      top: menuTop,
      left: menuLeft,
    });
    setMessageMenuAnchor(event.currentTarget); // Keep for reference but use position
    setSelectedMessage(message);
  };

  const handleMessageMenuClose = () => {
    setMessageMenuAnchor(null);
    setMessageMenuPosition(null);
    setSelectedMessage(null);
  };

  const handleCopyMessage = () => {
    if (selectedMessage?.text) {
      navigator.clipboard.writeText(selectedMessage.text);
      handleMessageMenuClose();
    }
  };

  const handleCopyMessageWithTimestamp = () => {
    if (selectedMessage) {
      const timestamp = formatTime(selectedMessage.timestamp);
      const date = formatDate(selectedMessage.timestamp);
      const text = selectedMessage.text || `[${selectedMessage.type}]`;
      const copyText = `[${date} ${timestamp}] ${text}`;
      navigator.clipboard.writeText(copyText);
      handleMessageMenuClose();
    }
  };

  const handleCopyMessageId = () => {
    if (selectedMessage?.id) {
      navigator.clipboard.writeText(selectedMessage.id);
      handleMessageMenuClose();
    }
  };

  const handleEditMessage = () => {
    if (selectedMessage) {
      // Check if message is within 15 minutes of creation
      const messageAge =
        Date.now() - new Date(selectedMessage.createdAt).getTime();
      const fifteenMinutes = 15 * 60 * 1000; // 15 minutes in milliseconds

      if (messageAge > fifteenMinutes) {
        alert("Messages can only be edited within 15 minutes of sending");
        handleMessageMenuClose();
        return;
      }

      // Remove the admin name suffix (^name) if present for editing
      let messageText = selectedMessage.text || "";
      const namePattern = /\n\^[^\n]+$/;
      if (namePattern.test(messageText)) {
        messageText = messageText.replace(namePattern, "");
      }
      setEditMessageText(messageText);
      setEditingMessage(selectedMessage);
      handleMessageMenuClose();
    }
  };

  // Check if message can be edited (within 15 minutes)
  const canEditMessage = (message: Message): boolean => {
    if (message.source !== "admin" || !message.text) {
      return false;
    }
    const messageAge = Date.now() - new Date(message.createdAt).getTime();
    const fifteenMinutes = 15 * 60 * 1000; // 15 minutes in milliseconds
    return messageAge <= fifteenMinutes;
  };

  const handleSaveEditedMessage = async () => {
    if (!editingMessage || !selectedConversation) return;

    try {
      // Get admin's first name from session
      const adminName = session?.user?.name || "Admin";
      const adminFirstName = adminName.split(" ")[0];

      // Add admin name at the bottom
      const messageWithName = `${editMessageText.trim()}\n^${adminFirstName}`;

      const res = await fetch(`/api/whatsapp/messages/${editingMessage.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          text: messageWithName,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to update message");
      }

      // Refresh messages to show updated text
      await fetchMessages(selectedConversation);
      setEditingMessage(null);
      setEditMessageText("");
    } catch (err: any) {
      console.error("Error updating message:", err);
      alert(err.message || "Failed to update message");
    }
  };

  const handleCancelEdit = () => {
    setEditingMessage(null);
    setEditMessageText("");
  };

  const fetchContact = async (phoneNumber: string) => {
    try {
      const res = await fetch(
        `/api/whatsapp/contacts/${encodeURIComponent(phoneNumber)}`,
        {
          credentials: "include",
        }
      );
      if (res.ok) {
        const contact = await res.json();
        setContactForm({
          name: contact.name || "",
          email: contact.email || "",
          notes: contact.notes || "",
        });
        setEditingContact(phoneNumber);
      } else {
        // No contact exists, show add form
        setContactForm({ name: "", email: "", notes: "" });
        setShowAddContact(true);
      }
    } catch (err) {
      console.error("Error fetching contact:", err);
    }
  };

  // Don't render until mounted to prevent hydration errors
  // Show loading state during initial mount
  if (!isMounted) {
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

  // Show loading state during session check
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
  if (!hasPermission(userRole, "canViewWhatsApp")) {
    return (
      <Container maxWidth="lg" sx={{ py: 8 }}>
        <Alert severity="error">
          Access denied. You don't have permission to view WhatsApp chat.
        </Alert>
      </Container>
    );
  }

  return (
    <Box
      sx={{ minHeight: "100vh", bgcolor: "#0a0a0f", pt: { xs: 0, md: "64px" } }}
    >
      {/* Desktop: Back button above chat */}
      {!isMobile && (
        <Box sx={{ mb: 2, px: 2, pt: 2 }}>
          <Button
            startIcon={<ArrowBackIcon />}
            component={Link}
            href="/admin"
            sx={{
              color: "#FF9900",
              mb: 1,
              "&:hover": {
                bgcolor: "rgba(255, 153, 0, 0.1)",
              },
            }}
          >
            Back to Dashboard
          </Button>
        </Box>
      )}

      <Box
        sx={{
          height: { xs: "100vh", md: "calc(100vh - 100px)" },
          display: "flex",
          flexDirection: { xs: "column", md: "row" },
          maxWidth: "1400px",
          mx: "auto",
          bgcolor: "#1a1a24",
          border: "1px solid rgba(255, 255, 255, 0.1)",
          boxShadow: { xs: "none", md: "0 8px 32px rgba(0,0,0,0.4)" },
          position: { xs: "relative", md: "static" },
          borderRadius: { xs: 0, md: 2 },
          overflow: "hidden",
        }}
      >
        {/* Conversations List - WhatsApp Style */}
        <Box
          sx={{
            width: { xs: "100%", md: 350 },
            borderRight: {
              xs: "none",
              md: "1px solid rgba(255, 255, 255, 0.1)",
            },
            display: { xs: selectedConversation ? "none" : "flex", md: "flex" },
            flexDirection: "column",
            bgcolor: "#1a1a24",
            height: { xs: "100vh", md: "auto" },
            position: { xs: "absolute", md: "static" },
            top: 0,
            left: 0,
            right: 0,
            zIndex: { xs: 1, md: "auto" },
          }}
        >
          {/* Mobile: Back to Dashboard button in header */}
          {isMobile && (
            <Box
              sx={{
                p: 1.5,
                bgcolor: "#1A1A2E",
                display: "flex",
                alignItems: "center",
                gap: 1,
                borderBottom: "1px solid rgba(255,255,255,0.1)",
              }}
            >
              <IconButton
                component={Link}
                href="/admin"
                sx={{ color: "#fff", mr: 1 }}
              >
                <ArrowBackIcon />
              </IconButton>
              <Typography
                variant="body1"
                sx={{
                  color: "#fff",
                  fontWeight: 500,
                  fontSize: "1rem",
                }}
              >
                WhatsApp Chat
              </Typography>
            </Box>
          )}
          {/* Search Bar */}
          <Box
            sx={{
              p: 1.5,
              bgcolor: "#0a0a0f",
              borderBottom: "1px solid rgba(255, 255, 255, 0.1)",
            }}
          >
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1,
                bgcolor: "#0a0a0f",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                borderRadius: 2,
                px: 1.5,
                py: 0.75,
                mb: 1,
                "&:focus-within": {
                  borderColor: "rgba(255, 153, 0, 0.3)",
                },
              }}
            >
              <SearchIcon sx={{ color: "#9ca3af", fontSize: 18 }} />
              <TextField
                fullWidth
                placeholder="Search or start new chat"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                variant="standard"
                InputProps={{
                  disableUnderline: true,
                  sx: {
                    fontSize: "0.875rem",
                    color: "#ffffff",
                    "&::placeholder": {
                      color: "#9ca3af",
                      opacity: 1,
                    },
                  },
                }}
                sx={{ "& .MuiInputBase-root": { fontSize: "0.875rem" } }}
              />
            </Box>
            <FormControlLabel
              control={
                <Switch
                  checked={showArchived}
                  onChange={(e) => setShowArchived(e.target.checked)}
                  size="small"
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
              label={
                <Typography
                  variant="caption"
                  sx={{
                    color: "#ffffff",
                    fontSize: "0.7rem",
                    fontWeight: 500,
                  }}
                >
                  Show Archived
                </Typography>
              }
              sx={{ mb: 1, width: "100%" }}
            />
            <Box
              sx={{
                display: "flex",
                gap: 1,
                flexWrap: "wrap",
                alignItems: "center",
              }}
            >
              <Button
                size="small"
                startIcon={<AddIcon />}
                onClick={() => setShowNewConversation(true)}
                sx={{
                  flex: 1,
                  background:
                    "linear-gradient(135deg, #FF9900 0%, #FFD580 100%)",
                  color: "#1A1A2E",
                  fontSize: "0.7rem",
                  py: 0.75,
                  boxShadow: "0 2px 8px rgba(255, 153, 0, 0.2)",
                  "&:hover": {
                    background:
                      "linear-gradient(135deg, #FFD580 0%, #FF9900 100%)",
                    boxShadow: "0 4px 12px rgba(255, 153, 0, 0.3)",
                  },
                  minWidth: "100px",
                }}
              >
                New Chat
              </Button>
              <Button
                size="small"
                startIcon={<PersonAddIcon />}
                onClick={() => {
                  if (selectedConversation) {
                    fetchContact(selectedConversation);
                  } else {
                    setShowAddContact(true);
                  }
                }}
                sx={{
                  flex: 1,
                  background:
                    "linear-gradient(135deg, #FF9900 0%, #FFD580 100%)",
                  color: "#1A1A2E",
                  fontSize: "0.7rem",
                  py: 0.75,
                  boxShadow: "0 2px 8px rgba(255, 153, 0, 0.2)",
                  "&:hover": {
                    background:
                      "linear-gradient(135deg, #FFD580 0%, #FF9900 100%)",
                    boxShadow: "0 4px 12px rgba(255, 153, 0, 0.3)",
                  },
                  minWidth: "100px",
                }}
              >
                Add
              </Button>
              <Tooltip title="Update contact sources (fixes missing source field)">
                <Button
                  size="small"
                  startIcon={
                    updatingSources ? (
                      <CircularProgress size={14} />
                    ) : (
                      <RefreshIcon />
                    )
                  }
                  onClick={handleUpdateContactSources}
                  disabled={updatingSources}
                  sx={{
                    background: "rgba(37, 211, 102, 0.1)",
                    color: "#25D366",
                    fontSize: "0.7rem",
                    py: 0.75,
                    border: "1px solid rgba(37, 211, 102, 0.3)",
                    "&:hover": {
                      background: "rgba(37, 211, 102, 0.2)",
                      borderColor: "rgba(37, 211, 102, 0.5)",
                    },
                    "&:disabled": {
                      opacity: 0.5,
                    },
                    minWidth: "100px",
                  }}
                >
                  Fix Sources
                </Button>
              </Tooltip>
              <Button
                size="small"
                startIcon={<UploadFileIcon />}
                component="label"
                sx={{
                  flex: 1,
                  bgcolor: "#0a0a0f",
                  color: "#FF9900",
                  fontSize: "0.7rem",
                  py: 0.75,
                  border: "1px solid rgba(255, 153, 0, 0.3)",
                  "&:hover": {
                    bgcolor: "rgba(255, 153, 0, 0.1)",
                    borderColor: "rgba(255, 153, 0, 0.5)",
                  },
                  minWidth: "100px",
                }}
              >
                Import CSV
                <input
                  type="file"
                  accept=".csv,.vcf,.vcard"
                  hidden
                  onChange={handleFileUpload}
                />
              </Button>
            </Box>
          </Box>

          {/* Conversations List */}
          <Box
            ref={conversationsListRef}
            sx={{
              flex: 1,
              overflowY: "auto",
              bgcolor: "#1a1a24",
              position: "relative", // Needed for proper bounds calculation
              // Custom scrollbar styling
              "&::-webkit-scrollbar": {
                width: "8px",
              },
              "&::-webkit-scrollbar-track": {
                background: "#0a0a0f",
                borderRadius: "4px",
              },
              "&::-webkit-scrollbar-thumb": {
                background: "rgba(255, 153, 0, 0.3)",
                borderRadius: "4px",
                "&:hover": {
                  background: "rgba(255, 153, 0, 0.5)",
                },
              },
              // Firefox scrollbar
              scrollbarWidth: "thin",
              scrollbarColor: "rgba(255, 153, 0, 0.3) #0a0a0f",
            }}
          >
            {loading ? (
              <Box sx={{ display: "flex", justifyContent: "center", p: 4 }}>
                <CircularProgress size={24} sx={{ color: "#FF9900" }} />
              </Box>
            ) : filteredConversations.length === 0 ? (
              <Box sx={{ p: 4, textAlign: "center" }}>
                <ChatIcon
                  sx={{ fontSize: 48, color: "#9ca3af", mb: 2, opacity: 0.5 }}
                />
                <Typography variant="body2" sx={{ color: "#9ca3af" }}>
                  {searchQuery
                    ? "No conversations found"
                    : "No conversations yet"}
                </Typography>
                <Typography
                  variant="caption"
                  sx={{ color: "#9ca3af", display: "block", mt: 1 }}
                >
                  {searchQuery
                    ? "Try a different search"
                    : "Messages from clients will appear here"}
                </Typography>
              </Box>
            ) : (
              <>
                {showArchived && filteredConversations.length > 0 && (
                  <Box
                    sx={{
                      px: 2,
                      py: 1,
                      bgcolor: "rgba(255, 153, 0, 0.1)",
                      borderTop: "1px solid rgba(255, 153, 0, 0.2)",
                      borderBottom: "1px solid rgba(255, 153, 0, 0.2)",
                    }}
                  >
                    <Typography
                      variant="caption"
                      sx={{
                        color: "#FF9900",
                        fontWeight: 600,
                        fontSize: "0.7rem",
                        textTransform: "uppercase",
                        letterSpacing: 1,
                      }}
                    >
                      Archived Conversations
                    </Typography>
                  </Box>
                )}
                <List sx={{ p: 0 }}>
                  {filteredConversations.map((conv, index) => {
                    // Show section header for widget conversations (only if not showing archived)
                    // Handle undefined/null source values
                    const convSource = conv.source || "whatsapp";
                    const prevSource =
                      index > 0
                        ? filteredConversations[index - 1]?.source || "whatsapp"
                        : null;
                    const isFirstWidget =
                      !showArchived &&
                      convSource === "widget" &&
                      (index === 0 ||
                        (prevSource !== null && prevSource !== "widget"));
                    const isFirstWhatsApp =
                      !showArchived &&
                      isAdmin && // Only show Direct WhatsApp Conversations header for ADMIN
                      convSource !== "widget" &&
                      (index === 0 ||
                        (prevSource !== null && prevSource === "widget"));

                    // Debug: log first few conversations
                    if (index < 3 && process.env.NODE_ENV === "development") {
                      console.log(`Conv ${index}:`, {
                        phone: conv.phoneNumber,
                        source: convSource,
                        prevSource,
                        isFirstWidget,
                        isFirstWhatsApp,
                        showBadge: convSource === "widget",
                      });
                    }

                    return (
                      <React.Fragment key={conv.phoneNumber}>
                        {isFirstWidget && (
                          <Box
                            sx={{
                              px: 2,
                              py: 1,
                              bgcolor: "rgba(37, 211, 102, 0.1)",
                              borderTop: "1px solid rgba(37, 211, 102, 0.2)",
                              borderBottom: "1px solid rgba(37, 211, 102, 0.2)",
                            }}
                          >
                            <Typography
                              variant="caption"
                              sx={{
                                color: "#25D366",
                                fontWeight: 600,
                                fontSize: "0.7rem",
                                textTransform: "uppercase",
                                letterSpacing: 1,
                              }}
                            >
                              Website Chat Conversations
                            </Typography>
                          </Box>
                        )}
                        {isFirstWhatsApp && (
                          <Box
                            sx={{
                              px: 2,
                              py: 1,
                              bgcolor: "rgba(255, 153, 0, 0.1)",
                              borderTop: "1px solid rgba(255, 153, 0, 0.2)",
                              borderBottom: "1px solid rgba(255, 153, 0, 0.2)",
                            }}
                          >
                            <Typography
                              variant="caption"
                              sx={{
                                color: "#FF9900",
                                fontWeight: 600,
                                fontSize: "0.7rem",
                                textTransform: "uppercase",
                                letterSpacing: 1,
                              }}
                            >
                              Direct WhatsApp Conversations
                            </Typography>
                          </Box>
                        )}
                        <ListItem
                          button
                          onClick={() =>
                            setSelectedConversation(conv.phoneNumber)
                          }
                          onContextMenu={(e) =>
                            handleConversationContextMenu(e, conv.phoneNumber)
                          }
                          sx={{
                            bgcolor:
                              selectedConversation === conv.phoneNumber
                                ? "rgba(255, 153, 0, 0.15)"
                                : "transparent",
                            "&:hover": {
                              bgcolor:
                                selectedConversation === conv.phoneNumber
                                  ? "rgba(255, 153, 0, 0.15)"
                                  : "rgba(255, 255, 255, 0.05)",
                            },
                            py: 1.25,
                            px: 1.5,
                          }}
                        >
                          <ListItemAvatar>
                            <Avatar
                              sx={{
                                bgcolor: "#FF9900",
                                width: 44,
                                height: 44,
                                fontSize: "1rem",
                                fontWeight: 600,
                                color: "#1A1A2E",
                              }}
                            >
                              {formatPhoneNumber(conv.phoneNumber).slice(-2)}
                            </Avatar>
                          </ListItemAvatar>
                          <ListItemText
                            disableTypography
                            primary={
                              <Box
                                sx={{
                                  display: "flex",
                                  justifyContent: "space-between",
                                  alignItems: "center",
                                  mb: 0.5,
                                }}
                              >
                                <Box
                                  sx={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 0.5,
                                  }}
                                >
                                  {conv.isPinned && (
                                    <PushPinIcon
                                      sx={{
                                        fontSize: "0.875rem",
                                        color: "#FF9900",
                                        transform: "rotate(45deg)",
                                      }}
                                    />
                                  )}
                                  {(conv.source || "whatsapp") === "widget" && (
                                    <Chip
                                      label="Website"
                                      size="small"
                                      sx={{
                                        height: 18,
                                        fontSize: "0.65rem",
                                        bgcolor: "rgba(37, 211, 102, 0.2)",
                                        color: "#25D366",
                                        border:
                                          "1px solid rgba(37, 211, 102, 0.3)",
                                        fontWeight: 600,
                                        "& .MuiChip-label": { px: 0.75 },
                                      }}
                                    />
                                  )}
                                  <Box>
                                    <Typography
                                      component="div"
                                      variant="body2"
                                      sx={{
                                        fontWeight:
                                          conv.unreadCount > 0 ? 600 : 500,
                                        color: "#ffffff",
                                        fontSize: "0.875rem",
                                      }}
                                    >
                                      {conv.contactName ||
                                        formatPhoneNumber(conv.phoneNumber)}
                                    </Typography>
                                    {conv.contactName && (
                                      <Typography
                                        component="div"
                                        variant="caption"
                                        sx={{
                                          color: "#9ca3af",
                                          fontSize: "0.7rem",
                                        }}
                                      >
                                        {formatPhoneNumber(conv.phoneNumber)}
                                      </Typography>
                                    )}
                                  </Box>
                                </Box>
                                <Box
                                  sx={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 0.5,
                                  }}
                                >
                                  <Typography
                                    component="div"
                                    variant="caption"
                                    sx={{
                                      color: "#9ca3af",
                                      fontSize: "0.7rem",
                                    }}
                                  >
                                    {formatTime(conv.lastMessageTime)}
                                  </Typography>
                                  <IconButton
                                    size="small"
                                    onClick={(e) =>
                                      handleMenuOpen(e, conv.phoneNumber)
                                    }
                                    sx={{
                                      p: 0.5,
                                      color: "#9ca3af",
                                      "&:hover": {
                                        bgcolor: "rgba(255, 255, 255, 0.1)",
                                      },
                                    }}
                                  >
                                    <MoreVertIcon
                                      sx={{ fontSize: "0.875rem" }}
                                    />
                                  </IconButton>
                                </Box>
                              </Box>
                            }
                            secondary={
                              <Box
                                sx={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: 1,
                                }}
                              >
                                <Typography
                                  component="div"
                                  variant="body2"
                                  sx={{
                                    color: "#ffffff",
                                    fontSize: "0.8rem",
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                    whiteSpace: "nowrap",
                                    flex: 1,
                                    opacity: 0.8,
                                    "& *": {
                                      overflow: "hidden",
                                      textOverflow: "ellipsis",
                                      whiteSpace: "nowrap",
                                      display: "inline",
                                    },
                                  }}
                                >
                                  {conv.lastMessage
                                    ? parseWhatsAppFormatting(conv.lastMessage)
                                    : "No messages"}
                                </Typography>
                                {conv.unreadCount > 0 && (
                                  <Chip
                                    label={conv.unreadCount > 99 ? "99+" : conv.unreadCount}
                                    size="small"
                                    sx={{
                                      bgcolor: "#FF9900",
                                      color: "#1A1A2E",
                                      height: 20,
                                      minWidth: 20,
                                      fontSize: "0.75rem",
                                      fontWeight: 700,
                                      "& .MuiChip-label": { 
                                        px: conv.unreadCount > 9 ? 0.75 : 1,
                                        lineHeight: 1.2,
                                      },
                                      boxShadow: "0 2px 4px rgba(255, 153, 0, 0.3)",
                                    }}
                                  />
                                )}
                              </Box>
                            }
                          />
                        </ListItem>
                        {index < filteredConversations.length - 1 && (
                          <Divider
                            sx={{
                              ml: 8,
                              borderColor: "rgba(255, 255, 255, 0.1)",
                            }}
                          />
                        )}
                      </React.Fragment>
                    );
                  })}
                </List>
              </>
            )}
          </Box>
        </Box>

        {/* Chat Area - WhatsApp Style */}
        <Box
          ref={chatContainerRef}
          sx={{
            flex: 1,
            display: { xs: selectedConversation ? "flex" : "none", md: "flex" },
            flexDirection: "column",
            bgcolor: "#0a0a0f",
            backgroundImage:
              "radial-gradient(circle at 20% 50%, rgba(255, 153, 0, 0.03) 0%, transparent 50%), radial-gradient(circle at 80% 80%, rgba(26, 26, 46, 0.03) 0%, transparent 50%)",
            position: { xs: "absolute", md: "relative" },
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            height: { xs: "100vh", md: "auto" },
            // Use dynamic viewport height on mobile to account for keyboard
            maxHeight: { xs: "100dvh", md: "none" },
            zIndex: { xs: 2, md: "auto" },
          }}
        >
          {selectedConversation ? (
            <>
              {/* Chat Header - LASTTE Navy */}
              <Box
                sx={{
                  p: { xs: 1, md: 1.5 },
                  bgcolor: "#1A1A2E",
                  display: "flex",
                  alignItems: "center",
                  gap: { xs: 1.5, md: 2 },
                  boxShadow: "0 1px 2px rgba(0,0,0,0.1)",
                  position: "sticky",
                  top: 0,
                  zIndex: 10,
                }}
              >
                {/* Mobile: Back button to conversation list */}
                {isMobile && (
                  <IconButton
                    onClick={() => setSelectedConversation(null)}
                    sx={{ color: "#fff", mr: { xs: -1, md: 0 } }}
                  >
                    <ArrowBackIcon />
                  </IconButton>
                )}
                <Avatar
                  sx={{
                    bgcolor: "#FF9900",
                    width: { xs: 36, md: 40 },
                    height: { xs: 36, md: 40 },
                    fontSize: { xs: "0.9rem", md: "1rem" },
                    fontWeight: 600,
                    color: "#1A1A2E",
                  }}
                >
                  {formatPhoneNumber(selectedConversation).slice(-2)}
                </Avatar>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography
                    variant="body1"
                    sx={{
                      fontWeight: 500,
                      color: "#fff",
                      fontSize: { xs: "0.95rem", md: "1rem" },
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {conversations.find(
                      (c) => c.phoneNumber === selectedConversation
                    )?.contactName || formatPhoneNumber(selectedConversation)}
                  </Typography>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    {conversations.find(
                      (c) => c.phoneNumber === selectedConversation
                    )?.contactName && (
                      <Typography
                        variant="caption"
                        sx={{
                          color: "rgba(255,255,255,0.7)",
                          fontSize: { xs: "0.7rem", md: "0.75rem" },
                        }}
                      >
                        {formatPhoneNumber(selectedConversation)}
                      </Typography>
                    )}
                    <Typography
                      variant="caption"
                      sx={{
                        color: "rgba(255,255,255,0.8)",
                        fontSize: { xs: "0.75rem", md: "0.8rem" },
                      }}
                    >
                      {messages.length} messages
                    </Typography>
                  </Box>
                </Box>
                <IconButton
                  onClick={() => {
                    if (selectedConversation) {
                      fetchContact(selectedConversation);
                    }
                  }}
                  sx={{ color: "#fff" }}
                >
                  <MoreVertIcon />
                </IconButton>
              </Box>

              {/* Messages Area - Dark Background Pattern */}
              <Box
                ref={messagesContainerRef}
                sx={{
                  flex: 1,
                  overflowY: "auto",
                  p: { xs: 1.5, md: 2 },
                  pb: {
                    xs: "calc(80px + max(8px, env(safe-area-inset-bottom)))", // Space for fixed input + safe area
                    md: 2,
                  },
                  display: "flex",
                  flexDirection: "column",
                  gap: 0.5,
                  backgroundImage:
                    'url(\'data:image/svg+xml,%3Csvg width="100" height="100" xmlns="http://www.w3.org/2000/svg"%3E%3Cdefs%3E%3Cpattern id="grid" width="100" height="100" patternUnits="userSpaceOnUse"%3E%3Cpath d="M 100 0 L 0 0 0 100" fill="none" stroke="%239ca3af" stroke-width="0.5" opacity="0.1"/%3E%3C/pattern%3E%3C/defs%3E%3Crect width="100" height="100" fill="url(%23grid)" /%3E%3C/svg%3E\')',
                  backgroundSize: "100px 100px",
                  userSelect: "text", // Enable text selection in messages area
                  WebkitUserSelect: "text", // Safari support
                  position: "relative", // Needed for proper bounds calculation
                  // Custom scrollbar styling
                  "&::-webkit-scrollbar": {
                    width: "8px",
                  },
                  "&::-webkit-scrollbar-track": {
                    background: "#0a0a0f",
                    borderRadius: "4px",
                  },
                  "&::-webkit-scrollbar-thumb": {
                    background: "rgba(255, 153, 0, 0.3)",
                    borderRadius: "4px",
                    "&:hover": {
                      background: "rgba(255, 153, 0, 0.5)",
                    },
                  },
                  // Firefox scrollbar
                  scrollbarWidth: "thin",
                  scrollbarColor: "rgba(255, 153, 0, 0.3) #0a0a0f",
                }}
              >
                {messages.map((msg, index) => {
                  const showDate =
                    index === 0 ||
                    formatDate(msg.timestamp) !==
                      formatDate(messages[index - 1].timestamp);

                  // Get current conversation source
                  const currentConversation = conversations.find(
                    (c) => c.phoneNumber === selectedConversation
                  );
                  const isWidgetConversation =
                    currentConversation?.source === "widget";

                  // Use message source to determine display position
                  // For widget conversations:
                  // - source: "widget_client" → LEFT (user sent from widget)
                  // - source: "admin" → RIGHT (admin sent from dashboard)
                  // - source: "whatsapp" or INCOMING → LEFT (user sent via WhatsApp)
                  // For regular WhatsApp conversations, keep normal behavior
                  let isOutgoing: boolean;
                  if (isWidgetConversation) {
                    // In widget conversations, use source field to determine position
                    if (msg.source === "admin") {
                      isOutgoing = true; // Admin messages on right
                    } else {
                      isOutgoing = false; // Widget client and WhatsApp messages on left
                    }
                  } else {
                    // Normal WhatsApp conversation behavior
                    isOutgoing = msg.direction === "OUTGOING";
                  }

                  // Check if this message should be grouped with the previous one
                  const prevMsg = index > 0 ? messages[index - 1] : null;
                  const isGrouped =
                    prevMsg &&
                    prevMsg.direction === msg.direction &&
                    formatDate(prevMsg.timestamp) ===
                      formatDate(msg.timestamp) &&
                    new Date(msg.timestamp).getTime() -
                      new Date(prevMsg.timestamp).getTime() <
                      300000; // 5 minutes

                  // Check if this is a widget message (from website widget)
                  const isWidgetMessage = msg.source === "widget_client";

                  return (
                    <React.Fragment key={msg.id}>
                      {showDate && (
                        <Box sx={{ my: 1.5, textAlign: "center" }}>
                          <Typography
                            variant="caption"
                            sx={{
                              bgcolor: "rgba(26, 26, 36, 0.8)",
                              border: "1px solid rgba(255, 255, 255, 0.1)",
                              px: 2,
                              py: 0.5,
                              borderRadius: 2,
                              color: "#9ca3af",
                              fontSize: "0.75rem",
                              display: "inline-block",
                            }}
                          >
                            {formatDate(msg.timestamp)}
                          </Typography>
                        </Box>
                      )}
                      <Box
                        sx={{
                          display: "flex",
                          justifyContent: isOutgoing
                            ? "flex-end"
                            : "flex-start",
                          mb: isGrouped ? 0.25 : 0.75,
                          px: { xs: 0.5, md: 1 },
                        }}
                      >
                        <Box
                          sx={{
                            maxWidth: { xs: "85%", md: "65%" },
                            minWidth: { xs: "120px", md: "150px" },
                            position: "relative",
                          }}
                        >
                          <Box
                            onContextMenu={(e) =>
                              handleMessageContextMenu(e, msg)
                            }
                            sx={{
                              p: {
                                xs: "6px 7px 4px 9px",
                                md: "6px 7px 4px 9px",
                              },
                              borderRadius: isOutgoing
                                ? isGrouped
                                  ? "7.5px 0 7.5px 7.5px"
                                  : "7.5px 0 7.5px 7.5px"
                                : isGrouped
                                ? "0 7.5px 7.5px 7.5px"
                                : "0 7.5px 7.5px 7.5px",
                              bgcolor: isWidgetMessage
                                ? "rgba(37, 211, 102, 0.15)" // Light green background for widget messages
                                : "#1f1f2e",
                              border: isWidgetMessage
                                ? "1.5px solid rgba(37, 211, 102, 0.5)" // Green border for widget messages
                                : "1px solid rgba(255, 255, 255, 0.12)",
                              boxShadow: isWidgetMessage
                                ? "0 2px 8px rgba(37, 211, 102, 0.2)" // Green glow for widget messages
                                : "0 2px 6px rgba(0, 0, 0, 0.25)",
                              position: "relative",
                              wordWrap: "break-word",
                              userSelect: "text", // Enable text selection
                              WebkitUserSelect: "text", // Safari support
                              cursor: "text", // Show text cursor
                            }}
                          >
                            <Box
                              sx={{
                                display: "flex",
                                alignItems: "flex-end",
                                gap: 0.5,
                                justifyContent: "space-between",
                                width: "100%",
                              }}
                            >
                              <Box
                                sx={{
                                  display: "flex",
                                  alignItems: "flex-start",
                                  gap: 0.5,
                                  flex: 1,
                                }}
                              >
                                {isWidgetMessage && (
                                  <LanguageIcon
                                    sx={{
                                      fontSize: "0.875rem",
                                      color: "#25D366",
                                      mt: 0.25,
                                      flexShrink: 0,
                                    }}
                                  />
                                )}
                                <Typography
                                  component="div"
                                  variant="body2"
                                  sx={{
                                    color: "#ffffff",
                                    fontSize: "0.875rem",
                                    lineHeight: 1.28,
                                    wordBreak: "break-word",
                                    whiteSpace: "pre-wrap",
                                    flex: 1,
                                    pr: 1,
                                    pb: 0.25,
                                    fontFamily:
                                      "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol'",
                                    userSelect: "text", // Enable text selection
                                    WebkitUserSelect: "text", // Safari support
                                    cursor: "text", // Show text cursor
                                  }}
                                >
                                  {msg.text
                                    ? parseWhatsAppFormatting(
                                        msg.text,
                                        false,
                                        msg.source === "admin"
                                      )
                                    : `[${msg.type}]`}
                                </Typography>
                              </Box>
                              <Box
                                sx={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: 0.25,
                                  flexShrink: 0,
                                  alignSelf: "flex-end",
                                  mt: "auto",
                                  pb: 0.25,
                                }}
                              >
                                <Typography
                                  variant="caption"
                                  sx={{
                                    color: "#ffffff",
                                    fontSize: "0.6875rem",
                                    lineHeight: 1,
                                    whiteSpace: "nowrap",
                                    opacity: 0.7,
                                    fontWeight: 500,
                                  }}
                                >
                                  {formatTime(msg.timestamp)}
                                </Typography>
                                {isOutgoing && (
                                  <Box
                                    sx={{
                                      display: "flex",
                                      alignItems: "center",
                                      ml: 0.25,
                                    }}
                                  >
                                    {getMessageStatusIcon(
                                      msg.status,
                                      msg.direction
                                    )}
                                  </Box>
                                )}
                              </Box>
                            </Box>
                          </Box>
                        </Box>
                      </Box>
                    </React.Fragment>
                  );
                })}
                <div ref={messagesEndRef} />
              </Box>

              {/* Message Input - Dark Theme */}
              <Box
                sx={{
                  p: { xs: 1, md: 1.5 },
                  bgcolor: "#1a1a24",
                  borderTop: "1px solid rgba(255, 255, 255, 0.1)",
                  display: "flex",
                  alignItems: "flex-end",
                  gap: { xs: 0.75, md: 1 },
                  position: { xs: "fixed", md: "sticky" },
                  bottom: {
                    xs: 0, // Will be above keyboard automatically
                    md: 0,
                  },
                  left: { xs: 0, md: "auto" },
                  right: { xs: 0, md: "auto" },
                  width: {
                    xs: "100%",
                    md: "auto",
                  },
                  // Ensure it stays above keyboard on mobile
                  zIndex: { xs: 1000, md: 20 },
                  // Add safe area padding for mobile devices with notches
                  paddingBottom: {
                    xs: "max(8px, env(safe-area-inset-bottom))",
                    md: "12px",
                  },
                  // Box shadow to make it stand out when floating
                  boxShadow: {
                    xs: "0 -2px 10px rgba(0, 0, 0, 0.3)",
                    md: "none",
                  },
                }}
              >
                <IconButton
                  sx={{
                    color: "#9ca3af",
                    width: { xs: 36, md: 40 },
                    height: { xs: 36, md: 40 },
                    "&:hover": { bgcolor: "rgba(255, 255, 255, 0.1)" },
                  }}
                >
                  <EmojiEmotionsIcon sx={{ fontSize: { xs: 20, md: 24 } }} />
                </IconButton>
                <IconButton
                  sx={{
                    color: "#9ca3af",
                    width: { xs: 36, md: 40 },
                    height: { xs: 36, md: 40 },
                    "&:hover": { bgcolor: "rgba(255, 255, 255, 0.1)" },
                  }}
                >
                  <AttachFileIcon sx={{ fontSize: { xs: 20, md: 24 } }} />
                </IconButton>
                <TextField
                  fullWidth
                  placeholder="Type a message"
                  value={newMessage}
                  onChange={(e) => {
                    setNewMessage(e.target.value);
                    // Send typing status when admin types
                    if (
                      selectedConversation &&
                      e.target.value.trim().length > 0
                    ) {
                      handleTypingStatus(true);
                    } else {
                      handleTypingStatus(false);
                    }
                  }}
                  onKeyPress={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage();
                    }
                  }}
                  onBlur={() => {
                    // Clear typing status when input loses focus
                    handleTypingStatus(false);
                  }}
                  disabled={sending}
                  multiline
                  maxRows={4}
                  variant="outlined"
                  sx={{
                    bgcolor: "#0a0a0f",
                    border: "1px solid rgba(255, 255, 255, 0.1)",
                    borderRadius: { xs: 3, md: 2 },
                    "& .MuiOutlinedInput-root": {
                      borderRadius: { xs: 3, md: 2 },
                      fontSize: { xs: "0.875rem", md: "0.9375rem" },
                      minHeight: { xs: 36, md: "auto" },
                      color: "#ffffff",
                      "& fieldset": {
                        borderColor: "rgba(255, 255, 255, 0.1)",
                      },
                      "&:hover fieldset": {
                        borderColor: "rgba(255, 153, 0, 0.3)",
                      },
                      "&.Mui-focused fieldset": {
                        borderColor: "rgba(255, 153, 0, 0.5)",
                      },
                      "&::placeholder": {
                        color: "#9ca3af",
                        opacity: 1,
                      },
                    },
                  }}
                />
                <IconButton
                  onClick={handleSendMessage}
                  disabled={!newMessage.trim() || sending}
                  sx={{
                    background: sending
                      ? "rgba(134, 150, 160, 0.5)"
                      : "linear-gradient(135deg, #FF9900 0%, #FFD580 100%)",
                    color: "#1A1A2E",
                    width: { xs: 36, md: 42 },
                    height: { xs: 36, md: 42 },
                    boxShadow: sending
                      ? "none"
                      : "0 2px 8px rgba(255, 153, 0, 0.3)",
                    "&:hover": {
                      background: sending
                        ? "rgba(134, 150, 160, 0.5)"
                        : "linear-gradient(135deg, #FFD580 0%, #FF9900 100%)",
                      boxShadow: sending
                        ? "none"
                        : "0 4px 12px rgba(255, 153, 0, 0.4)",
                    },
                    "&.Mui-disabled": {
                      bgcolor: "rgba(134, 150, 160, 0.3)",
                      color: "#9ca3af",
                    },
                  }}
                >
                  {sending ? (
                    <CircularProgress size={18} sx={{ color: "#9ca3af" }} />
                  ) : (
                    <SendIcon sx={{ fontSize: { xs: 18, md: 20 } }} />
                  )}
                </IconButton>
              </Box>
            </>
          ) : (
            <Box
              sx={{
                flex: 1,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexDirection: "column",
                gap: 2,
                bgcolor: "#0a0a0f",
              }}
            >
              <Box
                sx={{
                  width: 250,
                  height: 250,
                  borderRadius: "50%",
                  bgcolor: "#1a1a24",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  mb: 2,
                }}
              >
                <ChatIcon
                  sx={{ fontSize: 120, color: "#9ca3af", opacity: 0.3 }}
                />
              </Box>
              <Typography
                variant="h6"
                sx={{
                  color: "#ffffff",
                  fontWeight: 300,
                  fontSize: "1.5rem",
                }}
              >
                Keep your phone connected
              </Typography>
              <Typography
                variant="body2"
                sx={{
                  color: "#9ca3af",
                  textAlign: "center",
                  maxWidth: "400px",
                  lineHeight: 1.6,
                }}
              >
                WhatsApp connects to your phone to sync messages. To reduce data
                usage, connect your phone to Wi-Fi.
              </Typography>
            </Box>
          )}
        </Box>
      </Box>

      {error && (
        <Alert
          severity="error"
          sx={{
            position: "fixed",
            bottom: 20,
            right: 20,
            zIndex: 9999,
            minWidth: 300,
          }}
          onClose={() => setError("")}
        >
          {error}
        </Alert>
      )}

      {/* Conversation Menu */}
      <Menu
        anchorEl={menuAnchor}
        anchorPosition={conversationMenuPosition || undefined}
        anchorReference={
          conversationMenuPosition ? "anchorPosition" : "anchorEl"
        }
        open={Boolean(menuAnchor)}
        onClose={handleMenuClose}
        onClick={(e) => e.stopPropagation()}
        onContextMenu={(e) => e.preventDefault()}
        disableAutoFocusItem
        MenuListProps={{
          sx: {
            padding: 0,
            color: "#ffffff", // Default white text color
          },
        }}
        PaperProps={{
          sx: {
            bgcolor: "#1a1a24",
            border: "1px solid rgba(255, 255, 255, 0.1)",
            minWidth: 200,
            maxWidth: 220,
            overflow: "hidden",
            boxShadow: "0 4px 20px rgba(0, 0, 0, 0.5)",
          },
        }}
        transformOrigin={{ horizontal: "left", vertical: "top" }}
        anchorOrigin={{ horizontal: "left", vertical: "top" }}
        disableScrollLock={false}
      >
        {menuConversation &&
          (() => {
            // Check both active and archived conversations
            const conv =
              conversations.find((c) => c.phoneNumber === menuConversation) ||
              archivedConversations.find(
                (c) => c.phoneNumber === menuConversation
              );
            if (!conv) return null;

            const isArchived = conv.isArchived;

            return (
              <>
                {/* For archived conversations, show Unarchive first and prominently */}
                {isArchived && (
                  <>
                    <MenuItem
                      onClick={handleToggleArchive}
                      sx={{
                        color: "#FF9900",
                        fontWeight: 500,
                        "&:hover": {
                          bgcolor: "rgba(255, 153, 0, 0.15)",
                        },
                      }}
                    >
                      <ListItemIcon>
                        <UnarchiveIcon
                          fontSize="small"
                          sx={{ color: "#FF9900" }}
                        />
                      </ListItemIcon>
                      <MuiListItemText>Unarchive</MuiListItemText>
                    </MenuItem>
                    <Divider sx={{ borderColor: "rgba(255, 255, 255, 0.1)" }} />
                  </>
                )}

                {/* Pin/Unpin option */}
                {conv.isPinned ? (
                  <MenuItem
                    onClick={handleTogglePin}
                    sx={{
                      color: "#ffffff",
                      "&:hover": {
                        bgcolor: "rgba(255, 255, 255, 0.1)",
                      },
                    }}
                  >
                    <ListItemIcon>
                      <PushPinIcon fontSize="small" sx={{ color: "#ffffff" }} />
                    </ListItemIcon>
                    <MuiListItemText>Unpin</MuiListItemText>
                  </MenuItem>
                ) : (
                  <MenuItem
                    onClick={handleTogglePin}
                    sx={{
                      color: "#ffffff",
                      "&:hover": {
                        bgcolor: "rgba(255, 255, 255, 0.1)",
                      },
                    }}
                  >
                    <ListItemIcon>
                      <PushPinIcon fontSize="small" sx={{ color: "#ffffff" }} />
                    </ListItemIcon>
                    <MuiListItemText>Pin</MuiListItemText>
                  </MenuItem>
                )}

                {/* Mark as Read - only show if there are unread messages */}
                {conv.unreadCount > 0 && (
                  <MenuItem
                    onClick={handleMarkAsRead}
                    sx={{
                      color: "#ffffff",
                      "&:hover": {
                        bgcolor: "rgba(255, 255, 255, 0.1)",
                      },
                    }}
                  >
                    <ListItemIcon>
                      <MarkEmailReadIcon
                        fontSize="small"
                        sx={{ color: "#ffffff" }}
                      />
                    </ListItemIcon>
                    <MuiListItemText>Mark as Read</MuiListItemText>
                  </MenuItem>
                )}

                {/* Divider before source toggle */}
                <Divider sx={{ borderColor: "rgba(255, 255, 255, 0.1)" }} />

                {/* Toggle Source - Mark as Website or Direct WhatsApp */}
                <MenuItem
                  onClick={handleToggleSource}
                  sx={{
                    color: conv.source === "widget" ? "#10B981" : "#FF9900",
                    "&:hover": {
                      bgcolor:
                        conv.source === "widget"
                          ? "rgba(16, 185, 129, 0.15)"
                          : "rgba(255, 153, 0, 0.15)",
                    },
                  }}
                >
                  <ListItemIcon>
                    {conv.source === "widget" ? (
                      <PhoneIcon fontSize="small" sx={{ color: "#10B981" }} />
                    ) : (
                      <LanguageIcon
                        fontSize="small"
                        sx={{ color: "#FF9900" }}
                      />
                    )}
                  </ListItemIcon>
                  <MuiListItemText>
                    {conv.source === "widget" ? "WBA Chat" : "WebChat"}
                  </MuiListItemText>
                </MenuItem>

                {/* Archive option - only show for non-archived conversations */}
                {!isArchived && (
                  <MenuItem
                    onClick={handleToggleArchive}
                    sx={{
                      color: "#ffffff",
                      "&:hover": {
                        bgcolor: "rgba(255, 255, 255, 0.1)",
                      },
                    }}
                  >
                    <ListItemIcon>
                      <ArchiveIcon fontSize="small" sx={{ color: "#ffffff" }} />
                    </ListItemIcon>
                    <MuiListItemText>Archive</MuiListItemText>
                  </MenuItem>
                )}

                {/* Divider before delete */}
                <Divider sx={{ borderColor: "rgba(255, 255, 255, 0.1)" }} />

                {/* Delete option */}
                <MenuItem
                  onClick={handleDeleteConversation}
                  sx={{
                    color: "#ff4444",
                    "&:hover": {
                      bgcolor: "rgba(255, 68, 68, 0.1)",
                    },
                  }}
                >
                  <ListItemIcon>
                    <DeleteIcon fontSize="small" sx={{ color: "#ff4444" }} />
                  </ListItemIcon>
                  <MuiListItemText>Delete</MuiListItemText>
                </MenuItem>
              </>
            );
          })()}
      </Menu>

      {/* Message Context Menu */}
      <Menu
        anchorEl={messageMenuAnchor}
        anchorPosition={messageMenuPosition || undefined}
        anchorReference={messageMenuPosition ? "anchorPosition" : "anchorEl"}
        open={Boolean(messageMenuAnchor && messageMenuPosition)}
        onClose={handleMessageMenuClose}
        onClick={(e) => e.stopPropagation()}
        onContextMenu={(e) => e.preventDefault()}
        disableAutoFocusItem
        MenuListProps={{
          sx: {
            padding: 0,
            color: "#ffffff", // Default white text color
          },
        }}
        PaperProps={{
          sx: {
            bgcolor: "#1a1a24",
            border: "1px solid rgba(255, 255, 255, 0.1)",
            minWidth: 200,
            maxWidth: 220,
            overflow: "hidden", // Prevent content overflow
            boxShadow: "0 4px 20px rgba(0, 0, 0, 0.5)",
          },
        }}
        transformOrigin={{ horizontal: "left", vertical: "top" }}
        anchorOrigin={{ horizontal: "left", vertical: "top" }}
        // Prevent menu from being positioned outside viewport
        disableScrollLock={false}
      >
        {selectedMessage && (
          <>
            {/* Edit option - only for admin messages within 15 minutes */}
            {canEditMessage(selectedMessage) && (
              <>
                <MenuItem
                  onClick={handleEditMessage}
                  sx={{
                    color: "#FF9900",
                    "&:hover": {
                      bgcolor: "rgba(255, 153, 0, 0.15)",
                    },
                  }}
                >
                  <ListItemIcon>
                    <EditIcon fontSize="small" sx={{ color: "#FF9900" }} />
                  </ListItemIcon>
                  <MuiListItemText>Edit Message</MuiListItemText>
                </MenuItem>
                <Divider sx={{ borderColor: "rgba(255, 255, 255, 0.1)" }} />
              </>
            )}
            <MenuItem
              onClick={handleCopyMessage}
              sx={{
                color: "#ffffff",
                "&:hover": {
                  bgcolor: "rgba(255, 255, 255, 0.1)",
                },
              }}
            >
              <ListItemIcon>
                <ContentCopyIcon fontSize="small" sx={{ color: "#ffffff" }} />
              </ListItemIcon>
              <MuiListItemText>Copy Message</MuiListItemText>
            </MenuItem>
            <MenuItem
              onClick={handleCopyMessageWithTimestamp}
              sx={{
                color: "#ffffff",
                "&:hover": {
                  bgcolor: "rgba(255, 255, 255, 0.1)",
                },
              }}
            >
              <ListItemIcon>
                <ContentCopyIcon fontSize="small" sx={{ color: "#ffffff" }} />
              </ListItemIcon>
              <MuiListItemText>Copy with Timestamp</MuiListItemText>
            </MenuItem>
            {selectedMessage.id && (
              <MenuItem
                onClick={handleCopyMessageId}
                sx={{
                  color: "#ffffff",
                  "&:hover": {
                    bgcolor: "rgba(255, 255, 255, 0.1)",
                  },
                }}
              >
                <ListItemIcon>
                  <ContentCopyIcon fontSize="small" sx={{ color: "#ffffff" }} />
                </ListItemIcon>
                <MuiListItemText>Copy Message ID</MuiListItemText>
              </MenuItem>
            )}
          </>
        )}
      </Menu>

      {/* Edit Message Dialog */}
      <Dialog
        open={Boolean(editingMessage)}
        onClose={handleCancelEdit}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: {
            bgcolor: "#1a1a24",
            color: "#ffffff",
          },
        }}
      >
        <DialogTitle
          sx={{
            color: "#ffffff",
            borderBottom: "1px solid rgba(255, 255, 255, 0.1)",
          }}
        >
          Edit Message
        </DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <TextField
            fullWidth
            multiline
            rows={6}
            value={editMessageText}
            onChange={(e) => setEditMessageText(e.target.value)}
            placeholder="Enter message text..."
            variant="outlined"
            sx={{
              "& .MuiOutlinedInput-root": {
                bgcolor: "#0a0a0f",
                color: "#ffffff",
                "& fieldset": {
                  borderColor: "rgba(255, 255, 255, 0.2)",
                },
                "&:hover fieldset": {
                  borderColor: "rgba(255, 153, 0, 0.3)",
                },
                "&.Mui-focused fieldset": {
                  borderColor: "#FF9900",
                },
              },
              "& .MuiInputBase-input": {
                color: "#ffffff",
              },
            }}
            autoFocus
          />
          <Typography
            variant="caption"
            sx={{
              color: "rgba(255, 255, 255, 0.6)",
              mt: 1,
              display: "block",
            }}
          >
            Note: Your name will be automatically added at the bottom of the
            message.
          </Typography>
        </DialogContent>
        <DialogActions
          sx={{ p: 2, borderTop: "1px solid rgba(255, 255, 255, 0.1)" }}
        >
          <Button
            onClick={handleCancelEdit}
            sx={{
              color: "#ffffff",
              "&:hover": {
                bgcolor: "rgba(255, 255, 255, 0.1)",
              },
            }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSaveEditedMessage}
            disabled={!editMessageText.trim()}
            sx={{
              bgcolor: "#FF9900",
              color: "#1A1A2E",
              "&:hover": {
                bgcolor: "#FFD580",
              },
              "&.Mui-disabled": {
                bgcolor: "rgba(255, 153, 0, 0.3)",
                color: "rgba(255, 255, 255, 0.5)",
              },
            }}
          >
            Save Changes
          </Button>
        </DialogActions>
      </Dialog>

      {/* New Conversation Dialog */}
      <Dialog
        open={showNewConversation}
        onClose={() => {
          setShowNewConversation(false);
          setNewConversationPhone("");
          setNewConversationName("");
        }}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: {
            bgcolor: "#1a1a24",
            backgroundImage: "none",
            border: "1px solid rgba(255, 255, 255, 0.1)",
            borderRadius: 2,
            boxShadow: "0 8px 32px rgba(0, 0, 0, 0.4)",
          },
        }}
      >
        <DialogTitle
          sx={{
            color: "#ffffff",
            fontWeight: 600,
            fontSize: "1.25rem",
            borderBottom: "1px solid rgba(255, 255, 255, 0.1)",
            pb: 2,
            display: "flex",
            alignItems: "center",
            gap: 1,
          }}
        >
          <ChatIcon sx={{ color: "#FF9900", fontSize: "1.5rem" }} />
          New Conversation
        </DialogTitle>
        <DialogContent sx={{ pt: 3 }}>
          <TextField
            fullWidth
            label="Phone Number"
            value={newConversationPhone}
            onChange={(e) => setNewConversationPhone(e.target.value)}
            placeholder="+1234567890"
            required
            sx={{
              mt: 1,
              mb: 2,
              "& .MuiOutlinedInput-root": {
                bgcolor: "#0a0a0f",
                color: "#ffffff",
                "& fieldset": {
                  borderColor: "rgba(255, 255, 255, 0.2)",
                },
                "&:hover fieldset": {
                  borderColor: "rgba(255, 153, 0, 0.5)",
                },
                "&.Mui-focused fieldset": {
                  borderColor: "#FF9900",
                },
              },
              "& .MuiInputLabel-root": {
                color: "#9ca3af",
                "&.Mui-focused": {
                  color: "#FF9900",
                },
              },
            }}
            helperText="Enter phone number in international format (e.g., +1234567890)"
            FormHelperTextProps={{
              sx: { color: "#9ca3af", fontSize: "0.75rem" },
            }}
          />
          <TextField
            fullWidth
            label="Name (Optional)"
            value={newConversationName}
            onChange={(e) => setNewConversationName(e.target.value)}
            sx={{
              mb: 1,
              "& .MuiOutlinedInput-root": {
                bgcolor: "#0a0a0f",
                color: "#ffffff",
                "& fieldset": {
                  borderColor: "rgba(255, 255, 255, 0.2)",
                },
                "&:hover fieldset": {
                  borderColor: "rgba(255, 153, 0, 0.5)",
                },
                "&.Mui-focused fieldset": {
                  borderColor: "#FF9900",
                },
              },
              "& .MuiInputLabel-root": {
                color: "#9ca3af",
                "&.Mui-focused": {
                  color: "#FF9900",
                },
              },
            }}
          />
        </DialogContent>
        <DialogActions
          sx={{
            px: 3,
            pb: 3,
            pt: 2,
            borderTop: "1px solid rgba(255, 255, 255, 0.1)",
            gap: 1,
          }}
        >
          <Button
            onClick={() => {
              setShowNewConversation(false);
              setNewConversationPhone("");
              setNewConversationName("");
            }}
            sx={{
              color: "#9ca3af",
              "&:hover": {
                bgcolor: "rgba(255, 255, 255, 0.05)",
              },
            }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleNewConversation}
            variant="contained"
            disabled={!newConversationPhone.trim()}
            sx={{
              bgcolor: "#FF9900",
              color: "#1A1A2E",
              fontWeight: 600,
              px: 3,
              "&:hover": {
                bgcolor: "#e68a00",
                boxShadow: "0 4px 12px rgba(255, 153, 0, 0.3)",
              },
              "&:disabled": {
                bgcolor: "rgba(255, 153, 0, 0.3)",
                color: "rgba(26, 26, 46, 0.5)",
              },
            }}
          >
            Create
          </Button>
        </DialogActions>
      </Dialog>

      {/* Add/Edit Contact Dialog */}
      <Dialog
        open={showAddContact || editingContact !== null}
        onClose={() => {
          setShowAddContact(false);
          setEditingContact(null);
          setContactForm({ name: "", email: "", notes: "" });
        }}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: {
            bgcolor: "#1a1a24",
            backgroundImage: "none",
            border: "1px solid rgba(255, 255, 255, 0.1)",
            borderRadius: 2,
            boxShadow: "0 8px 32px rgba(0, 0, 0, 0.4)",
          },
        }}
      >
        <DialogTitle
          sx={{
            color: "#ffffff",
            fontWeight: 600,
            fontSize: "1.25rem",
            borderBottom: "1px solid rgba(255, 255, 255, 0.1)",
            pb: 2,
            display: "flex",
            alignItems: "center",
            gap: 1,
          }}
        >
          {editingContact ? (
            <>
              <EditIcon sx={{ color: "#FF9900", fontSize: "1.5rem" }} />
              Edit Contact
            </>
          ) : (
            <>
              <PersonAddIcon sx={{ color: "#FF9900", fontSize: "1.5rem" }} />
              Add Contact
            </>
          )}
        </DialogTitle>
        <DialogContent sx={{ pt: 3 }}>
          <TextField
            fullWidth
            label="Name"
            value={contactForm.name}
            onChange={(e) =>
              setContactForm({ ...contactForm, name: e.target.value })
            }
            required
            autoFocus
            sx={{
              mt: 1,
              mb: 2,
              "& .MuiOutlinedInput-root": {
                bgcolor: "#0a0a0f",
                color: "#ffffff",
                "& fieldset": {
                  borderColor: "rgba(255, 255, 255, 0.2)",
                },
                "&:hover fieldset": {
                  borderColor: "rgba(255, 153, 0, 0.5)",
                },
                "&.Mui-focused fieldset": {
                  borderColor: "#FF9900",
                },
              },
              "& .MuiInputLabel-root": {
                color: "#9ca3af",
                "&.Mui-focused": {
                  color: "#FF9900",
                },
              },
            }}
          />
          <TextField
            fullWidth
            label="Email (Optional)"
            type="email"
            value={contactForm.email}
            onChange={(e) =>
              setContactForm({ ...contactForm, email: e.target.value })
            }
            sx={{
              mb: 2,
              "& .MuiOutlinedInput-root": {
                bgcolor: "#0a0a0f",
                color: "#ffffff",
                "& fieldset": {
                  borderColor: "rgba(255, 255, 255, 0.2)",
                },
                "&:hover fieldset": {
                  borderColor: "rgba(255, 153, 0, 0.5)",
                },
                "&.Mui-focused fieldset": {
                  borderColor: "#FF9900",
                },
              },
              "& .MuiInputLabel-root": {
                color: "#9ca3af",
                "&.Mui-focused": {
                  color: "#FF9900",
                },
              },
            }}
          />
          <TextField
            fullWidth
            label="Notes (Optional)"
            multiline
            rows={3}
            value={contactForm.notes}
            onChange={(e) =>
              setContactForm({ ...contactForm, notes: e.target.value })
            }
            sx={{
              mb: 2,
              "& .MuiOutlinedInput-root": {
                bgcolor: "#0a0a0f",
                color: "#ffffff",
                "& fieldset": {
                  borderColor: "rgba(255, 255, 255, 0.2)",
                },
                "&:hover fieldset": {
                  borderColor: "rgba(255, 153, 0, 0.5)",
                },
                "&.Mui-focused fieldset": {
                  borderColor: "#FF9900",
                },
              },
              "& .MuiInputLabel-root": {
                color: "#9ca3af",
                "&.Mui-focused": {
                  color: "#FF9900",
                },
              },
            }}
          />
          {selectedConversation && (
            <Box
              sx={{
                mt: 1,
                p: 1.5,
                bgcolor: "#0a0a0f",
                borderRadius: 1,
                border: "1px solid rgba(255, 255, 255, 0.1)",
              }}
            >
              <Typography
                variant="caption"
                sx={{
                  color: "#9ca3af",
                  fontSize: "0.75rem",
                  display: "block",
                  mb: 0.5,
                }}
              >
                Phone Number
              </Typography>
              <Typography
                variant="body2"
                sx={{
                  color: "#ffffff",
                  fontWeight: 500,
                  fontFamily: "monospace",
                }}
              >
                {formatPhoneNumber(selectedConversation)}
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions
          sx={{
            px: 3,
            pb: 3,
            pt: 2,
            borderTop: "1px solid rgba(255, 255, 255, 0.1)",
            gap: 1,
          }}
        >
          <Button
            onClick={() => {
              setShowAddContact(false);
              setEditingContact(null);
              setContactForm({ name: "", email: "", notes: "" });
            }}
            sx={{
              color: "#9ca3af",
              "&:hover": {
                bgcolor: "rgba(255, 255, 255, 0.05)",
              },
            }}
          >
            Cancel
          </Button>
          <Button
            onClick={editingContact ? handleUpdateContact : handleAddContact}
            variant="contained"
            disabled={!contactForm.name.trim()}
            sx={{
              bgcolor: "#FF9900",
              color: "#1A1A2E",
              fontWeight: 600,
              px: 3,
              "&:hover": {
                bgcolor: "#e68a00",
                boxShadow: "0 4px 12px rgba(255, 153, 0, 0.3)",
              },
              "&:disabled": {
                bgcolor: "rgba(255, 153, 0, 0.3)",
                color: "rgba(26, 26, 46, 0.5)",
              },
            }}
          >
            {editingContact ? "Update" : "Add"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
