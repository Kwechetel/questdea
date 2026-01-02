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
  IconButton,
  InputAdornment,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Menu,
  MenuItem,
  Chip,
  useTheme,
  useMediaQuery,
  Divider,
  Snackbar,
  Checkbox,
  FormControlLabel,
  Tabs,
  Tab,
  Grid,
  Card,
  CardContent,
  Select,
  FormControl,
  InputLabel,
  Tooltip,
  Badge,
  LinearProgress,
} from "@mui/material";
import {
  Search as SearchIcon,
  PersonAdd as PersonAddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Phone as PhoneIcon,
  Email as EmailIcon,
  Notes as NotesIcon,
  ArrowBack as ArrowBackIcon,
  MoreVert as MoreVertIcon,
  Chat as ChatIcon,
  Download as DownloadIcon,
  UploadFile as UploadFileIcon,
  FilterList as FilterListIcon,
  Sort as SortIcon,
  ViewList as ViewListIcon,
  ViewModule as ViewModuleIcon,
  CheckBox as CheckBoxIcon,
  CheckBoxOutlineBlank as CheckBoxOutlineBlankIcon,
  PushPin as PushPinIcon,
  Message as MessageIcon,
  AccessTime as AccessTimeIcon,
  Person as PersonIcon,
  Analytics as AnalyticsIcon,
  Close as CloseIcon,
} from "@mui/icons-material";

interface Contact {
  id: string;
  phoneNumber: string;
  name: string;
  email: string | null;
  notes: string | null;
  isPinned: boolean;
  lastReadAt: string | null;
  createdAt: string;
  updatedAt: string;
}

interface ContactStats {
  totalContacts: number;
  pinnedContacts: number;
  contactsWithMessages: number;
  recentContacts: number;
}

interface ContactWithStats extends Contact {
  messageCount?: number;
  lastMessageDate?: string;
  unreadCount?: number;
}

type SortOption = "name" | "date" | "messages" | "pinned";
type ViewMode = "list" | "grid";

export default function WhatsAppContactsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const [isPending, startTransition] = useTransition();
  const [isMounted, setIsMounted] = useState(false);

  const [contacts, setContacts] = useState<ContactWithStats[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [menuAnchor, setMenuAnchor] = useState<null | HTMLElement>(null);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showDetailsDialog, setShowDetailsDialog] = useState(false);
  const [showBulkDeleteDialog, setShowBulkDeleteDialog] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: "" });
  const [selectedContacts, setSelectedContacts] = useState<Set<string>>(new Set());
  const [selectMode, setSelectMode] = useState(false);
  const [currentTab, setCurrentTab] = useState(0);
  const [sortBy, setSortBy] = useState<SortOption>("name");
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [filterPinned, setFilterPinned] = useState<boolean | null>(null);
  const [filterWithMessages, setFilterWithMessages] = useState<boolean | null>(null);
  const [stats, setStats] = useState<ContactStats>({
    totalContacts: 0,
    pinnedContacts: 0,
    contactsWithMessages: 0,
    recentContacts: 0,
  });
  const [contactDetails, setContactDetails] = useState<ContactWithStats | null>(null);

  const [contactForm, setContactForm] = useState({
    name: "",
    phoneNumber: "",
    email: "",
    notes: "",
  });

  useEffect(() => {
    setTimeout(() => {
      startTransition(() => {
        setIsMounted(true);
      });
    }, 0);
  }, []);

  useEffect(() => {
    if (status === "loading") return;

    if (status === "unauthenticated") {
      window.location.href = "/admin-access";
      return;
    }

    const userRole = session?.user?.role as any;
    if (status === "authenticated" && !hasPermission(userRole, "canViewWhatsApp")) {
      window.location.href = "/admin-access";
      return;
    }

    if (isMounted && hasPermission(userRole, "canViewWhatsApp")) {
      fetchContacts();
    }
  }, [status, session, isMounted]);

  const fetchContacts = async () => {
    startTransition(() => {
      setLoading(true);
      setError(null);
    });

    try {
      // Fetch contacts and stats in parallel for better performance
      const [contactsRes, statsRes] = await Promise.all([
        fetch("/api/whatsapp/contacts", {
          credentials: "include",
        }),
        fetch("/api/whatsapp/contacts/stats", {
          credentials: "include",
        }),
      ]);

      if (!contactsRes.ok) {
        const errorData = await contactsRes.json();
        throw new Error(errorData.message || "Failed to fetch contacts");
      }

      const contactsData = await contactsRes.json();
      
      // Get stats (may fail if no messages, that's ok)
      let statsData: Record<string, any> = {};
      try {
        if (statsRes.ok) {
          statsData = await statsRes.json();
        }
      } catch (e) {
        // Ignore stats fetch errors
      }

      // Merge contact data with stats
      const contactsWithStats: ContactWithStats[] = contactsData.map((contact: Contact) => {
        // Normalize phone numbers for matching
        const normalizePhone = (phone: string) => {
          return phone.replace(/\s+/g, '').replace(/^\+?/, '+');
        };
        
        const contactPhoneNormalized = normalizePhone(contact.phoneNumber);
        
        // Find matching stats with multiple matching strategies
        const stats = statsData[contact.phoneNumber] || 
                     statsData[contactPhoneNormalized] ||
                     statsData[contact.phoneNumber.replace(/^\+/, '')] ||
                     statsData[contactPhoneNormalized.replace(/^\+/, '')] ||
                     {};
        
        return {
          ...contact,
          messageCount: stats.messageCount || 0,
          lastMessageDate: stats.lastMessageDate || null,
          unreadCount: stats.unreadCount || 0,
        };
      });

      // Calculate statistics
      const newStats: ContactStats = {
        totalContacts: contactsWithStats.length,
        pinnedContacts: contactsWithStats.filter((c) => c.isPinned).length,
        contactsWithMessages: contactsWithStats.filter((c) => (c.messageCount || 0) > 0).length,
        recentContacts: contactsWithStats.filter(
          (c) => new Date(c.createdAt) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
        ).length,
      };

      startTransition(() => {
        setContacts(contactsWithStats);
        setStats(newStats);
        setLoading(false);
      });
    } catch (err: any) {
      startTransition(() => {
        setError(err.message || "Failed to fetch contacts");
        setLoading(false);
      });
    }
  };

  const handleMenuOpen = (
    event: React.MouseEvent<HTMLElement>,
    contact: Contact
  ) => {
    setMenuAnchor(event.currentTarget);
    setSelectedContact(contact);
  };

  const handleMenuClose = () => {
    setMenuAnchor(null);
    setSelectedContact(null);
  };

  const handleSelectContact = (contactId: string) => {
    const newSelected = new Set(selectedContacts);
    if (newSelected.has(contactId)) {
      newSelected.delete(contactId);
    } else {
      newSelected.add(contactId);
    }
    setSelectedContacts(newSelected);
  };

  const handleSelectAll = () => {
    if (selectedContacts.size === filteredContacts.length) {
      setSelectedContacts(new Set());
    } else {
      setSelectedContacts(new Set(filteredContacts.map((c) => c.id)));
    }
  };

  const handleBulkDelete = async () => {
    if (selectedContacts.size === 0) return;

    try {
      const deletePromises = Array.from(selectedContacts).map(async (contactId) => {
        const contact = contacts.find((c) => c.id === contactId);
        if (!contact) return;

        const encodedPhone = encodeURIComponent(contact.phoneNumber);
        const res = await fetch(`/api/whatsapp/contacts/${encodedPhone}`, {
          method: "DELETE",
          credentials: "include",
        });
        return res.ok;
      });

      await Promise.all(deletePromises);
      setShowBulkDeleteDialog(false);
      setSelectedContacts(new Set());
      setSelectMode(false);
      setSnackbar({ open: true, message: `${selectedContacts.size} contacts deleted successfully` });
      fetchContacts();
    } catch (err: any) {
      setSnackbar({ open: true, message: "Failed to delete contacts" });
    }
  };

  const handleExportCSV = () => {
    const csvData = filteredContacts.map((contact) => ({
      Name: contact.name,
      "Phone Number": contact.phoneNumber,
      Email: contact.email || "",
      Notes: contact.notes || "",
      "Message Count": contact.messageCount || 0,
      "Created At": new Date(contact.createdAt).toLocaleDateString(),
    }));

    const headers = Object.keys(csvData[0] || {});
    const csvContent = [
      headers.join(","),
      ...csvData.map((row) =>
        headers.map((header) => `"${String(row[header as keyof typeof row] || "").replace(/"/g, '""')}"`).join(",")
      ),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `whatsapp-contacts-${new Date().toISOString().split("T")[0]}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setSnackbar({ open: true, message: "Contacts exported successfully" });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const content = event.target?.result as string;
      
      try {
        let res;
        if (file.name.endsWith('.vcf') || file.name.endsWith('.vcard')) {
          // Import VCF file
          res = await fetch("/api/whatsapp/contacts/import-vcf", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ vcfContent: content }),
          });
        } else if (file.name.endsWith('.csv')) {
          // Import CSV file
          res = await fetch("/api/whatsapp/contacts/import-csv", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ csvContent: content }),
          });
        } else {
          setSnackbar({ open: true, message: "Unsupported file format. Please use .vcf or .csv" });
          return;
        }

        if (!res.ok) {
          const errorData = await res.json();
          throw new Error(errorData.message || "Failed to import contacts");
        }

        const data = await res.json();
        const fileType = file.name.endsWith('.vcf') || file.name.endsWith('.vcard') ? 'VCF' : 'CSV';
        setSnackbar({
          open: true,
          message: `${fileType} import completed: ${data.results.created} created, ${data.results.updated} updated${data.results.errors.length > 0 ? `, ${data.results.errors.length} errors` : ''}`,
        });
        
        // Refresh contacts
        fetchContacts();
      } catch (err: any) {
        setSnackbar({ open: true, message: err.message || "Failed to import contacts" });
      }
    };
    reader.readAsText(file);
    
    // Reset file input
    e.target.value = '';
  };

  const handleEdit = () => {
    if (selectedContact) {
      setContactForm({
        name: selectedContact.name,
        phoneNumber: selectedContact.phoneNumber,
        email: selectedContact.email || "",
        notes: selectedContact.notes || "",
      });
      setShowEditDialog(true);
      handleMenuClose();
    }
  };

  const handleDelete = () => {
    setShowDeleteDialog(true);
    handleMenuClose();
  };

  const handleViewDetails = (contact: ContactWithStats) => {
    setContactDetails(contact);
    setShowDetailsDialog(true);
  };

  const handleAddContact = async () => {
    if (!contactForm.name.trim() || !contactForm.phoneNumber.trim()) {
      setSnackbar({
        open: true,
        message: "Name and phone number are required",
      });
      return;
    }

    try {
      let normalizedPhone = contactForm.phoneNumber.replace(/\s+/g, "");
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

      setShowAddDialog(false);
      setContactForm({ name: "", phoneNumber: "", email: "", notes: "" });
      setSnackbar({ open: true, message: "Contact added successfully" });
      fetchContacts();
    } catch (err: any) {
      setSnackbar({ open: true, message: err.message || "Failed to add contact" });
    }
  };

  const handleUpdateContact = async () => {
    if (!selectedContact || !contactForm.name.trim()) {
      setSnackbar({
        open: true,
        message: "Name is required",
      });
      return;
    }

    try {
      const encodedPhone = encodeURIComponent(selectedContact.phoneNumber);
      const res = await fetch(`/api/whatsapp/contacts/${encodedPhone}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: contactForm.name,
          email: contactForm.email || null,
          notes: contactForm.notes || null,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to update contact");
      }

      setShowEditDialog(false);
      setSnackbar({ open: true, message: "Contact updated successfully" });
      fetchContacts();
    } catch (err: any) {
      setSnackbar({ open: true, message: err.message || "Failed to update contact" });
    }
  };

  const handleDeleteContact = async () => {
    if (!selectedContact) return;

    try {
      const encodedPhone = encodeURIComponent(selectedContact.phoneNumber);
      const res = await fetch(`/api/whatsapp/contacts/${encodedPhone}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to delete contact");
      }

      setShowDeleteDialog(false);
      setSnackbar({ open: true, message: "Contact deleted successfully" });
      fetchContacts();
    } catch (err: any) {
      setSnackbar({ open: true, message: err.message || "Failed to delete contact" });
    }
  };

  const handleOpenChat = async (contact: Contact) => {
    // Normalize phone number
    let normalizedPhone = contact.phoneNumber.replace(/\s+/g, "");
    if (!normalizedPhone.startsWith("+")) {
      normalizedPhone = `+${normalizedPhone}`;
    }
    
    // Check if conversation exists, if not create it
    try {
      const conversationsRes = await fetch("/api/whatsapp/conversations", {
        credentials: "include",
      });
      
      if (conversationsRes.ok) {
        const conversations = await conversationsRes.json();
        const normalizePhoneForMatch = (phone: string) => {
          return phone.replace(/\s+/g, '').replace(/^\+?/, '+');
        };
        
        const conversationExists = conversations.some(
          (conv: any) => {
            const convPhoneNormalized = normalizePhoneForMatch(conv.phoneNumber);
            const contactPhoneNormalized = normalizePhoneForMatch(normalizedPhone);
            return convPhoneNormalized === contactPhoneNormalized || 
                   convPhoneNormalized.replace(/^\+/, '') === contactPhoneNormalized.replace(/^\+/, '');
          }
        );
        
        // If conversation doesn't exist, create it
        if (!conversationExists) {
          const createRes = await fetch("/api/whatsapp/conversations/new", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({
              phoneNumber: normalizedPhone,
              name: contact.name,
            }),
          });
          
          if (!createRes.ok) {
            console.error("Failed to create conversation");
          }
        }
      }
    } catch (err) {
      console.error("Error checking/creating conversation:", err);
    }
    
    // Navigate to chat page
    router.push(`/admin/whatsapp-chat?phone=${encodeURIComponent(normalizedPhone)}`);
  };

  const handleTogglePin = async (contact: Contact) => {
    try {
      const encodedPhone = encodeURIComponent(contact.phoneNumber);
      const res = await fetch(`/api/whatsapp/conversations/${encodedPhone}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          isPinned: !contact.isPinned,
        }),
      });

      if (res.ok) {
        fetchContacts();
      }
    } catch (err) {
      setSnackbar({ open: true, message: "Failed to update pin status" });
    }
  };

  // Filter and sort contacts
  let filteredContacts = contacts.filter((contact) => {
    const matchesSearch =
      contact.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      contact.phoneNumber.includes(searchQuery) ||
      (contact.email && contact.email.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesPinned = filterPinned === null || contact.isPinned === filterPinned;
    const matchesMessages =
      filterWithMessages === null || (contact.messageCount || 0) > 0 === filterWithMessages;

    return matchesSearch && matchesPinned && matchesMessages;
  });

  // Sort contacts
  filteredContacts = [...filteredContacts].sort((a, b) => {
    if (sortBy === "pinned") {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      return a.name.localeCompare(b.name);
    }
    if (sortBy === "name") return a.name.localeCompare(b.name);
    if (sortBy === "date") {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
    if (sortBy === "messages") {
      return (b.messageCount || 0) - (a.messageCount || 0);
    }
    return 0;
  });

  if (!isMounted || status === "loading") {
    return (
      <Box
        sx={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <CircularProgress />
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
        <Alert severity="error">Access denied. You don't have permission to view WhatsApp contacts.</Alert>
      </Container>
    );
  }

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "#f5f5f5", pt: "80px", pb: 4 }}>
      <Container maxWidth="lg" sx={{ py: 3 }}>
        {/* Breadcrumb Navigation */}
        <Box sx={{ mb: 4 }}>
          <Box sx={{ display: "flex", gap: 2, alignItems: "center", mb: 1 }}>
            <Button
              component={Link}
              href="/admin"
              variant="text"
              sx={{ minWidth: "auto", p: 0, color: "text.secondary" }}
            >
              Dashboard
            </Button>
            <Typography sx={{ color: "text.secondary" }}>/</Typography>
            <Typography sx={{ color: "text.primary", fontWeight: 600 }}>
              WhatsApp Contacts
            </Typography>
          </Box>
          <Typography
            variant="h4"
            sx={{
              fontWeight: 700,
              color: "#1A1A2E",
              mb: 1,
              fontSize: { xs: "1.75rem", md: "2.25rem" },
            }}
          >
            WhatsApp Contacts Management
          </Typography>
          <Typography variant="body1" sx={{ color: "text.secondary" }}>
            View and manage all WhatsApp contacts ({contacts.length} total)
          </Typography>
        </Box>

        {/* Statistics Cards */}
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={6} sm={3}>
            <Card elevation={0} sx={{ bgcolor: "#FF9900", color: "#1A1A2E" }}>
              <CardContent>
                <Typography variant="h4" sx={{ fontWeight: 700 }}>
                  {stats.totalContacts}
                </Typography>
                <Typography variant="body2">Total Contacts</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={6} sm={3}>
            <Card elevation={0} sx={{ bgcolor: "#FFD580", color: "#1A1A2E" }}>
              <CardContent>
                <Typography variant="h4" sx={{ fontWeight: 700 }}>
                  {stats.pinnedContacts}
                </Typography>
                <Typography variant="body2">Pinned</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={6} sm={3}>
            <Card elevation={0} sx={{ bgcolor: "#1A1A2E", color: "#fff" }}>
              <CardContent>
                <Typography variant="h4" sx={{ fontWeight: 700 }}>
                  {stats.contactsWithMessages}
                </Typography>
                <Typography variant="body2">With Messages</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={6} sm={3}>
            <Card elevation={0} sx={{ bgcolor: "#D4AF37", color: "#1A1A2E" }}>
              <CardContent>
                <Typography variant="h4" sx={{ fontWeight: 700 }}>
                  {stats.recentContacts}
                </Typography>
                <Typography variant="body2">Recent (7d)</Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Header */}
        <Paper
          elevation={0}
          sx={{
            p: 3,
            mb: 2,
            borderRadius: 2,
            background: "linear-gradient(135deg, #FF9900 0%, #FFD580 100%)",
            color: "#1A1A2E",
          }}
        >
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 2 }}>
            <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
              {selectMode && (
                <>
                  <Button
                    variant="outlined"
                    onClick={handleSelectAll}
                    sx={{ borderColor: "#1A1A2E", color: "#1A1A2E" }}
                  >
                    {selectedContacts.size === filteredContacts.length ? "Deselect All" : "Select All"}
                  </Button>
                  <Button
                    variant="contained"
                    color="error"
                    onClick={() => setShowBulkDeleteDialog(true)}
                    disabled={selectedContacts.size === 0}
                    sx={{ bgcolor: "#1A1A2E", "&:hover": { bgcolor: "#2A2A3E" } }}
                  >
                    Delete ({selectedContacts.size})
                  </Button>
                  <Button
                    variant="outlined"
                    onClick={() => {
                      setSelectMode(false);
                      setSelectedContacts(new Set());
                    }}
                    sx={{ borderColor: "#1A1A2E", color: "#1A1A2E" }}
                  >
                    Cancel
                  </Button>
                </>
              )}
              {!selectMode && (
                <>
                  <Tooltip title="Export to CSV">
                    <IconButton
                      onClick={handleExportCSV}
                      sx={{ color: "#1A1A2E", bgcolor: "rgba(255,255,255,0.2)" }}
                    >
                      <DownloadIcon />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Import Contacts (VCF/CSV)">
                    <IconButton
                      component="label"
                      sx={{ color: "#1A1A2E", bgcolor: "rgba(255,255,255,0.2)" }}
                    >
                      <UploadFileIcon />
                      <input
                        type="file"
                        accept=".vcf,.vcard,.csv"
                        hidden
                        onChange={handleFileUpload}
                      />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Select Mode">
                    <IconButton
                      onClick={() => setSelectMode(true)}
                      sx={{ color: "#1A1A2E", bgcolor: "rgba(255,255,255,0.2)" }}
                    >
                      <CheckBoxIcon />
                    </IconButton>
                  </Tooltip>
                  <Button
                    variant="contained"
                    startIcon={<PersonAddIcon />}
                    onClick={() => {
                      setContactForm({ name: "", phoneNumber: "", email: "", notes: "" });
                      setShowAddDialog(true);
                    }}
                    sx={{
                      bgcolor: "#1A1A2E",
                      color: "#fff",
                      "&:hover": { bgcolor: "#2A2A3E" },
                    }}
                  >
                    Add Contact
                  </Button>
                </>
              )}
            </Box>
          </Box>

          {/* Search and Filters */}
          <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap", mb: 2 }}>
            <TextField
              fullWidth
              placeholder="Search contacts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon sx={{ color: "#1A1A2E" }} />
                  </InputAdornment>
                ),
              }}
              sx={{
                flex: 1,
                minWidth: 200,
                bgcolor: "#fff",
                borderRadius: 1,
                "& .MuiOutlinedInput-root": {
                  "& fieldset": { borderColor: "transparent" },
                },
              }}
            />
            <FormControl size="small" sx={{ minWidth: 150, bgcolor: "#fff", borderRadius: 1 }}>
              <InputLabel>Sort By</InputLabel>
              <Select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                label="Sort By"
              >
                <MenuItem value="name">Name</MenuItem>
                <MenuItem value="date">Date Added</MenuItem>
                <MenuItem value="messages">Message Count</MenuItem>
                <MenuItem value="pinned">Pinned First</MenuItem>
              </Select>
            </FormControl>
            <IconButton
              onClick={() => setViewMode(viewMode === "list" ? "grid" : "list")}
              sx={{ color: "#1A1A2E", bgcolor: "rgba(255,255,255,0.2)" }}
            >
              {viewMode === "list" ? <ViewModuleIcon /> : <ViewListIcon />}
            </IconButton>
          </Box>

          {/* Filter Chips */}
          <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
            <Chip
              label={filterPinned === null ? "All" : filterPinned ? "Pinned Only" : "Not Pinned"}
              onClick={() => {
                if (filterPinned === null) setFilterPinned(true);
                else if (filterPinned === true) setFilterPinned(false);
                else setFilterPinned(null);
              }}
              sx={{
                bgcolor: filterPinned !== null ? "#1A1A2E" : "rgba(255,255,255,0.3)",
                color: filterPinned !== null ? "#fff" : "#1A1A2E",
                cursor: "pointer",
              }}
            />
            <Chip
              label={filterWithMessages === null ? "All" : filterWithMessages ? "With Messages" : "No Messages"}
              onClick={() => {
                if (filterWithMessages === null) setFilterWithMessages(true);
                else if (filterWithMessages === true) setFilterWithMessages(false);
                else setFilterWithMessages(null);
              }}
              sx={{
                bgcolor: filterWithMessages !== null ? "#1A1A2E" : "rgba(255,255,255,0.3)",
                color: filterWithMessages !== null ? "#fff" : "#1A1A2E",
                cursor: "pointer",
              }}
            />
            {(filterPinned !== null || filterWithMessages !== null) && (
              <Chip
                icon={<CloseIcon />}
                label="Clear Filters"
                onClick={() => {
                  setFilterPinned(null);
                  setFilterWithMessages(null);
                }}
                sx={{ cursor: "pointer" }}
              />
            )}
          </Box>
        </Paper>

        {/* Contacts List/Grid */}
        <Paper elevation={0} sx={{ borderRadius: 2, overflow: "hidden" }}>
          {loading ? (
            <Box sx={{ display: "flex", justifyContent: "center", p: 4 }}>
              <CircularProgress />
            </Box>
          ) : error ? (
            <Alert severity="error" sx={{ m: 2 }}>
              {error}
            </Alert>
          ) : filteredContacts.length === 0 ? (
            <Box sx={{ textAlign: "center", p: 4 }}>
              <Typography variant="body1" color="text.secondary">
                {searchQuery || filterPinned !== null || filterWithMessages !== null
                  ? "No contacts found matching your filters"
                  : "No contacts yet. Add your first contact!"}
              </Typography>
            </Box>
          ) : viewMode === "list" ? (
            <List sx={{ p: 0 }}>
              {filteredContacts.map((contact, index) => (
                <React.Fragment key={contact.id}>
                  <ListItem
                    sx={{
                      py: 2,
                      px: 3,
                      "&:hover": { bgcolor: "#f5f5f5" },
                      cursor: selectMode ? "default" : "pointer",
                    }}
                    onClick={() => {
                      if (selectMode) {
                        handleSelectContact(contact.id);
                      } else {
                        handleViewDetails(contact);
                      }
                    }}
                  >
                    {selectMode && (
                      <Checkbox
                        checked={selectedContacts.has(contact.id)}
                        onChange={() => handleSelectContact(contact.id)}
                        onClick={(e) => e.stopPropagation()}
                        sx={{ mr: 2 }}
                      />
                    )}
                    <ListItemAvatar>
                      <Badge
                        badgeContent={contact.unreadCount || 0}
                        color="error"
                        invisible={!contact.unreadCount || contact.unreadCount === 0}
                      >
                        <Avatar
                          sx={{
                            bgcolor: "#FF9900",
                            color: "#1A1A2E",
                            width: 56,
                            height: 56,
                            fontSize: "1.5rem",
                            fontWeight: 700,
                          }}
                        >
                          {contact.name.charAt(0).toUpperCase()}
                        </Avatar>
                      </Badge>
                    </ListItemAvatar>
                    <ListItemText
                      primary={
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                          <Typography
                            variant="h6"
                            sx={{ fontWeight: 600, fontSize: "1rem" }}
                          >
                            {contact.name}
                          </Typography>
                          {contact.isPinned && (
                            <PushPinIcon sx={{ fontSize: 16, color: "#FF9900" }} />
                          )}
                          {contact.messageCount && contact.messageCount > 0 && (
                            <Chip
                              label={`${contact.messageCount} msgs`}
                              size="small"
                              sx={{ height: 20, fontSize: "0.7rem" }}
                            />
                          )}
                        </Box>
                      }
                      secondary={
                        <Box sx={{ mt: 0.5 }}>
                          <Box
                            sx={{
                              display: "flex",
                              alignItems: "center",
                              gap: 1,
                              mb: 0.5,
                            }}
                          >
                            <PhoneIcon sx={{ fontSize: 14, color: "text.secondary" }} />
                            <Typography variant="body2" color="text.secondary">
                              {contact.phoneNumber}
                            </Typography>
                          </Box>
                          {contact.email && (
                            <Box
                              sx={{
                                display: "flex",
                                alignItems: "center",
                                gap: 1,
                              }}
                            >
                              <EmailIcon sx={{ fontSize: 14, color: "text.secondary" }} />
                              <Typography variant="body2" color="text.secondary">
                                {contact.email}
                              </Typography>
                            </Box>
                          )}
                        </Box>
                      }
                    />
                    {!selectMode && (
                      <IconButton
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMenuOpen(e, contact);
                        }}
                        sx={{ color: "text.secondary" }}
                      >
                        <MoreVertIcon />
                      </IconButton>
                    )}
                  </ListItem>
                  {index < filteredContacts.length - 1 && <Divider />}
                </React.Fragment>
              ))}
            </List>
          ) : (
            <Grid container spacing={2} sx={{ p: 2 }}>
              {filteredContacts.map((contact) => (
                <Grid item xs={12} sm={6} md={4} key={contact.id}>
                  <Card
                    sx={{
                      cursor: "pointer",
                      "&:hover": { boxShadow: 4 },
                      border: selectedContacts.has(contact.id) ? "2px solid #FF9900" : "none",
                    }}
                    onClick={() => {
                      if (selectMode) {
                        handleSelectContact(contact.id);
                      } else {
                        handleViewDetails(contact);
                      }
                    }}
                  >
                    <CardContent>
                      <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                        {selectMode && (
                          <Checkbox
                            checked={selectedContacts.has(contact.id)}
                            onChange={() => handleSelectContact(contact.id)}
                            onClick={(e) => e.stopPropagation()}
                            sx={{ mr: 1 }}
                          />
                        )}
                        <Badge
                          badgeContent={contact.unreadCount || 0}
                          color="error"
                          invisible={!contact.unreadCount || contact.unreadCount === 0}
                        >
                          <Avatar
                            sx={{
                              bgcolor: "#FF9900",
                              color: "#1A1A2E",
                              width: 56,
                              height: 56,
                              fontSize: "1.5rem",
                              fontWeight: 700,
                            }}
                          >
                            {contact.name.charAt(0).toUpperCase()}
                          </Avatar>
                        </Badge>
                        <Box sx={{ ml: 2, flex: 1 }}>
                          <Typography variant="h6" sx={{ fontWeight: 600 }}>
                            {contact.name}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            {contact.phoneNumber}
                          </Typography>
                        </Box>
                        {contact.isPinned && (
                          <PushPinIcon sx={{ fontSize: 20, color: "#FF9900" }} />
                        )}
                      </Box>
                      {contact.email && (
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                          {contact.email}
                        </Typography>
                      )}
                      {contact.messageCount && contact.messageCount > 0 && (
                        <Chip
                          label={`${contact.messageCount} messages`}
                          size="small"
                          sx={{ mt: 1 }}
                        />
                      )}
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          )}
        </Paper>

        {/* Contact Count */}
        {!loading && contacts.length > 0 && (
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ textAlign: "center", mt: 2 }}
          >
            Showing {filteredContacts.length} of {contacts.length} contacts
          </Typography>
        )}
      </Container>

      {/* Contact Details Dialog */}
      <Dialog
        open={showDetailsDialog}
        onClose={() => setShowDetailsDialog(false)}
        maxWidth="sm"
        fullWidth
      >
        {contactDetails && (
          <>
            <DialogTitle>
              <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                <Avatar
                  sx={{
                    bgcolor: "#FF9900",
                    color: "#1A1A2E",
                    width: 64,
                    height: 64,
                    fontSize: "2rem",
                    fontWeight: 700,
                  }}
                >
                  {contactDetails.name.charAt(0).toUpperCase()}
                </Avatar>
                <Box sx={{ flex: 1 }}>
                  <Typography variant="h6">{contactDetails.name}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {contactDetails.phoneNumber}
                  </Typography>
                </Box>
              </Box>
            </DialogTitle>
            <DialogContent>
              <Box sx={{ mt: 2 }}>
                {contactDetails.email && (
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="subtitle2" color="text.secondary">
                      Email
                    </Typography>
                    <Typography variant="body1">{contactDetails.email}</Typography>
                  </Box>
                )}
                {contactDetails.notes && (
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="subtitle2" color="text.secondary">
                      Notes
                    </Typography>
                    <Typography variant="body1">{contactDetails.notes}</Typography>
                  </Box>
                )}
                <Box sx={{ mb: 2 }}>
                  <Typography variant="subtitle2" color="text.secondary">
                    Statistics
                  </Typography>
                  <Box sx={{ display: "flex", gap: 2, mt: 1 }}>
                    <Chip
                      icon={<MessageIcon />}
                      label={`${contactDetails.messageCount || 0} messages`}
                      size="small"
                    />
                    {contactDetails.unreadCount && contactDetails.unreadCount > 0 && (
                      <Chip
                        label={`${contactDetails.unreadCount} unread`}
                        color="error"
                        size="small"
                      />
                    )}
                    {contactDetails.isPinned && (
                      <Chip
                        icon={<PushPinIcon />}
                        label="Pinned"
                        size="small"
                        sx={{ bgcolor: "#FF9900", color: "#1A1A2E" }}
                      />
                    )}
                  </Box>
                </Box>
                <Box>
                  <Typography variant="subtitle2" color="text.secondary">
                    Created
                  </Typography>
                  <Typography variant="body2">
                    {new Date(contactDetails.createdAt).toLocaleString()}
                  </Typography>
                </Box>
              </Box>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setShowDetailsDialog(false)}>Close</Button>
              <Button
                onClick={() => {
                  setShowDetailsDialog(false);
                  handleOpenChat(contactDetails);
                }}
                variant="contained"
                startIcon={<ChatIcon />}
                sx={{
                  bgcolor: "#FF9900",
                  color: "#1A1A2E",
                  "&:hover": { bgcolor: "#FFD580" },
                }}
              >
                Open Chat
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      {/* Add Contact Dialog */}
      <Dialog
        open={showAddDialog}
        onClose={() => setShowAddDialog(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Add New Contact</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Name *"
            value={contactForm.name}
            onChange={(e) =>
              setContactForm({ ...contactForm, name: e.target.value })
            }
            margin="normal"
          />
          <TextField
            fullWidth
            label="Phone Number *"
            value={contactForm.phoneNumber}
            onChange={(e) =>
              setContactForm({ ...contactForm, phoneNumber: e.target.value })
            }
            margin="normal"
            placeholder="+1234567890"
            helperText="Include country code (e.g., +1 for US)"
          />
          <TextField
            fullWidth
            label="Email"
            type="email"
            value={contactForm.email}
            onChange={(e) =>
              setContactForm({ ...contactForm, email: e.target.value })
            }
            margin="normal"
          />
          <TextField
            fullWidth
            label="Notes"
            value={contactForm.notes}
            onChange={(e) =>
              setContactForm({ ...contactForm, notes: e.target.value })
            }
            margin="normal"
            multiline
            rows={3}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowAddDialog(false)}>Cancel</Button>
          <Button
            onClick={handleAddContact}
            variant="contained"
            sx={{
              bgcolor: "#FF9900",
              color: "#1A1A2E",
              "&:hover": { bgcolor: "#FFD580" },
            }}
          >
            Add Contact
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit Contact Dialog */}
      <Dialog
        open={showEditDialog}
        onClose={() => setShowEditDialog(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Edit Contact</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Name *"
            value={contactForm.name}
            onChange={(e) =>
              setContactForm({ ...contactForm, name: e.target.value })
            }
            margin="normal"
          />
          <TextField
            fullWidth
            label="Phone Number"
            value={contactForm.phoneNumber}
            margin="normal"
            disabled
            helperText="Phone number cannot be changed"
          />
          <TextField
            fullWidth
            label="Email"
            type="email"
            value={contactForm.email}
            onChange={(e) =>
              setContactForm({ ...contactForm, email: e.target.value })
            }
            margin="normal"
          />
          <TextField
            fullWidth
            label="Notes"
            value={contactForm.notes}
            onChange={(e) =>
              setContactForm({ ...contactForm, notes: e.target.value })
            }
            margin="normal"
            multiline
            rows={3}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowEditDialog(false)}>Cancel</Button>
          <Button
            onClick={handleUpdateContact}
            variant="contained"
            sx={{
              bgcolor: "#FF9900",
              color: "#1A1A2E",
              "&:hover": { bgcolor: "#FFD580" },
            }}
          >
            Save Changes
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
      >
        <DialogTitle>Delete Contact</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete{" "}
            <strong>{selectedContact?.name}</strong>? This action cannot be
            undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowDeleteDialog(false)}>Cancel</Button>
          <Button
            onClick={handleDeleteContact}
            color="error"
            variant="contained"
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>

      {/* Bulk Delete Dialog */}
      <Dialog
        open={showBulkDeleteDialog}
        onClose={() => setShowBulkDeleteDialog(false)}
      >
        <DialogTitle>Delete Multiple Contacts</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete <strong>{selectedContacts.size}</strong> contact(s)? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowBulkDeleteDialog(false)}>Cancel</Button>
          <Button
            onClick={handleBulkDelete}
            color="error"
            variant="contained"
          >
            Delete All
          </Button>
        </DialogActions>
      </Dialog>

      {/* Context Menu */}
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={handleMenuClose}
      >
        <MenuItem
          onClick={() => {
            if (selectedContact) {
              handleOpenChat(selectedContact);
            }
            handleMenuClose();
          }}
        >
          <ChatIcon sx={{ mr: 1, fontSize: 20 }} />
          Open Chat
        </MenuItem>
        <MenuItem
          onClick={() => {
            if (selectedContact) {
              handleViewDetails(selectedContact);
            }
            handleMenuClose();
          }}
        >
          <PersonIcon sx={{ mr: 1, fontSize: 20 }} />
          View Details
        </MenuItem>
        <MenuItem
          onClick={() => {
            if (selectedContact) {
              handleTogglePin(selectedContact);
            }
            handleMenuClose();
          }}
        >
          <PushPinIcon sx={{ mr: 1, fontSize: 20 }} />
          {selectedContact?.isPinned ? "Unpin" : "Pin"}
        </MenuItem>
        <MenuItem onClick={handleEdit}>
          <EditIcon sx={{ mr: 1, fontSize: 20 }} />
          Edit
        </MenuItem>
        <MenuItem onClick={handleDelete} sx={{ color: "error.main" }}>
          <DeleteIcon sx={{ mr: 1, fontSize: 20 }} />
          Delete
        </MenuItem>
      </Menu>

      {/* Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        message={snackbar.message}
      />
    </Box>
  );
}
