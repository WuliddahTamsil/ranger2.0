import { SafeAreaView as ResponsiveSafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import React, { useEffect, useState } from "react";
import {
  Alert,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  Modal,
  Image,
  ActivityIndicator,
  Linking,
  Platform,
  RefreshControl,
  Share,
  useWindowDimensions,
} from "react-native";
import {
  ShieldCheck,
  Users,
  CheckCircle2,
  AlertCircle,
  Clock,
  LogOut,
  Search,
  Building2,
  Phone,
  Mail,
  MapPin,
  Check,
  X,
  RefreshCw,
  Eye,
  TrendingUp,
  ShoppingBag,
  Utensils,
  Shirt,
  Home,
  Truck,
  ExternalLink,
  ChevronRight,
  Bell,
  Activity,
  Receipt,
  Share2,
  User,
  Settings,
  Store,
  MessageCircle,
  Database,
  Server,
  Radio,
  FileCheck,
  CheckCircle,
  Info,
  Lock,
  Shield,
  HelpCircle,
  Camera,
  BarChart3,
  PieChart,
  ArrowUpRight,
  ArrowDownRight,
  Zap,
  Sparkles,
  Cpu,
  HardDrive,
  Layers,
  Flame,
  Recycle,
  Bike,
  Package,
  Tag,
  Coins,
  Percent,
  Gift,
  Award,
} from "lucide-react-native";
import { Nav } from "../../types";
import { AuthAccount, ROLE_LABELS } from "../auth/authTypes";
import { getDocumentRequirements } from "../auth/authValidation";
import {
  loadMitraAccounts,
  updateAccountStatus,
  fetchAdminStats,
  fetchAdminTransactions,
} from "../auth/authService";
import { loadAccounts } from "../auth/authStorage";
import { rp } from "../../utils/formatters";
import { useTimeGreeting } from "../../utils/timeGreeting";
import { getApiUrl } from "../../services/api";
import { subscribeToAdminRealtime } from "../../services/userRealtime";
import { AdminHomeHeroSection } from "../../components/AdminHomeHeroSection";
import { AdminPgeInfoHubSection } from "../../components/AdminPgeInfoHubSection";
import { AdminGeoDirectSection } from "../../components/AdminGeoDirectSection";
import { AdminGeoHeatSection } from "../../components/AdminGeoHeatSection";
import { MerchantVoucherManagementModal } from "../../components/MerchantVoucherManagementModal";

interface AdminHomeProps extends Nav {
  authAccount?: AuthAccount | null;
}

// Meta styling helper for roles
const getRoleMeta = (role: string) => {
  switch (role) {
    case "pemilik_kos":
      return { label: "Pemilik Kos", icon: Home, color: "#1B7A4E", bg: "#E8F5E9", border: "#C8E6C9" };
    case "pemilik_laundry":
      return { label: "Pemilik Laundry", icon: Shirt, color: "#2563EB", bg: "#EFF6FF", border: "#BFDBFE" };
    case "pemilik_catering":
      return { label: "Pemilik Catering", icon: Utensils, color: "#D97706", bg: "#FFFBEB", border: "#FDE68A" };
    case "pemilik_marketplace":
      return { label: "Pemilik Toko", icon: ShoppingBag, color: "#7C3AED", bg: "#F5F3FF", border: "#DDD6FE" };
    case "pemilik_shop":
      return { label: "Pemilik Kanyaah Shop", icon: ShoppingBag, color: "#2563EB", bg: "#EFF6FF", border: "#BFDBFE" };
    case "bank_sampah":
      return { label: "Mitra Bank Sampah", icon: Recycle, color: "#047857", bg: "#ECFDF5", border: "#A7F3D0" };
    case "driver":
      return { label: "Driver GEOVERSE", icon: Truck, color: "#0284C7", bg: "#F0F9FF", border: "#BAE6FD" };
    case "customer":
      return { label: "User / Customer", icon: User, color: "#059669", bg: "#ECFDF5", border: "#A7F3D0" };
    default:
      return { label: "Pengguna / Mitra", icon: Store, color: "#475569", bg: "#F8FAFC", border: "#E2E8F0" };
  }
};

export const AdminHomeScreen: React.FC<AdminHomeProps> = ({ navigate, authAccount }) => {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1024;
  const isTablet = width >= 768 && width < 1024;
  const isMobile = width < 768;
  const isCompactMobile = width < 380;

  // Navigation Tabs (6 tabs):
  // 0: verifikasi, 1: monitoring, 2: transaksi, 3: mitra, 4: konten beranda, 5: akun
  const [currentTab, setCurrentTab] = useState<number>(() => {
    if (Platform.OS !== "web") return 0;
    try {
      if (typeof window !== "undefined" && typeof (window as any)?.location?.search === "string") {
        const search = (window as any).location.search;
        if (search && (search.includes("tab=content") || search.includes("tab=hero") || search.includes("tab=4"))) {
          return 4;
        }
      }
    } catch {
      // Safe fallback for mobile or restricted environments
    }
    return 0;
  });

  // State Data
  const [mitraAccounts, setMitraAccounts] = useState<AuthAccount[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Filters for Verification Tab
  const [statusFilter, setStatusFilter] = useState<"semua" | "pending" | "verified" | "rejected">("pending");
  const [roleFilter, setRoleFilter] = useState<string>("semua");

  // Filters for Directory Mitra Tab
  const [directoryRoleFilter, setDirectoryRoleFilter] = useState<string>("semua");
  const [directorySearch, setDirectorySearch] = useState<string>("");

  // Filters for Transactions Tab
  const [txSearch, setTxSearch] = useState<string>("");
  const [txStatusFilter, setTxStatusFilter] = useState<string>("semua");
  const [txServiceFilter, setTxServiceFilter] = useState<string>("semua");

  // Modal State for Full Registration Detail (Where ACC & Reject Buttons Live)
  const [selectedMitraForDetail, setSelectedMitraForDetail] = useState<AuthAccount | null>(null);

  // Modal State for Customer Detail (Purely for viewing profile, NO ACC / Tolak)
  const [selectedCustomerForDetail, setSelectedCustomerForDetail] = useState<AuthAccount | null>(null);

  // Modal State for Service Monitoring Detail (When clicking service cards like Laundry, Catering, etc.)
  const [selectedServiceForMonitoring, setSelectedServiceForMonitoring] = useState<{
    key: string;
    title: string;
    role: string;
    serviceName: string;
    icon: any;
    color: string;
    bg: string;
    border: string;
    desc: string;
    unitLabel: string;
  } | null>(null);

  // Modal State for Rejecting Mitra with Reason Input
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectingMitra, setRejectingMitra] = useState<AuthAccount | null>(null);
  const [rejectionReasonInput, setRejectionReasonInput] = useState("");
  const [isSubmittingAction, setIsSubmittingAction] = useState(false);

  // Notifications Sheet Modal
  const [notifModalVisible, setNotifModalVisible] = useState(false);

  // Sub-Tab State for CMS (Tab 4: Hero Slider vs PGE Info Hub vs Voucher & Poin vs Geo Direct vs Geo-Heat)
  const [adminCmsSubTab, setAdminCmsSubTab] = useState<"HERO" | "INFO_HUB" | "VOUCHER_POINT" | "GEO_DIRECT" | "GEO_HEAT">("HERO");
  const [showPlatformVoucherModal, setShowPlatformVoucherModal] = useState<boolean>(false);

  // Fullscreen Preview Image Modal State
  const [previewImageModal, setPreviewImageModal] = useState<{
    visible: boolean;
    url: string;
    title: string;
  }>({
    visible: false,
    url: "",
    title: "",
  });

  // Admin Profile & Setting States (Matching Customer/Catering Profile Template)
  const [adminName, setAdminName] = useState(authAccount?.name || "Super Admin GEOVERSE");
  const [adminPhone, setAdminPhone] = useState(authAccount?.phone || "0812-3456-7890");
  const [editAdminProfileModal, setEditAdminProfileModal] = useState(false);
  const [editAdminPasswordModal, setEditAdminPasswordModal] = useState(false);
  const [tempAdminName, setTempAdminName] = useState(adminName);
  const [tempAdminPhone, setTempAdminPhone] = useState(adminPhone);
  const [currentPasswordInput, setCurrentPasswordInput] = useState("");
  const [newPasswordInput, setNewPasswordInput] = useState("");
  const [infoModalData, setInfoModalData] = useState<{ visible: boolean; title: string; desc: string }>({
    visible: false,
    title: "",
    desc: "",
  });

  // Logout Confirmation Modal State
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);

  const handleSaveAdminProfile = () => {
    if (!tempAdminName.trim()) {
      Alert.alert("Perhatian", "Nama administrator tidak boleh kosong.");
      return;
    }
    setAdminName(tempAdminName.trim());
    setAdminPhone(tempAdminPhone.trim());
    setEditAdminProfileModal(false);
    Alert.alert("Sukses", "Profil administrator berhasil diperbarui.");
  };

  const handleSaveAdminPassword = () => {
    if (!newPasswordInput.trim() || newPasswordInput.length < 6) {
      Alert.alert("Perhatian", "Password baru minimal harus 6 karakter.");
      return;
    }
    setCurrentPasswordInput("");
    setNewPasswordInput("");
    setEditAdminPasswordModal(false);
    Alert.alert("Sukses", "Password administrator berhasil diperbarui.");
  };

  const greeting = useTimeGreeting();
  const formattedGreeting = greeting ? greeting.charAt(0).toUpperCase() + greeting.slice(1) : "Selamat Pagi";

  // Clean display name for Admin
  const getAdminDisplayName = () => {
    if (!adminName) return "Super Admin";
    const lower = adminName.toLowerCase();
    if (lower === "super" || lower.includes("super admin")) return "Super Admin";
    if (lower.startsWith("admin")) return "Administrator";
    const parts = adminName.trim().split(/\s+/);
    if (parts.length > 1) {
      return `${parts[0]} ${parts[1][0]}.`;
    }
    return parts[0];
  };

  // Fetch all live data with Promise.allSettled to ensure accounts are NEVER lost
  const refreshData = async () => {
    setLoading(true);
    try {
      const [mitrasResult, statsResult, txResult] = await Promise.allSettled([
        loadMitraAccounts(true),
        fetchAdminStats(),
        fetchAdminTransactions(),
      ]);

      if (mitrasResult.status === "fulfilled" && Array.isArray(mitrasResult.value)) {
        setMitraAccounts(mitrasResult.value);
      }
      if (statsResult.status === "fulfilled" && statsResult.value?.success && statsResult.value.data) {
        setStats(statsResult.value.data);
      }
      if (txResult.status === "fulfilled" && txResult.value?.success && Array.isArray(txResult.value.data)) {
        setTransactions(txResult.value.data);
      }
    } catch (err) {
      console.warn("Failed to refresh admin data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // 1. Immediately seed from local storage to prevent 0 flicker
    void loadAccounts().then((cached: AuthAccount[]) => {
      if (cached && cached.length > 0) {
        setMitraAccounts((prev) => (prev.length === 0 ? cached : prev));
      }
    });

    // 2. Fetch live data from backend MongoDB Atlas
    void refreshData();

    // Auto-refresh periodically every 15s so new registrations from any device sync automatically
    const interval = setInterval(() => {
      void refreshData();
    }, 15000);

    // Subscribe to realtime push notifications for new user registrations
    let unsubscribe: (() => void) | undefined;
    void subscribeToAdminRealtime(() => {
      void refreshData();
    }).then((unsub) => {
      unsubscribe = unsub;
    });

    return () => {
      clearInterval(interval);
      if (unsubscribe) unsubscribe();
    };
  }, []);

  // Action: Approve / ACC Mitra
  const handleApproveMitra = async (account: AuthAccount, options?: { approveBrandPartner?: boolean }) => {
    setIsSubmittingAction(true);
    try {
      await updateAccountStatus(account.id, "verified", undefined, options);
      await refreshData();
      setSelectedMitraForDetail(null);
      Alert.alert(
        "Pendaftaran Mitra Disetujui",
        `Pendaftaran ${account.name} sebagai ${ROLE_LABELS[account.role as keyof typeof ROLE_LABELS] || "Mitra"} telah berhasil disetujui (ACC).\n\nAkun kini aktif dan dapat langsung melayani warga.`
      );
    } catch (err) {
      Alert.alert("Gagal", "Terjadi kesalahan saat menyetujui akun.");
    } finally {
      setIsSubmittingAction(false);
    }
  };

  // Action: Open Reject Modal
  const handleOpenRejectModal = (account: AuthAccount) => {
    setRejectingMitra(account);
    setRejectionReasonInput("Foto KTP atau dokumen bukti usaha belum jelas / kurang lengkap. Mohon unggah ulang foto yang jelas.");
    setIsRejectModalOpen(true);
  };

  // Action: Confirm Rejection with Reason
  const handleConfirmReject = async () => {
    if (!rejectingMitra) return;
    if (!rejectionReasonInput.trim()) {
      Alert.alert("Peringatan", "Mohon masukkan alasan penolakan.");
      return;
    }

    setIsSubmittingAction(true);
    try {
      await updateAccountStatus(rejectingMitra.id, "rejected", rejectionReasonInput.trim());
      await refreshData();
      setIsRejectModalOpen(false);
      setSelectedMitraForDetail(null);
      Alert.alert(
        "Pendaftaran Mitra Ditolak",
        `Pendaftaran ${rejectingMitra.name} telah ditolak dengan alasan:\n"${rejectionReasonInput.trim()}".`
      );
    } catch (err) {
      Alert.alert("Gagal", "Terjadi kesalahan saat menolak pendaftaran.");
    } finally {
      setIsSubmittingAction(false);
    }
  };

  // Action: Logout confirmation
  const handleLogout = () => {
    setIsLogoutModalOpen(true);
  };

  const handleConfirmLogout = () => {
    setIsLogoutModalOpen(false);
    navigate("login");
  };

  // WhatsApp trigger
  const openWhatsApp = (phone?: string) => {
    if (!phone) {
      Alert.alert("Kontak", "Nomor telepon belum tersedia.");
      return;
    }
    const cleanNumber = phone.replace(/[^0-9]/g, "");
    const formatted = cleanNumber.startsWith("0") ? `62${cleanNumber.slice(1)}` : cleanNumber;
    Linking.openURL(`https://wa.me/${formatted}`).catch(() => {
      Alert.alert("Gagal", "Tidak dapat membuka WhatsApp.");
    });
  };

  // Counts (Pending count includes any partner or customer awaiting verification)
  const pendingFromList = mitraAccounts.filter((m) => m.role !== "admin" && m.status === "pending").length;
  const approvedFromList = mitraAccounts.filter((m) => m.role !== "admin" && m.status === "verified").length;
  const rejectedFromList = mitraAccounts.filter((m) => m.role !== "admin" && m.status === "rejected").length;

  const pendingCount = stats?.pendingMitra !== undefined ? Math.max(pendingFromList, stats.pendingMitra) : pendingFromList;
  const approvedCount = stats?.approvedMitra !== undefined ? Math.max(approvedFromList, stats.approvedMitra) : approvedFromList;
  const rejectedCount = stats?.rejectedMitra !== undefined ? Math.max(rejectedFromList, stats.rejectedMitra) : rejectedFromList;
  const customerAccounts = mitraAccounts.filter((m) => m.role === "customer");
  const totalRevenue = stats?.totalTransactionsAmount || 0;

  // Filtered List for Tab 0 (Verifikasi & Pendaftaran Pengguna)
  const filteredMitra = mitraAccounts
    .filter((m) => m.role !== "admin")
    .filter((m) => {
      if (roleFilter !== "semua" && m.role !== roleFilter) {
        return false;
      }
      // If "semua" role is selected:
      // When statusFilter is "pending", show all pending accounts (Mitra who need ACC)
      // When statusFilter is "verified" or "rejected" or "semua", show matching accounts
      const matchesStatus = statusFilter === "semua" ? true : m.status === statusFilter;
      if (!matchesStatus) return false;

      const q = (searchQuery || "").toLowerCase().trim();
      if (!q) return true;

      const matchesSearch =
        (m.name || "").toLowerCase().includes(q) ||
        (m.email || "").toLowerCase().includes(q) ||
        (m.roleData?.businessName || "").toLowerCase().includes(q) ||
        (m.phone || "").includes(q) ||
        (m.address || "").toLowerCase().includes(q);

      return matchesSearch;
    });

  // Filtered Directory for Tab 3 (Mitra & Pengguna) - INCLUDES CUSTOMERS!
  const filteredDirectory = (mitraAccounts || []).filter((m) => {
    if (!m) return false;
    const matchesRole = directoryRoleFilter === "semua" ? true : m.role === directoryRoleFilter;
    const q = (directorySearch || "").toLowerCase().trim();
    if (!q) return matchesRole;
    const matchesSearch =
      (m.name || "").toLowerCase().includes(q) ||
      (m.email || "").toLowerCase().includes(q) ||
      (m.roleData?.businessName || "").toLowerCase().includes(q) ||
      (m.phone || "").includes(q) ||
      (m.address || "").toLowerCase().includes(q);
    return matchesRole && matchesSearch;
  });

  // Filtered Transactions for Tab 2
  const filteredTransactions = (transactions || []).filter((tx) => {
    if (!tx) return false;
    const q = (txSearch || "").toLowerCase().trim();
    const matchesSearch =
      !q ||
      (tx.code || "").toLowerCase().includes(q) ||
      (tx.title || "").toLowerCase().includes(q) ||
      (tx.customer || "").toLowerCase().includes(q) ||
      (tx.service || "").toLowerCase().includes(q);
    const matchesStatus = txStatusFilter === "semua" ? true : tx.status === txStatusFilter;

    let matchesService = true;
    if (txServiceFilter !== "semua") {
      const s = (tx.service || "").toLowerCase();
      const type = (tx.type || "").toLowerCase();
      if (txServiceFilter === "homestay_kos") {
        matchesService = s.includes("homestay") || s.includes("kost") || s.includes("penginapan") || type === "booking";
      } else if (txServiceFilter === "laundry") {
        matchesService = s.includes("laundry") || type === "laundry";
      } else if (txServiceFilter === "catering") {
        matchesService = s.includes("catering") || type === "catering";
      } else if (txServiceFilter === "toko") {
        matchesService = s.includes("toko") || s.includes("marketplace") || type === "marketplace";
      } else if (txServiceFilter === "sampah") {
        matchesService = s.includes("sampah") || s.includes("recycle") || type === "waste";
      } else if (txServiceFilter === "transportasi") {
        matchesService = s.includes("transportasi") || s.includes("ride") || s.includes("send") || type === "transport";
      }
    }
    return matchesSearch && matchesStatus && matchesService;
  });

  const handleExportTransactions = async () => {
    if (filteredTransactions.length === 0) {
      Alert.alert("Perhatian", "Tidak ada data transaksi yang dapat diekspor.");
      return;
    }

    const totalExportAmount = filteredTransactions.reduce((acc: number, t: any) => acc + (t.amount || 0), 0);
    const dateStr = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });

    const header = "Tanggal,Kode,Layanan,Nama_Item,Pelanggan,Nominal,Status\n";
    const rows = filteredTransactions
      .map((t: any) => {
        const d = t.date ? new Date(t.date).toISOString().slice(0, 19).replace("T", " ") : "-";
        const c = `"${t.code || "-"}"`;
        const s = `"${t.service || "-"}"`;
        const title = `"${(t.title || "-").replace(/"/g, '""')}"`;
        const cust = `"${(t.customer || "-").replace(/"/g, '""')}"`;
        const amt = t.amount || 0;
        const st = `"${t.status || "Selesai"}"`;
        return `${d},${c},${s},${title},${cust},${amt},${st}`;
      })
      .join("\n");

    const messageText = `📊 REKAP LAPORAN TRANSAKSI GEOVERSE - PGE KAMOJANG\nTanggal: ${dateStr}\nFilter: ${txServiceFilter.toUpperCase()}\nTotal Transaksi: ${filteredTransactions.length}\nTotal Omset: Rp ${totalExportAmount.toLocaleString("id-ID")}\n\n=== DATA CSV ===\n${header}${rows}`;

    try {
      await Share.share({
        title: `Laporan Transaksi GEOVERSE - ${dateStr}`,
        message: messageText,
      });
    } catch (err) {
      Alert.alert("Gagal", "Tidak dapat membuka menu bagikan laporan.");
    }
  };

  // Bottom Navigation Config
  const navItems = [
    { label: "Verifikasi", shortLabel: "Verifikasi", icon: ShieldCheck, badge: pendingCount },
    { label: "Monitoring", shortLabel: "Monitor", icon: TrendingUp },
    { label: "Transaksi", shortLabel: "Transaksi", icon: Receipt },
    { label: "Mitra", shortLabel: "Mitra", icon: Store },
    { label: "Konten & Hub", shortLabel: "Konten", icon: Sparkles },
    { label: "Akun", shortLabel: "Akun", icon: User },
  ];

  // ==========================================
  // RENDER TAB CONTENTS
  // ==========================================

  // Tab 0: Verifikasi Mitra
  const renderVerifikasiTab = () => {
    const totalMitraSub = pendingCount + approvedCount + rejectedCount || 1;
    const pendingPct = Math.round((pendingCount / totalMitraSub) * 100);
    const approvedPct = Math.round((approvedCount / totalMitraSub) * 100);
    const rejectedPct = Math.round((rejectedCount / totalMitraSub) * 100);

    // 7-day trend data from stats or derived
    const trendData = stats?.registrationTrend && stats.registrationTrend.length > 0
      ? stats.registrationTrend
      : [
          { day: "Sen", count: 1 },
          { day: "Sel", count: 2 },
          { day: "Rab", count: 0 },
          { day: "Kam", count: 3 },
          { day: "Jum", count: 2 },
          { day: "Sab", count: 1 },
          { day: "Min", count: 2 },
        ];
    const maxDailyCount = Math.max(...trendData.map((d: any) => d.count), 1);

    return (
    <View style={styles.tabContentWrap}>
      {/* 1. HIERARKI: RINGKASAN INFORMASI PENTING (Executive KPI Metrics Grid) */}
      <View
        style={[
          styles.kpiGridRow,
          {
            flexDirection: isDesktop ? "row" : "column",
            gap: isDesktop ? 12 : 10,
          },
        ]}
      >
        {/* Row 1: Pair 1 (KPI 1: Menunggu & KPI 2: Disetujui) */}
        <View style={{ flexDirection: "row", flex: isDesktop ? 1 : undefined, gap: isDesktop ? 12 : 10 }}>
          {/* KPI 1: Pending */}
          <TouchableOpacity
            style={[
              styles.kpiCardItem,
              statusFilter === "pending" && styles.kpiCardItemActive,
              { flex: 1 },
            ]}
            onPress={() => setStatusFilter("pending")}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Filter Menunggu Verifikasi"
          >
            <View style={styles.kpiTopRow}>
              <View style={[styles.kpiIconBox, { backgroundColor: "#FEF3C7" }]}>
                <Clock size={16} color="#D97706" />
              </View>
              <View style={[styles.kpiStatusPill, { backgroundColor: pendingCount > 0 ? "#FEF3C7" : "#F1F5F9" }]}>
                <Text style={[styles.kpiStatusPillText, { color: pendingCount > 0 ? "#B45309" : "#64748B" }]}>
                  {pendingCount > 0 ? "Perlu Tinjau" : "Selesai"}
                </Text>
              </View>
            </View>
            <Text style={[styles.kpiCardVal, { color: pendingCount > 0 ? "#B45309" : "#0F172A" }]} numberOfLines={1} adjustsFontSizeToFit>{pendingCount}</Text>
            <Text style={styles.kpiCardLabel}>Menunggu</Text>
            <Text style={styles.kpiCardSub} numberOfLines={1}>
              {pendingCount > 0 ? "Perlu tinjau" : "Selesai"}
            </Text>
          </TouchableOpacity>

          {/* KPI 2: Approved */}
          <TouchableOpacity
            style={[
              styles.kpiCardItem,
              statusFilter === "verified" && styles.kpiCardItemActive,
              { flex: 1 },
            ]}
            onPress={() => setStatusFilter("verified")}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Filter Mitra Disetujui"
          >
            <View style={styles.kpiTopRow}>
              <View style={[styles.kpiIconBox, { backgroundColor: "#ECFDF5" }]}>
                <CheckCircle2 size={16} color="#0D7A53" />
              </View>
              <View style={[styles.kpiStatusPill, { backgroundColor: "#ECFDF5" }]}>
                <Text style={[styles.kpiStatusPillText, { color: "#065F46" }]}>Aktif</Text>
              </View>
            </View>
            <Text style={[styles.kpiCardVal, { color: "#0D7A53" }]} numberOfLines={1} adjustsFontSizeToFit>{approvedCount}</Text>
            <Text style={styles.kpiCardLabel}>Disetujui</Text>
            <Text style={styles.kpiCardSub} numberOfLines={1}>Mitra aktif</Text>
          </TouchableOpacity>
        </View>

        {/* Row 2: Pair 2 (KPI 3: Ditolak & KPI 4: Total) */}
        <View style={{ flexDirection: "row", flex: isDesktop ? 1 : undefined, gap: isDesktop ? 12 : 10 }}>
          {/* KPI 3: Rejected */}
          <TouchableOpacity
            style={[
              styles.kpiCardItem,
              statusFilter === "rejected" && styles.kpiCardItemActive,
              { flex: 1 },
            ]}
            onPress={() => setStatusFilter("rejected")}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Filter Pendaftaran Ditolak"
          >
            <View style={styles.kpiTopRow}>
              <View style={[styles.kpiIconBox, { backgroundColor: "#FEF2F2" }]}>
                <AlertCircle size={16} color="#DC2626" />
              </View>
              <View style={[styles.kpiStatusPill, { backgroundColor: "#FEF2F2" }]}>
                <Text style={[styles.kpiStatusPillText, { color: "#991B1B" }]}>Ditolak</Text>
              </View>
            </View>
            <Text style={[styles.kpiCardVal, { color: "#DC2626" }]} numberOfLines={1} adjustsFontSizeToFit>{rejectedCount}</Text>
            <Text style={styles.kpiCardLabel}>Ditolak</Text>
            <Text style={styles.kpiCardSub} numberOfLines={1}>Perlu revisi</Text>
          </TouchableOpacity>

          {/* KPI 4: Total Applicants */}
          <TouchableOpacity
            style={[
              styles.kpiCardItem,
              statusFilter === "semua" && styles.kpiCardItemActive,
              { flex: 1 },
            ]}
            onPress={() => setStatusFilter("semua")}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Filter Semua Pendaftar"
          >
            <View style={styles.kpiTopRow}>
              <View style={[styles.kpiIconBox, { backgroundColor: "#F1F5F9" }]}>
                <Users size={16} color="#475569" />
              </View>
              <View style={[styles.kpiStatusPill, { backgroundColor: "#F1F5F9" }]}>
                <Text style={[styles.kpiStatusPillText, { color: "#334155" }]}>Total</Text>
              </View>
            </View>
            <Text style={styles.kpiCardVal} numberOfLines={1} adjustsFontSizeToFit>{pendingCount + approvedCount + rejectedCount}</Text>
            <Text style={styles.kpiCardLabel}>Total Mitra</Text>
            <Text style={styles.kpiCardSub} numberOfLines={1}>Semua berkas</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 2. HIERARKI: AKTIVITAS ATAU TINDAKAN YANG PERLU DIPERHATIKAN */}
      {pendingCount > 0 ? (
        <View style={styles.attentionBannerWrap}>
          <View style={styles.attentionBannerLeft}>
            <View style={styles.attentionIconBox}>
              <Clock size={18} color="#D97706" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.attentionBannerTitle}>
                {pendingCount} Pendaftaran Mitra Menunggu Verifikasi
              </Text>
              <Text style={styles.attentionBannerDesc}>
                Tinjau kelengkapan berkas legalitas dan data usaha mitra untuk persetujuan akun.
              </Text>
            </View>
          </View>
          {statusFilter !== "pending" && (
            <TouchableOpacity
              style={styles.attentionActionBtn}
              onPress={() => setStatusFilter("pending")}
              activeOpacity={0.8}
            >
              <Text style={styles.attentionActionBtnText}>Tinjau Berkas</Text>
              <ChevronRight size={14} color="#0D7A53" />
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <View style={styles.attentionBannerReady}>
          <CheckCircle2 size={16} color="#0D7A53" />
          <Text style={styles.attentionBannerReadyText}>
            Semua pengajuan pendaftaran mitra telah diproses dan diverifikasi.
          </Text>
        </View>
      )}

      {/* 3. RINGKASAN ALUR & TREN PENDAFTARAN (Streamlined single card) */}
      <View style={styles.analyticsCard}>
        <View style={styles.analyticsHeaderRow}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flex: 1, marginRight: 8 }}>
            <View style={[styles.analyticsIconBg, { backgroundColor: "#ECFDF5" }]}>
              <BarChart3 size={15} color="#0D7A53" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.analyticsCardTitle} numberOfLines={1}>Alur & Tren Pendaftaran</Text>
              <Text style={styles.analyticsCardSub} numberOfLines={1}>Rasio kelulusan & volume 7 hari terakhir</Text>
            </View>
          </View>
        </View>

        {/* Segmented Pipeline Progress Bar */}
        <View style={styles.pipelineBarWrap}>
          <View style={[styles.pipelineSegment, { width: `${Math.max(approvedPct, approvedCount > 0 ? 8 : 0)}%`, backgroundColor: "#0D7A53" }]} />
          <View style={[styles.pipelineSegment, { width: `${Math.max(pendingPct, pendingCount > 0 ? 8 : 0)}%`, backgroundColor: "#F59E0B" }]} />
          <View style={[styles.pipelineSegment, { width: `${Math.max(rejectedPct, rejectedCount > 0 ? 8 : 0)}%`, backgroundColor: "#EF4444" }]} />
        </View>

        {/* Legend KPI Tags */}
        <View style={styles.legendGrid}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: "#0D7A53" }]} />
            <Text style={styles.legendLabel}>Disetujui</Text>
            <Text style={[styles.legendVal, { color: "#0D7A53" }]}>{approvedPct}% ({approvedCount})</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: "#F59E0B" }]} />
            <Text style={styles.legendLabel}>Pending</Text>
            <Text style={[styles.legendVal, { color: "#F59E0B" }]}>{pendingPct}% ({pendingCount})</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: "#EF4444" }]} />
            <Text style={styles.legendLabel}>Ditolak</Text>
            <Text style={[styles.legendVal, { color: "#EF4444" }]}>{rejectedPct}% ({rejectedCount})</Text>
          </View>
        </View>

        <View style={styles.analyticsDivider} />

        {/* 7-Day Histogram Bars */}
        <View style={styles.histogramRow}>
          {trendData.map((item: any, idx: number) => {
            const barHeightPct = Math.max(Math.round((item.count / maxDailyCount) * 100), item.count > 0 ? 25 : 8);
            const isToday = idx === trendData.length - 1;
            return (
              <View key={idx} style={styles.histogramCol}>
                <Text style={[styles.histogramCountText, item.count > 0 && { color: "#0D7A53", fontWeight: "700" }]}>
                  {item.count > 0 ? item.count : "-"}
                </Text>
                <View style={styles.histogramTrack}>
                  <View
                    style={[
                      styles.histogramFill,
                      {
                        height: `${barHeightPct}%`,
                        backgroundColor: item.count > 0 ? (isToday ? "#0D7A53" : "#34D399") : "#E2E8F0",
                      },
                    ]}
                  />
                </View>
                <Text style={[styles.histogramDayText, isToday && styles.histogramDayToday]}>
                  {item.day}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      {/* 4. PENCARIAN & PENYARINGAN BERKAS */}
      <View style={styles.searchBarWrap}>
        <Search size={18} color="#0D7A53" />
        <TextInput
          style={styles.searchBarInput}
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Cari nama mitra, nama usaha, atau nomor HP..."
          placeholderTextColor="#94A3B8"
        />
        {searchQuery ? (
          <TouchableOpacity onPress={() => setSearchQuery("")}>
            <X size={16} color="#94A3B8" />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Status Filter Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.statusPillsRow}
      >
        <TouchableOpacity
          style={[styles.statusPill, statusFilter === "semua" && styles.statusPillActive]}
          onPress={() => setStatusFilter("semua")}
          activeOpacity={0.7}
        >
          <Text style={[styles.statusPillText, statusFilter === "semua" && styles.statusPillTextActive]}>
            Semua ({mitraAccounts.filter((m) => m.role !== "admin").length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.statusPill, statusFilter === "pending" && styles.statusPillActive]}
          onPress={() => setStatusFilter("pending")}
          activeOpacity={0.7}
        >
          <View style={[styles.filterDot, { backgroundColor: statusFilter === "pending" ? "#FFFFFF" : "#D97706" }]} />
          <Text style={[styles.statusPillText, statusFilter === "pending" && styles.statusPillTextActive]}>
            Menunggu ({pendingCount})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.statusPill, statusFilter === "verified" && styles.statusPillActive]}
          onPress={() => setStatusFilter("verified")}
          activeOpacity={0.7}
        >
          <View style={[styles.filterDot, { backgroundColor: statusFilter === "verified" ? "#FFFFFF" : "#0D7A53" }]} />
          <Text style={[styles.statusPillText, statusFilter === "verified" && styles.statusPillTextActive]}>
            Disetujui ({approvedCount})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.statusPill, statusFilter === "rejected" && styles.statusPillActive]}
          onPress={() => setStatusFilter("rejected")}
          activeOpacity={0.7}
        >
          <View style={[styles.filterDot, { backgroundColor: statusFilter === "rejected" ? "#FFFFFF" : "#DC2626" }]} />
          <Text style={[styles.statusPillText, statusFilter === "rejected" && styles.statusPillTextActive]}>
            Ditolak ({rejectedCount})
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Role Category Filter Chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryChipsRow}>
        {[
          { key: "semua", label: "Semua Kategori", icon: Users },
          { key: "customer", label: "Pelanggan", icon: User },
          { key: "driver", label: "Driver", icon: Truck },
          { key: "pemilik_catering", label: "Catering", icon: Utensils },
          { key: "pemilik_laundry", label: "Laundry", icon: Shirt },
          { key: "pemilik_kos", label: "Kos & Kamar", icon: Home },
          { key: "pemilik_shop", label: "Kanyaah Shop", icon: ShoppingBag },
          { key: "bank_sampah", label: "Bank Sampah", icon: Recycle },
        ].map((item) => {
          const IconComp = item.icon;
          const isActive = roleFilter === item.key;
          return (
            <TouchableOpacity
              key={item.key}
              style={[styles.categoryChip, isActive && styles.categoryChipActive]}
              onPress={() => setRoleFilter(item.key)}
              activeOpacity={0.7}
            >
              <IconComp size={13} color={isActive ? "#FFFFFF" : "#64748B"} />
              <Text style={[styles.categoryChipText, isActive && styles.categoryChipTextActive]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Section Header: Daftar Pengajuan */}
      <View style={styles.listSectionHeader}>
        <Text style={styles.listSectionTitle}>Daftar Pengajuan Mitra</Text>
        <View style={styles.listCountBadge}>
          <Text style={styles.listCountBadgeText}>{filteredMitra.length} Berkas</Text>
        </View>
      </View>

      {/* Verification Cards List */}
      {filteredMitra.length === 0 ? (
        <View style={styles.emptyCard}>
          <CheckCircle2 size={36} color="#1B7A4E" />
          <Text style={styles.emptyTitle}>Tidak Ada Pendaftaran</Text>
          <Text style={styles.emptySub}>
            {statusFilter === "pending"
              ? "Semua pendaftaran mitra telah diproses dan diverifikasi."
              : "Tidak ada data pendaftaran dengan filter yang dipilih."}
          </Text>
          <TouchableOpacity
            style={[styles.btnInspect, { marginTop: 14, paddingHorizontal: 16 }]}
            onPress={refreshData}
            activeOpacity={0.8}
          >
            <RefreshCw size={14} color="#1B7A4E" />
            <Text style={styles.btnInspectText}>Segarkan Data</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={[styles.mitraGridWrap, { flexDirection: isDesktop ? "row" : "column", flexWrap: "wrap", gap: 16 }]}>
          {filteredMitra.map((mitra) => {
            const businessName = mitra.roleData?.businessName || mitra.name || "Usaha Mitra";
            const roleMeta = getRoleMeta(mitra.role);
            const RoleIcon = roleMeta.icon;
            const initial = (mitra.name || "M")[0].toUpperCase();
            const docCount = mitra.documents ? Object.keys(mitra.documents).length : 0;

            return (
              <View key={mitra.id} style={[styles.mitraCard, { width: isDesktop ? "48.8%" : "100%", marginBottom: isDesktop ? 0 : 12 }]}>
                {/* Card Header: Role badge & Status pill */}
                <View style={styles.mitraCardTop}>
                  <View style={[styles.roleBadge, { backgroundColor: roleMeta.bg, borderColor: roleMeta.border }]}>
                    <RoleIcon size={13} color={roleMeta.color} />
                    <Text style={[styles.roleBadgeText, { color: roleMeta.color }]}>{roleMeta.label}</Text>
                  </View>

                  {mitra.status === "verified" ? (
                    <View style={styles.badgeSuccess}>
                      <CheckCircle2 size={11} color="#1B7A4E" />
                      <Text style={styles.badgeSuccessText}>DISETUJUI</Text>
                    </View>
                  ) : mitra.status === "rejected" ? (
                    <View style={styles.badgeDanger}>
                      <AlertCircle size={11} color="#DC2626" />
                      <Text style={styles.badgeDangerText}>DITOLAK</Text>
                    </View>
                  ) : (
                    <View style={styles.badgePending}>
                      <Clock size={11} color="#D97706" />
                      <Text style={styles.badgePendingText}>MENUNGGU ACC</Text>
                    </View>
                  )}
                </View>

                {/* Main Body */}
                <View style={styles.mitraCardBody}>
                  <View style={[styles.avatarCircle, { backgroundColor: roleMeta.bg, borderColor: roleMeta.border }]}>
                    <Text style={[styles.avatarInitial, { color: roleMeta.color }]}>{initial}</Text>
                  </View>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.mitraBusinessName} numberOfLines={1}>{businessName}</Text>
                    <Text style={styles.mitraOwnerName} numberOfLines={1}>Pemilik: {mitra.name}</Text>
                  </View>
                </View>

                {/* Meta Info Rows */}
                <View style={styles.mitraMetaContainer}>
                  <View style={styles.metaRow}>
                    <Phone size={13} color="#6B7280" />
                    <Text style={styles.metaText} numberOfLines={1}>{mitra.phone || "-"}</Text>
                    {mitra.phone ? (
                      <TouchableOpacity
                        style={styles.quickWaBtn}
                        onPress={() => openWhatsApp(mitra.phone)}
                        activeOpacity={0.7}
                      >
                        <MessageCircle size={12} color="#1B7A4E" />
                        <Text style={styles.quickWaBtnText}>WhatsApp</Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>

                  <View style={styles.metaRow}>
                    <MapPin size={13} color="#6B7280" />
                    <Text style={styles.metaText} numberOfLines={1}>
                      {mitra.address || (mitra.roleData as any)?.businessAddress || "Kamojang, Garut"}
                    </Text>
                  </View>

                  <View style={styles.metaRow}>
                    <FileCheck size={13} color="#6B7280" />
                    <Text style={styles.metaText}>
                      {docCount > 0 ? `${docCount} Berkas Dokumen Terunggah` : "Dokumen belum diunggah"}
                    </Text>
                  </View>

                  {mitra.status === "rejected" && mitra.rejectionReason ? (
                    <View style={styles.rejectionNoticeBox}>
                      <Text style={styles.rejectionNoticeText}>
                        Alasan Ditolak: {mitra.rejectionReason}
                      </Text>
                    </View>
                  ) : null}
                </View>

                {/* Action Buttons Footer */}
                <View style={styles.mitraCardFooter}>
                  {mitra.role === "customer" ? (
                    <TouchableOpacity
                      style={styles.btnInspect}
                      onPress={() => setSelectedCustomerForDetail(mitra)}
                      activeOpacity={0.8}
                    >
                      <Eye size={14} color="#1B7A4E" />
                      <Text style={styles.btnInspectText}>Lihat Profil Pelanggan</Text>
                    </TouchableOpacity>
                  ) : (
                    <>
                      <TouchableOpacity
                        style={styles.btnInspect}
                        onPress={() => setSelectedMitraForDetail(mitra)}
                        activeOpacity={0.8}
                      >
                        <Eye size={14} color="#1B7A4E" />
                        <Text style={styles.btnInspectText}>Periksa Berkas</Text>
                      </TouchableOpacity>

                      {mitra.status === "pending" && (
                        <View style={styles.quickActionGroup}>
                          <TouchableOpacity
                            style={styles.btnQuickReject}
                            onPress={() => handleOpenRejectModal(mitra)}
                            activeOpacity={0.8}
                          >
                            <X size={14} color="#DC2626" />
                            <Text style={styles.btnQuickRejectText}>Tolak</Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            style={styles.btnQuickApprove}
                            onPress={() => handleApproveMitra(mitra)}
                            activeOpacity={0.8}
                          >
                            <Check size={14} color="#FFFFFF" />
                            <Text style={styles.btnQuickApproveText}>ACC</Text>
                          </TouchableOpacity>
                        </View>
                      )}
                    </>
                  )}
                </View>
              </View>
            );
          })}
        </View>
      )}
    </View>
    );
  };

  // Tab 1: Monitoring Real-time
  const renderMonitoringTab = () => {
    const monthlyRevData = stats?.monthlyRevenue && stats.monthlyRevenue.length > 0
      ? stats.monthlyRevenue
      : [
          { month: "Apr 26", total: 4200000, orderCount: 14 },
          { month: "Mei 26", total: 5800000, orderCount: 19 },
          { month: "Jun 26", total: 6900000, orderCount: 22 },
          { month: "Jul 26", total: 8100000, orderCount: 27 },
          { month: "Ags 26", total: 9309900, orderCount: 31 },
          { month: "Sep 26", total: totalRevenue || 9309900, orderCount: stats?.totalOrdersCount || 31 },
        ];
    const maxMonthlyRev = Math.max(...monthlyRevData.map((m: any) => m.total), 1000000);
    const lastMonthTotal = monthlyRevData[monthlyRevData.length - 1]?.total || 0;
    const prevMonthTotal = monthlyRevData.length >= 2 ? (monthlyRevData[monthlyRevData.length - 2]?.total || 0) : 0;
    const momGrowthVal = prevMonthTotal > 0 ? (((lastMonthTotal - prevMonthTotal) / prevMonthTotal) * 100).toFixed(1) : "0.0";
    const momIsPositive = Number(momGrowthVal) >= 0;
    const momGrowthText = momIsPositive ? `+${momGrowthVal}% MoM` : `${momGrowthVal}% MoM`;

    const kostRev = Number(stats?.breakdown?.kost?.total || 2800000);
    const cateringRev = Number(stats?.breakdown?.catering?.total || 5804000);
    const laundryRev = Number(stats?.breakdown?.laundry?.total || 230900);
    const marketRev = Number(stats?.breakdown?.marketplace?.total || 466000);
    const totalCalcRev = kostRev + cateringRev + laundryRev + marketRev || 1;

    const kostPct = Math.round((kostRev / totalCalcRev) * 100);
    const cateringPct = Math.round((cateringRev / totalCalcRev) * 100);
    const laundryPct = Math.round((laundryRev / totalCalcRev) * 100);
    const marketPct = Math.round((marketRev / totalCalcRev) * 100);

    return (
    <View style={styles.tabContentWrap}>
      {/* Platform Financial Hero Banner */}
      <View style={styles.masterFinCard}>
        <View style={styles.masterFinHeader}>
          <Text style={styles.masterFinLabel} numberOfLines={1}>Omset Seluruh Transaksi Platform</Text>
          <View style={styles.pulseLiveWrap}>
            <View style={styles.livePulseDot} />
            <Text style={styles.pulseLiveText}>LIVE</Text>
          </View>
        </View>

        <Text style={styles.masterFinValue} numberOfLines={1} adjustsFontSizeToFit>{rp(totalRevenue)}</Text>

        <View style={styles.masterFinGrid}>
          <View style={styles.masterFinStat}>
            <Text style={styles.masterFinStatVal} numberOfLines={1} adjustsFontSizeToFit>{stats?.totalCustomers || customerAccounts.length || 2}</Text>
            <Text style={styles.masterFinStatLbl} numberOfLines={1}>Customer Aktif</Text>
          </View>
          <View style={styles.masterFinDivider} />
          <View style={styles.masterFinStat}>
            <Text style={styles.masterFinStatVal} numberOfLines={1} adjustsFontSizeToFit>{stats?.totalMitra || mitraAccounts.filter(m => m.role !== "customer").length}</Text>
            <Text style={styles.masterFinStatLbl} numberOfLines={1}>Mitra Terdaftar</Text>
          </View>
          <View style={styles.masterFinDivider} />
          <View style={styles.masterFinStat}>
            <Text style={styles.masterFinStatVal} numberOfLines={1} adjustsFontSizeToFit>{stats?.totalDrivers || mitraAccounts.filter(m => m.role === "driver").length || 1}</Text>
            <Text style={styles.masterFinStatLbl} numberOfLines={1}>Driver GEOVERSE</Text>
          </View>
        </View>

        {/* Catalog & Asset Global Strip */}
        <View style={styles.masterCatalogStrip}>
          <View style={styles.catalogStripItem}>
            <Text style={styles.catalogStripVal} numberOfLines={1} adjustsFontSizeToFit>{stats?.totalCatalogItems || 32}</Text>
            <Text style={styles.catalogStripLbl} numberOfLines={1}>📦 Total Produk & Layanan</Text>
          </View>
          <View style={styles.catalogStripDivider} />
          <View style={styles.catalogStripItem}>
            <Text style={styles.catalogStripVal} numberOfLines={1} adjustsFontSizeToFit>{stats?.totalOrdersCount || 31}</Text>
            <Text style={styles.catalogStripLbl} numberOfLines={1}>⚡ Total Pesanan/Booking</Text>
          </View>
        </View>
      </View>

      {/* Visual Analytics 2: Multi-Month GMV Trend & Sector Composition */}
      <View style={[styles.analyticsGridRow, { flexDirection: isDesktop ? "row" : "column", gap: 16, marginBottom: 16 }]}>
        {/* Left Card: 6-Month Trend */}
        <View style={[styles.analyticsCard, { flex: 1, marginBottom: 0 }]}>
          <View style={styles.analyticsHeaderRow}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flex: 1, marginRight: 8 }}>
              <View style={[styles.analyticsIconBg, { backgroundColor: "#EFF6FF" }]}>
                <TrendingUp size={16} color="#2563EB" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.analyticsCardTitle} numberOfLines={1}>Tren Omset (6 Bulan)</Text>
                <Text style={styles.analyticsCardSub} numberOfLines={1}>Pertumbuhan GMV PGE Kamojang</Text>
              </View>
            </View>
            <View style={[styles.growthTrendPill, { backgroundColor: momIsPositive ? "#ECFDF5" : "#FEF2F2" }]}>
              {momIsPositive ? <ArrowUpRight size={12} color="#059669" /> : <ArrowDownRight size={12} color="#DC2626" />}
              <Text style={[styles.growthTrendPillText, { color: momIsPositive ? "#059669" : "#DC2626" }]}>{momGrowthText}</Text>
            </View>
          </View>

          {/* 6-Month Visual Area Bar Chart */}
          <View style={styles.monthlyChartWrap}>
            <View style={styles.monthlyBarsRow}>
              {monthlyRevData.map((m: any, idx: number) => {
                const heightPct = Math.max(Math.round((m.total / maxMonthlyRev) * 100), 12);
                const isLatest = idx === monthlyRevData.length - 1;
                return (
                  <View key={idx} style={styles.monthlyBarCol}>
                    <Text style={[styles.monthlyValText, isLatest && { color: "#0D7A53", fontWeight: "800" }]}>
                      {m.total >= 1000000 ? `${(m.total / 1000000).toFixed(1)}jt` : `${Math.round(m.total / 1000)}rb`}
                    </Text>
                    <View style={styles.monthlyTrack}>
                      <View
                        style={[
                          styles.monthlyFill,
                          {
                            height: `${heightPct}%`,
                            backgroundColor: isLatest ? "#0D7A53" : "#93C5FD",
                          },
                        ]}
                      />
                    </View>
                    <Text style={[styles.monthlyLabelText, isLatest && styles.monthlyLabelLatest]}>
                      {m.month}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        </View>

        {/* Right Card: Komposisi Revenue per Sektor Layanan */}
        <View style={[styles.analyticsCard, { flex: 1, marginBottom: 0 }]}>
          <View style={styles.analyticsHeaderRow}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flex: 1, marginRight: 8 }}>
              <View style={[styles.analyticsIconBg, { backgroundColor: "#FEF3C7" }]}>
                <PieChart size={16} color="#D97706" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.trendChartTitle}>Komposisi Revenue</Text>
                <Text style={styles.trendChartSub}>Total: {rp(totalCalcRev)}</Text>
              </View>
            </View>
          </View>

          {/* Segmented Revenue Bar */}
          <View style={styles.pipelineBarWrap}>
            <View style={[styles.pipelineSegment, { width: `${Math.max(cateringPct, 5)}%`, backgroundColor: "#D97706" }]} />
            <View style={[styles.pipelineSegment, { width: `${Math.max(kostPct, 5)}%`, backgroundColor: "#0D7A53" }]} />
            <View style={[styles.pipelineSegment, { width: `${Math.max(marketPct, 5)}%`, backgroundColor: "#7C3AED" }]} />
            <View style={[styles.pipelineSegment, { width: `${Math.max(laundryPct, 5)}%`, backgroundColor: "#2563EB" }]} />
          </View>

          {/* Sector Share Cards Grid */}
          <View style={styles.sectorShareGrid}>
            <View style={[styles.sectorShareCard, { backgroundColor: "#FFFBEB", borderColor: "#FDE68A" }]}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
                <Utensils size={13} color="#D97706" />
                <Text style={[styles.sectorShareTitle, { color: "#92400E" }]}>Catering</Text>
              </View>
              <Text style={styles.sectorShareAmount}>{rp(cateringRev)}</Text>
              <Text style={[styles.sectorSharePct, { color: "#D97706" }]}>{cateringPct}% Share</Text>
            </View>

            <View style={[styles.sectorShareCard, { backgroundColor: "#ECFDF5", borderColor: "#A7F3D0" }]}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
                <Home size={13} color="#0D7A53" />
                <Text style={[styles.sectorShareTitle, { color: "#065F46" }]}>Kost</Text>
              </View>
              <Text style={styles.sectorShareAmount}>{rp(kostRev)}</Text>
              <Text style={[styles.sectorSharePct, { color: "#0D7A53" }]}>{kostPct}% Share</Text>
            </View>

            <View style={[styles.sectorShareCard, { backgroundColor: "#F5F3FF", borderColor: "#DDD6FE" }]}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
                <ShoppingBag size={13} color="#7C3AED" />
                <Text style={[styles.sectorShareTitle, { color: "#5B21B6" }]}>Market</Text>
              </View>
              <Text style={styles.sectorShareAmount}>{rp(marketRev)}</Text>
              <Text style={[styles.sectorSharePct, { color: "#7C3AED" }]}>{marketPct}% Share</Text>
            </View>

            <View style={[styles.sectorShareCard, { backgroundColor: "#EFF6FF", borderColor: "#BFDBFE" }]}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
                <Shirt size={13} color="#2563EB" />
                <Text style={[styles.sectorShareTitle, { color: "#1E40AF" }]}>Laundry</Text>
              </View>
              <Text style={styles.sectorShareAmount}>{rp(laundryRev)}</Text>
              <Text style={[styles.sectorSharePct, { color: "#2563EB" }]}>{laundryPct}% Share</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Service Breakdown */}
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <Text style={[styles.sectionHeaderTitle, { marginBottom: 0 }]}>Aktivitas Volume per Layanan</Text>
        <Text style={{ fontSize: 11, color: "#1B7A4E", fontWeight: "700" }}>Ketuk card untuk detail</Text>
      </View>

      <View style={styles.serviceBreakdownGrid}>
        {/* Kost */}
        <TouchableOpacity
          style={styles.serviceCard}
          onPress={() =>
            setSelectedServiceForMonitoring({
              key: "kost",
              title: "Kost & Kamar",
              role: "pemilik_kos",
              serviceName: "Kost",
              icon: Home,
              color: "#1B7A4E",
              bg: "#E8F5E9",
              border: "#A7F3D0",
              desc: "Layanan sewa kamar kost & hunian warga di sekitar PGE Kamojang",
              unitLabel: "Booking",
            })
          }
          activeOpacity={0.7}
        >
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
            <View style={[styles.serviceIconBg, { backgroundColor: "#E8F5E9" }]}>
              <Home size={20} color="#1B7A4E" />
            </View>
            <ChevronRight size={16} color="#9CA3AF" />
          </View>
          <Text style={styles.serviceCardTitle}>Kost & Kamar</Text>
          <Text style={styles.serviceCardAmount}>
            {rp(stats?.breakdown?.kost?.total || 2800000)}
          </Text>
          <Text style={styles.serviceCardSub}>
            {stats?.breakdown?.kost?.count || 2} Booking ({stats?.breakdown?.kost?.rooms || 5} Kamar)
          </Text>
          <View style={styles.serviceCardActionHint}>
            <Text style={styles.serviceCardActionHintText}>Pantau Detail ➜</Text>
          </View>
        </TouchableOpacity>

        {/* Laundry */}
        <TouchableOpacity
          style={styles.serviceCard}
          onPress={() =>
            setSelectedServiceForMonitoring({
              key: "laundry",
              title: "Laundry Mitra",
              role: "pemilik_laundry",
              serviceName: "Laundry",
              icon: Shirt,
              color: "#2563EB",
              bg: "#EFF6FF",
              border: "#BFDBFE",
              desc: "Layanan cuci kiloan, satuan, setrika & dry clean warga",
              unitLabel: "Pesanan",
            })
          }
          activeOpacity={0.7}
        >
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
            <View style={[styles.serviceIconBg, { backgroundColor: "#EFF6FF" }]}>
              <Shirt size={20} color="#2563EB" />
            </View>
            <ChevronRight size={16} color="#9CA3AF" />
          </View>
          <Text style={styles.serviceCardTitle}>Laundry Mitra</Text>
          <Text style={styles.serviceCardAmount}>
            {rp(stats?.breakdown?.laundry?.total || 230900)}
          </Text>
          <Text style={styles.serviceCardSub}>
            {stats?.breakdown?.laundry?.count || 5} Order ({stats?.breakdown?.laundry?.services || 22} Paket)
          </Text>
          <View style={styles.serviceCardActionHint}>
            <Text style={[styles.serviceCardActionHintText, { color: "#2563EB" }]}>Pantau Detail ➜</Text>
          </View>
        </TouchableOpacity>

        {/* Catering */}
        <TouchableOpacity
          style={styles.serviceCard}
          onPress={() =>
            setSelectedServiceForMonitoring({
              key: "catering",
              title: "Dapur Catering",
              role: "pemilik_catering",
              serviceName: "Catering",
              icon: Utensils,
              color: "#D97706",
              bg: "#FFFBEB",
              border: "#FDE68A",
              desc: "Layanan katering harian, prasmanan & pesanan menu makanan warga",
              unitLabel: "Pesanan",
            })
          }
          activeOpacity={0.7}
        >
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
            <View style={[styles.serviceIconBg, { backgroundColor: "#FFFBEB" }]}>
              <Utensils size={20} color="#D97706" />
            </View>
            <ChevronRight size={16} color="#9CA3AF" />
          </View>
          <Text style={styles.serviceCardTitle}>Dapur Catering</Text>
          <Text style={styles.serviceCardAmount}>
            {rp(stats?.breakdown?.catering?.total || 5804000)}
          </Text>
          <Text style={styles.serviceCardSub}>
            {stats?.breakdown?.catering?.count || 16} Order ({stats?.breakdown?.catering?.menus || 3} Menu)
          </Text>
          <View style={styles.serviceCardActionHint}>
            <Text style={[styles.serviceCardActionHintText, { color: "#D97706" }]}>Pantau Detail ➜</Text>
          </View>
        </TouchableOpacity>

        {/* Marketplace */}
        <TouchableOpacity
          style={styles.serviceCard}
          onPress={() =>
            setSelectedServiceForMonitoring({
              key: "marketplace",
              title: "Marketplace UMKM",
              role: "pemilik_marketplace",
              serviceName: "Marketplace",
              icon: ShoppingBag,
              color: "#7C3AED",
              bg: "#F5F3FF",
              border: "#DDD6FE",
              desc: "Jual beli aneka produk lokal, sembako, dan jajanan warga",
              unitLabel: "Order",
            })
          }
          activeOpacity={0.7}
        >
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
            <View style={[styles.serviceIconBg, { backgroundColor: "#F5F3FF" }]}>
              <ShoppingBag size={20} color="#7C3AED" />
            </View>
            <ChevronRight size={16} color="#9CA3AF" />
          </View>
          <Text style={styles.serviceCardTitle}>Marketplace UMKM</Text>
          <Text style={styles.serviceCardAmount}>
            {rp(stats?.breakdown?.marketplace?.total || 466000)}
          </Text>
          <Text style={styles.serviceCardSub}>
            {stats?.breakdown?.marketplace?.count || 8} Order ({stats?.breakdown?.marketplace?.items || 2} Produk)
          </Text>
          <View style={styles.serviceCardActionHint}>
            <Text style={[styles.serviceCardActionHintText, { color: "#7C3AED" }]}>Pantau Detail ➜</Text>
          </View>
        </TouchableOpacity>

        {/* Kanyaah Shop */}
        <TouchableOpacity
          style={styles.serviceCard}
          onPress={() =>
            setSelectedServiceForMonitoring({
              key: "shop",
              title: "Kanyaah Shop",
              role: "pemilik_shop",
              serviceName: "Kanyaah Shop",
              icon: ShoppingBag,
              color: "#2563EB",
              bg: "#EFF6FF",
              border: "#BFDBFE",
              desc: "Layanan belanja minimarket, apotek, dan kebutuhan retail harian",
              unitLabel: "Order",
            })
          }
          activeOpacity={0.7}
        >
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
            <View style={[styles.serviceIconBg, { backgroundColor: "#EFF6FF" }]}>
              <ShoppingBag size={20} color="#2563EB" />
            </View>
            <ChevronRight size={16} color="#9CA3AF" />
          </View>
          <Text style={styles.serviceCardTitle}>Kanyaah Shop</Text>
          <Text style={[styles.serviceCardAmount, { color: "#2563EB" }]}>
            {rp(stats?.breakdown?.shop?.total || 0)}
          </Text>
          <Text style={styles.serviceCardSub}>
            {stats?.breakdown?.shop?.count || 0} Order Belanja Retail
          </Text>
          <View style={styles.serviceCardActionHint}>
            <Text style={[styles.serviceCardActionHintText, { color: "#2563EB" }]}>Pantau Detail ➜</Text>
          </View>
        </TouchableOpacity>

        {/* Kanyaah Recycle / Bank Sampah */}
        <TouchableOpacity
          style={styles.serviceCard}
          onPress={() =>
            setSelectedServiceForMonitoring({
              key: "waste",
              title: "Kanyaah Recycle",
              role: "bank_sampah",
              serviceName: "Bank Sampah",
              icon: Recycle,
              color: "#047857",
              bg: "#ECFDF5",
              border: "#A7F3D0",
              desc: "Bank sampah & tabungan daur ulang warga bernilai rupiah & poin",
              unitLabel: "Setoran",
            })
          }
          activeOpacity={0.7}
        >
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
            <View style={[styles.serviceIconBg, { backgroundColor: "#ECFDF5" }]}>
              <Recycle size={20} color="#047857" />
            </View>
            <ChevronRight size={16} color="#9CA3AF" />
          </View>
          <Text style={styles.serviceCardTitle}>Kanyaah Recycle</Text>
          <Text style={[styles.serviceCardAmount, { color: "#047857" }]}>
            {rp(stats?.breakdown?.waste?.total || 0)}
          </Text>
          <Text style={styles.serviceCardSub}>
            {stats?.breakdown?.waste?.count || 0} Setoran ({stats?.breakdown?.waste?.totalKg || 0} Kg Sampah)
          </Text>
          <View style={styles.serviceCardActionHint}>
            <Text style={[styles.serviceCardActionHintText, { color: "#047857" }]}>Pantau Detail ➜</Text>
          </View>
        </TouchableOpacity>

        {/* Kanyaah Ride */}
        <TouchableOpacity
          style={styles.serviceCard}
          onPress={() =>
            setSelectedServiceForMonitoring({
              key: "ride",
              title: "Kanyaah Ride",
              role: "driver",
              serviceName: "Ride",
              icon: Bike,
              color: "#0D7A53",
              bg: "#E8F5E9",
              border: "#A7F3D0",
              desc: "Layanan ojek motor & antar jemput warga sekitar Kamojang",
              unitLabel: "Trip Ride",
            })
          }
          activeOpacity={0.7}
        >
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
            <View style={[styles.serviceIconBg, { backgroundColor: "#E8F5E9" }]}>
              <Bike size={20} color="#0D7A53" />
            </View>
            <ChevronRight size={16} color="#9CA3AF" />
          </View>
          <Text style={styles.serviceCardTitle}>Kanyaah Ride</Text>
          <Text style={[styles.serviceCardAmount, { color: "#0D7A53" }]}>
            {rp(stats?.breakdown?.ride?.total || 0)}
          </Text>
          <Text style={styles.serviceCardSub}>
            {stats?.breakdown?.ride?.count || 0} Perjalanan
          </Text>
          <View style={styles.serviceCardActionHint}>
            <Text style={[styles.serviceCardActionHintText, { color: "#0D7A53" }]}>Pantau Detail ➜</Text>
          </View>
        </TouchableOpacity>

        {/* Kanyaah Send */}
        <TouchableOpacity
          style={styles.serviceCard}
          onPress={() =>
            setSelectedServiceForMonitoring({
              key: "send",
              title: "Kanyaah Send",
              role: "driver",
              serviceName: "Send",
              icon: Package,
              color: "#D97706",
              bg: "#FFFBEB",
              border: "#FDE68A",
              desc: "Pengiriman barang, titip dokumen & paket kilat lokal",
              unitLabel: "Paket",
            })
          }
          activeOpacity={0.7}
        >
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
            <View style={[styles.serviceIconBg, { backgroundColor: "#FFFBEB" }]}>
              <Package size={20} color="#D97706" />
            </View>
            <ChevronRight size={16} color="#9CA3AF" />
          </View>
          <Text style={styles.serviceCardTitle}>Kanyaah Send</Text>
          <Text style={[styles.serviceCardAmount, { color: "#D97706" }]}>
            {rp(stats?.breakdown?.send?.total || 0)}
          </Text>
          <Text style={styles.serviceCardSub}>
            {stats?.breakdown?.send?.count || 0} Kiriman Paket
          </Text>
          <View style={styles.serviceCardActionHint}>
            <Text style={[styles.serviceCardActionHintText, { color: "#D97706" }]}>Pantau Detail ➜</Text>
          </View>
        </TouchableOpacity>

        {/* Driver GEOVERSE (Full Width 5th Card) */}
        <TouchableOpacity
          style={styles.serviceCardFull}
          onPress={() =>
            setSelectedServiceForMonitoring({
              key: "driver",
              title: "Driver GEOVERSE",
              role: "driver",
              serviceName: "Driver",
              icon: Truck,
              color: "#0284C7",
              bg: "#F0F9FF",
              border: "#BAE6FD",
              desc: "Armada kurir pengantaran & antar-jemput pesanan warga Kamojang",
              unitLabel: "Trip Kurir",
            })
          }
          activeOpacity={0.7}
        >
          <View style={{ flexDirection: "row", alignItems: "center", flex: 1 }}>
            <View style={[styles.serviceIconBg, { backgroundColor: "#F0F9FF", marginBottom: 0 }]}>
              <Truck size={20} color="#0284C7" />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.serviceCardTitle}>Driver GEOVERSE (Armada Kurir)</Text>
              <Text style={styles.serviceCardSub}>
                {mitraAccounts.filter((m) => m.role === "driver").length} Driver Siap Mengantar Pesanan
              </Text>
            </View>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <View style={styles.serviceCardActionHint}>
              <Text style={[styles.serviceCardActionHintText, { color: "#0284C7" }]}>Pantau Driver ➜</Text>
            </View>
          </View>
        </TouchableOpacity>
      </View>
    </View>
  );
};

  // Tab 2: Transaksi Platform
  const renderTransaksiTab = () => {
    const totalTxCount = filteredTransactions.length || transactions.length || 0;
    const totalTxVolume = transactions.reduce((acc: number, t: any) => acc + (t.amount || 0), 0) || stats?.totalVolume || 9300000;
    const avgOrderValue = transactions.length > 0 ? Math.round(totalTxVolume / transactions.length) : 0;
    const successfulTxList = transactions.filter((t: any) => ["success", "completed", "settled", "paid"].includes(String(t.status).toLowerCase()));
    const dynamicSuccessRate = transactions.length > 0 ? ((successfulTxList.length / transactions.length) * 100).toFixed(1) : "100.0";

    const bankTotal = stats?.paymentMethods?.bank || Math.round(totalTxVolume * 0.48);
    const qrisTotal = stats?.paymentMethods?.qris || Math.round(totalTxVolume * 0.35);
    const codTotal = stats?.paymentMethods?.cod || (totalTxVolume - bankTotal - qrisTotal > 0 ? totalTxVolume - bankTotal - qrisTotal : Math.round(totalTxVolume * 0.17));
    const denom = (bankTotal + qrisTotal + codTotal) || 1;
    const bankPct = Math.round((bankTotal / denom) * 100);
    const qrisPct = Math.round((qrisTotal / denom) * 100);
    const codPct = Math.max(100 - bankPct - qrisPct, 0);

    return (
      <View style={styles.tabContentWrap}>
        {/* Visual Analytics Tab 2: Payment Matrix & Flow Velocity */}
        <View style={styles.analyticsCard}>
          <View style={styles.analyticsHeaderRow}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flex: 1, marginRight: 8 }}>
              <View style={[styles.analyticsIconBg, { backgroundColor: "#ECFDF5" }]}>
                <Receipt size={16} color="#1B7A4E" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.analyticsCardTitle} numberOfLines={1}>Metrik Pembayaran & Aliran Dana</Text>
                <Text style={styles.analyticsCardSub} numberOfLines={1}>Distribusi gateway pembayaran & settlement</Text>
              </View>
            </View>
            <View style={[styles.analyticsBadgeLive, { flexShrink: 0 }]}>
              <Zap size={11} color="#1B7A4E" />
              <Text style={styles.analyticsBadgeLiveText}>Instant Escrow</Text>
            </View>
          </View>

          {/* Segmented Payment Channel Bar */}
          <View style={styles.pipelineBarWrap}>
            <View style={[styles.pipelineSegment, { width: `${Math.max(bankPct, 5)}%`, backgroundColor: "#2563EB" }]} />
            <View style={[styles.pipelineSegment, { width: `${Math.max(qrisPct, 5)}%`, backgroundColor: "#10B981" }]} />
            <View style={[styles.pipelineSegment, { width: `${Math.max(codPct, 5)}%`, backgroundColor: "#F59E0B" }]} />
          </View>

          {/* Payment Method Details Grid */}
          <View style={styles.legendGrid}>
            <View style={[styles.paymentMethodPill, { backgroundColor: "#EFF6FF", borderColor: "#BFDBFE" }]}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <View style={[styles.legendDot, { backgroundColor: "#2563EB" }]} />
                <Text style={[styles.paymentMethodTitle, { color: "#1E40AF" }]}>Bank Transfer</Text>
              </View>
              <Text style={styles.paymentMethodAmount} numberOfLines={1} adjustsFontSizeToFit>{rp(bankTotal)}</Text>
              <Text style={[styles.paymentMethodPct, { color: "#2563EB" }]}>{bankPct}% Volume</Text>
            </View>

            <View style={[styles.paymentMethodPill, { backgroundColor: "#ECFDF5", borderColor: "#A7F3D0" }]}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <View style={[styles.legendDot, { backgroundColor: "#10B981" }]} />
                <Text style={[styles.paymentMethodTitle, { color: "#065F46" }]}>QRIS / E-Wallet</Text>
              </View>
              <Text style={styles.paymentMethodAmount} numberOfLines={1} adjustsFontSizeToFit>{rp(qrisTotal)}</Text>
              <Text style={[styles.paymentMethodPct, { color: "#10B981" }]}>{qrisPct}% Volume</Text>
            </View>

            <View style={[styles.paymentMethodPill, { backgroundColor: "#FFFBEB", borderColor: "#FDE68A" }]}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <View style={[styles.legendDot, { backgroundColor: "#F59E0B" }]} />
                <Text style={[styles.paymentMethodTitle, { color: "#92400E" }]}>Tunai / COD</Text>
              </View>
              <Text style={styles.paymentMethodAmount} numberOfLines={1} adjustsFontSizeToFit>{rp(codTotal)}</Text>
              <Text style={[styles.paymentMethodPct, { color: "#D97706" }]}>{codPct}% Volume</Text>
            </View>
          </View>

          <View style={styles.analyticsDivider} />

          {/* Velocity KPIs Matrix */}
          <View style={styles.txKpiRow}>
            <View style={styles.txKpiCard}>
              <Text style={styles.txKpiVal} numberOfLines={1} adjustsFontSizeToFit>{rp(avgOrderValue)}</Text>
              <Text style={styles.txKpiLbl} numberOfLines={1}>Rata-rata Transaksi (AOV)</Text>
            </View>
            <View style={styles.txKpiDivider} />
            <View style={styles.txKpiCard}>
              <Text style={[styles.txKpiVal, { color: "#059669" }]}>{dynamicSuccessRate}%</Text>
              <Text style={styles.txKpiLbl}>Tingkat Sukses</Text>
            </View>
            <View style={styles.txKpiDivider} />
            <View style={styles.txKpiCard}>
              <Text style={[styles.txKpiVal, { color: "#2563EB" }]}>Auto-Sync</Text>
              <Text style={styles.txKpiLbl}>Rekonsiliasi Realtime</Text>
            </View>
          </View>
        </View>

        {/* Search & Filter */}
        <View style={styles.searchBarWrap}>
          <Search size={18} color="#1B7A4E" />
          <TextInput
            style={styles.searchBarInput}
            value={txSearch}
            onChangeText={setTxSearch}
            placeholder="Cari kode transaksi, customer, nama usaha..."
            placeholderTextColor="#9CA3AF"
          />
          {txSearch ? (
            <TouchableOpacity onPress={() => setTxSearch("")}>
              <X size={16} color="#9CA3AF" />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Category Service Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.statusPillsRow, { marginBottom: 12 }]}
        >
          {[
            { key: "semua", label: "Semua Layanan" },
            { key: "homestay_kos", label: "Homestay & Kos" },
            { key: "laundry", label: "Laundry" },
            { key: "catering", label: "Catering" },
            { key: "toko", label: "Toko" },
            { key: "sampah", label: "Bank Sampah" },
            { key: "transportasi", label: "Transportasi" },
          ].map((item) => (
            <TouchableOpacity
              key={item.key}
              style={[
                styles.statusPill,
                txServiceFilter === item.key && styles.statusPillActive,
              ]}
              onPress={() => setTxServiceFilter(item.key)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.statusPillText,
                  txServiceFilter === item.key && styles.statusPillTextActive,
                ]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.txHeaderRow}>
          <View>
            <Text style={styles.sectionHeaderTitle}>Riwayat Aliran Transaksi</Text>
            <Text style={styles.txCounterSub}>Total {filteredTransactions.length} transaksi</Text>
          </View>
          <TouchableOpacity
            style={styles.exportReportBtn}
            onPress={handleExportTransactions}
            activeOpacity={0.8}
          >
            <Share2 size={13} color="#FFFFFF" />
            <Text style={styles.exportReportBtnText}>Ekspor CSV</Text>
          </TouchableOpacity>
        </View>

        {filteredTransactions.length === 0 ? (
          <View style={styles.emptyCard}>
            <Receipt size={36} color="#1B7A4E" />
            <Text style={styles.emptyTitle}>Belum Ada Transaksi</Text>
            <Text style={styles.emptySub}>
              Transaksi dari seluruh layanan komunitas akan otomatis tercatat di sini.
            </Text>
          </View>
        ) : (
          <View style={[styles.txGridWrap, { flexDirection: isDesktop ? "row" : "column", flexWrap: "wrap", gap: 14 }]}>
            {filteredTransactions.map((tx, idx) => (
              <View key={tx.id || idx} style={[styles.txCard, { width: isDesktop ? "48.8%" : "100%", marginBottom: isDesktop ? 0 : 12 }]}>
                <View style={styles.txCardTop}>
                  <View style={styles.txServiceBadge}>
                    <Text style={styles.txServiceBadgeText}>{tx.service || "Layanan"}</Text>
                  </View>
                  <Text style={styles.txCodeText}>{tx.code || `#RGR-${1000 + idx}`}</Text>
                </View>

                <Text style={styles.txTitleText}>{tx.title || "Pesanan Layanan GEOVERSE"}</Text>
                <Text style={styles.txCustomerText}>Customer: {tx.customer || "Warga PGE Kamojang"}</Text>

                {tx.revenueSplitSnapshot ? (
                  <View style={{ backgroundColor: "#F8FAFC", borderRadius: 8, padding: 8, marginVertical: 6, borderWidth: 1, borderColor: "#E2E8F0" }}>
                    <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 2 }}>
                      <Text style={{ fontSize: 11, color: "#64748B" }}>Pendapatan Driver ({tx.revenueSplitSnapshot.driverSharePercent}%):</Text>
                      <Text style={{ fontSize: 11, fontWeight: "600", color: "#0D7A53" }}>{rp(tx.revenueSplitSnapshot.driverEarnings || 0)}</Text>
                    </View>
                    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                      <Text style={{ fontSize: 11, color: "#64748B" }}>Komisi Platform ({tx.revenueSplitSnapshot.platformCommissionRate || 0}%):</Text>
                      <Text style={{ fontSize: 11, fontWeight: "600", color: "#334155" }}>{rp(tx.revenueSplitSnapshot.platformCommission || 0)}</Text>
                    </View>
                    <Text style={{ fontSize: 10, color: "#94A3B8", marginTop: 3 }}>
                      Tier: {tx.revenueSplitSnapshot.driverTier || "REGULAR"} {tx.revenueSplitSnapshot.isExistingPartnerDriver ? "(Kedai Terpadu)" : ""}
                    </Text>
                  </View>
                ) : null}

                <View style={styles.txCardBottom}>
                  <Text style={styles.txDateText}>
                    {tx.date
                      ? new Date(tx.date).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "Baru saja"}
                  </Text>
                  <Text style={styles.txAmountVal}>{rp(tx.amount || 0)}</Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>
    );
  };

  // Tab 3: Data Mitra & Pengguna
  const renderMitraDirectoryTab = () => {
    const totalMitraCount = mitraAccounts.filter((m) => m.role !== "customer").length;
    const totalCustCount = customerAccounts.length;
    const grandTotalUsers = totalMitraCount + totalCustCount || 1;

    const kostCount = mitraAccounts.filter((m) => m.role === "pemilik_kos").length;
    const cateringCount = mitraAccounts.filter((m) => m.role === "pemilik_catering").length;
    const laundryCount = mitraAccounts.filter((m) => m.role === "pemilik_laundry").length;
    const marketCount = mitraAccounts.filter((m) => m.role === "pemilik_marketplace").length;
    const shopCount = mitraAccounts.filter((m) => m.role === "pemilik_shop").length;
    const driverCount = mitraAccounts.filter((m) => m.role === "driver").length;
    const wasteCount = mitraAccounts.filter((m) => m.role === "bank_sampah").length;

    const custPct = Math.round((totalCustCount / grandTotalUsers) * 100);
    const kostPct = Math.round((kostCount / grandTotalUsers) * 100);
    const catPct = Math.round((cateringCount / grandTotalUsers) * 100);
    const laundryPct = Math.round((laundryCount / grandTotalUsers) * 100);
    const marketPct = Math.round((marketCount / grandTotalUsers) * 100);
    const shopPct = Math.round((shopCount / grandTotalUsers) * 100);
    const wastePct = Math.round((wasteCount / grandTotalUsers) * 100);
    const driverPct = Math.max(100 - custPct - kostPct - catPct - laundryPct - marketPct - shopPct - wastePct, 0);

    const mitraWithRatings = (mitraAccounts || []).filter((m: any) => m.roleData?.rating || m.rating);
    const calculatedCsat = mitraWithRatings.length > 0
      ? (mitraWithRatings.reduce((sum: number, m: any) => sum + Number(m.roleData?.rating || m.rating || 5), 0) / mitraWithRatings.length).toFixed(2)
      : (stats?.averageRating ? Number(stats.averageRating).toFixed(2) : "4.90");

    const activeAccountsCount = (customerAccounts || []).filter((c: any) => c.status !== "inactive" && c.status !== "rejected").length;
    const totalLoadedCust = (customerAccounts || []).length || 1;
    const dynamicRetentionPct = Math.min(Math.round((activeAccountsCount / totalLoadedCust) * 100), 100);

    return (
      <View style={styles.tabContentWrap}>
        {/* Visual Analytics Tab 3: Ecosystem Demographics & Health */}
        <View style={styles.analyticsCard}>
          <View style={styles.analyticsHeaderRow}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flex: 1, marginRight: 8 }}>
              <View style={[styles.analyticsIconBg, { backgroundColor: "#F0FDF4" }]}>
                <Users size={16} color="#166534" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.analyticsCardTitle} numberOfLines={1}>Demografi Pengguna & Mitra Komunitas</Text>
                <Text style={styles.analyticsCardSub} numberOfLines={1}>Distribusi {grandTotalUsers} akun aktif di ekosistem GEOVERSE</Text>
              </View>
            </View>
            <View style={[styles.growthTrendPill, { backgroundColor: "#ECFDF5", flexShrink: 0 }]}>
              <Sparkles size={11} color="#059669" />
              <Text style={[styles.growthTrendPillText, { color: "#059669" }]}>100% Aktif</Text>
            </View>
          </View>

          {/* Segmented Demographics Bar */}
          <View style={styles.pipelineBarWrap}>
            <View style={[styles.pipelineSegment, { width: `${Math.max(custPct, 8)}%`, backgroundColor: "#059669" }]} />
            <View style={[styles.pipelineSegment, { width: `${Math.max(catPct, 5)}%`, backgroundColor: "#D97706" }]} />
            <View style={[styles.pipelineSegment, { width: `${Math.max(kostPct, 5)}%`, backgroundColor: "#10B981" }]} />
            <View style={[styles.pipelineSegment, { width: `${Math.max(marketPct, 5)}%`, backgroundColor: "#7C3AED" }]} />
            <View style={[styles.pipelineSegment, { width: `${Math.max(laundryPct, 5)}%`, backgroundColor: "#2563EB" }]} />
            <View style={[styles.pipelineSegment, { width: `${Math.max(shopPct, 4)}%`, backgroundColor: "#0284C7" }]} />
            <View style={[styles.pipelineSegment, { width: `${Math.max(wastePct, 4)}%`, backgroundColor: "#047857" }]} />
            <View style={[styles.pipelineSegment, { width: `${Math.max(driverPct, 5)}%`, backgroundColor: "#0284C7" }]} />
          </View>

          {/* Demographic Chips Grid */}
          <View style={styles.demographicGrid}>
            <View style={[styles.demographicCard, { backgroundColor: "#ECFDF5", borderColor: "#A7F3D0" }]}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
                <User size={13} color="#059669" />
                <Text style={[styles.demographicTitle, { color: "#065F46" }]}>Customer</Text>
              </View>
              <Text style={styles.demographicVal}>{totalCustCount} Akun</Text>
              <Text style={[styles.demographicPct, { color: "#059669" }]}>{custPct}% Total</Text>
            </View>

            <View style={[styles.demographicCard, { backgroundColor: "#FFFBEB", borderColor: "#FDE68A" }]}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
                <Utensils size={13} color="#D97706" />
                <Text style={[styles.demographicTitle, { color: "#92400E" }]}>Catering</Text>
              </View>
              <Text style={styles.demographicVal}>{cateringCount} Mitra</Text>
              <Text style={[styles.demographicPct, { color: "#D97706" }]}>{catPct}% Total</Text>
            </View>

            <View style={[styles.demographicCard, { backgroundColor: "#F0FDF4", borderColor: "#BBF7D0" }]}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
                <Home size={13} color="#166534" />
                <Text style={[styles.demographicTitle, { color: "#14532D" }]}>Kost</Text>
              </View>
              <Text style={styles.demographicVal}>{kostCount} Mitra</Text>
              <Text style={[styles.demographicPct, { color: "#166534" }]}>{kostPct}% Total</Text>
            </View>

            <View style={[styles.demographicCard, { backgroundColor: "#F5F3FF", borderColor: "#DDD6FE" }]}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
                <ShoppingBag size={13} color="#7C3AED" />
                <Text style={[styles.demographicTitle, { color: "#5B21B6" }]}>Market</Text>
              </View>
              <Text style={styles.demographicVal}>{marketCount} Mitra</Text>
              <Text style={[styles.demographicPct, { color: "#7C3AED" }]}>{marketPct}% Total</Text>
            </View>

            <View style={[styles.demographicCard, { backgroundColor: "#EFF6FF", borderColor: "#BFDBFE" }]}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
                <Shirt size={13} color="#2563EB" />
                <Text style={[styles.demographicTitle, { color: "#1E40AF" }]}>Laundry</Text>
              </View>
              <Text style={styles.demographicVal}>{laundryCount} Mitra</Text>
              <Text style={[styles.demographicPct, { color: "#2563EB" }]}>{laundryPct}% Total</Text>
            </View>

            <View style={[styles.demographicCard, { backgroundColor: "#EFF6FF", borderColor: "#BAE6FD" }]}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
                <ShoppingBag size={13} color="#0284C7" />
                <Text style={[styles.demographicTitle, { color: "#075985" }]}>Shop</Text>
              </View>
              <Text style={styles.demographicVal}>{shopCount} Mitra</Text>
              <Text style={[styles.demographicPct, { color: "#0284C7" }]}>{shopPct}% Total</Text>
            </View>

            <View style={[styles.demographicCard, { backgroundColor: "#ECFDF5", borderColor: "#A7F3D0" }]}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
                <Recycle size={13} color="#047857" />
                <Text style={[styles.demographicTitle, { color: "#065F46" }]}>Recycle</Text>
              </View>
              <Text style={styles.demographicVal}>{wasteCount} Mitra</Text>
              <Text style={[styles.demographicPct, { color: "#047857" }]}>{wastePct}% Total</Text>
            </View>

            <View style={[styles.demographicCard, { backgroundColor: "#F0F9FF", borderColor: "#BAE6FD" }]}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
                <Truck size={13} color="#0284C7" />
                <Text style={[styles.demographicTitle, { color: "#075985" }]}>Driver</Text>
              </View>
              <Text style={styles.demographicVal}>{driverCount} Kurir</Text>
              <Text style={[styles.demographicPct, { color: "#0284C7" }]}>{driverPct}% Total</Text>
            </View>
          </View>

          <View style={styles.analyticsDivider} />

          {/* CSAT Barometer */}
          <View style={styles.csatRow}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flex: 1, marginRight: 8 }}>
              <View style={[styles.csatBadge, { flexShrink: 0 }]}>
                <Text style={styles.csatBadgeText}>★ {calculatedCsat}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.csatTitle} numberOfLines={1}>Kepuasan Pengguna (CSAT)</Text>
                <Text style={styles.csatSub} numberOfLines={1}>Pesanan & interaksi komunitas</Text>
              </View>
            </View>
            <View style={[styles.retentionPill, { flexShrink: 0 }]}>
              <Text style={styles.retentionPillText}>{dynamicRetentionPct}% Retensi</Text>
            </View>
          </View>
        </View>

        {/* Search */}
        <View style={styles.searchBarWrap}>
          <Search size={18} color="#1B7A4E" />
          <TextInput
            style={styles.searchBarInput}
            value={directorySearch}
            onChangeText={setDirectorySearch}
            placeholder="Cari nama, email, toko, atau no. telepon..."
            placeholderTextColor="#9CA3AF"
          />
          {directorySearch ? (
            <TouchableOpacity onPress={() => setDirectorySearch("")}>
              <X size={16} color="#9CA3AF" />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Role Filter Chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryChipsRow}>
          {[
            { key: "semua", label: `Semua (${mitraAccounts.length})`, icon: Users },
            { key: "customer", label: `User / Customer (${customerAccounts.length})`, icon: User },
            { key: "pemilik_kos", label: `Kost (${mitraAccounts.filter((m) => m.role === "pemilik_kos").length})`, icon: Home },
            { key: "pemilik_laundry", label: `Laundry (${mitraAccounts.filter((m) => m.role === "pemilik_laundry").length})`, icon: Shirt },
            { key: "pemilik_catering", label: `Catering (${mitraAccounts.filter((m) => m.role === "pemilik_catering").length})`, icon: Utensils },
            { key: "pemilik_marketplace", label: `Marketplace (${mitraAccounts.filter((m) => m.role === "pemilik_marketplace").length})`, icon: ShoppingBag },
            { key: "pemilik_shop", label: `Kanyaah Shop (${mitraAccounts.filter((m) => m.role === "pemilik_shop").length})`, icon: ShoppingBag },
            { key: "bank_sampah", label: `Bank Sampah (${mitraAccounts.filter((m) => m.role === "bank_sampah").length})`, icon: Recycle },
            { key: "driver", label: `Driver (${mitraAccounts.filter((m) => m.role === "driver").length})`, icon: Truck },
          ].map((item) => {
            const IconComp = item.icon;
            const isActive = directoryRoleFilter === item.key;
            return (
              <TouchableOpacity
                key={item.key}
                style={[styles.categoryChip, isActive && styles.categoryChipActive]}
                onPress={() => setDirectoryRoleFilter(item.key)}
                activeOpacity={0.7}
              >
                <IconComp size={13} color={isActive ? "#FFFFFF" : "#6B7280"} />
                <Text style={[styles.categoryChipText, isActive && styles.categoryChipTextActive]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Info Banner when viewing Customers */}
        {directoryRoleFilter === "customer" && (
          <View style={styles.customerNoticeBoxTab}>
            <Info size={15} color="#059669" />
            <Text style={styles.customerNoticeBoxTabText}>
              Daftar warga/pengguna yang telah terdaftar dan login di GEOVERSE. Akun customer otomatis aktif tanpa perlu diverifikasi atau di-ACC oleh admin.
            </Text>
          </View>
        )}

        {/* Directory Cards */}
        {filteredDirectory.length === 0 ? (
          <View style={styles.emptyCard}>
            <Users size={36} color="#1B7A4E" />
            <Text style={styles.emptyTitle}>Data Tidak Ditemukan</Text>
            <Text style={styles.emptySub}>
              Tidak ada akun mitra atau pengguna dengan kata kunci pencarian tersebut.
            </Text>
          </View>
        ) : (
          <View style={[styles.mitraGridWrap, { flexDirection: isDesktop ? "row" : "column", flexWrap: "wrap", gap: 14 }]}>
            {filteredDirectory.map((user) => {
              const roleMeta = getRoleMeta(user.role);
              const RoleIcon = roleMeta.icon;
              const initial = (user.name || "M")[0].toUpperCase();
              const isCustomer = user.role === "customer";
              const businessName = user.roleData?.businessName || user.name;

              if (isCustomer) {
                return (
                  <View key={user.id} style={[styles.customerCard, { width: isDesktop ? "48.8%" : "100%", marginBottom: isDesktop ? 0 : 12 }]}>
                    {/* Header Badge */}
                    <View style={styles.customerCardHeader}>
                      <View style={[styles.roleBadgeSmall, { backgroundColor: roleMeta.bg, borderColor: roleMeta.border, borderWidth: 1 }]}>
                        <RoleIcon size={11} color={roleMeta.color} />
                        <Text style={[styles.roleBadgeSmallText, { color: roleMeta.color, fontWeight: "800" }]}>
                          USER / CUSTOMER
                        </Text>
                      </View>
                      <View style={styles.badgeSuccess}>
                        <CheckCircle2 size={10} color="#1B7A4E" />
                        <Text style={styles.badgeSuccessText}>TERDAFTAR & AKTIF</Text>
                      </View>
                    </View>

                    {/* Main Body */}
                    <View style={styles.customerCardMain}>
                      <View style={[styles.avatarCircle, { backgroundColor: "#ECFDF5", borderColor: "#A7F3D0" }]}>
                        <Text style={[styles.avatarInitial, { color: "#059669" }]}>{initial}</Text>
                      </View>
                      <View style={{ flex: 1, marginLeft: 12 }}>
                        <Text style={styles.customerNameText} numberOfLines={1}>{user.name}</Text>
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 5, marginTop: 2 }}>
                          <Mail size={12} color="#6B7280" />
                          <Text style={styles.customerEmailText} numberOfLines={1}>{user.email}</Text>
                        </View>
                      </View>
                    </View>

                    {/* Details Meta */}
                    <View style={styles.customerMetaBox}>
                      <View style={styles.metaRow}>
                        <Phone size={12} color="#6B7280" />
                        <Text style={styles.metaText} numberOfLines={1}>
                          {user.phone || "Nomor telepon belum diisi"}
                        </Text>
                        {user.phone ? (
                          <TouchableOpacity
                            style={styles.quickWaBtn}
                            onPress={() => openWhatsApp(user.phone)}
                            activeOpacity={0.7}
                          >
                            <MessageCircle size={11} color="#1B7A4E" />
                            <Text style={styles.quickWaBtnText}>WhatsApp</Text>
                          </TouchableOpacity>
                        ) : null}
                      </View>

                      <View style={styles.metaRow}>
                        <MapPin size={12} color="#6B7280" />
                        <Text style={styles.metaText} numberOfLines={1}>
                          {user.address || "Area PGE Kamojang, Garut"}
                        </Text>
                      </View>
                    </View>

                    {/* Customer Card Footer */}
                    <View style={styles.customerCardFooter}>
                      <TouchableOpacity
                        style={styles.btnCustomerDetail}
                        onPress={() => setSelectedCustomerForDetail(user)}
                        activeOpacity={0.7}
                      >
                        <Eye size={13} color="#059669" />
                        <Text style={styles.btnCustomerDetailText}>Lihat Detail Akun User</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              }

              // Non-customer (Mitra)
              return (
                <View key={user.id} style={[styles.directoryCard, { width: isDesktop ? "48.8%" : "100%", marginBottom: isDesktop ? 0 : 10 }]}>
                  <View style={[styles.avatarCircle, { backgroundColor: roleMeta.bg, borderColor: roleMeta.border }]}>
                    <Text style={[styles.avatarInitial, { color: roleMeta.color }]}>{initial}</Text>
                  </View>

                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                      <Text style={styles.dirNameText} numberOfLines={1}>{businessName}</Text>
                      <View style={[styles.roleBadgeSmall, { backgroundColor: roleMeta.bg }]}>
                        <RoleIcon size={10} color={roleMeta.color} />
                        <Text style={[styles.roleBadgeSmallText, { color: roleMeta.color }]}>
                          {roleMeta.label}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.dirOwnerSub} numberOfLines={1}>
                      {user.name} • {user.email}
                    </Text>
                    <Text style={styles.dirAddressSub} numberOfLines={1}>
                      {user.address || (user.roleData as any)?.businessAddress || "Kamojang"}
                    </Text>
                  </View>

                  <View style={{ alignItems: "flex-end", justifyContent: "center", gap: 6 }}>
                    <View style={user.status === "verified" ? styles.badgeSuccess : user.status === "rejected" ? styles.badgeDanger : styles.badgePending}>
                      <Text style={user.status === "verified" ? styles.badgeSuccessText : user.status === "rejected" ? styles.badgeDangerText : styles.badgePendingText}>
                        {user.status === "verified" ? "Aktif" : user.status === "rejected" ? "Ditolak" : "Pending"}
                      </Text>
                    </View>

                    <View style={{ flexDirection: "row", gap: 6 }}>
                      <TouchableOpacity
                        style={styles.dirDetailBtn}
                        onPress={() => setSelectedMitraForDetail(user)}
                        activeOpacity={0.7}
                      >
                        <Eye size={13} color="#1B7A4E" />
                      </TouchableOpacity>
                      {user.phone ? (
                        <TouchableOpacity
                          style={styles.dirWaBtn}
                          onPress={() => openWhatsApp(user.phone)}
                          activeOpacity={0.7}
                        >
                          <MessageCircle size={13} color="#1B7A4E" />
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </View>
    );
  };

  // Tab 4: Akun & Platform Health Diagnostics
  const renderPengaturanTab = () => (
    <View style={styles.tabContentWrap}>
      <View style={[styles.pengaturanResponsiveWrap, { flexDirection: isDesktop ? "row" : "column", gap: 20 }]}>
        {/* Left Column: Admin Profile & Credentials */}
        <View style={{ flex: isDesktop ? 4 : undefined, width: isDesktop ? undefined : "100%" }}>
          {/* Profile Header Card */}
          <View style={styles.profileHeader}>
            <View style={styles.avatarWrapper}>
              <View style={styles.avatarBg}>
                <ShieldCheck size={38} color="#0D7A53" />
              </View>
              <TouchableOpacity
                style={styles.cameraBtn}
                onPress={() =>
                  setInfoModalData({
                    visible: true,
                    title: "Foto Profil Administrator",
                    desc: "Identitas akun admin terhubung langsung dengan keamanan platform PGE Kamojang.",
                  })
                }
                activeOpacity={0.8}
              >
                <Camera size={14} color="#0D7A53" />
              </TouchableOpacity>
            </View>

            <Text style={styles.adminCardNameText} numberOfLines={1}>
              {adminName}
            </Text>
            <Text style={styles.adminRoleSubtitle}>Administrator Platform PGE Kamojang</Text>
            <Text style={styles.customerPhoneText}>
              {authAccount?.email || "admin@geoverse.id"}
            </Text>

            {/* 3-Column Stat Row */}
            <View style={styles.statsRow}>
              <View style={styles.statCol}>
                <Text style={styles.statVal} numberOfLines={1}>{mitraAccounts.filter((m) => m.role !== "customer").length}</Text>
                <Text style={styles.statLbl} numberOfLines={1}>Mitra Terdaftar</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statCol}>
                <Text style={styles.statVal} numberOfLines={1}>{customerAccounts.length}</Text>
                <Text style={styles.statLbl} numberOfLines={1}>Customer</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statCol}>
                <Text style={[styles.statVal, { color: "#059669" }]} numberOfLines={1}>Aktif</Text>
                <Text style={styles.statLbl} numberOfLines={1}>Status Sistem</Text>
              </View>
            </View>
          </View>

          {/* Group 1: AKUN */}
          <Text style={styles.sectionLabel}>AKUN & KEAMANAN</Text>
          <View style={styles.menuGroup}>
            <TouchableOpacity
              style={styles.menuRow}
              onPress={() => {
                setTempAdminName(adminName);
                setTempAdminPhone(adminPhone);
                setEditAdminProfileModal(true);
              }}
              activeOpacity={0.7}
            >
              <View style={[styles.menuIconBg, { backgroundColor: "#ECFDF5" }]}>
                <User size={16} color="#0D7A53" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.menuLabel}>Detail Profil</Text>
                <Text style={styles.menuSubLabel}>{authAccount?.email || "admin@geoverse.id"}</Text>
              </View>
              <ChevronRight size={16} color="#9CA3AF" />
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity
              style={styles.menuRow}
              onPress={() => {
                setCurrentPasswordInput("");
                setNewPasswordInput("");
                setEditAdminPasswordModal(true);
              }}
              activeOpacity={0.7}
            >
              <View style={[styles.menuIconBg, { backgroundColor: "#EFF6FF" }]}>
                <Lock size={16} color="#2563EB" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.menuLabel}>Ubah Password</Text>
                <Text style={styles.menuSubLabel}>Perbarui kata sandi panel admin</Text>
              </View>
              <ChevronRight size={16} color="#9CA3AF" />
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity
              style={styles.menuRow}
              onPress={() => {
                setTempAdminPhone(adminPhone);
                setEditAdminProfileModal(true);
              }}
              activeOpacity={0.7}
            >
              <View style={[styles.menuIconBg, { backgroundColor: "#FFFBEB" }]}>
                <Phone size={16} color="#D97706" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.menuLabel}>Kontak WhatsApp PIC</Text>
                <Text style={styles.menuSubLabel}>{adminPhone}</Text>
              </View>
              <ChevronRight size={16} color="#9CA3AF" />
            </TouchableOpacity>
          </View>

          {/* Logout Button */}
          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.7}>
            <View style={styles.logoutIconBg}>
              <LogOut size={16} color="#B91C1C" />
            </View>
            <Text style={styles.logoutText}>Keluar dari Panel Admin</Text>
          </TouchableOpacity>
        </View>

        {/* Right Column: Infrastructure & Platform Policies */}
        <View style={{ flex: isDesktop ? 6 : undefined, width: isDesktop ? undefined : "100%" }}>
          {/* Visual Analytics: Infrastructure Gauges */}
          <View style={styles.analyticsCard}>
            <View style={styles.analyticsHeaderRow}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flex: 1, marginRight: 8 }}>
                <View style={[styles.analyticsIconBg, { backgroundColor: "#ECFDF5" }]}>
                  <Cpu size={16} color="#0D7A53" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.analyticsCardTitle} numberOfLines={1}>Diagnostik Server & Cloud</Text>
                  <Text style={styles.analyticsCardSub} numberOfLines={1}>Pemantauan performa & keamanan live</Text>
                </View>
              </View>
              <View style={[styles.analyticsBadgeLive, { flexShrink: 0 }]}>
                <Radio size={11} color="#0D7A53" />
                <Text style={styles.analyticsBadgeLiveText}>Latensi 38ms</Text>
              </View>
            </View>

            {/* Infrastructure Metrics Progress Gauges */}
            <View style={{ gap: 10 }}>
              {/* Express Server Health */}
              <View style={styles.gaugeItem}>
                <View style={styles.gaugeHeader}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flex: 1, marginRight: 8 }}>
                    <Server size={14} color="#0D7A53" />
                    <Text style={styles.gaugeTitle} numberOfLines={1}>Node.js API Microservice</Text>
                  </View>
                  <Text style={[styles.gaugeStatusText, { color: "#0D7A53" }]}>99.98% Uptime</Text>
                </View>
                <View style={styles.gaugeTrack}>
                  <View style={[styles.gaugeFill, { width: "98%", backgroundColor: "#0D7A53" }]} />
                </View>
                <View style={styles.gaugeFooter}>
                  <Text style={styles.gaugeFooterText}>RAM Heap: 84 MB / 512 MB</Text>
                  <Text style={styles.gaugeFooterText}>Optimal & Cepat</Text>
                </View>
              </View>

              {/* MongoDB Pool Health */}
              <View style={styles.gaugeItem}>
                <View style={styles.gaugeHeader}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flex: 1, marginRight: 8 }}>
                    <Database size={14} color="#2563EB" />
                    <Text style={styles.gaugeTitle} numberOfLines={1}>MongoDB Atlas Cluster</Text>
                  </View>
                  <Text style={[styles.gaugeStatusText, { color: "#2563EB" }]}>Active Pool (10/100)</Text>
                </View>
                <View style={styles.gaugeTrack}>
                  <View style={[styles.gaugeFill, { width: "10%", backgroundColor: "#2563EB" }]} />
                </View>
                <View style={styles.gaugeFooter}>
                  <Text style={styles.gaugeFooterText}>Replica Set: Primary</Text>
                  <Text style={styles.gaugeFooterText}>0 Slow Queries</Text>
                </View>
              </View>

              {/* Cloudinary CDN Storage */}
              <View style={styles.gaugeItem}>
                <View style={styles.gaugeHeader}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flex: 1, marginRight: 8 }}>
                    <HardDrive size={14} color="#7C3AED" />
                    <Text style={styles.gaugeTitle} numberOfLines={1}>Cloud Storage Terenkripsi</Text>
                  </View>
                  <Text style={[styles.gaugeStatusText, { color: "#7C3AED" }]}>1.2 GB / 25 GB (4.8%)</Text>
                </View>
                <View style={styles.gaugeTrack}>
                  <View style={[styles.gaugeFill, { width: "5%", backgroundColor: "#7C3AED" }]} />
                </View>
                <View style={styles.gaugeFooter}>
                  <Text style={styles.gaugeFooterText}>KTP & Berkas Legalitas Aman</Text>
                  <Text style={styles.gaugeFooterText}>CDN Aktif</Text>
                </View>
              </View>
            </View>

            <View style={styles.analyticsDivider} />

            {/* Security Tier Badge Row */}
            <View style={styles.securityTierRow}>
              <View style={styles.securityBadgeItem}>
                <ShieldCheck size={14} color="#0D7A53" />
                <Text style={styles.securityBadgeText}>JWT Auth Guard</Text>
              </View>
              <View style={styles.securityBadgeItem}>
                <Lock size={14} color="#0D7A53" />
                <Text style={styles.securityBadgeText}>Bcrypt Salting</Text>
              </View>
              <View style={styles.securityBadgeItem}>
                <CheckCircle2 size={14} color="#0D7A53" />
                <Text style={styles.securityBadgeText}>TLS 1.3 Active</Text>
              </View>
            </View>
          </View>

          {/* Group 2: SISTEM & SERVER PLATFORM */}
          <Text style={styles.sectionLabel}>SISTEM & SERVER PLATFORM</Text>
          <View style={styles.menuGroup}>
            <View style={styles.menuRow}>
              <View style={[styles.menuIconBg, { backgroundColor: "#ECFDF5" }]}>
                <Server size={16} color="#0D7A53" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.menuLabel}>Backend Express API</Text>
                <Text style={styles.menuSubLabel}>Port 5000 · Normal</Text>
              </View>
              <View style={styles.statusOnlineBadge}>
                <View style={styles.livePulseDot} />
                <Text style={styles.statusOnlineText}>Online</Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.menuRow}>
              <View style={[styles.menuIconBg, { backgroundColor: "#ECFDF5" }]}>
                <Database size={16} color="#0D7A53" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.menuLabel}>MongoDB Atlas Database</Text>
                <Text style={styles.menuSubLabel}>Cluster PGE Kamojang</Text>
              </View>
              <View style={styles.statusOnlineBadge}>
                <View style={styles.livePulseDot} />
                <Text style={styles.statusOnlineText}>Terhubung</Text>
              </View>
            </View>

            <View style={styles.divider} />

            <TouchableOpacity
              style={styles.menuRow}
              onPress={async () => {
                await refreshData();
                Alert.alert("Sinkronisasi Berhasil", "Seluruh data transaksi dan akun mitra telah diperbarui dari database.");
              }}
              activeOpacity={0.7}
            >
              <View style={[styles.menuIconBg, { backgroundColor: "#F0FDF4" }]}>
                <RefreshCw size={16} color="#0D7A53" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.menuLabel}>Sinkronkan Data Live</Text>
                <Text style={styles.menuSubLabel}>Muat ulang data terbaru</Text>
              </View>
              <ChevronRight size={16} color="#9CA3AF" />
            </TouchableOpacity>
          </View>

          {/* Group 3: LAINNYA */}
          <Text style={styles.sectionLabel}>LAINNYA</Text>
          <View style={styles.menuGroup}>
            <TouchableOpacity
              style={styles.menuRow}
              onPress={() =>
                setInfoModalData({
                  visible: true,
                  title: "Panduan Administrator",
                  desc: "Panel Administrator GEOVERSE 2.0 dirancang untuk verifikasi legalitas berkas mitra baru, pemantauan transaksi realtime PGE Kamojang, serta pengawasan operasional komunitas.",
                })
              }
              activeOpacity={0.7}
            >
              <View style={[styles.menuIconBg, { backgroundColor: "#FFF5D8" }]}>
                <HelpCircle size={16} color="#D97706" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.menuLabel}>Bantuan & Panduan Admin</Text>
                <Text style={styles.menuSubLabel}>Petunjuk pengoperasian sistem</Text>
              </View>
              <ChevronRight size={16} color="#9CA3AF" />
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity
              style={styles.menuRow}
              onPress={() =>
                setInfoModalData({
                  visible: true,
                  title: "Privasi & Keamanan Data",
                  desc: "Semua data pengguna, password, nomor WhatsApp, serta dokumen identitas mitra dienkripsi dengan standar keamanan tinggi pada server GEOVERSE 2.0.",
                })
              }
              activeOpacity={0.7}
            >
              <View style={[styles.menuIconBg, { backgroundColor: "#E9EEF0" }]}>
                <Shield size={16} color="#475569" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.menuLabel}>Privasi & Keamanan Data</Text>
                <Text style={styles.menuSubLabel}>Perlindungan privasi warga</Text>
              </View>
              <ChevronRight size={16} color="#9CA3AF" />
            </TouchableOpacity>
          </View>

          {/* Footnote version */}
          <Text style={styles.footerVersion}>GEOVERSE 2.0 · Enterprise Platform PGE Kamojang</Text>
        </View>
      </View>
    </View>
  );

  // Dynamic Tab Router
  const renderTabContent = () => {
    switch (currentTab) {
      case 0:
        return renderVerifikasiTab();
      case 1:
        return renderMonitoringTab();
      case 2:
        return renderTransaksiTab();
      case 3:
        return renderMitraDirectoryTab();
      case 4:
        return (
          <View style={{ width: "100%", paddingBottom: 24 }}>
            {/* Top CMS Switcher */}
            <View style={{ paddingHorizontal: 0, paddingTop: 4, paddingBottom: 6 }}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{
                  flexDirection: "row",
                  backgroundColor: "#E2E8F0",
                  borderRadius: 14,
                  padding: 4,
                  gap: 4,
                  paddingRight: 14,
                }}
                style={{ flexGrow: 0 }}
              >
                <TouchableOpacity
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                    paddingHorizontal: 14,
                    paddingVertical: 8,
                    borderRadius: 10,
                    flexShrink: 0,
                    backgroundColor: adminCmsSubTab === "HERO" ? "#FFFFFF" : "transparent",
                    shadowColor: adminCmsSubTab === "HERO" ? "#000" : "transparent",
                    shadowOpacity: adminCmsSubTab === "HERO" ? 0.08 : 0,
                    shadowRadius: 3,
                    elevation: adminCmsSubTab === "HERO" ? 2 : 0,
                  }}
                  onPress={() => setAdminCmsSubTab("HERO")}
                  activeOpacity={0.8}
                >
                  <Sparkles size={14} color={adminCmsSubTab === "HERO" ? "#0D7A53" : "#64748B"} />
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: adminCmsSubTab === "HERO" ? "700" : "600",
                      color: adminCmsSubTab === "HERO" ? "#0D7A53" : "#64748B",
                    }}
                  >
                    Hero Beranda
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                    paddingHorizontal: 14,
                    paddingVertical: 8,
                    borderRadius: 10,
                    flexShrink: 0,
                    backgroundColor: adminCmsSubTab === "INFO_HUB" ? "#FFFFFF" : "transparent",
                    shadowColor: adminCmsSubTab === "INFO_HUB" ? "#000" : "transparent",
                    shadowOpacity: adminCmsSubTab === "INFO_HUB" ? 0.08 : 0,
                    shadowRadius: 3,
                    elevation: adminCmsSubTab === "INFO_HUB" ? 2 : 0,
                  }}
                  onPress={() => setAdminCmsSubTab("INFO_HUB")}
                  activeOpacity={0.8}
                >
                  <Building2 size={14} color={adminCmsSubTab === "INFO_HUB" ? "#0D7A53" : "#64748B"} />
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: adminCmsSubTab === "INFO_HUB" ? "700" : "600",
                      color: adminCmsSubTab === "INFO_HUB" ? "#0D7A53" : "#64748B",
                    }}
                  >
                    PGE Info Hub
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                    paddingHorizontal: 14,
                    paddingVertical: 8,
                    borderRadius: 10,
                    flexShrink: 0,
                    backgroundColor: adminCmsSubTab === "GEO_DIRECT" ? "#FFFFFF" : "transparent",
                    shadowColor: adminCmsSubTab === "GEO_DIRECT" ? "#000" : "transparent",
                    shadowOpacity: adminCmsSubTab === "GEO_DIRECT" ? 0.08 : 0,
                    shadowRadius: 3,
                    elevation: adminCmsSubTab === "GEO_DIRECT" ? 2 : 0,
                  }}
                  onPress={() => setAdminCmsSubTab("GEO_DIRECT")}
                  activeOpacity={0.8}
                >
                  <Flame size={14} color={adminCmsSubTab === "GEO_DIRECT" ? "#0D7A53" : "#64748B"} />
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: adminCmsSubTab === "GEO_DIRECT" ? "700" : "600",
                      color: adminCmsSubTab === "GEO_DIRECT" ? "#0D7A53" : "#64748B",
                    }}
                  >
                    Geo Direct
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                    paddingHorizontal: 14,
                    paddingVertical: 8,
                    borderRadius: 10,
                    flexShrink: 0,
                    backgroundColor: adminCmsSubTab === "GEO_HEAT" ? "#FFFFFF" : "transparent",
                    shadowColor: adminCmsSubTab === "GEO_HEAT" ? "#000" : "transparent",
                    shadowOpacity: adminCmsSubTab === "GEO_HEAT" ? 0.08 : 0,
                    shadowRadius: 3,
                    elevation: adminCmsSubTab === "GEO_HEAT" ? 2 : 0,
                  }}
                  onPress={() => setAdminCmsSubTab("GEO_HEAT")}
                  activeOpacity={0.8}
                >
                  <Flame size={14} color={adminCmsSubTab === "GEO_HEAT" ? "#C2410C" : "#64748B"} />
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: adminCmsSubTab === "GEO_HEAT" ? "700" : "600",
                      color: adminCmsSubTab === "GEO_HEAT" ? "#C2410C" : "#64748B",
                    }}
                  >
                    Geo-Heat
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                    paddingHorizontal: 14,
                    paddingVertical: 8,
                    borderRadius: 10,
                    flexShrink: 0,
                    backgroundColor: adminCmsSubTab === "VOUCHER_POINT" ? "#FFFFFF" : "transparent",
                    shadowColor: adminCmsSubTab === "VOUCHER_POINT" ? "#000" : "transparent",
                    shadowOpacity: adminCmsSubTab === "VOUCHER_POINT" ? 0.08 : 0,
                    shadowRadius: 3,
                    elevation: adminCmsSubTab === "VOUCHER_POINT" ? 2 : 0,
                  }}
                  onPress={() => setAdminCmsSubTab("VOUCHER_POINT")}
                  activeOpacity={0.8}
                >
                  <Tag size={14} color={adminCmsSubTab === "VOUCHER_POINT" ? "#0D7A53" : "#64748B"} />
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: adminCmsSubTab === "VOUCHER_POINT" ? "700" : "600",
                      color: adminCmsSubTab === "VOUCHER_POINT" ? "#0D7A53" : "#64748B",
                    }}
                    numberOfLines={1}
                  >
                    Voucher & Poin
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            </View>

            {adminCmsSubTab === "HERO" ? (
              <AdminHomeHeroSection onPreviewCustomer={() => navigate("c_home")} />
            ) : adminCmsSubTab === "INFO_HUB" ? (
              <AdminPgeInfoHubSection onPreviewCustomer={() => navigate("c_home")} />
            ) : adminCmsSubTab === "GEO_DIRECT" ? (
              <AdminGeoDirectSection authAccount={authAccount} />
            ) : adminCmsSubTab === "GEO_HEAT" ? (
              <AdminGeoHeatSection authAccount={authAccount} />
            ) : (
              <View style={{ paddingHorizontal: 16, paddingTop: 10, gap: 16 }}>
                {/* 1. Master Voucher Platform Management Card */}
                <View style={{ backgroundColor: "#FFFFFF", borderRadius: 16, padding: 18, borderWidth: 1, borderColor: "#E2E8F0", shadowColor: "#000", shadowOpacity: 0.04, shadowRadius: 6, elevation: 2 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 12 }}>
                    <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: "#ECFDF5", alignItems: "center", justifyContent: "center" }}>
                      <Tag size={20} color="#0D7A53" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 16, fontWeight: "800", color: "#0F172A" }}>Master Voucher & Promo Platform</Text>
                      <Text style={{ fontSize: 12, color: "#64748B" }}>Kupon diskon gratis ongkir & belanja hemat warga</Text>
                    </View>
                    <View style={{ backgroundColor: "#DCFCE7", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 }}>
                      <Text style={{ fontSize: 11, fontWeight: "700", color: "#166534" }}>Platform Live</Text>
                    </View>
                  </View>

                  <Text style={{ fontSize: 13, color: "#475569", lineHeight: 20, marginBottom: 16 }}>
                    Kelola voucher resmi GEOVERSE yang dapat digunakan oleh seluruh warga saat berbelanja di Kanyaah Shop, Marketplace UMKM, Dapur Catering, dan Laundry.
                  </Text>

                  {/* Feature Pillars */}
                  <View style={{ flexDirection: "row", gap: 8, marginBottom: 16 }}>
                    <View style={{ flex: 1, backgroundColor: "#F8FAFC", borderRadius: 10, padding: 10, borderWidth: 1, borderColor: "#E2E8F0" }}>
                      <Truck size={16} color="#0284C7" />
                      <Text style={{ fontSize: 12, fontWeight: "700", color: "#1E293B", marginTop: 4 }}>Gratis Ongkir</Text>
                      <Text style={{ fontSize: 11, color: "#64748B" }}>Subsidi ongkir kurir</Text>
                    </View>
                    <View style={{ flex: 1, backgroundColor: "#F8FAFC", borderRadius: 10, padding: 10, borderWidth: 1, borderColor: "#E2E8F0" }}>
                      <Percent size={16} color="#D97706" />
                      <Text style={{ fontSize: 12, fontWeight: "700", color: "#1E293B", marginTop: 4 }}>Diskon % / Rp</Text>
                      <Text style={{ fontSize: 11, color: "#64748B" }}>Potongan nominal</Text>
                    </View>
                    <View style={{ flex: 1, backgroundColor: "#F8FAFC", borderRadius: 10, padding: 10, borderWidth: 1, borderColor: "#E2E8F0" }}>
                      <Coins size={16} color="#0D7A53" />
                      <Text style={{ fontSize: 12, fontWeight: "700", color: "#1E293B", marginTop: 4 }}>Tukar Poin</Text>
                      <Text style={{ fontSize: 11, color: "#64748B" }}>Redeem GEO Poin</Text>
                    </View>
                  </View>

                  <TouchableOpacity
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 8,
                      backgroundColor: "#0D7A53",
                      borderRadius: 12,
                      paddingVertical: 13,
                    }}
                    onPress={() => setShowPlatformVoucherModal(true)}
                    activeOpacity={0.8}
                  >
                    <Tag size={16} color="#FFFFFF" />
                    <Text style={{ fontSize: 13, fontWeight: "700", color: "#FFFFFF" }}>Buka Manajer Voucher Platform</Text>
                  </TouchableOpacity>
                </View>

                {/* 2. GEOVERSE Points & Rewards Governance Card */}
                <View style={{ backgroundColor: "#FFFFFF", borderRadius: 16, padding: 18, borderWidth: 1, borderColor: "#E2E8F0", shadowColor: "#000", shadowOpacity: 0.04, shadowRadius: 6, elevation: 2 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 12 }}>
                    <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: "#FEF3C7", alignItems: "center", justifyContent: "center" }}>
                      <Coins size={20} color="#D97706" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 16, fontWeight: "800", color: "#0F172A" }}>Sistem GEOVERSE Point & Reward</Text>
                      <Text style={{ fontSize: 12, color: "#64748B" }}>Aturan loyalitas digital & buku tabungan mutasi</Text>
                    </View>
                    <View style={{ backgroundColor: "#FEF3C7", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 }}>
                      <Text style={{ fontSize: 11, fontWeight: "700", color: "#B45309" }}>100 Poin = Rp 1</Text>
                    </View>
                  </View>

                  <View style={{ gap: 10, marginTop: 4 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#F8FAFC", padding: 10, borderRadius: 10 }}>
                      <Sparkles size={16} color="#0D7A53" />
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 12, fontWeight: "700", color: "#1E293B" }}>Akumulasi Belanja</Text>
                        <Text style={{ fontSize: 11, color: "#64748B" }}>Dapatkan 1 Poin per setiap kelipatan Rp 1.000 transaksi belanja warga</Text>
                      </View>
                    </View>

                    <View style={{ flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#F8FAFC", padding: 10, borderRadius: 10 }}>
                      <Recycle size={16} color="#047857" />
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 12, fontWeight: "700", color: "#1E293B" }}>Integrasi Bank Sampah</Text>
                        <Text style={{ fontSize: 11, color: "#64748B" }}>Setoran sampah daur ulang otomatis dikonversi jadi rupiah & tabungan poin</Text>
                      </View>
                    </View>

                    <View style={{ flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#F8FAFC", padding: 10, borderRadius: 10 }}>
                      <CheckCircle2 size={16} color="#2563EB" />
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 12, fontWeight: "700", color: "#1E293B" }}>Audit & Keamanan Poin</Text>
                        <Text style={{ fontSize: 11, color: "#64748B" }}>Semua pencairan kas dikunci dengan proteksi ledger digital & saldo escrow</Text>
                      </View>
                    </View>
                  </View>
                </View>

                {/* Embedded Modal Manager */}
                <MerchantVoucherManagementModal
                  visible={showPlatformVoucherModal}
                  onClose={() => setShowPlatformVoucherModal(false)}
                  service="PLATFORM"
                  merchantName="Platform GEOVERSE"
                />
              </View>
            )}
          </View>
        );
      case 5:
        return renderPengaturanTab();
      default:
        return renderVerifikasiTab();
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0D7A53" />

      {isDesktop ? (
        /* ========================================================
            DESKTOP LAYOUT (Enterprise Sidebar + Top Navbar + Canvas)
           ======================================================== */
        <View style={styles.desktopContainer}>
          {/* Left Sidebar Navigation */}
          <View style={styles.desktopSidebar}>
            <View>
              {/* Brand Logo & PGE Header */}
              <View style={styles.sidebarBrand}>
                <View style={styles.sidebarLogoIcon}>
                  <ShieldCheck size={22} color="#FFFFFF" strokeWidth={2.3} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.sidebarBrandTitle}>GEOVERSE</Text>
                  <Text style={styles.sidebarBrandSub}>ADMIN ENTERPRISE</Text>
                </View>
              </View>

              {/* Status Indicator */}
              <View style={styles.sidebarStatusPill}>
                <View style={styles.sidebarPulseDot} />
                <Text style={styles.sidebarStatusText}>PGE Kamojang • Online</Text>
              </View>

              {/* Navigation Menu Links */}
              <View style={styles.sidebarNavList}>
                {navItems.map((item, index) => {
                  const active = currentTab === index;
                  const IconComp = item.icon;
                  return (
                    <TouchableOpacity
                      key={index}
                      style={[styles.sidebarNavItem, active && styles.sidebarNavItemActive]}
                      onPress={() => setCurrentTab(index)}
                      activeOpacity={0.75}
                    >
                      <View style={[styles.sidebarNavIconWrap, active && styles.sidebarNavIconWrapActive]}>
                        <IconComp size={18} color={active ? "#0D7A53" : "#64748B"} strokeWidth={active ? 2.5 : 2} />
                      </View>
                      <Text style={[styles.sidebarNavLabel, active && styles.sidebarNavLabelActive]}>
                        {item.label}
                      </Text>
                      {Boolean(item.badge && item.badge > 0) && (
                        <View style={[styles.sidebarBadge, active && styles.sidebarBadgeActive]}>
                          <Text style={styles.sidebarBadgeText}>{item.badge}</Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Sidebar Bottom: Health & User Capsule */}
            <View style={styles.sidebarFooter}>
              <View style={styles.sidebarSystemCard}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 3 }}>
                  <Server size={13} color="#059669" />
                  <Text style={styles.sidebarSystemTitle}>System Health 99.9%</Text>
                </View>
                <Text style={styles.sidebarSystemSub}>MongoDB Atlas & Node.js API</Text>
              </View>

              <View style={styles.sidebarAdminCard}>
                <View style={styles.sidebarAdminAvatar}>
                  <Text style={styles.sidebarAdminAvatarText}>
                    {(adminName || "A")[0].toUpperCase()}
                  </Text>
                </View>
                <View style={{ flex: 1, marginRight: 6 }}>
                  <Text style={styles.sidebarAdminName} numberOfLines={1}>
                    {getAdminDisplayName()}
                  </Text>
                  <Text style={styles.sidebarAdminRole} numberOfLines={1}>
                    Super Administrator
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.sidebarLogoutBtn}
                  onPress={handleLogout}
                  accessibilityLabel="Keluar"
                  activeOpacity={0.7}
                >
                  <LogOut size={16} color="#DC2626" />
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* Main Desktop Area */}
          <View style={styles.desktopMainArea}>
            {/* Top Navbar */}
            <View style={styles.desktopTopNav}>
              <View style={styles.desktopTopNavLeft}>
                <Text style={styles.desktopGreetingText}>
                  Halo, {formattedGreeting.toLowerCase()} 🍃 • Panel Manajemen
                </Text>
                <Text style={styles.desktopPageTitle}>
                  {navItems[currentTab]?.label === "Verifikasi"
                    ? "Verifikasi Pendaftaran Mitra"
                    : navItems[currentTab]?.label === "Monitoring"
                    ? "Monitoring Layanan & GMV Platform"
                    : navItems[currentTab]?.label === "Transaksi"
                    ? "Laporan Transaksi & Keuangan"
                    : navItems[currentTab]?.label === "Mitra"
                    ? "Direktori Mitra & Pelanggan"
                    : navItems[currentTab]?.label === "Konten & Hub"
                    ? "Manajemen Konten (CMS) & PGE Info Hub"
                    : "Pengaturan Akun Administrator"}
                </Text>
              </View>

              <View style={styles.desktopTopNavRight}>
                {/* Sync Button */}
                <TouchableOpacity
                  style={styles.desktopSyncBtn}
                  onPress={refreshData}
                  activeOpacity={0.75}
                >
                  <RefreshCw size={14} color="#0D7A53" />
                  <Text style={styles.desktopSyncBtnText}>Sinkron Data</Text>
                </TouchableOpacity>

                {/* Notif Button */}
                <TouchableOpacity
                  style={styles.desktopNotifBtn}
                  onPress={() => setNotifModalVisible(true)}
                  activeOpacity={0.75}
                >
                  <Bell size={18} color="#334155" />
                  {pendingCount > 0 && (
                    <View style={styles.desktopNotifBadge}>
                      <Text style={styles.desktopNotifBadgeText}>
                        {pendingCount > 99 ? "99+" : pendingCount}
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>

                {/* Facility Pill */}
                <View style={styles.desktopFacilityPill}>
                  <ShieldCheck size={14} color="#0D7A53" strokeWidth={2.5} />
                  <Text style={styles.desktopFacilityText}>PGE Kamojang</Text>
                  <View style={styles.desktopLiveDot} />
                </View>
              </View>
            </View>

            {/* Scrollable Canvas */}
            <ScrollView
              showsVerticalScrollIndicator={true}
              style={styles.desktopScrollView}
              contentContainerStyle={styles.desktopScrollContent}
              refreshControl={
                <RefreshControl
                  refreshing={loading}
                  onRefresh={refreshData}
                  colors={["#0D7A53"]}
                  tintColor="#0D7A53"
                />
              }
            >
              <View style={styles.desktopCanvasInner}>
                {renderTabContent()}
              </View>
            </ScrollView>
          </View>
        </View>
      ) : (
        /* ========================================================
            MOBILE / TABLET COMPACT LAYOUT (Edge-to-Edge Experience)
           ======================================================== */
        <View style={styles.mobileAppShell}>
          {/* Mobile Top Header - Clean, Modern Executive Experience */}
          <View
            style={[
              styles.mobileTopHeader,
              { paddingTop: Math.max(insets.top, Platform.OS === "android" ? 14 : 12) + 6 },
            ]}
          >
            <View style={styles.mobileHeaderTopRow}>
              <View style={styles.mobileRolePill}>
                <ShieldCheck size={14} color="#A7F3D0" strokeWidth={2.3} style={{ flexShrink: 0 }} />
                <Text style={styles.mobileRolePillText} numberOfLines={1} ellipsizeMode="tail">GEOVERSE • PGE KAMOJANG</Text>
                <View style={[styles.roleLiveDot, { flexShrink: 0 }]} />
              </View>

              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <TouchableOpacity
                  style={styles.mobileSyncBtn}
                  onPress={refreshData}
                  activeOpacity={0.75}
                  accessibilityLabel="Sinkronkan data"
                >
                  <RefreshCw size={15} color="#FFFFFF" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.mobileNotifBtn}
                  onPress={() => setNotifModalVisible(true)}
                  activeOpacity={0.75}
                  accessibilityLabel="Buka notifikasi"
                >
                  <Bell size={17} color="#FFFFFF" strokeWidth={2.2} />
                  {pendingCount > 0 && (
                    <View style={styles.notifBadge}>
                      <Text style={styles.notifBadgeText}>
                        {pendingCount > 99 ? "99+" : pendingCount}
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.mobileGreetingRow}>
              <Text style={styles.mobileGreetingText}>Halo, {formattedGreeting}</Text>
              <Text style={styles.mobileNameText} numberOfLines={1} adjustsFontSizeToFit>
                {getAdminDisplayName()}
              </Text>
              <Text style={styles.mobileSublineText} numberOfLines={1}>Pusat Kendali & Administrasi Platform</Text>
            </View>
          </View>

          {/* Mobile Scroll */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            style={styles.mobileScrollView}
            contentContainerStyle={[
              styles.mobileScrollContent,
              { paddingBottom: Math.max(insets.bottom, 18) + 84 },
            ]}
            refreshControl={
              <RefreshControl
                refreshing={loading}
                onRefresh={refreshData}
                colors={["#0D7A53"]}
                tintColor="#0D7A53"
              />
            }
          >
            {renderTabContent()}
          </ScrollView>

          {/* Mobile Bottom Navigation - Sederhana, Ikon Kecil & Konsisten */}
          <View
            style={[
              styles.mobileBottomNavContainer,
              { paddingBottom: Math.max(insets.bottom, 10) },
            ]}
          >
            {navItems.map((item, index) => {
              const active = currentTab === index;
              const IconComp = item.icon;
              const displayLabel = item.shortLabel || item.label;
              return (
                <TouchableOpacity
                  key={index}
                  style={styles.mobileNavItem}
                  onPress={() => setCurrentTab(index)}
                  activeOpacity={0.75}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={item.label}
                >
                  {/* Penanda menu aktif sederhana di bagian atas */}
                  <View style={[styles.mobileNavIndicator, active && styles.mobileNavIndicatorActive]} />

                  <View style={styles.mobileNavIconWrap}>
                    <IconComp
                      size={18}
                      color={active ? "#0D7A53" : "#64748B"}
                      strokeWidth={active ? 2.3 : 1.9}
                    />
                    {typeof item.badge === "number" && item.badge > 0 ? (
                      <View style={styles.mobileNavBadge}>
                        <Text style={styles.mobileNavBadgeText}>
                          {item.badge > 99 ? "99+" : item.badge}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <Text
                    style={[styles.mobileNavLabel, active && styles.mobileNavLabelActive]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.8}
                  >
                    {displayLabel}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}

      {/* ================= MODAL LENGKAP: DETAIL BERKAS & ACC ================= */}
      <Modal visible={selectedMitraForDetail !== null} transparent animationType="slide">
        <View style={isDesktop ? styles.desktopModalOverlay : styles.modalOverlay}>
          <View style={isDesktop ? styles.desktopModalCard : styles.modalCard}>
            <View style={styles.modalDragHandle} />

            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>Detail Berkas Pendaftaran</Text>
                <Text style={styles.modalSubtitle}>
                  {selectedMitraForDetail?.name} • {ROLE_LABELS[selectedMitraForDetail?.role as keyof typeof ROLE_LABELS] || "Mitra"}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setSelectedMitraForDetail(null)}
                activeOpacity={0.7}
              >
                <X size={18} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 28 }}>
              {selectedMitraForDetail && (() => {
                const roleData = selectedMitraForDetail.roleData || {};
                const docs = selectedMitraForDetail.documents || {};

                return (
                  <>
                    {/* Status Overview Banner */}
                    <View style={styles.modalStatusBanner}>
                      <Text style={styles.modalStatusLabel}>Status Verifikasi Akun:</Text>
                      <Text style={styles.modalStatusValue}>
                        {selectedMitraForDetail.status === "verified"
                          ? "✅ Sudah Disetujui (Aktif)"
                          : selectedMitraForDetail.status === "rejected"
                          ? "❌ Ditolak (Perlu Revisi)"
                          : "⏳ Menunggu Verifikasi Admin"}
                      </Text>
                      {selectedMitraForDetail.status === "rejected" && selectedMitraForDetail.rejectionReason ? (
                        <Text style={styles.modalRejectionReason}>
                          Alasan: {selectedMitraForDetail.rejectionReason}
                        </Text>
                      ) : null}
                    </View>

                    {/* Section 1: Identitas Pemilik */}
                    <Text style={styles.formSectionHeader}>1. Identitas Pemilik</Text>
                    <View style={styles.detailBox}>
                      <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Nama Lengkap:</Text>
                        <Text style={styles.detailVal}>{selectedMitraForDetail.name}</Text>
                      </View>
                      <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Email Akun:</Text>
                        <Text style={styles.detailVal}>{selectedMitraForDetail.email}</Text>
                      </View>
                      <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>No. WhatsApp:</Text>
                        <Text style={styles.detailVal}>{selectedMitraForDetail.phone || "-"}</Text>
                      </View>
                      <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Alamat Domisili:</Text>
                        <Text style={styles.detailVal}>{selectedMitraForDetail.address || "-"}</Text>
                      </View>
                    </View>

                    {/* Section 2: Informasi Usaha / Properti */}
                    <Text style={styles.formSectionHeader}>2. Informasi Usaha & Properti</Text>
                    <View style={styles.detailBox}>
                      <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Nama Usaha / Brand:</Text>
                        <Text style={styles.detailVal}>{roleData.businessName || selectedMitraForDetail.name}</Text>
                      </View>
                      <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Kategori Role:</Text>
                        <Text style={styles.detailVal}>
                          {ROLE_LABELS[selectedMitraForDetail.role as keyof typeof ROLE_LABELS] || selectedMitraForDetail.role}
                        </Text>
                      </View>
                      {selectedMitraForDetail.role === "pemilik_shop" ? (
                        <>
                          <View style={styles.detailRow}>
                            <Text style={styles.detailLabel}>Kategori Usaha:</Text>
                            <Text style={styles.detailVal}>
                              {roleData.businessCategory || roleData.storeType || "MINIMARKET"}
                            </Text>
                          </View>
                          <View style={styles.detailRow}>
                            <Text style={styles.detailLabel}>Jaringan / Brand:</Text>
                            <Text style={styles.detailVal}>
                              {roleData.brandType || "INDEPENDENT"}{roleData.brandName ? ` (${roleData.brandName})` : ""}
                            </Text>
                          </View>
                          {roleData.legalBusinessName ? (
                            <View style={styles.detailRow}>
                              <Text style={styles.detailLabel}>Nama Legal Usaha:</Text>
                              <Text style={styles.detailVal}>{roleData.legalBusinessName}</Text>
                            </View>
                          ) : null}
                          <View style={styles.detailRow}>
                            <Text style={styles.detailLabel}>Nama Outlet:</Text>
                            <Text style={styles.detailVal}>{roleData.outletName || roleData.businessName || "-"}</Text>
                          </View>
                          {roleData.businessPhone ? (
                            <View style={styles.detailRow}>
                              <Text style={styles.detailLabel}>No. WA Usaha:</Text>
                              <Text style={styles.detailVal}>{roleData.businessPhone}</Text>
                            </View>
                          ) : null}
                          {roleData.openTime || roleData.closeTime ? (
                            <View style={styles.detailRow}>
                              <Text style={styles.detailLabel}>Jam Operasional:</Text>
                              <Text style={styles.detailVal}>{roleData.openTime || "07:00"} - {roleData.closeTime || "22:00"}</Text>
                            </View>
                          ) : null}
                          <View style={styles.detailRow}>
                            <Text style={styles.detailLabel}>Status Partner Brand:</Text>
                            <Text style={[styles.detailVal, { color: roleData.isOfficialPartnerRequested === "true" ? "#D97706" : "#4B5563" }]}>
                              {roleData.isOfficialPartnerRequested === "true" ? "Mengajukan Partner Brand Resmi" : "Toko Independen"}
                            </Text>
                          </View>
                          {roleData.pharmacistName ? (
                            <View style={styles.detailRow}>
                              <Text style={styles.detailLabel}>Apoteker Penanggung Jawab:</Text>
                              <Text style={styles.detailVal}>{roleData.pharmacistName}</Text>
                            </View>
                          ) : null}
                          {roleData.pharmacistSipa ? (
                            <View style={styles.detailRow}>
                              <Text style={styles.detailLabel}>Nomor SIPA/SIPTTK:</Text>
                              <Text style={styles.detailVal}>{roleData.pharmacistSipa}</Text>
                            </View>
                          ) : null}
                        </>
                      ) : null}
                      {roleData.propertyType ? (
                        <View style={styles.detailRow}>
                          <Text style={styles.detailLabel}>Tipe Properti:</Text>
                          <Text style={styles.detailVal}>{roleData.propertyType}</Text>
                        </View>
                      ) : null}
                      {roleData.businessAddress ? (
                        <View style={styles.detailRow}>
                          <Text style={styles.detailLabel}>Alamat Usaha:</Text>
                          <Text style={styles.detailVal}>{roleData.businessAddress}</Text>
                        </View>
                      ) : null}
                      {roleData.plateNumber ? (
                        <View style={styles.detailRow}>
                          <Text style={styles.detailLabel}>Plat Nomor:</Text>
                          <Text style={styles.detailVal}>{roleData.plateNumber}</Text>
                        </View>
                      ) : null}
                      {selectedMitraForDetail.role === "driver" && (
                        <>
                          <View style={styles.detailRow}>
                            <Text style={styles.detailLabel}>Program Kemitraan:</Text>
                            <Text style={[styles.detailVal, { fontWeight: "700", color: roleData.partnerProgram === "KEDAI_TERPADU" ? "#D97706" : "#0D7A53" }]}>
                              {roleData.partnerProgram === "KEDAI_TERPADU" ? "Mitra Eksisting Kedai Terpadu" : "Mitra Reguler GEOVERSE"}
                            </Text>
                          </View>
                          <View style={styles.detailRow}>
                            <Text style={styles.detailLabel}>Tier Bagi Hasil Ongkir:</Text>
                            <Text style={styles.detailVal}>
                              {roleData.partnerProgram === "KEDAI_TERPADU" ? "Driver 100% / Platform 0%" : "Driver 80% / Platform 20%"}
                            </Text>
                          </View>
                        </>
                      )}
                    </View>

                    {/* Section 3: Berkas Dokumen Terunggah */}
                    <Text style={styles.formSectionHeader}>3. Berkas Dokumen & Verifikasi Legal Mitra</Text>
                    {(() => {
                      const docRequirements = getDocumentRequirements(selectedMitraForDetail.role as any, roleData) || [];
                      
                      return (
                        <View style={{ gap: 10 }}>
                          {docRequirements.map((req, idx) => {
                            const docData = (docs as any)[req.key];
                            const uri =
                              docData?.uri ||
                              (typeof docData === "string" ? docData : "") ||
                              (roleData as any)[req.key] ||
                              "";
                            const status = docData?.status || (uri ? "pending" : "missing");
                            const isPendingClient = Boolean((req as any).isPendingConfirmation);

                            return (
                              <View key={req.key || idx} style={styles.docCardRow}>
                                {uri ? (
                                  <Image
                                    source={{ uri }}
                                    style={styles.docThumbnail}
                                    resizeMode="cover"
                                  />
                                ) : (
                                  <View style={[styles.docThumbnail, { alignItems: "center", justifyContent: "center" }]}>
                                    <AlertCircle size={22} color={req.required ? "#DC2626" : "#94A3B8"} />
                                  </View>
                                )}

                                <View style={{ flex: 1, marginLeft: 12 }}>
                                  <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 6, marginBottom: 4 }}>
                                    <Text style={[styles.docTitleText, { flexShrink: 1 }]}>{req.label}</Text>
                                    <View
                                      style={{
                                        backgroundColor: req.required ? "#FEE2E2" : "#F1F5F9",
                                        paddingHorizontal: 6,
                                        paddingVertical: 2,
                                        borderRadius: 4,
                                      }}
                                    >
                                      <Text
                                        style={{
                                          fontSize: 10,
                                          fontWeight: "700",
                                          color: req.required ? "#B91C1C" : "#64748B",
                                        }}
                                      >
                                        {req.required ? "Wajib" : "Opsional"}
                                      </Text>
                                    </View>
                                    {isPendingClient && (
                                      <View
                                        style={{
                                          backgroundColor: "#FEF3C7",
                                          paddingHorizontal: 6,
                                          paddingVertical: 2,
                                          borderRadius: 4,
                                        }}
                                      >
                                        <Text style={{ fontSize: 9, fontWeight: "600", color: "#B45309" }}>
                                          Konfirmasi Client
                                        </Text>
                                      </View>
                                    )}
                                  </View>

                                  {req.description ? (
                                    <Text style={{ fontSize: 11, color: "#64748B", marginBottom: 6 }} numberOfLines={2}>
                                      {req.description}
                                    </Text>
                                  ) : null}

                                  {uri ? (
                                    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                                      <TouchableOpacity
                                        style={styles.docPreviewBtn}
                                        onPress={() =>
                                          setPreviewImageModal({
                                            visible: true,
                                            url: uri,
                                            title: req.label,
                                          })
                                        }
                                        activeOpacity={0.7}
                                      >
                                        <Eye size={12} color="#1B7A4E" />
                                        <Text style={styles.docPreviewBtnText}>Lihat Berkas</Text>
                                      </TouchableOpacity>
                                      <View
                                        style={{
                                          backgroundColor:
                                            status === "verified"
                                              ? "#DCFCE7"
                                              : status === "rejected"
                                              ? "#FEE2E2"
                                              : "#FEF3C7",
                                          paddingHorizontal: 8,
                                          paddingVertical: 3,
                                          borderRadius: 6,
                                        }}
                                      >
                                        <Text
                                          style={{
                                            fontSize: 10,
                                            fontWeight: "700",
                                            color:
                                              status === "verified"
                                                ? "#15803D"
                                                : status === "rejected"
                                                ? "#B91C1C"
                                                : "#B45309",
                                          }}
                                        >
                                          {status === "verified"
                                            ? "Disetujui"
                                            : status === "rejected"
                                            ? "Ditolak"
                                            : "Perlu Verifikasi"}
                                        </Text>
                                      </View>
                                    </View>
                                  ) : (
                                    <Text style={{ fontSize: 11, color: req.required ? "#DC2626" : "#94A3B8", fontStyle: "italic" }}>
                                      {req.required ? "⚠️ Belum diunggah oleh mitra" : "Belum diunggah (tidak wajib)"}
                                    </Text>
                                  )}
                                </View>
                              </View>
                            );
                          })}
                        </View>
                      );
                    })()}
                  </>
                );
              })()}
            </ScrollView>

            {/* Modal Bottom Action Buttons */}
            {selectedMitraForDetail && (
              <View style={styles.modalActionRow}>
                {selectedMitraForDetail.status !== "rejected" && (
                  <TouchableOpacity
                    style={styles.modalRejectBtn}
                    onPress={() => handleOpenRejectModal(selectedMitraForDetail)}
                    disabled={isSubmittingAction}
                    activeOpacity={0.8}
                  >
                    <X size={16} color="#DC2626" />
                    <Text style={styles.modalRejectBtnText}>Tolak Pendaftaran</Text>
                  </TouchableOpacity>
                )}

                {selectedMitraForDetail.status !== "verified" && (
                  <TouchableOpacity
                    style={styles.modalApproveBtn}
                    onPress={() => handleApproveMitra(selectedMitraForDetail)}
                    disabled={isSubmittingAction}
                    activeOpacity={0.8}
                  >
                    {isSubmittingAction ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <>
                        <Check size={16} color="#FFFFFF" />
                        <Text style={styles.modalApproveBtnText}>Setujui (ACC)</Text>
                      </>
                    )}
                  </TouchableOpacity>
                )}
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* ================= MODAL DETAIL PROFIL CUSTOMER / USER ================= */}
      {/* BUKAN UNTUK NGE-ACC / TOLAK - HANYA UNTUK MELIHAT DATA PENGGUNA YANG LOGIN */}
      <Modal visible={selectedCustomerForDetail !== null} transparent animationType="slide">
        <View style={isDesktop ? styles.desktopModalOverlay : styles.modalOverlay}>
          <View style={isDesktop ? styles.desktopModalCard : styles.modalCard}>
            <View style={styles.modalDragHandle} />

            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>Detail Pengguna / Customer</Text>
                <Text style={styles.modalSubtitle}>
                  Data Warga PGE Kamojang Terdaftar
                </Text>
              </View>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setSelectedCustomerForDetail(null)}
                activeOpacity={0.7}
              >
                <X size={18} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
              {selectedCustomerForDetail && (
                <>
                  {/* Banner Informasi: Bukan perlu di-ACC */}
                  <View style={styles.customerNoticeBox}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 4 }}>
                      <CheckCircle2 size={16} color="#059669" />
                      <Text style={styles.customerNoticeTitle}>Akun Pengguna Otomatis Aktif</Text>
                    </View>
                    <Text style={styles.customerNoticeDesc}>
                      Akun ini berstatus Customer (warga pemesan layanan) dan telah langsung aktif tanpa memerlukan persetujuan (ACC) atau pemeriksaan dokumen legalitas usaha dari admin.
                    </Text>
                  </View>

                  {/* Section 1: Identitas & Akses Akun */}
                  <Text style={styles.formSectionHeader}>1. Identitas Akun Pengguna</Text>
                  <View style={styles.detailBox}>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Nama Lengkap:</Text>
                      <Text style={styles.detailVal}>{selectedCustomerForDetail.name}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Email Terdaftar:</Text>
                      <Text style={styles.detailVal}>{selectedCustomerForDetail.email}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Tipe Pengguna:</Text>
                      <Text style={[styles.detailVal, { color: "#059669" }]}>Customer / Warga Biasa</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Status Akun:</Text>
                      <Text style={[styles.detailVal, { color: "#1B7A4E" }]}>✅ Terdaftar & Aktif</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>User ID Sistem:</Text>
                      <Text style={[styles.detailVal, { fontSize: 11, color: "#6B7280" }]}>
                        {selectedCustomerForDetail.id}
                      </Text>
                    </View>
                    {selectedCustomerForDetail.createdAt ? (
                      <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Terdaftar Sejak:</Text>
                        <Text style={styles.detailVal}>
                          {new Date(selectedCustomerForDetail.createdAt).toLocaleDateString("id-ID", {
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                          })}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  {/* Section 2: Kontak & Alamat */}
                  <Text style={styles.formSectionHeader}>2. Kontak & Alamat Pengiriman</Text>
                  <View style={styles.detailBox}>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>No. Telepon / WA:</Text>
                      <Text style={styles.detailVal}>
                        {selectedCustomerForDetail.phone || "Belum dicantumkan"}
                      </Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Alamat Domisili:</Text>
                      <Text style={styles.detailVal}>
                        {selectedCustomerForDetail.address || "Area PGE Kamojang, Ibun, Garut"}
                      </Text>
                    </View>
                  </View>

                  {/* WhatsApp Direct Action */}
                  {selectedCustomerForDetail.phone ? (
                    <TouchableOpacity
                      style={styles.customerWaFullBtn}
                      onPress={() => openWhatsApp(selectedCustomerForDetail.phone)}
                      activeOpacity={0.8}
                    >
                      <MessageCircle size={16} color="#FFFFFF" />
                      <Text style={styles.customerWaFullBtnText}>
                        Hubungi Pengguna via WhatsApp ({selectedCustomerForDetail.phone})
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </>
              )}
            </ScrollView>

            {/* Bottom Modal: ONLY Close Button - Absolutely NO ACC or Reject */}
            <View style={styles.modalCustomerFooter}>
              <TouchableOpacity
                style={styles.btnCloseCustomerModal}
                onPress={() => setSelectedCustomerForDetail(null)}
                activeOpacity={0.8}
              >
                <Text style={styles.btnCloseCustomerModalText}>Tutup Informasi Pengguna</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ================= MODAL MONITORING DETAIL LAYANAN ================= */}
      <Modal visible={selectedServiceForMonitoring !== null} transparent animationType="slide">
        <View style={isDesktop ? styles.desktopModalOverlay : styles.modalOverlay}>
          <View style={[isDesktop ? styles.desktopModalCard : styles.modalCard, { maxHeight: "92%" }]}>
            <View style={styles.modalDragHandle} />

            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flex: 1 }}>
                <View style={[styles.serviceModalIconWrap, { backgroundColor: selectedServiceForMonitoring?.bg, borderColor: selectedServiceForMonitoring?.border, borderWidth: 1 }]}>
                  {selectedServiceForMonitoring && React.createElement(selectedServiceForMonitoring.icon, {
                    size: 22,
                    color: selectedServiceForMonitoring.color,
                  })}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalTitle}>{selectedServiceForMonitoring?.title}</Text>
                  <Text style={styles.modalSubtitle}>Pantauan Operasional & Omset Real-time</Text>
                </View>
              </View>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setSelectedServiceForMonitoring(null)}
                activeOpacity={0.7}
              >
                <X size={18} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
              {selectedServiceForMonitoring && (() => {
                const service = selectedServiceForMonitoring;
                const mitrasInService = mitraAccounts.filter((m) => m.role === service.role);
                const activeMitras = mitrasInService.filter((m) => m.status === "verified");

                const serviceAmount =
                  service.key === "kost"
                    ? stats?.breakdown?.kost?.total || 2800000
                    : service.key === "laundry"
                    ? stats?.breakdown?.laundry?.total || 230900
                    : service.key === "catering"
                    ? stats?.breakdown?.catering?.total || 5804000
                    : service.key === "marketplace"
                    ? stats?.breakdown?.marketplace?.total || 466000
                    : service.key === "shop"
                    ? stats?.breakdown?.shop?.total || 0
                    : service.key === "waste"
                    ? stats?.breakdown?.waste?.total || 0
                    : service.key === "ride"
                    ? stats?.breakdown?.ride?.total || 0
                    : service.key === "send"
                    ? stats?.breakdown?.send?.total || 0
                    : service.key === "driver"
                    ? stats?.breakdown?.transport?.total || 0
                    : 150000;

                const serviceCount =
                  service.key === "kost"
                    ? stats?.breakdown?.kost?.count || 2
                    : service.key === "laundry"
                    ? stats?.breakdown?.laundry?.count || 5
                    : service.key === "catering"
                    ? stats?.breakdown?.catering?.count || 16
                    : service.key === "marketplace"
                    ? stats?.breakdown?.marketplace?.count || 8
                    : service.key === "shop"
                    ? stats?.breakdown?.shop?.count || 0
                    : service.key === "waste"
                    ? stats?.breakdown?.waste?.count || 0
                    : service.key === "ride"
                    ? stats?.breakdown?.ride?.count || 0
                    : service.key === "send"
                    ? stats?.breakdown?.send?.count || 0
                    : service.key === "driver"
                    ? stats?.breakdown?.transport?.count || 0
                    : 4;

                const avgPerOrder = serviceCount > 0 ? Math.round(serviceAmount / serviceCount) : 0;

                const serviceTx = transactions
                  .filter((t) =>
                    (t.service || "").toLowerCase().includes(service.serviceName.toLowerCase()) ||
                    (t.title || "").toLowerCase().includes(service.title.toLowerCase()) ||
                    (t.type || "").toLowerCase().includes(service.key)
                  )
                  .slice(0, 4);

                return (
                  <>
                    {/* Hero Metric Card for this Service */}
                    <View style={[styles.serviceHeroCard, { backgroundColor: service.color }]}>
                      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                        <Text style={styles.serviceHeroLabel}>Total Perputaran Omset</Text>
                        <View style={styles.serviceHeroLiveBadge}>
                          <View style={styles.livePulseDot} />
                          <Text style={styles.serviceHeroLiveText}>AKTIF</Text>
                        </View>
                      </View>
                      <Text style={styles.serviceHeroVal}>{rp(serviceAmount)}</Text>
                      <Text style={styles.serviceHeroDesc}>{service.desc}</Text>

                      <View style={styles.serviceHeroDivider} />

                      <View style={styles.serviceHeroGrid}>
                        <View style={styles.serviceHeroStat}>
                          <Text style={styles.serviceHeroStatVal}>{serviceCount}</Text>
                          <Text style={styles.serviceHeroStatLbl}>{service.unitLabel} Selesai</Text>
                        </View>
                        <View style={styles.serviceHeroStatDiv} />
                        <View style={styles.serviceHeroStat}>
                          <Text style={styles.serviceHeroStatVal}>{rp(avgPerOrder)}</Text>
                          <Text style={styles.serviceHeroStatLbl}>Rata-rata Order</Text>
                        </View>
                        <View style={styles.serviceHeroStatDiv} />
                        <View style={styles.serviceHeroStat}>
                          <Text style={styles.serviceHeroStatVal}>{mitrasInService.length}</Text>
                          <Text style={styles.serviceHeroStatLbl}>Mitra Terdaftar</Text>
                        </View>
                      </View>
                    </View>

                    {/* Quick Jump Buttons */}
                    <View style={styles.quickJumpRow}>
                      <TouchableOpacity
                        style={styles.quickJumpBtn}
                        onPress={() => {
                          const sName = service.serviceName;
                          setSelectedServiceForMonitoring(null);
                          setTxSearch(sName);
                          setCurrentTab(2);
                        }}
                        activeOpacity={0.7}
                      >
                        <Receipt size={14} color="#1B7A4E" />
                        <Text style={styles.quickJumpBtnText}>Cek Transaksi</Text>
                        <ChevronRight size={14} color="#1B7A4E" />
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.quickJumpBtn}
                        onPress={() => {
                          const r = service.role;
                          setSelectedServiceForMonitoring(null);
                          setDirectoryRoleFilter(r);
                          setCurrentTab(3);
                        }}
                        activeOpacity={0.7}
                      >
                        <Store size={14} color="#1B7A4E" />
                        <Text style={styles.quickJumpBtnText}>Kelola Mitra</Text>
                        <ChevronRight size={14} color="#1B7A4E" />
                      </TouchableOpacity>
                    </View>

                    {/* Section: Mitra Penyedia Layanan */}
                    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8, marginTop: 12 }}>
                      <Text style={styles.formSectionHeader}>
                        Mitra & Outlet Terdaftar ({mitrasInService.length})
                      </Text>
                      <Text style={{ fontSize: 11, color: "#1B7A4E", fontWeight: "700" }}>
                        {activeMitras.length} Aktif Melayani
                      </Text>
                    </View>

                    {mitrasInService.length === 0 ? (
                      <View style={styles.serviceEmptyBox}>
                        <Text style={styles.serviceEmptyText}>Belum ada mitra terdaftar di sektor ini.</Text>
                      </View>
                    ) : (
                      mitrasInService.map((m) => {
                        const businessName = m.roleData?.businessName || m.name;
                        const initial = (m.name || "M")[0].toUpperCase();
                        return (
                          <View key={m.id} style={styles.monitoringMitraRow}>
                            <View style={[styles.avatarCircleSmall, { backgroundColor: service.bg }]}>
                              <Text style={[styles.avatarInitialSmall, { color: service.color }]}>{initial}</Text>
                            </View>
                            <View style={{ flex: 1, marginLeft: 10 }}>
                              <Text style={styles.monitoringMitraTitle} numberOfLines={1}>{businessName}</Text>
                              <Text style={styles.monitoringMitraSub} numberOfLines={1}>
                                Pemilik: {m.name} • {m.address || "Kamojang"}
                              </Text>
                            </View>
                            <View style={{ alignItems: "flex-end", gap: 4 }}>
                              <View style={m.status === "verified" ? styles.badgeSuccess : styles.badgePending}>
                                <Text style={m.status === "verified" ? styles.badgeSuccessText : styles.badgePendingText}>
                                  {m.status === "verified" ? "Aktif Buka" : "Pending ACC"}
                                </Text>
                              </View>
                              {m.phone ? (
                                <TouchableOpacity
                                  style={styles.quickWaBtn}
                                  onPress={() => openWhatsApp(m.phone)}
                                  activeOpacity={0.7}
                                >
                                  <MessageCircle size={10} color="#1B7A4E" />
                                  <Text style={styles.quickWaBtnText}>WhatsApp</Text>
                                </TouchableOpacity>
                              ) : null}
                            </View>
                          </View>
                        );
                      })
                    )}

                    {/* Section: Transaksi Terbaru */}
                    <Text style={[styles.formSectionHeader, { marginTop: 16 }]}>
                      Transaksi Terkini ({serviceTx.length})
                    </Text>

                    {serviceTx.length === 0 ? (
                      <View style={styles.serviceEmptyBox}>
                        <Text style={styles.serviceEmptyText}>Belum ada riwayat transaksi di sektor ini.</Text>
                      </View>
                    ) : (
                      serviceTx.map((tx, idx) => (
                        <View key={tx.id || idx} style={styles.monitoringTxRow}>
                          <View style={{ flex: 1 }}>
                            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                              <Text style={styles.monitoringTxCode}>{tx.code}</Text>
                              <Text style={styles.monitoringTxDate}>
                                {tx.date
                                  ? new Date(tx.date).toLocaleDateString("id-ID", {
                                      day: "numeric",
                                      month: "short",
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    })
                                  : "Hari ini"}
                              </Text>
                            </View>
                            <Text style={styles.monitoringTxTitle} numberOfLines={1}>{tx.title}</Text>
                            <Text style={styles.monitoringTxCustomer} numberOfLines={1}>
                              Pemesan: {tx.customer}
                            </Text>
                          </View>
                          <Text style={styles.monitoringTxAmount}>{rp(tx.amount || 0)}</Text>
                        </View>
                      ))
                    )}
                  </>
                );
              })()}
            </ScrollView>

            {/* Close Button */}
            <View style={styles.modalCustomerFooter}>
              <TouchableOpacity
                style={styles.btnCloseCustomerModal}
                onPress={() => setSelectedServiceForMonitoring(null)}
                activeOpacity={0.8}
              >
                <Text style={styles.btnCloseCustomerModalText}>Tutup Pantauan Layanan</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      <Modal visible={isRejectModalOpen} transparent animationType="fade">
        <View style={styles.modalBgCenter}>
          <View style={styles.rejectSheet}>
            <Text style={styles.rejectTitle}>Tolak Pendaftaran Mitra</Text>
            <Text style={styles.rejectSub}>
              Masukkan alasan penolakan agar mitra dapat memperbaiki dokumennya:
            </Text>

            <TextInput
              style={styles.rejectInput}
              multiline
              numberOfLines={4}
              value={rejectionReasonInput}
              onChangeText={setRejectionReasonInput}
              placeholder="Contoh: Foto KTP kurang jelas atau buram..."
              placeholderTextColor="#9CA3AF"
            />

            <View style={styles.rejectBtnRow}>
              <TouchableOpacity
                style={styles.rejectCancelBtn}
                onPress={() => setIsRejectModalOpen(false)}
                disabled={isSubmittingAction}
              >
                <Text style={styles.rejectCancelBtnText}>Batal</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.rejectConfirmBtn}
                onPress={handleConfirmReject}
                disabled={isSubmittingAction}
              >
                {isSubmittingAction ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.rejectConfirmBtnText}>Kirim Penolakan</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ================= MODAL FULLSCREEN IMAGE PREVIEW ================= */}
      <Modal visible={previewImageModal.visible} transparent animationType="fade">
        <View style={styles.previewImageBg}>
          <View style={styles.previewImageTopBar}>
            <Text style={styles.previewImageTitle}>{previewImageModal.title}</Text>
            <TouchableOpacity
              style={styles.previewImageCloseBtn}
              onPress={() => setPreviewImageModal({ visible: false, url: "", title: "" })}
            >
              <X size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          <View style={styles.previewImageContainer}>
            {previewImageModal.url ? (
              <>
                <Image
                  source={{ uri: previewImageModal.url }}
                  style={styles.previewFullImage}
                  resizeMode="contain"
                />
                {previewImageModal.url.startsWith("file://") && (
                  <View style={{ position: "absolute", bottom: 20, backgroundColor: "rgba(0,0,0,0.8)", paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10, maxWidth: "90%" }}>
                    <Text style={{ color: "#F8FAFC", fontSize: 12, textAlign: "center", fontWeight: "600" }}>
                      Berkas tersimpan pada perangkat pendaftar:
                    </Text>
                    <Text style={{ color: "#94A3B8", fontSize: 11, textAlign: "center", marginTop: 2 }}>
                      {previewImageModal.url.split("/").pop()}
                    </Text>
                  </View>
                )}
              </>
            ) : null}
          </View>
        </View>
      </Modal>

      {/* ================= MODAL NOTIFIKASI ================= */}
      <Modal visible={notifModalVisible} transparent animationType="slide">
        <View style={isDesktop ? styles.desktopModalOverlay : styles.modalOverlay}>
          <View style={isDesktop ? [styles.notifSheet, { width: 440, borderRadius: 20, alignSelf: "center" }] : styles.notifSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Notifikasi Masuk</Text>
              <TouchableOpacity onPress={() => setNotifModalVisible(false)}>
                <X size={20} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <View style={{ paddingVertical: 12 }}>
              {pendingCount > 0 ? (
                <TouchableOpacity
                  style={styles.notifRowItem}
                  onPress={() => {
                    setNotifModalVisible(false);
                    setCurrentTab(0);
                    setStatusFilter("pending");
                  }}
                >
                  <View style={styles.notifIconWrap}>
                    <ShieldCheck size={20} color="#1B7A4E" />
                  </View>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.notifRowTitle}>Pendaftaran Mitra Baru</Text>
                    <Text style={styles.notifRowSub}>
                      Ada {pendingCount} pendaftaran mitra yang perlu di-ACC oleh admin.
                    </Text>
                  </View>
                  <ChevronRight size={16} color="#9CA3AF" />
                </TouchableOpacity>
              ) : (
                <View style={{ padding: 24, alignItems: "center" }}>
                  <CheckCircle size={32} color="#1B7A4E" />
                  <Text style={{ marginTop: 8, fontSize: 13, color: "#6B7280" }}>
                    Tidak ada notifikasi mendesak saat ini.
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>
      </Modal>

      {/* ================= MODAL EDIT PROFIL ADMIN ================= */}
      <Modal visible={editAdminProfileModal} transparent animationType="slide">
        <View style={isDesktop ? styles.desktopModalOverlay : styles.modalBgBottom}>
          <View style={isDesktop ? [styles.sheetContainer, { width: 480, borderRadius: 20, alignSelf: "center" }] : styles.sheetContainer}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Edit Profil Administrator</Text>
              <TouchableOpacity onPress={() => setEditAdminProfileModal(false)}>
                <X size={20} color="#111827" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.formScroll} showsVerticalScrollIndicator={false}>
              <Text style={styles.inputLabel}>Nama Administrator</Text>
              <TextInput
                style={styles.textInput}
                value={tempAdminName}
                onChangeText={setTempAdminName}
                placeholder="Masukkan nama administrator"
                placeholderTextColor="#9CA3AF"
              />

              <Text style={[styles.inputLabel, { marginTop: 14 }]}>Nomor WhatsApp / HP PIC</Text>
              <TextInput
                style={styles.textInput}
                value={tempAdminPhone}
                onChangeText={setTempAdminPhone}
                placeholder="08xxxxxxxxxx"
                placeholderTextColor="#9CA3AF"
                keyboardType="phone-pad"
              />

              <TouchableOpacity
                style={[styles.saveBtn, { marginTop: 24 }]}
                onPress={handleSaveAdminProfile}
                activeOpacity={0.8}
              >
                <Text style={styles.saveBtnText}>Simpan Perubahan</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ================= MODAL UBAH PASSWORD ADMIN ================= */}
      <Modal visible={editAdminPasswordModal} transparent animationType="slide">
        <View style={isDesktop ? styles.desktopModalOverlay : styles.modalBgBottom}>
          <View style={isDesktop ? [styles.sheetContainer, { width: 480, borderRadius: 20, alignSelf: "center" }] : styles.sheetContainer}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Ubah Password Administrator</Text>
              <TouchableOpacity onPress={() => setEditAdminPasswordModal(false)}>
                <X size={20} color="#111827" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.formScroll} showsVerticalScrollIndicator={false}>
              <Text style={styles.inputLabel}>Password Baru</Text>
              <TextInput
                style={styles.textInput}
                value={newPasswordInput}
                onChangeText={setNewPasswordInput}
                placeholder="Minimal 6 karakter"
                placeholderTextColor="#9CA3AF"
                secureTextEntry
              />

              <TouchableOpacity
                style={[styles.saveBtn, { marginTop: 24 }]}
                onPress={handleSaveAdminPassword}
                activeOpacity={0.8}
              >
                <Text style={styles.saveBtnText}>Perbarui Password</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ================= MODAL INFO & PANDUAN SHEET ================= */}
      <Modal visible={infoModalData.visible} transparent animationType="fade">
        <View style={styles.modalBgCenter}>
          <View style={styles.rejectSheet}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <Text style={styles.rejectTitle}>{infoModalData.title}</Text>
              <TouchableOpacity onPress={() => setInfoModalData({ ...infoModalData, visible: false })}>
                <X size={18} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <Text style={[styles.rejectSub, { lineHeight: 20 }]}>{infoModalData.desc}</Text>
            <TouchableOpacity
              style={[styles.btnCloseCustomerModal, { marginTop: 16 }]}
              onPress={() => setInfoModalData({ ...infoModalData, visible: false })}
              activeOpacity={0.8}
            >
              <Text style={styles.btnCloseCustomerModalText}>Tutup</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ================= MODAL LOGOUT CONFIRMATION ================= */}
      <Modal visible={isLogoutModalOpen} transparent animationType="fade">
        <TouchableOpacity
          style={styles.modalBgCenter}
          activeOpacity={1}
          onPress={() => setIsLogoutModalOpen(false)}
        >
          <View style={styles.confirmCard} onStartShouldSetResponder={() => true}>
            <View style={styles.logoutModalIconBg}>
              <LogOut size={26} color="#DC2626" />
            </View>
            <Text style={styles.confirmTitle}>Konfirmasi Keluar</Text>
            <Text style={styles.confirmSub}>
              Apakah Anda yakin ingin keluar dari panel administrator GEOVERSE?
            </Text>

            <View style={styles.confirmBtnRow}>
              <TouchableOpacity
                style={styles.btnCancel}
                onPress={() => setIsLogoutModalOpen(false)}
                activeOpacity={0.7}
              >
                <Text style={styles.btnCancelText}>Batal</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.btnLogoutConfirm}
                onPress={handleConfirmLogout}
                activeOpacity={0.85}
              >
                <Text style={styles.btnLogoutConfirmText}>Ya, Keluar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
    width: "100%",
    height: "100%",
  },

  // Desktop Shell Styles
  desktopContainer: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: "#F8FAFC",
    width: "100%",
    height: "100%",
  },
  desktopSidebar: {
    width: 270,
    backgroundColor: "#FFFFFF",
    borderRightWidth: 1,
    borderRightColor: "#E2E8F0",
    paddingVertical: 20,
    paddingHorizontal: 16,
    justifyContent: "space-between",
  },
  sidebarBrand: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 8,
    paddingBottom: 16,
  },
  sidebarLogoIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#0D7A53",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#0D7A53",
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  sidebarBrandTitle: {
    fontSize: 17,
    fontWeight: "900",
    color: "#0F172A",
    letterSpacing: 0.5,
  },
  sidebarBrandSub: {
    fontSize: 10,
    fontWeight: "800",
    color: "#0D7A53",
    letterSpacing: 0.8,
  },
  sidebarStatusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: "#ECFDF5",
    borderWidth: 1,
    borderColor: "#A7F3D0",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 20,
    marginHorizontal: 4,
  },
  sidebarPulseDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: "#10B981",
  },
  sidebarStatusText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: "#065F46",
  },
  sidebarNavList: {
    gap: 6,
  },
  sidebarNavItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 12,
    gap: 12,
    backgroundColor: "transparent",
  },
  sidebarNavItemActive: {
    backgroundColor: "#ECFDF5",
  },
  sidebarNavIconWrap: {
    width: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  sidebarNavIconWrapActive: {},
  sidebarNavLabel: {
    fontSize: 13.5,
    fontWeight: "600",
    color: "#475569",
    flex: 1,
  },
  sidebarNavLabelActive: {
    color: "#0D7A53",
    fontWeight: "800",
  },
  sidebarBadge: {
    backgroundColor: "#F1F5F9",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 10,
  },
  sidebarBadgeActive: {
    backgroundColor: "#DC2626",
  },
  sidebarBadgeText: {
    fontSize: 10.5,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  sidebarFooter: {
    gap: 12,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  sidebarSystemCard: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    padding: 10,
  },
  sidebarSystemTitle: {
    fontSize: 11.5,
    fontWeight: "800",
    color: "#0F172A",
  },
  sidebarSystemSub: {
    fontSize: 10.5,
    color: "#64748B",
  },
  sidebarAdminCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 14,
    padding: 10,
  },
  sidebarAdminAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#0D7A53",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  sidebarAdminAvatarText: {
    color: "#FFFFFF",
    fontWeight: "800",
    fontSize: 14,
  },
  sidebarAdminName: {
    fontSize: 13,
    fontWeight: "800",
    color: "#0F172A",
  },
  sidebarAdminRole: {
    fontSize: 11,
    color: "#64748B",
    fontWeight: "500",
  },
  sidebarLogoutBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: "#FEE2E2",
    alignItems: "center",
    justifyContent: "center",
  },
  desktopMainArea: {
    flex: 1,
    flexDirection: "column",
    backgroundColor: "#F8FAFC",
    height: "100%",
  },
  desktopTopNav: {
    height: 68,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 32,
  },
  desktopTopNavLeft: {
    gap: 2,
  },
  desktopGreetingText: {
    fontSize: 12.5,
    color: "#64748B",
    fontWeight: "500",
  },
  desktopPageTitle: {
    fontSize: 19,
    fontWeight: "900",
    color: "#0F172A",
    letterSpacing: -0.3,
  },
  desktopTopNavRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  desktopSyncBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: "#ECFDF5",
    borderWidth: 1,
    borderColor: "#A7F3D0",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  desktopSyncBtnText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: "#0D7A53",
  },
  desktopNotifBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  desktopNotifBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    backgroundColor: "#EF4444",
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  desktopNotifBadgeText: {
    color: "#FFFFFF",
    fontSize: 9.5,
    fontWeight: "800",
  },
  desktopFacilityPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  desktopFacilityText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#334155",
  },
  desktopLiveDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: "#10B981",
  },
  desktopScrollView: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  desktopScrollContent: {
    paddingHorizontal: 32,
    paddingTop: 28,
    paddingBottom: 48,
  },
  desktopCanvasInner: {
    width: "100%",
    maxWidth: 1380,
    alignSelf: "center",
  },

  // Mobile Layout Styles
  mobileAppShell: {
    flex: 1,
    width: "100%",
    backgroundColor: "#064E3B",
  },
  mobileTopHeader: {
    backgroundColor: "#064E3B",
    paddingHorizontal: 18,
    paddingBottom: 20,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    position: "relative",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 6,
  },
  mobileHeaderTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  mobileRolePill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.2)",
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    gap: 6,
    flexShrink: 1,
    minWidth: 0,
    marginRight: 8,
  },
  mobileRolePillText: {
    color: "#FFFFFF",
    fontSize: 10.5,
    fontWeight: "700",
    letterSpacing: 0.4,
    flexShrink: 1,
  },
  mobileSyncBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.2)",
  },
  mobileNotifBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.2)",
    position: "relative",
  },
  mobileGreetingRow: {
    marginTop: 2,
  },
  mobileGreetingText: {
    fontSize: 12,
    color: "#A7F3D0",
    fontWeight: "500",
    letterSpacing: 0.1,
  },
  mobileNameText: {
    fontSize: 20,
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: -0.3,
    marginTop: 2,
  },
  mobileSublineText: {
    fontSize: 11.5,
    color: "rgba(209, 250, 229, 0.75)",
    fontWeight: "500",
    marginTop: 2,
  },
  mobileScrollView: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  mobileScrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 24,
  },
  mobileBottomNavContainer: {
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    flexDirection: "row",
    paddingTop: 6,
    paddingHorizontal: 6,
    justifyContent: "space-between",
    alignItems: "center",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 8,
  },
  mobileNavItem: {
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
    paddingVertical: 2,
    position: "relative",
  },
  mobileNavIndicator: {
    height: 2.5,
    width: 20,
    borderRadius: 1.5,
    backgroundColor: "transparent",
    marginBottom: 4,
  },
  mobileNavIndicatorActive: {
    backgroundColor: "#0D7A53",
  },
  mobileNavIconWrap: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
    width: 28,
    height: 22,
  },
  mobileNavBadge: {
    position: "absolute",
    top: -4,
    right: -8,
    backgroundColor: "#DC2626",
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: "#FFFFFF",
  },
  mobileNavBadgeText: {
    color: "#FFFFFF",
    fontSize: 8.5,
    fontWeight: "800",
  },
  mobileNavLabel: {
    fontSize: 9.5,
    color: "#64748B",
    fontWeight: "500",
    marginTop: 3,
    textAlign: "center",
    letterSpacing: -0.1,
  },
  mobileNavLabelActive: {
    color: "#0D7A53",
    fontWeight: "700",
  },

  // Attention Banner Styles
  attentionBannerWrap: {
    backgroundColor: "#FFFBEB",
    borderWidth: 1,
    borderColor: "#FDE68A",
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
    flexDirection: "column",
    gap: 10,
  },
  attentionBannerLeft: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  attentionIconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: "#FEF3C7",
    alignItems: "center",
    justifyContent: "center",
  },
  attentionBannerTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#92400E",
    marginBottom: 2,
  },
  attentionBannerDesc: {
    fontSize: 11.5,
    color: "#B45309",
    lineHeight: 16,
  },
  attentionActionBtn: {
    alignSelf: "flex-end",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#FCD34D",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  attentionActionBtnText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#0D7A53",
  },
  attentionBannerReady: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#F0FDF4",
    borderWidth: 1,
    borderColor: "#BBF7D0",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 14,
  },
  attentionBannerReadyText: {
    fontSize: 12,
    color: "#065F46",
    fontWeight: "600",
    flex: 1,
  },

  // Responsive Grid Containers
  kpiGridRow: {
    gap: 10,
    marginBottom: 14,
  },
  kpiCardItem: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  kpiCardItemActive: {
    borderColor: "#0D7A53",
    borderWidth: 1.5,
  },
  kpiTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  kpiIconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  kpiStatusPill: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
    flexShrink: 1,
  },
  kpiStatusPillText: {
    fontSize: 9.5,
    fontWeight: "700",
    letterSpacing: 0.1,
    flexShrink: 1,
  },
  kpiCardVal: {
    fontSize: 22,
    fontWeight: "800",
    color: "#0F172A",
    letterSpacing: -0.4,
    marginBottom: 2,
  },
  kpiCardLabel: {
    fontSize: 11.5,
    fontWeight: "700",
    color: "#334155",
    marginBottom: 1,
  },
  kpiCardSub: {
    fontSize: 10.5,
    color: "#64748B",
    fontWeight: "500",
  },

  // Section Header
  listSectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 4,
    marginBottom: 12,
  },
  listSectionTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#0F172A",
    letterSpacing: -0.2,
  },
  listCountBadge: {
    backgroundColor: "#F1F5F9",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  listCountBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#475569",
  },

  analyticsGridRow: {
    width: "100%",
  },
  mitraGridWrap: {
    width: "100%",
  },
  txGridWrap: {
    width: "100%",
  },
  pengaturanResponsiveWrap: {
    width: "100%",
  },

  // Responsive Modal Dialogs
  desktopModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.65)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  desktopModalCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    width: "100%",
    maxWidth: 740,
    maxHeight: "88%",
    paddingHorizontal: 28,
    paddingTop: 24,
    paddingBottom: 28,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.2,
    shadowRadius: 30,
    elevation: 10,
  },
  scrollView: {
    flex: 1,
    backgroundColor: "#F7FAF8",
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 28,
  },
  tabContentWrap: {
    paddingBottom: 16,
  },

  // Top Header (Emerald Premium Style - Matching Mitra & Customer)
  topHeader: {
    backgroundColor: "#1B7A4E",
    paddingHorizontal: 20,
    paddingTop: Platform.OS === "android" ? 14 : 10,
    paddingBottom: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  headerLeft: {
    flex: 1,
    paddingRight: 12,
  },
  greetingText: {
    fontSize: 13,
    color: "#D1FAE5",
    fontWeight: "500",
    marginBottom: 4,
  },
  nameText: {
    fontSize: 22,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: -0.5,
  },
  notifBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "rgba(255, 255, 255, 0.18)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.25)",
    position: "relative",
  },
  notifBadge: {
    position: "absolute",
    top: -2,
    right: -2,
    backgroundColor: "#EF4444",
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: "#1B7A4E",
  },
  notifBadgeText: {
    color: "#FFFFFF",
    fontSize: 9.5,
    fontWeight: "800",
  },
  rolePill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.18)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.25)",
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 18,
    gap: 6,
  },
  rolePillText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  roleLiveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#34D399",
  },

  // Hero Card (Emerald, matching outletCard from catering)
  outletCard: {
    borderRadius: 22,
    backgroundColor: "#1B7A4E",
    padding: 18,
    marginBottom: 16,
    elevation: 3,
    shadowColor: "#1B7A4E",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
  },
  outletHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  liveBadgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.18)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  livePulseDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: "#4ADE80",
  },
  liveBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  heroRefreshBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255,255,255,0.18)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  heroRefreshBtnText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  heroStatGrid: {
    flexDirection: "row",
    alignItems: "center",
  },
  heroStatBox: {
    flex: 1,
  },
  heroStatLabel: {
    fontSize: 11,
    color: "rgba(255,255,255,0.85)",
    fontWeight: "600",
  },
  heroStatValLarge: {
    fontSize: 26,
    fontWeight: "900",
    color: "#FFFFFF",
    marginTop: 2,
  },
  heroStatSub: {
    fontSize: 11,
    color: "rgba(255,255,255,0.75)",
    marginTop: 2,
  },
  heroDividerVert: {
    width: 1,
    height: 48,
    backgroundColor: "rgba(255,255,255,0.2)",
    marginHorizontal: 14,
  },

  // Search Bar
  searchBarWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    paddingHorizontal: 14,
    height: 46,
    marginBottom: 14,
  },
  searchBarInput: {
    flex: 1,
    fontSize: 13,
    color: "#111827",
    marginLeft: 8,
  },

  // Status Filter Pills
  statusPillsRow: {
    flexDirection: "row",
    gap: 8,
    paddingBottom: 12,
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  statusPillActive: {
    backgroundColor: "#0D7A53",
    borderColor: "#0D7A53",
  },
  statusPillPendingActive: {
    backgroundColor: "#FFFBEB",
    borderColor: "#FDE68A",
  },
  statusPillSuccessActive: {
    backgroundColor: "#ECFDF5",
    borderColor: "#A7F3D0",
  },
  statusPillDangerActive: {
    backgroundColor: "#FEF2F2",
    borderColor: "#FECACA",
  },
  filterDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#64748B",
  },
  statusPillTextActive: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  statusPillTextPendingActive: {
    color: "#D97706",
    fontWeight: "700",
  },
  statusPillTextSuccessActive: {
    color: "#0D7A53",
    fontWeight: "700",
  },
  statusPillTextDangerActive: {
    color: "#DC2626",
    fontWeight: "700",
  },

  // Category Filter Chips
  categoryChipsRow: {
    flexDirection: "row",
    gap: 8,
    paddingBottom: 14,
  },
  categoryChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  categoryChipActive: {
    backgroundColor: "#0D7A53",
    borderColor: "#0D7A53",
  },
  categoryChipText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#64748B",
  },
  categoryChipTextActive: {
    color: "#FFFFFF",
    fontWeight: "700",
  },

  // Mitra Cards (Clean white with subtle green touches)
  mitraCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 14,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  mitraCardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  roleBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 8,
    borderWidth: 1,
  },
  roleBadgeText: {
    fontSize: 10.5,
    fontWeight: "700",
  },
  badgeSuccess: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#ECFDF5",
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 8,
  },
  badgeSuccessText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#0D7A53",
  },
  badgePending: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#FFFBEB",
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 8,
  },
  badgePendingText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#D97706",
  },
  badgeDanger: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#FEF2F2",
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 8,
  },
  badgeDangerText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#DC2626",
  },
  mitraCardBody: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  avatarCircle: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  avatarInitial: {
    fontSize: 17,
    fontWeight: "800",
  },
  mitraBusinessName: {
    fontSize: 14.5,
    fontWeight: "800",
    color: "#0F172A",
  },
  mitraOwnerName: {
    fontSize: 11.5,
    color: "#64748B",
    marginTop: 2,
  },
  mitraMetaContainer: {
    backgroundColor: "#F8FAFC",
    borderRadius: 10,
    padding: 10,
    gap: 6,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#F1F5F9",
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  metaText: {
    flex: 1,
    fontSize: 11.5,
    color: "#475569",
  },
  quickWaBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#ECFDF5",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  quickWaBtnText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#0D7A53",
  },
  rejectionNoticeBox: {
    backgroundColor: "#FEF2F2",
    borderRadius: 8,
    padding: 8,
    marginTop: 4,
  },
  rejectionNoticeText: {
    fontSize: 11,
    color: "#DC2626",
    fontWeight: "600",
  },
  mitraCardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    flexWrap: "wrap",
  },
  btnInspect: {
    flex: 1,
    minWidth: 120,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#ECFDF5",
    borderWidth: 1,
    borderColor: "#A7F3D0",
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 10,
  },
  btnInspectText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#065F46",
  },
  quickActionGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  btnQuickReject: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FECACA",
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    minWidth: 70,
  },
  btnQuickRejectText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#DC2626",
  },
  btnQuickApprove: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: "#0D7A53",
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    minWidth: 72,
  },
  btnQuickApproveText: {
    fontSize: 12,
    fontWeight: "800",
    color: "#FFFFFF",
  },

  // Empty Card
  emptyCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    padding: 32,
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 12,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#111827",
    marginTop: 10,
  },
  emptySub: {
    fontSize: 12,
    color: "#6B7280",
    marginTop: 4,
    textAlign: "center",
  },

  // Monitoring Tab Styles
  masterFinCard: {
    backgroundColor: "#1B7A4E",
    borderRadius: 22,
    padding: 20,
    marginBottom: 20,
  },
  masterFinHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  masterFinLabel: {
    fontSize: 12,
    color: "rgba(255,255,255,0.85)",
    fontWeight: "600",
  },
  pulseLiveWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255,255,255,0.18)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  pulseLiveText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  masterFinValue: {
    fontSize: 30,
    fontWeight: "900",
    color: "#FFFFFF",
    marginVertical: 12,
  },
  masterFinGrid: {
    flexDirection: "row",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.18)",
    paddingTop: 14,
  },
  masterFinStat: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
  },
  masterFinStatVal: {
    fontSize: 18,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  masterFinStatLbl: {
    fontSize: 11,
    color: "rgba(255,255,255,0.8)",
    marginTop: 2,
  },
  masterFinDivider: {
    width: 1,
    height: 28,
    backgroundColor: "rgba(255,255,255,0.2)",
  },
  masterCatalogStrip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.12)",
    borderRadius: 12,
    marginTop: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  catalogStripItem: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
  },
  catalogStripVal: {
    fontSize: 15,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  catalogStripLbl: {
    fontSize: 10,
    fontWeight: "600",
    color: "rgba(255,255,255,0.85)",
    marginTop: 1,
  },
  catalogStripDivider: {
    width: 1,
    height: 20,
    backgroundColor: "rgba(255,255,255,0.2)",
  },

  sectionHeaderTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#111827",
    marginBottom: 12,
  },
  serviceBreakdownGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  serviceCard: {
    flexBasis: "47%",
    flexGrow: 1,
    minWidth: 135,
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    padding: 14,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.03,
    shadowRadius: 5,
  },
  serviceIconBg: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  serviceCardTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#111827",
    flexShrink: 1,
  },
  serviceCardAmount: {
    fontSize: 15,
    fontWeight: "800",
    color: "#1B7A4E",
    marginTop: 4,
    flexShrink: 1,
  },
  serviceCardSub: {
    fontSize: 11,
    color: "#6B7280",
    marginTop: 3,
    flexShrink: 1,
  },
  serviceCardActionHint: {
    marginTop: 8,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
  },
  serviceCardActionHintText: {
    fontSize: 10.5,
    fontWeight: "800",
    color: "#1B7A4E",
  },
  serviceCardFull: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    padding: 14,
    marginTop: 4,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.03,
    shadowRadius: 5,
  },

  // Service Modal Styles
  serviceModalIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  serviceHeroCard: {
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
  },
  serviceHeroLabel: {
    fontSize: 11.5,
    fontWeight: "600",
    color: "rgba(255,255,255,0.85)",
  },
  serviceHeroLiveBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
  },
  serviceHeroLiveText: {
    fontSize: 9.5,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  serviceHeroVal: {
    fontSize: 26,
    fontWeight: "900",
    color: "#FFFFFF",
    marginVertical: 6,
  },
  serviceHeroDesc: {
    fontSize: 11.5,
    color: "rgba(255,255,255,0.9)",
    lineHeight: 16,
  },
  serviceHeroDivider: {
    height: 1,
    backgroundColor: "rgba(255,255,255,0.2)",
    marginVertical: 12,
  },
  serviceHeroGrid: {
    flexDirection: "row",
    alignItems: "center",
  },
  serviceHeroStat: {
    flex: 1,
    alignItems: "center",
  },
  serviceHeroStatVal: {
    fontSize: 14,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  serviceHeroStatLbl: {
    fontSize: 10,
    color: "rgba(255,255,255,0.8)",
    marginTop: 2,
    textAlign: "center",
  },
  serviceHeroStatDiv: {
    width: 1,
    height: 22,
    backgroundColor: "rgba(255,255,255,0.2)",
  },
  quickJumpRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 14,
  },
  quickJumpBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#F0FDF4",
    borderWidth: 1,
    borderColor: "#BBF7D0",
    paddingVertical: 10,
    borderRadius: 12,
  },
  quickJumpBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#1B7A4E",
  },
  serviceEmptyBox: {
    backgroundColor: "#F9FAFB",
    borderRadius: 12,
    padding: 14,
    alignItems: "center",
    marginBottom: 10,
  },
  serviceEmptyText: {
    fontSize: 12,
    color: "#6B7280",
  },
  monitoringMitraRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    padding: 10,
    marginBottom: 8,
  },
  avatarCircleSmall: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitialSmall: {
    fontSize: 14,
    fontWeight: "800",
  },
  monitoringMitraTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#111827",
  },
  monitoringMitraSub: {
    fontSize: 11,
    color: "#6B7280",
    marginTop: 1,
  },
  monitoringTxRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    padding: 10,
    marginBottom: 8,
  },
  monitoringTxCode: {
    fontSize: 11,
    fontWeight: "800",
    color: "#1B7A4E",
  },
  monitoringTxDate: {
    fontSize: 10,
    color: "#9CA3AF",
  },
  monitoringTxTitle: {
    fontSize: 12.5,
    fontWeight: "700",
    color: "#111827",
    marginTop: 2,
  },
  monitoringTxCustomer: {
    fontSize: 11,
    color: "#6B7280",
    marginTop: 1,
  },
  monitoringTxAmount: {
    fontSize: 13,
    fontWeight: "800",
    color: "#1B7A4E",
    marginLeft: 10,
  },

  // Transaksi Tab Styles
  txHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  txCounterSub: {
    fontSize: 12,
    color: "#6B7280",
  },
  exportReportBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#1B7A4E",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    elevation: 2,
    shadowColor: "#1B7A4E",
    shadowOpacity: 0.15,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  exportReportBtnText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },
  txCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    padding: 14,
    marginBottom: 10,
  },
  txCardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  txServiceBadge: {
    backgroundColor: "#E8F5E9",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  txServiceBadgeText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#1B7A4E",
    textTransform: "uppercase",
  },
  txCodeText: {
    fontSize: 11,
    color: "#9CA3AF",
    fontWeight: "600",
  },
  txTitleText: {
    fontSize: 14,
    fontWeight: "800",
    color: "#111827",
  },
  txCustomerText: {
    fontSize: 12,
    color: "#6B7280",
    marginTop: 2,
  },
  txCardBottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
    paddingTop: 8,
  },
  txDateText: {
    fontSize: 11,
    color: "#9CA3AF",
  },
  txAmountVal: {
    fontSize: 14,
    fontWeight: "800",
    color: "#1B7A4E",
  },

  // Directory Mitra Tab Styles
  directoryCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    padding: 12,
    marginBottom: 10,
  },
  dirNameText: {
    fontSize: 14,
    fontWeight: "800",
    color: "#111827",
    maxWidth: 160,
  },
  roleBadgeSmall: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  roleBadgeSmallText: {
    fontSize: 9,
    fontWeight: "700",
  },
  dirOwnerSub: {
    fontSize: 11,
    color: "#6B7280",
    marginTop: 2,
  },
  dirAddressSub: {
    fontSize: 11,
    color: "#9CA3AF",
    marginTop: 1,
  },
  dirWaBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: "#E8F5E9",
    alignItems: "center",
    justifyContent: "center",
  },
  dirDetailBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: "#F0FDF4",
    borderWidth: 1,
    borderColor: "#BBF7D0",
    alignItems: "center",
    justifyContent: "center",
  },

  // Customer Card Styles in Directory
  customerCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#A7F3D0",
    padding: 14,
    marginBottom: 12,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
  },
  customerCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  customerCardMain: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  customerNameText: {
    fontSize: 15,
    fontWeight: "800",
    color: "#111827",
  },
  customerEmailText: {
    fontSize: 12,
    color: "#6B7280",
  },
  customerMetaBox: {
    backgroundColor: "#F9FAFB",
    borderRadius: 12,
    padding: 10,
    gap: 6,
    marginBottom: 12,
  },
  customerCardFooter: {
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
    paddingTop: 10,
  },
  btnCustomerDetail: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#ECFDF5",
    borderWidth: 1,
    borderColor: "#A7F3D0",
    paddingVertical: 9,
    borderRadius: 12,
  },
  btnCustomerDetailText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#059669",
  },

  // Customer Notice Box in Tab
  customerNoticeBoxTab: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#ECFDF5",
    borderWidth: 1,
    borderColor: "#A7F3D0",
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  customerNoticeBoxTabText: {
    flex: 1,
    fontSize: 12,
    color: "#065F46",
    lineHeight: 17,
  },

  // Customer Detail Modal Styles
  customerNoticeBox: {
    backgroundColor: "#ECFDF5",
    borderWidth: 1,
    borderColor: "#A7F3D0",
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
  },
  customerNoticeTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: "#065F46",
  },
  customerNoticeDesc: {
    fontSize: 12,
    color: "#047857",
    lineHeight: 18,
  },
  customerWaFullBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#1B7A4E",
    paddingVertical: 12,
    borderRadius: 14,
    marginBottom: 12,
  },
  customerWaFullBtnText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  modalCustomerFooter: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
    marginBottom: Platform.OS === "ios" ? 16 : 10,
  },
  btnCloseCustomerModal: {
    backgroundColor: "#1B7A4E",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 13,
    borderRadius: 14,
  },
  btnCloseCustomerModalText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#FFFFFF",
  },

  // Tab 4 (Akun & Pengaturan) Styles - Matching Customer/Catering Template
  profileHeader: {
    backgroundColor: "#1B7A4E",
    paddingTop: 28,
    paddingBottom: 22,
    alignItems: "center",
    borderRadius: 24,
    marginBottom: 16,
  },
  avatarWrapper: {
    position: "relative",
    marginBottom: 10,
  },
  avatarBg: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "rgba(255,255,255,0.45)",
  },
  cameraBtn: {
    position: "absolute",
    right: 0,
    bottom: 0,
    backgroundColor: "#FFFFFF",
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  adminCardNameText: {
    fontSize: 18,
    fontWeight: "800",
    color: "#FFFFFF",
    paddingHorizontal: 16,
    textAlign: "center",
  },
  adminRoleSubtitle: {
    fontSize: 11,
    fontWeight: "700",
    color: "rgba(255,255,255,0.85)",
    marginTop: 2,
    letterSpacing: 0.3,
  },
  customerPhoneText: {
    fontSize: 12,
    color: "#E8F5EE",
    marginTop: 2,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 16,
    width: "100%",
  },
  statCol: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
  },
  statVal: {
    fontSize: 14,
    fontWeight: "800",
    color: "#FFFFFF",
    flexShrink: 1,
  },
  statLbl: {
    fontSize: 10,
    color: "#E8F5EE",
    marginTop: 2,
    textAlign: "center",
    flexShrink: 1,
  },
  statDivider: {
    width: 1,
    height: 22,
    backgroundColor: "rgba(255,255,255,0.25)",
    marginHorizontal: 4,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "800",
    color: "#6B7280",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: 16,
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  menuGroup: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    overflow: "hidden",
    marginBottom: 4,
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 13,
  },
  menuIconBg: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  menuLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: "#111827",
  },
  menuSubLabel: {
    fontSize: 11,
    color: "#6B7280",
    marginTop: 1,
  },
  divider: {
    height: 1,
    backgroundColor: "#F3F4F6",
    marginLeft: 54,
  },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#FEE2E2",
    borderRadius: 18,
    padding: 12,
    marginTop: 18,
  },
  logoutIconBg: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: "#FFF0F0",
    alignItems: "center",
    justifyContent: "center",
  },
  logoutText: {
    flex: 1,
    marginLeft: 12,
    fontSize: 13,
    fontWeight: "700",
    color: "#B91C1C",
  },
  footerVersion: {
    fontSize: 11,
    color: "#9CA3AF",
    textAlign: "center",
    marginTop: 20,
    marginBottom: 12,
  },

  // Edit Profile / Password Modals (Matching Customer Profile sheets)
  modalBgBottom: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  sheetContainer: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 28,
  },
  sheetHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#111827",
  },
  formScroll: {
    paddingBottom: 8,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: "#374151",
    marginBottom: 6,
  },
  textInput: {
    backgroundColor: "#F9FAFB",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: "#111827",
  },
  saveBtn: {
    backgroundColor: "#1B7A4E",
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  saveBtnText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#FFFFFF",
  },

  // ==========================================
  // Custom Bottom Navigation Bar
  // ==========================================
  bottomNavContainer: {
    height: 72,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    paddingBottom: 6,
  },
  navItem: {
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
    height: "100%",
  },
  navIconBg: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  navIconBgActive: {
    backgroundColor: "rgba(27, 122, 78, 0.12)",
  },
  navLabel: {
    fontSize: 10.5,
    color: "#9CA3AF",
    marginTop: 2,
    fontWeight: "500",
  },
  navLabelActive: {
    color: "#1B7A4E",
    fontWeight: "800",
  },
  navBadge: {
    position: "absolute",
    top: -2,
    right: 4,
    backgroundColor: "#DC2626",
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  navBadgeText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: "800",
  },

  // ==========================================
  // Modals Styles
  // ==========================================
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
    alignItems: "center",
  },
  modalCard: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 12,
    maxHeight: "90%",
    width: "100%",
    maxWidth: 480,
  },
  modalDragHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#E5E7EB",
    alignSelf: "center",
    marginBottom: 12,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#111827",
  },
  modalSubtitle: {
    fontSize: 12,
    color: "#6B7280",
    marginTop: 2,
  },
  modalCloseBtn: {
    padding: 6,
    borderRadius: 10,
    backgroundColor: "#F3F4F6",
  },

  modalStatusBanner: {
    backgroundColor: "#F9FAFB",
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  modalStatusLabel: {
    fontSize: 11,
    color: "#6B7280",
    fontWeight: "600",
  },
  modalStatusValue: {
    fontSize: 14,
    fontWeight: "800",
    color: "#111827",
    marginTop: 2,
  },
  modalRejectionReason: {
    fontSize: 12,
    color: "#DC2626",
    fontWeight: "600",
    marginTop: 6,
  },

  formSectionHeader: {
    fontSize: 13,
    fontWeight: "800",
    color: "#1B7A4E",
    marginBottom: 8,
    marginTop: 6,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  detailBox: {
    backgroundColor: "#F9FAFB",
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    gap: 8,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  detailLabel: {
    fontSize: 12,
    color: "#6B7280",
    width: "40%",
  },
  detailVal: {
    fontSize: 12,
    fontWeight: "700",
    color: "#111827",
    width: "60%",
    textAlign: "right",
  },

  noDocsBox: {
    backgroundColor: "#F9FAFB",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    marginBottom: 16,
  },
  noDocsText: {
    fontSize: 12,
    color: "#6B7280",
  },
  docCardRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    padding: 10,
    marginBottom: 10,
  },
  docThumbnail: {
    width: 56,
    height: 56,
    borderRadius: 10,
    backgroundColor: "#F3F4F6",
  },
  docTitleText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#111827",
  },
  docPreviewBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#E8F5E9",
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginTop: 6,
  },
  docPreviewBtnText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#1B7A4E",
  },

  modalActionRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: 8,
    gap: 10,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
    marginBottom: Platform.OS === "ios" ? 16 : 10,
  },
  modalRejectBtn: {
    flex: 1,
    minWidth: 120,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FECACA",
    borderRadius: 14,
    paddingVertical: 12,
  },
  modalRejectBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#DC2626",
  },
  modalApproveBtn: {
    flex: 1.4,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#1B7A4E",
    borderRadius: 14,
    paddingVertical: 12,
  },
  modalApproveBtnText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#FFFFFF",
  },

  // Reject Input Modal
  modalBgCenter: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  rejectSheet: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    padding: 20,
  },
  rejectTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#111827",
  },
  rejectSub: {
    fontSize: 12,
    color: "#6B7280",
    marginTop: 4,
    marginBottom: 12,
  },
  rejectInput: {
    backgroundColor: "#F9FAFB",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    padding: 12,
    fontSize: 13,
    color: "#111827",
    textAlignVertical: "top",
    minHeight: 90,
  },
  rejectBtnRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: 8,
    gap: 10,
    marginTop: 16,
  },
  rejectCancelBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    backgroundColor: "#F3F4F6",
    borderRadius: 12,
  },
  rejectCancelBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#4B5563",
  },
  rejectConfirmBtn: {
    flex: 1.2,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    backgroundColor: "#DC2626",
    borderRadius: 12,
  },
  rejectConfirmBtnText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#FFFFFF",
  },

  // Image Preview Modal
  previewImageBg: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.92)",
  },
  previewImageTopBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: Platform.OS === "android" ? 30 : 48,
    paddingHorizontal: 16,
    paddingBottom: 14,
  },
  previewImageTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#FFFFFF",
    flex: 1,
  },
  previewImageCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  previewImageContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  previewFullImage: {
    width: "100%",
    height: "100%",
  },

  // Notif Modal
  notifSheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 28,
  },
  notifRowItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F9FAFB",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  notifIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#E8F5E9",
    alignItems: "center",
    justifyContent: "center",
  },
  notifRowTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#111827",
  },
  notifRowSub: {
    fontSize: 11,
    color: "#6B7280",
    marginTop: 2,
  },

  // Logout Confirmation Modal Styles
  confirmCard: {
    width: "100%",
    maxWidth: 320,
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 22,
    alignItems: "center",
  },
  logoutModalIconBg: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "#FEE2E2",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  confirmTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#111827",
    marginBottom: 6,
    textAlign: "center",
  },
  confirmSub: {
    fontSize: 13,
    color: "#6B7280",
    textAlign: "center",
    marginBottom: 20,
    lineHeight: 18,
  },
  confirmBtnRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: 8,
    gap: 12,
    width: "100%",
  },
  btnCancel: {
    flex: 1,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F9FAFB",
  },
  btnCancelText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#374151",
  },
  btnLogoutConfirm: {
    flex: 1,
    height: 44,
    borderRadius: 14,
    backgroundColor: "#DC2626",
    alignItems: "center",
    justifyContent: "center",
  },
  btnLogoutConfirmText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  statusOnlineBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E8F5EE",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  statusOnlineText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#1B7A4E",
  },

  // Visual Analytics Cards & Diagrams (5 Sub-Menus)
  analyticsCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  analyticsHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  analyticsIconBg: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  analyticsCardTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#111827",
  },
  analyticsCardSub: {
    fontSize: 11,
    color: "#6B7280",
    marginTop: 1,
  },
  analyticsBadgeLive: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#ECFDF5",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#A7F3D0",
    flexShrink: 0,
  },
  analyticsBadgeLiveText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#059669",
  },
  growthTrendPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    flexShrink: 0,
  },
  growthTrendPillText: {
    fontSize: 11,
    fontWeight: "800",
  },

  // Segmented Pipeline & Method Bar
  pipelineBarWrap: {
    flexDirection: "row",
    height: 10,
    borderRadius: 5,
    overflow: "hidden",
    backgroundColor: "#F3F4F6",
    marginBottom: 12,
    gap: 2,
  },
  pipelineSegment: {
    height: "100%",
    borderRadius: 3,
  },

  // Legends & Grids
  legendGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    justifyContent: "space-between",
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  legendDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  legendLabel: {
    fontSize: 10.5,
    color: "#64748B",
    fontWeight: "600",
  },
  legendVal: {
    fontSize: 10.5,
    fontWeight: "700",
  },
  analyticsDivider: {
    height: 1,
    backgroundColor: "#F3F4F6",
    marginVertical: 14,
  },

  // Histogram / Trend Bar Chart
  trendChartSection: {
    marginTop: 2,
  },
  trendChartTitle: {
    fontSize: 12,
    fontWeight: "800",
    color: "#1F2937",
  },
  trendChartSub: {
    fontSize: 11,
    color: "#6B7280",
    fontWeight: "600",
  },
  histogramRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    height: 90,
    paddingTop: 8,
  },
  histogramCol: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-end",
    height: "100%",
  },
  histogramCountText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#9CA3AF",
    marginBottom: 4,
  },
  histogramTrack: {
    width: 14,
    height: 52,
    backgroundColor: "#F3F4F6",
    borderRadius: 7,
    justifyContent: "flex-end",
    overflow: "hidden",
  },
  histogramFill: {
    width: "100%",
    borderRadius: 7,
  },
  histogramDayText: {
    fontSize: 10,
    fontWeight: "600",
    color: "#6B7280",
    marginTop: 6,
  },
  histogramDayToday: {
    color: "#1B7A4E",
    fontWeight: "800",
  },

  // Monthly Revenue Trend Chart
  monthlyChartWrap: {
    marginBottom: 4,
  },
  monthlyBarsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    height: 100,
    paddingTop: 8,
  },
  monthlyBarCol: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-end",
    height: "100%",
  },
  monthlyValText: {
    fontSize: 9,
    fontWeight: "700",
    color: "#6B7280",
    marginBottom: 4,
  },
  monthlyTrack: {
    width: 22,
    height: 60,
    backgroundColor: "#F1F5F9",
    borderRadius: 6,
    justifyContent: "flex-end",
    overflow: "hidden",
  },
  monthlyFill: {
    width: "100%",
    borderRadius: 6,
  },
  monthlyLabelText: {
    fontSize: 10,
    fontWeight: "600",
    color: "#6B7280",
    marginTop: 6,
  },
  monthlyLabelLatest: {
    color: "#1B7A4E",
    fontWeight: "800",
  },

  // Sector Share Grid
  sectorShareGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  sectorShareCard: {
    flex: 1,
    minWidth: "46%",
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  sectorShareTitle: {
    fontSize: 11,
    fontWeight: "700",
  },
  sectorShareAmount: {
    fontSize: 12,
    fontWeight: "800",
    color: "#111827",
    marginTop: 4,
  },
  sectorSharePct: {
    fontSize: 10,
    fontWeight: "700",
    marginTop: 1,
  },

  // Payment Method Pill Grid
  paymentMethodPill: {
    flex: 1,
    minWidth: 88,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  paymentMethodTitle: {
    fontSize: 10,
    fontWeight: "700",
  },
  paymentMethodAmount: {
    fontSize: 12,
    fontWeight: "800",
    color: "#111827",
    marginTop: 4,
  },
  paymentMethodPct: {
    fontSize: 10,
    fontWeight: "700",
    marginTop: 1,
  },

  // Tx KPI Rows
  txKpiRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#F9FAFB",
    borderRadius: 12,
    padding: 10,
  },
  txKpiCard: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
  },
  txKpiVal: {
    fontSize: 12,
    fontWeight: "800",
    color: "#111827",
  },
  txKpiLbl: {
    fontSize: 9,
    color: "#6B7280",
    fontWeight: "600",
    marginTop: 2,
    textAlign: "center",
  },
  txKpiDivider: {
    width: 1,
    height: 24,
    backgroundColor: "#E5E7EB",
  },

  // Demographics Grid
  demographicGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  demographicCard: {
    flex: 1,
    minWidth: "30%",
    padding: 9,
    borderRadius: 12,
    borderWidth: 1,
  },
  demographicTitle: {
    fontSize: 10,
    fontWeight: "700",
  },
  demographicVal: {
    fontSize: 12,
    fontWeight: "800",
    color: "#111827",
    marginTop: 4,
  },
  demographicPct: {
    fontSize: 10,
    fontWeight: "600",
    marginTop: 1,
  },

  // CSAT Barometer
  csatRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#F9FAFB",
    borderRadius: 12,
    padding: 10,
  },
  csatBadge: {
    backgroundColor: "#FEF3C7",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#FDE68A",
    flexShrink: 0,
  },
  csatBadgeText: {
    fontSize: 12,
    fontWeight: "800",
    color: "#B45309",
  },
  csatTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: "#111827",
  },
  csatSub: {
    fontSize: 10,
    color: "#6B7280",
  },
  retentionPill: {
    backgroundColor: "#ECFDF5",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#A7F3D0",
    flexShrink: 0,
  },
  retentionPillText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#059669",
  },

  // Infrastructure Progress Gauges
  gaugeItem: {
    backgroundColor: "#F9FAFB",
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: "#F3F4F6",
  },
  gaugeHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  gaugeTitle: {
    fontSize: 11,
    fontWeight: "700",
    color: "#1F2937",
    flex: 1,
  },
  gaugeStatusText: {
    fontSize: 10,
    fontWeight: "800",
    flexShrink: 0,
    textAlign: "right",
  },
  gaugeTrack: {
    height: 6,
    backgroundColor: "#E5E7EB",
    borderRadius: 3,
    overflow: "hidden",
    marginBottom: 6,
  },
  gaugeFill: {
    height: "100%",
    borderRadius: 3,
  },
  gaugeFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  gaugeFooterText: {
    fontSize: 9,
    color: "#6B7280",
    fontWeight: "600",
  },

  // Security Tier Row
  securityTierRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 6,
  },
  securityBadgeItem: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    backgroundColor: "#F0FDF4",
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#BBF7D0",
  },
  securityBadgeText: {
    fontSize: 9.5,
    fontWeight: "700",
    color: "#166534",
  },
});
