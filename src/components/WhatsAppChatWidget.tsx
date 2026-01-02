"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Box,
  Paper,
  TextField,
  IconButton,
  Typography,
  Avatar,
  CircularProgress,
  Collapse,
  Fade,
} from "@mui/material";
import {
  Send as SendIcon,
  Chat as ChatIcon,
  Close as CloseIcon,
  WhatsApp as WhatsAppIcon,
  ExitToApp as ExitToAppIcon,
} from "@mui/icons-material";

interface Message {
  id: string;
  text: string;
  timestamp: string;
  direction: "INCOMING" | "OUTGOING";
  source?: string | null; // "widget_client", "admin", "whatsapp"
}

// Parse WhatsApp formatting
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
            <div
              style={{
                borderLeft: "3px solid rgba(27, 45, 42, 0.6)",
                paddingLeft: "12px",
                marginLeft: "4px",
                marginBottom: "4px",
                fontStyle: "italic",
                opacity: 0.9,
              }}
            >
              {quoteContent}
            </div>
            {remainingContent}
            <div
              style={{
                display: "block",
                marginTop: "6px",
                paddingTop: "4px",
                borderTop: "1px solid rgba(255, 255, 255, 0.15)",
                fontSize: "0.75rem",
                color: "rgba(255, 255, 255, 0.6)",
                fontStyle: "italic",
                fontWeight: 400,
              }}
            >
              ^{adminNameSignature}
            </div>
          </>
        );
      }

      return (
        <>
          <div
            style={{
              borderLeft: "3px solid rgba(27, 45, 42, 0.6)",
              paddingLeft: "12px",
              marginLeft: "4px",
              marginBottom: "4px",
              fontStyle: "italic",
              opacity: 0.9,
            }}
          >
            {quoteContent}
          </div>
          {remainingContent}
        </>
      );
    }
  }

  // Regex patterns for WhatsApp formatting
  // Order matters: code blocks first, then bold/italic/strikethrough
  const patterns = [
    {
      // Code blocks: ```text```
      regex: /```([^`]+)```/g,
      render: (match: string, content: string) => (
        <span
          key={key++}
          style={{
            fontFamily: "monospace",
            backgroundColor: "rgba(255, 255, 255, 0.1)",
            padding: "2px 4px",
            borderRadius: "3px",
            fontSize: "0.85em",
            display: "inline-block",
          }}
        >
          {content}
        </span>
      ),
    },
    {
      // Bold: *text*
      regex: /\*([^*]+)\*/g,
      render: (match: string, content: string) => (
        <strong key={key++} style={{ fontWeight: 700 }}>
          {content}
        </strong>
      ),
    },
    {
      // Italic: _text_
      regex: /_([^_]+)_/g,
      render: (match: string, content: string) => (
        <em key={key++} style={{ fontStyle: "italic" }}>
          {content}
        </em>
      ),
    },
    {
      // Strikethrough: ~text~
      regex: /~([^~]+)~/g,
      render: (match: string, content: string) => (
        <span
          key={key++}
          style={{ textDecoration: "line-through", opacity: 0.7 }}
        >
          {content}
        </span>
      ),
    },
  ];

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
        <div
          style={{
            display: "block",
            marginTop: "6px",
            paddingTop: "4px",
            borderTop: "1px solid rgba(255, 255, 255, 0.15)",
            fontSize: "0.75rem",
            color: "rgba(255, 255, 255, 0.6)",
            fontStyle: "italic",
            fontWeight: 400,
          }}
        >
          ^{adminNameSignature}
        </div>
      </>
    );
  }

  return <>{parts}</>;
};

// Typing Indicator Component
const TypingIndicator = () => {
  const dotStyle = {
    width: 8,
    height: 8,
    borderRadius: "50%",
    bgcolor: "rgba(255, 255, 255, 0.6)",
    animation: "typingBounce 1.4s infinite ease-in-out",
  };

  return (
    <>
      <style>
        {`
          @keyframes typingBounce {
            0%, 60%, 100% {
              transform: translateY(0);
              opacity: 0.6;
            }
            30% {
              transform: translateY(-10px);
              opacity: 1;
            }
          }
        `}
      </style>
      <Box
        sx={{
          display: "flex",
          justifyContent: "flex-start",
          mb: 1,
        }}
      >
        <Paper
          sx={{
            p: 1.5,
            bgcolor: "#1A1A2E",
            color: "#fff",
            borderRadius: 2,
            boxShadow: "0 2px 6px rgba(0,0,0,0.2)",
            display: "flex",
            gap: 0.5,
            alignItems: "center",
          }}
        >
          <Box
            sx={{
              display: "flex",
              gap: 0.5,
              alignItems: "center",
            }}
          >
            <Box
              sx={{
                ...dotStyle,
                animationDelay: "0s",
              }}
            />
            <Box
              sx={{
                ...dotStyle,
                animationDelay: "0.2s",
              }}
            />
            <Box
              sx={{
                ...dotStyle,
                animationDelay: "0.4s",
              }}
            />
          </Box>
        </Paper>
      </Box>
    </>
  );
};

export default function WhatsAppChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [userPhone, setUserPhone] = useState("");
  const [showPhoneInput, setShowPhoneInput] = useState(true);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const lastMessageCountRef = useRef<number>(0);
  const previousTypingStateRef = useRef<boolean>(false);

  // Create typing sound using Web Audio API
  const playTypingSound = useCallback(() => {
    try {
      // Create a subtle typing sound using Web Audio API
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      // Configure sound: short, quiet, high-pitched beep
      oscillator.frequency.value = 800; // Higher pitch for typing sound
      oscillator.type = "sine";
      
      gainNode.gain.setValueAtTime(0.1, audioContext.currentTime); // Quiet volume
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);

      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.1); // Very short duration
    } catch (error) {
      // Silently fail if audio context is not available (e.g., user hasn't interacted)
      console.debug("Could not play typing sound:", error);
    }
  }, []);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Scroll to bottom when messages change
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  // Fetch messages for a phone number
  const fetchMessages = useCallback(async (phone: string) => {
    if (!phone || !phone.trim()) return;

    try {
      const cleanPhone = phone.replace(/\s+/g, "");
      const formattedPhone = cleanPhone.startsWith("+") ? cleanPhone : `+${cleanPhone}`;
      
      let res: Response;
      try {
        res = await fetch(
          `/api/whatsapp/public/messages?phone=${encodeURIComponent(formattedPhone)}`,
          {
            method: "GET",
          }
        );
      } catch (fetchError: any) {
        // Handle network errors silently for polling
        console.error("Error fetching messages (network):", fetchError);
        return;
      }

      // Check if we got a response
      if (!res) {
        console.error("No response from server when fetching messages");
        return;
      }

      if (res.ok) {
        try {
          // Try to parse JSON response
          const text = await res.text();
          if (!text) {
            // Empty response, set empty messages
            setMessages([]);
            return;
          }
          
          let data: any;
          try {
            data = JSON.parse(text);
          } catch (parseError) {
            console.error("Error parsing messages JSON:", parseError);
            return;
          }

          // Convert API messages to widget message format
          const formattedMessages: Message[] = (data || []).map((msg: any) => ({
            id: msg.id || msg.messageId,
            text: msg.text || `[${msg.type}]`,
            timestamp: msg.timestamp,
            direction: msg.direction === "INCOMING" ? "INCOMING" : "OUTGOING",
            source: msg.source || null,
          }));
          
          // Check if new admin messages were added
          const currentMessageCount = formattedMessages.length;
          const adminMessages = formattedMessages.filter(
            (msg) => msg.source === "admin" || msg.source === "whatsapp" || msg.direction === "INCOMING"
          );
          const previousAdminCount = messages.filter(
            (msg) => msg.source === "admin" || msg.source === "whatsapp" || msg.direction === "INCOMING"
          ).length;
          
          // Hide typing indicator if new admin message arrived
          if (adminMessages.length > previousAdminCount && currentMessageCount > lastMessageCountRef.current) {
            setIsTyping(false); // Hide typing when message arrives
          }
          
          lastMessageCountRef.current = currentMessageCount;
          setMessages(formattedMessages);
        } catch (jsonError) {
          console.error("Error processing messages response:", jsonError);
        }
      } else {
        // Non-OK response, log but don't show error to user (polling)
        console.error(`Failed to fetch messages: ${res.status} ${res.statusText}`);
      }
    } catch (err) {
      console.error("Error fetching messages:", err);
    }
  }, []);

  // Load phone from localStorage and fetch messages
  useEffect(() => {
    const savedPhone = localStorage.getItem("whatsapp_widget_phone");
    if (savedPhone) {
      setUserPhone(savedPhone);
      setShowPhoneInput(false);
      // Fetch existing messages
      fetchMessages(savedPhone);
    }
  }, [fetchMessages]);

  // Poll for new messages when chat is open and phone is set
  useEffect(() => {
    if (!isOpen || showPhoneInput || !userPhone.trim()) return;

    // Fetch messages immediately when chat opens
    const phone = userPhone.replace(/\s+/g, "");
    const formattedPhone = phone.startsWith("+") ? phone : `+${phone}`;
    fetchMessages(formattedPhone);

    // Poll for new messages every 5 seconds
    const interval = setInterval(() => {
      fetchMessages(formattedPhone);
    }, 5000);

    return () => clearInterval(interval);
  }, [isOpen, userPhone, showPhoneInput, fetchMessages]);

  // Poll for typing status when chat is open and phone is set
  useEffect(() => {
    if (!isOpen || showPhoneInput || !userPhone.trim()) return;

    const checkTypingStatus = async () => {
      try {
        const phone = userPhone.replace(/\s+/g, "");
        const formattedPhone = phone.startsWith("+") ? phone : `+${phone}`;
        
        const res = await fetch(
          `/api/whatsapp/typing-status?phone=${encodeURIComponent(formattedPhone)}`,
          {
            method: "GET",
          }
        );

        if (res.ok) {
          const data = await res.json();
          const newTypingState = data.isTyping || false;
          
          // Play sound when typing starts (transitions from false to true)
          if (newTypingState && !previousTypingStateRef.current) {
            playTypingSound();
          }
          
          previousTypingStateRef.current = newTypingState;
          setIsTyping(newTypingState);
        }
      } catch (err) {
        // Silently fail - typing status is not critical
        console.error("Error checking typing status:", err);
      }
    };

    // Check typing status immediately
    checkTypingStatus();

    // Poll typing status every 2 seconds (more frequent than messages)
    const interval = setInterval(checkTypingStatus, 2000);

    return () => clearInterval(interval);
  }, [isOpen, userPhone, showPhoneInput]);

  const handleSendMessage = async () => {
    if (!newMessage.trim()) return;

    if (showPhoneInput && !userPhone.trim()) {
      setError("Please enter your phone number first");
      return;
    }

    if (showPhoneInput && userPhone.trim()) {
      // Validate phone number
      const phoneRegex = /^\+?[1-9]\d{1,14}$/;
      const cleanPhone = userPhone.replace(/\s+/g, "");
      if (!phoneRegex.test(cleanPhone)) {
        setError("Please enter a valid phone number with country code (e.g., +1234567890)");
        return;
      }
      
      // Save phone to localStorage
      localStorage.setItem("whatsapp_widget_phone", cleanPhone);
      setShowPhoneInput(false);
    }

    const messageText = newMessage.trim();
    setNewMessage("");
    setError("");

    // Add message to local state immediately
    const tempMessage: Message = {
      id: `temp_${Date.now()}`,
      text: messageText,
      timestamp: new Date().toISOString(),
      direction: "OUTGOING",
      source: "widget_client", // Mark as sent from widget
    };
    setMessages((prev) => [...prev, tempMessage]);

    setSending(true);
    // Don't show typing indicator here - it will be shown by polling typing status

    try {
      const phone = userPhone.replace(/\s+/g, "") || localStorage.getItem("whatsapp_widget_phone") || "";
      
      let res: Response;
      try {
        res = await fetch("/api/whatsapp/public/send", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            phone: phone.startsWith("+") ? phone : `+${phone}`,
            message: messageText,
          }),
        });
      } catch (fetchError: any) {
        // Handle network errors (fetch failed, CORS, etc.)
        console.error("Network error:", fetchError);
        throw new Error(
          fetchError.message || "Network error. Please check your connection and try again."
        );
      }

      // Check if we got a response before trying to parse
      if (!res) {
        throw new Error("No response from server. Please try again.");
      }

      // Only try to parse JSON if we got a response
      let data: any;
      try {
        const text = await res.text();
        if (!text) {
          // Empty response
          if (!res.ok) {
            throw new Error(`Server error (${res.status}). Please try again.`);
          }
          data = {};
        } else {
          try {
            data = JSON.parse(text);
          } catch (parseError) {
            // Response is not valid JSON
            throw new Error(
              res.statusText || `Server error (${res.status}). Please try again.`
            );
          }
        }
      } catch (jsonError: any) {
        // If response is not JSON, use status text or default message
        throw new Error(
          jsonError.message || res.statusText || `Server error (${res.status}). Please try again.`
        );
      }

      if (!res.ok) {
        throw new Error(
          data?.message || data?.error || `Failed to send message (${res.status}). Please try again.`
        );
      }

      // Update message with real ID and refresh messages to get any replies
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === tempMessage.id
            ? { ...msg, id: data.messageId || msg.id }
            : msg
        )
      );

      // Refresh messages after sending to get any immediate replies
      setTimeout(() => {
        const phone = userPhone.replace(/\s+/g, "") || localStorage.getItem("whatsapp_widget_phone") || "";
        if (phone) {
          fetchMessages(phone.startsWith("+") ? phone : `+${phone}`);
        }
      }, 1000);
    } catch (err: any) {
      console.error("Error sending message:", err);
      setError(err.message || "Failed to send message. Please try again.");
      // Remove failed message
      setMessages((prev) => prev.filter((msg) => msg.id !== tempMessage.id));
    } finally {
      setSending(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleExit = () => {
    // Clear saved phone number
    localStorage.removeItem("whatsapp_widget_phone");
    // Reset state
    setUserPhone("");
    setShowPhoneInput(true);
    setMessages([]);
    setNewMessage("");
    setError("");
    // Close chat
    setIsOpen(false);
  };

  return (
    <>
      {/* Chat Button */}
      {!isOpen && (
        <Fade in={!isOpen}>
          <Box
            sx={{
              position: "fixed",
              bottom: 24,
              right: 24,
              zIndex: 1000,
            }}
          >
            <IconButton
              onClick={() => setIsOpen(true)}
              sx={{
                width: 64,
                height: 64,
                bgcolor: "#1B2D2A", // LASTTE Dark Teal
                color: "#fff",
                boxShadow: "0 4px 20px rgba(27, 45, 42, 0.4)",
                "&:hover": {
                  bgcolor: "#2A3F3C",
                  boxShadow: "0 6px 30px rgba(27, 45, 42, 0.5)",
                  transform: "scale(1.05)",
                },
                transition: "all 0.3s ease",
              }}
            >
              <ChatIcon sx={{ fontSize: 32 }} />
            </IconButton>
          </Box>
        </Fade>
      )}

      {/* Chat Window */}
      <Collapse in={isOpen} orientation="vertical">
        <Paper
          elevation={24}
          sx={{
            position: "fixed",
            bottom: 24,
            right: 24,
            width: { xs: "calc(100vw - 48px)", sm: 380 },
            height: { xs: "calc(100vh - 96px)", sm: 600 },
            maxHeight: { xs: "calc(100vh - 96px)", sm: 600 },
            display: "flex",
            flexDirection: "column",
            bgcolor: "#1A1A2E",
            borderRadius: 3,
            overflow: "hidden",
            zIndex: 1000,
            boxShadow: "0 8px 32px rgba(0,0,0,0.4), 0 0 0 1px rgba(27, 45, 42, 0.1)",
          }}
        >
          {/* Header */}
          <Box
            sx={{
              p: 2,
              bgcolor: "#1A1A2E",
              display: "flex",
              alignItems: "center",
              gap: 2,
              borderBottom: "1px solid rgba(27, 45, 42, 0.2)",
            }}
          >
            <Avatar
              sx={{
                bgcolor: "#1B2D2A", // LASTTE Dark Teal
                width: 40,
                height: 40,
              }}
            >
              <ChatIcon />
            </Avatar>
            <Box sx={{ flex: 1 }}>
              <Typography
                variant="body1"
                sx={{
                  fontWeight: 600,
                  color: "#fff",
                  fontSize: "1rem",
                  fontFamily: '"Poppins", sans-serif',
                }}
              >
                Chat with Us
              </Typography>
              <Typography
                variant="caption"
                sx={{
                  color: "rgba(255,255,255,0.7)",
                  fontSize: "0.75rem",
                }}
              >
                We'll reply via WhatsApp
              </Typography>
            </Box>
            <Box sx={{ display: "flex", gap: 0.5 }}>
              <IconButton
                onClick={handleExit}
                sx={{
                  color: "rgba(255,255,255,0.7)",
                  "&:hover": {
                    bgcolor: "rgba(255,255,255,0.1)",
                    color: "#fff",
                  },
                }}
                title="Exit and Clear"
              >
                <ExitToAppIcon sx={{ fontSize: 20 }} />
              </IconButton>
              <IconButton
                onClick={() => setIsOpen(false)}
                sx={{
                  color: "#fff",
                  "&:hover": {
                    bgcolor: "rgba(255,255,255,0.1)",
                  },
                }}
                title="Minimize"
              >
                <CloseIcon />
              </IconButton>
            </Box>
          </Box>

          {/* Messages Area */}
          <Box
            sx={{
              flex: 1,
              overflowY: "auto",
              p: 2,
              bgcolor: "#0a0a0f",
              backgroundImage:
                "radial-gradient(circle at 20% 50%, rgba(27, 45, 42, 0.03) 0%, transparent 50%)",
              display: "flex",
              flexDirection: "column",
              gap: 1,
              "&::-webkit-scrollbar": {
                width: "6px",
              },
              "&::-webkit-scrollbar-track": {
                background: "#0a0a0f",
              },
              "&::-webkit-scrollbar-thumb": {
                background: "rgba(27, 45, 42, 0.3)",
                borderRadius: "3px",
                "&:hover": {
                  background: "rgba(27, 45, 42, 0.5)",
                },
              },
            }}
          >
            {messages.length === 0 && (
              <Box
                sx={{
                  textAlign: "center",
                  py: 4,
                  color: "rgba(255,255,255,0.6)",
                }}
              >
                <ChatIcon sx={{ fontSize: 48, mb: 2, opacity: 0.5 }} />
                <Typography variant="body2">
                  Start a conversation with us!
                </Typography>
              </Box>
            )}

            {messages.map((msg) => {
              // Use source field to determine message position
              // - widget_client (user sent from widget) → RIGHT (user's own message)
              // - admin (admin replied) → LEFT (admin's message)
              // - whatsapp or INCOMING → LEFT (admin's message)
              // - OUTGOING without source (legacy) → RIGHT (assume user's message)
              const isUserMessage = msg.source === "widget_client" || 
                                   (msg.direction === "OUTGOING" && !msg.source);
              
              return (
              <Box
                key={msg.id}
                sx={{
                  display: "flex",
                  justifyContent: isUserMessage ? "flex-end" : "flex-start",
                }}
              >
                <Paper
                  sx={{
                    p: 1.5,
                    maxWidth: "75%",
                    bgcolor: isUserMessage
                      ? "#1B2D2A" // LASTTE Dark Teal for user messages
                      : "#1A1A2E", // LASTTE Navy for admin messages
                    color: "#fff",
                    borderRadius: 2,
                    boxShadow: isUserMessage
                      ? "0 2px 8px rgba(27, 45, 42, 0.3)"
                      : "0 2px 6px rgba(0,0,0,0.2)",
                  }}
                >
                  <Typography
                    variant="body2"
                    sx={{
                      fontSize: "0.875rem",
                      lineHeight: 1.4,
                      wordBreak: "break-word",
                      whiteSpace: "pre-wrap",
                    }}
                  >
                    {parseWhatsAppFormatting(
                      msg.text,
                      false,
                      msg.source === "admin"
                    )}
                  </Typography>
                </Paper>
              </Box>
            );
            })}
            {/* Typing Indicator */}
            {isTyping && <TypingIndicator />}
            <div ref={messagesEndRef} />
          </Box>

          {/* Phone Input (if needed) */}
          {showPhoneInput && (
            <Box
              sx={{
                p: 2,
                bgcolor: "#1A1A2E",
                borderTop: "1px solid rgba(27, 45, 42, 0.2)",
              }}
            >
              <TextField
                fullWidth
                placeholder="+1234567890"
                value={userPhone}
                onChange={(e) => {
                  setUserPhone(e.target.value);
                  setError("");
                }}
                size="small"
                sx={{
                  "& .MuiOutlinedInput-root": {
                    bgcolor: "#0a0a0f",
                    color: "#fff",
                    "& fieldset": {
                      borderColor: "rgba(255,255,255,0.2)",
                    },
                    "&:hover fieldset": {
                      borderColor: "rgba(27, 45, 42, 0.5)",
                    },
                    "&.Mui-focused fieldset": {
                      borderColor: "#1B2D2A",
                    },
                  },
                  "& .MuiInputLabel-root": {
                    color: "rgba(255,255,255,0.7)",
                  },
                }}
              />
            </Box>
          )}

          {/* Error Message */}
          {error && (
            <Box
              sx={{
                px: 2,
                py: 1,
                bgcolor: "rgba(211, 47, 47, 0.1)",
                color: "#ff6b6b",
                fontSize: "0.75rem",
              }}
            >
              {error}
            </Box>
          )}

          {/* Input Area */}
          <Box
            sx={{
              p: 2,
              bgcolor: "#1A1A2E",
              borderTop: "1px solid rgba(27, 45, 42, 0.2)",
              display: "flex",
              gap: 1,
              alignItems: "flex-end",
            }}
          >
            <TextField
              fullWidth
              multiline
              maxRows={4}
              placeholder="Type your message..."
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              disabled={sending || (showPhoneInput && !userPhone.trim())}
              sx={{
                "& .MuiOutlinedInput-root": {
                  bgcolor: "#0a0a0f",
                  color: "#fff",
                  "& fieldset": {
                    borderColor: "rgba(255,255,255,0.2)",
                  },
                    "&:hover fieldset": {
                      borderColor: "rgba(27, 45, 42, 0.5)",
                    },
                    "&.Mui-focused fieldset": {
                      borderColor: "#1B2D2A",
                    },
                },
                "& .MuiInputBase-input": {
                  color: "#fff",
                  "&::placeholder": {
                    color: "rgba(255,255,255,0.5)",
                    opacity: 1,
                  },
                },
              }}
            />
            <IconButton
              onClick={handleSendMessage}
              disabled={sending || !newMessage.trim() || (showPhoneInput && !userPhone.trim())}
              sx={{
                bgcolor: "#1B2D2A", // LASTTE Dark Teal
                color: "#fff",
                "&:hover": {
                  bgcolor: "#2A3F3C",
                },
                "&:disabled": {
                  bgcolor: "rgba(27, 45, 42, 0.3)",
                  color: "rgba(255,255,255,0.5)",
                },
              }}
            >
              {sending ? (
                <CircularProgress size={20} sx={{ color: "#fff" }} />
              ) : (
                <SendIcon />
              )}
            </IconButton>
          </Box>
        </Paper>
      </Collapse>
    </>
  );
}

