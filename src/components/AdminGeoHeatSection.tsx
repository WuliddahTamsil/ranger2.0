/**
 * AdminGeoHeatSection.tsx
 * Comprehensive Admin Management Section for Geo-Heat (PGE Kamojang)
 * Integrates into GEOVERSE Admin Dashboard (Role Admin within App)
 * Covers: Dashboard KPIs, Products & Tariffs CRUD, Capacity Management,
 * Customer Requests, Technical Assessment, Quotations, Payment Verification,
 * Supply Activation, and Energy Meter Monitoring.
 * Responsive (Mobile, Tablet, Desktop) & Enterprise Clean UI/UX
 */

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Modal,
  Switch,
  Platform,
  Image,
  useWindowDimensions,
} from "react-native";
import {
  Flame,
  Plus,
  RefreshCw,
  Search,
  Filter,
  Eye,
  CheckCircle2,
  XCircle,
  Clock,
  ShieldCheck,
  CreditCard,
  Activity,
  FileText,
  Zap,
  ChevronRight,
  Layers,
  Tag,
  X,
  Check,
  Info,
  Send,
  Calendar,
  MapPin,
  TrendingUp,
  Coins,
  AlertCircle,
  Thermometer,
  Edit3,
  Phone,
  Mail,
  Building2,
  User,
  Sliders,
  Image as ImageIcon,
  Camera,
  Trash2,
  UploadCloud,
  PlusCircle,
  QrCode,
  AlertTriangle,
  Calculator,
  Sparkles,
} from "lucide-react-native";
import * as ImagePicker from "expo-image-picker";
import { uploadFileToBackend } from "../services/api";
import {
  fetchAdminGeoHeatStats,
  fetchAdminGeoHeatRequests,
  fetchGeoHeatProducts,
  fetchGeoHeatPaymentSettings,
  adminUpdateGeoHeatPaymentSettings,
  adminSaveTechnicalAssessment,
  adminSendGeoHeatQuotation,
  adminVerifyGeoHeatPayment,
  adminActivateGeoHeatSupply,
  adminRecordMeterReading,
  adminUpdateGeoHeatProduct,
  adminCreateGeoHeatProduct,
  adminDeleteGeoHeatProduct,
  GeoHeatRequestItem,
  GeoHeatProduct,
  GeoHeatDashboardStats,
  GeoHeatPaymentConfig,
  DEFAULT_GEO_HEAT_PRODUCTS,
  DEFAULT_GEO_HEAT_PAYMENT_CONFIG,
} from "../services/geoHeatService";
import { rp, normalizeImageUrl } from "../utils/formatters";
import { compressImageIfNeeded } from "../utils/imageCompressor";

interface AdminGeoHeatSectionProps {
  authAccount?: any;
}

export const AdminGeoHeatSection: React.FC<AdminGeoHeatSectionProps> = ({ authAccount }) => {
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;
  const isDesktop = width >= 1024;

  // Navigation Sub-tab: Ordered by operational priority
  // 1. REQUESTS -> 2. VERIFY_PAYMENT -> 3. MONITORING -> 4. PRODUCTS -> 5. OVERVIEW
  const [subTab, setSubTab] = useState<
    "REQUESTS" | "VERIFY_PAYMENT" | "MONITORING" | "PRODUCTS" | "OVERVIEW"
  >("REQUESTS");

  const [stats, setStats] = useState<GeoHeatDashboardStats | null>(null);
  const [products, setProducts] = useState<GeoHeatProduct[]>(DEFAULT_GEO_HEAT_PRODUCTS);
  const [requests, setRequests] = useState<GeoHeatRequestItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters for Requests
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // Modals
  const [selectedRequest, setSelectedRequest] = useState<GeoHeatRequestItem | null>(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [assessmentModalOpen, setAssessmentModalOpen] = useState(false);
  const [quotationModalOpen, setQuotationModalOpen] = useState(false);
  const [activateSupplyModalOpen, setActivateSupplyModalOpen] = useState(false);
  const [meterModalOpen, setMeterModalOpen] = useState(false);

  // Product CRUD Modal State
  const [editProductModalOpen, setEditProductModalOpen] = useState(false);
  const [isCreateMode, setIsCreateMode] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<GeoHeatProduct | null>(null);
  const [editCode, setEditCode] = useState("");
  const [editName, setEditName] = useState("");
  const [editEnergyType, setEditEnergyType] = useState<"STEAM" | "BRINE" | "HOT_WATER" | "OTHER">("STEAM");
  const [editDescription, setEditDescription] = useState("");
  const [editTariff, setEditTariff] = useState("");
  const [editCapacity, setEditCapacity] = useState("");
  const [editTemp, setEditTemp] = useState("");
  const [editPressure, setEditPressure] = useState("");
  const [editImageUrl, setEditImageUrl] = useState("");
  const [editAvailable, setEditAvailable] = useState(true);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Technical Assessment Form State
  const [feasibilityStatus, setFeasibilityStatus] = useState("FEASIBLE");
  const [approvedKwth, setApprovedKwth] = useState("100");
  const [pipelineNeeded, setPipelineNeeded] = useState(false);
  const [heatExchangerNeeded, setHeatExchangerNeeded] = useState(false);
  const [meterNeeded, setMeterNeeded] = useState(true);
  const [technicalNotes, setTechnicalNotes] = useState("");

  // Quotation Form State
  const [quoteTariff, setQuoteTariff] = useState("149.56");
  const [connectionFee, setConnectionFee] = useState("0");
  const [installationFee, setInstallationFee] = useState("0");
  const [adminFee, setAdminFee] = useState("50000");
  const [discount, setDiscount] = useState("0");
  const [quoteTerms, setQuoteTerms] = useState(
    "1. Penawaran berlaku 14 hari kerja.\n2. Pembayaran biaya sambungan & energi melalui Bank Mandiri PGE Kamojang.\n3. Mengacu pada Perjanjian Jual Beli Panas (Heat Purchase Agreement/HPA)."
  );

  // Real-time calculation for Quotation Modal
  const quoteCalc = useMemo(() => {
    if (!selectedRequest) return null;
    const kw = Number(selectedRequest.approvedCapacityKwth || selectedRequest.requestedCapacityKwth || 100);
    const dailyHours = Number(selectedRequest.dailyHours || 8);
    const daysPerMonth = Number(selectedRequest.daysPerMonth || 25);
    const durationMonths = Number(selectedRequest.durationMonths || 1);
    const totalHours = dailyHours * daysPerMonth * durationMonths;
    const totalEnergyKwhth = selectedRequest.estimatedEnergyKwhth || (kw * totalHours);

    const cleanTariff = String(quoteTariff || "0").replace(",", ".");
    const tariff = parseFloat(cleanTariff) || 0;
    const connection = parseFloat(connectionFee) || 0;
    const installation = parseFloat(installationFee) || 0;
    const admin = parseFloat(adminFee) || 0;
    const disc = parseFloat(discount) || 0;

    const energyCost = Math.round(totalEnergyKwhth * tariff);
    const subtotalBeforeDiscount = energyCost + connection + installation + admin;
    const grandTotal = Math.max(0, subtotalBeforeDiscount - disc);

    return {
      kw,
      dailyHours,
      daysPerMonth,
      durationMonths,
      totalHours,
      totalEnergyKwhth,
      tariff,
      connection,
      installation,
      admin,
      disc,
      energyCost,
      subtotalBeforeDiscount,
      grandTotal,
    };
  }, [selectedRequest, quoteTariff, connectionFee, installationFee, adminFee, discount]);

  // Supply Activation Form State
  const [meterId, setMeterId] = useState("MTR-GH-001");
  const [initialMeterVal, setInitialMeterVal] = useState("0");
  const [supplyNotes, setSupplyNotes] = useState("Instalasi pipa dan heat exchanger telah lolos inspeksi K3LL PGE.");

  // Meter Reading Form State
  const [currentReadingInput, setCurrentReadingInput] = useState("");
  const [readingPeriod, setReadingPeriod] = useState(new Date().toISOString().slice(0, 7));

  // Payment Configuration (QRIS & Bank Mandiri) State
  const [paymentConfig, setPaymentConfig] = useState<GeoHeatPaymentConfig>(DEFAULT_GEO_HEAT_PAYMENT_CONFIG);
  const [paymentConfigModalOpen, setPaymentConfigModalOpen] = useState(false);
  const [savingPaymentConfig, setSavingPaymentConfig] = useState(false);
  const [uploadingQrisPhoto, setUploadingQrisPhoto] = useState(false);
  const [configQrisEnabled, setConfigQrisEnabled] = useState(true);
  const [configQrisImageUrl, setConfigQrisImageUrl] = useState("");
  const [configQrisMerchantName, setConfigQrisMerchantName] = useState("");
  const [configQrisNmid, setConfigQrisNmid] = useState("");
  const [configBankName, setConfigBankName] = useState("Bank Mandiri");
  const [configBankAccountNumber, setConfigBankAccountNumber] = useState("");
  const [configBankAccountHolder, setConfigBankAccountHolder] = useState("");
  const [configPaymentInstructions, setConfigPaymentInstructions] = useState("");
  const [configPaymentDeadlineHours, setConfigPaymentDeadlineHours] = useState("48");

  // Rejection Modal State
  const [rejectPaymentModalOpen, setRejectPaymentModalOpen] = useState(false);
  const [rejectTargetRequest, setRejectTargetRequest] = useState<GeoHeatRequestItem | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  // Fullscreen Proof Preview State
  const [proofPreviewModalOpen, setProofPreviewModalOpen] = useState(false);
  const [proofPreviewRequest, setProofPreviewRequest] = useState<GeoHeatRequestItem | null>(null);

  // Sub-filter for Verify Payment tab: "ALL" | "PENDING" | "PAID" | "REJECTED"
  const [verifyFilter, setVerifyFilter] = useState<"ALL" | "PENDING" | "PAID" | "REJECTED">("ALL");

  const [savingAction, setSavingAction] = useState(false);

  const getStatusBadge = (status: string, paymentStatus?: string, hasProof?: boolean) => {
    if (paymentStatus === "PENDING_VERIFICATION" || (hasProof && paymentStatus !== "PAID")) {
      return { label: "⚡ Verifikasi Bayar", bg: "#FEF3C7", text: "#92400E" };
    }
    if (paymentStatus === "PAID") {
      return { label: "Lunas Terverifikasi", bg: "#DCFCE7", text: "#166534" };
    }
    switch (status) {
      case "PENDING_REVIEW":
        return { label: "Perlu Asesmen", bg: "#FEF3C7", text: "#92400E" };
      case "UNDER_REVIEW":
      case "TECHNICAL_ASSESSMENT":
        return { label: "Kajian Teknis", bg: "#E0E7FF", text: "#3730A3" };
      case "QUOTATION_SENT":
        return { label: "Penawaran Terkirim", bg: "#F3E8FF", text: "#6B21A8" };
      case "APPROVED":
        return { label: "Disetujui", bg: "#DCFCE7", text: "#166534" };
      case "ACTIVE_SUPPLY":
        return { label: "Pasokan Aktif", bg: "#D1FAE5", text: "#065F46" };
      case "REJECTED":
        return { label: "Ditolak", bg: "#FEE2E2", text: "#991B1B" };
      default:
        return { label: status, bg: "#F1F5F9", text: "#475569" };
    }
  };

  const loadAllData = useCallback(async () => {
    try {
      setLoading(true);
      const apiStatusParam = filterStatus === "PENDING_PAYMENT" ? "ALL" : filterStatus;
      const [sData, pData, rData, cfgData] = await Promise.all([
        fetchAdminGeoHeatStats(),
        fetchGeoHeatProducts(),
        fetchAdminGeoHeatRequests({ status: apiStatusParam, search: searchQuery }),
        fetchGeoHeatPaymentSettings(),
      ]);
      setStats(sData);
      setProducts(pData);
      let finalRequests = rData;
      if (filterStatus === "PENDING_PAYMENT") {
        finalRequests = rData.filter(
          (r) =>
            r.payment?.status === "PENDING_VERIFICATION" ||
            (Boolean(r.payment?.paymentProofUrl) && r.payment?.status !== "PAID")
        );
      }
      // Always guarantee newest orders appear at the very top
      finalRequests = [...finalRequests].sort(
        (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
      );
      setRequests(finalRequests);
      if (cfgData) setPaymentConfig(cfgData);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [filterStatus, searchQuery]);

  useEffect(() => {
    loadAllData();
    const interval = setInterval(() => {
      loadAllData();
    }, 10000);
    return () => clearInterval(interval);
  }, [loadAllData]);

  // Open Technical Assessment Modal
  const openAssessment = (reqItem: GeoHeatRequestItem) => {
    setSelectedRequest(reqItem);
    setApprovedKwth(String(reqItem.requestedCapacityKwth || 100));
    setFeasibilityStatus(reqItem.technicalAssessment?.feasibilityStatus || "FEASIBLE");
    setPipelineNeeded(Boolean(reqItem.technicalAssessment?.pipelineNeeded));
    setHeatExchangerNeeded(Boolean(reqItem.technicalAssessment?.heatExchangerNeeded));
    setMeterNeeded(reqItem.technicalAssessment?.meterNeeded !== false);
    setTechnicalNotes(reqItem.technicalAssessment?.technicalNotes || "");
    setAssessmentModalOpen(true);
  };

  // Submit Technical Assessment
  const handleSaveAssessment = async () => {
    if (!selectedRequest) return;
    try {
      setSavingAction(true);
      const res = await adminSaveTechnicalAssessment(selectedRequest._id, {
        feasibilityStatus,
        approvedCapacityKwth: Number(approvedKwth) || 100,
        pipelineNeeded,
        heatExchangerNeeded,
        meterNeeded,
        technicalNotes,
      });
      if (res.success && res.data) {
        Alert.alert("Berhasil", "Penilaian teknis berhasil disimpan.");
        setAssessmentModalOpen(false);
        loadAllData();
      }
    } catch {
      Alert.alert("Error", "Gagal menyimpan penilaian teknis.");
    } finally {
      setSavingAction(false);
    }
  };

  // Open Quotation Modal
  const openQuotation = (reqItem: GeoHeatRequestItem) => {
    setSelectedRequest(reqItem);
    const defaultTariff = reqItem.energyType === "BRINE" ? "116.00" : "149.56";
    setQuoteTariff(String(reqItem.quotation?.tariffPerKwhth || defaultTariff));
    setConnectionFee(String(reqItem.quotation?.connectionFee || 0));
    setInstallationFee(String(reqItem.quotation?.installationFee || 0));
    setAdminFee(String(reqItem.quotation?.adminFee || 50000));
    setDiscount(String(reqItem.quotation?.discount || 0));
    setQuotationModalOpen(true);
  };

  // Submit Quotation
  const handleSendQuotation = async () => {
    if (!selectedRequest) return;
    try {
      setSavingAction(true);
      const res = await adminSendGeoHeatQuotation(selectedRequest._id, {
        tariffPerKwhth: Number(quoteTariff) || 149.56,
        connectionFee: Number(connectionFee) || 0,
        installationFee: Number(installationFee) || 0,
        adminFee: Number(adminFee) || 0,
        discount: Number(discount) || 0,
        tax: 0,
        terms: quoteTerms,
        validDays: 14,
      });
      if (res.success && res.data) {
        Alert.alert("Penawaran Terkirim", "Surat penawaran harga resmi berhasil diterbitkan ke pelanggan.");
        setQuotationModalOpen(false);
        loadAllData();
      }
    } catch {
      Alert.alert("Error", "Gagal menerbitkan penawaran.");
    } finally {
      setSavingAction(false);
    }
  };

  // Verify Payment Action (Approve / Reject)
  const handleVerifyPayment = async (requestId: string, action: "APPROVE" | "REJECT") => {
    Alert.alert(
      action === "APPROVE" ? "Konfirmasi Verifikasi Lunas" : "Tolak Pembayaran",
      `Apakah Anda yakin ingin ${action === "APPROVE" ? "menyetujui dan menyatakan lunas" : "menolak"} pembayaran ini?`,
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Lanjutkan",
          onPress: async () => {
            try {
              setSavingAction(true);
              const res = await adminVerifyGeoHeatPayment(requestId, action);
              if (res.success) {
                Alert.alert("Berhasil", `Pembayaran telah ${action === "APPROVE" ? "disetujui Lunas" : "ditolak"}.`);
                loadAllData();
              }
            } catch {
              Alert.alert("Error", "Gagal memverifikasi pembayaran.");
            } finally {
              setSavingAction(false);
            }
          },
        },
      ]
    );
  };

  // Open Rejection Modal
  const openRejectModal = (item: GeoHeatRequestItem) => {
    setRejectTargetRequest(item);
    setRejectReason("Nominal transfer tidak sesuai dengan rincian biaya penawaran.");
    setRejectPaymentModalOpen(true);
  };

  // Confirm Rejection
  const handleConfirmReject = async () => {
    if (!rejectTargetRequest) return;
    if (!rejectReason.trim()) {
      Alert.alert("Alasan Wajib Diisi", "Mohon masukkan alasan penolakan pembayaran.");
      return;
    }
    try {
      setSavingAction(true);
      const res = await adminVerifyGeoHeatPayment(rejectTargetRequest._id, "REJECT", rejectReason.trim());
      if (res.success) {
        Alert.alert("Pembayaran Ditolak", "Pelanggan dapat melihat alasan penolakan dan mengunggah bukti perbaikan.");
        setRejectPaymentModalOpen(false);
        setRejectTargetRequest(null);
        loadAllData();
      } else {
        Alert.alert("Gagal", res.message || "Gagal menolak pembayaran.");
      }
    } catch {
      Alert.alert("Error", "Gagal memproses penolakan pembayaran.");
    } finally {
      setSavingAction(false);
    }
  };

  // Open Proof Preview Modal
  const openProofPreview = (item: GeoHeatRequestItem) => {
    setProofPreviewRequest(item);
    setProofPreviewModalOpen(true);
  };

  // Payment Config Handlers
  const openPaymentConfigModal = () => {
    setConfigQrisEnabled(paymentConfig.qrisEnabled);
    setConfigQrisImageUrl(paymentConfig.qrisImageUrl || "");
    setConfigQrisMerchantName(paymentConfig.qrisMerchantName || "PGE Area Kamojang - Geo-Heat");
    setConfigQrisNmid(paymentConfig.qrisNmid || "ID1020088231019");
    setConfigBankName(paymentConfig.bankName || "Bank Mandiri");
    setConfigBankAccountNumber(paymentConfig.bankAccountNumber || "130-00-1928374-1");
    setConfigBankAccountHolder(paymentConfig.bankAccountHolder || "PT Pertamina Geothermal Energy Tbk");
    setConfigPaymentInstructions(paymentConfig.paymentInstructions || "");
    setConfigPaymentDeadlineHours(String(paymentConfig.paymentDeadlineHours || 48));
    setPaymentConfigModalOpen(true);
  };

  const handlePickQrisImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Izin Ditolak", "Izin akses galeri dibutuhkan untuk memilih gambar QRIS.");
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.9,
        base64: true,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setUploadingQrisPhoto(true);
        try {
          const compressed = await compressImageIfNeeded(
            asset.uri,
            asset.base64 || undefined,
            asset.mimeType || "image/jpeg",
            1024,
            0.85
          );
          const res = await uploadFileToBackend(
            compressed.uri,
            asset.fileName || `gh_qris_${Date.now()}.jpg`,
            compressed.mimeType,
            compressed.base64
          );
          const cloudUrl = res?.data?.url || res?.url;
          if (cloudUrl) {
            setConfigQrisImageUrl(cloudUrl);
          } else if (compressed.base64) {
            setConfigQrisImageUrl(`data:${compressed.mimeType};base64,${compressed.base64}`);
          } else {
            setConfigQrisImageUrl(compressed.uri);
          }
        } catch {
          if (asset.base64) {
            setConfigQrisImageUrl(`data:${asset.mimeType || "image/jpeg"};base64,${asset.base64}`);
          } else {
            setConfigQrisImageUrl(asset.uri);
          }
        } finally {
          setUploadingQrisPhoto(false);
        }
      }
    } catch {
      Alert.alert("Error", "Gagal memilih foto QRIS.");
      setUploadingQrisPhoto(false);
    }
  };

  const handleCaptureQrisImage = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Izin Kamera", "Izin akses kamera dibutuhkan untuk memotret QRIS.");
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.9,
        base64: true,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setUploadingQrisPhoto(true);
        try {
          const compressed = await compressImageIfNeeded(
            asset.uri,
            asset.base64 || undefined,
            asset.mimeType || "image/jpeg",
            1024,
            0.85
          );
          const res = await uploadFileToBackend(
            compressed.uri,
            `gh_qris_${Date.now()}.jpg`,
            compressed.mimeType,
            compressed.base64
          );
          const cloudUrl = res?.data?.url || res?.url;
          if (cloudUrl) {
            setConfigQrisImageUrl(cloudUrl);
          } else if (compressed.base64) {
            setConfigQrisImageUrl(`data:${compressed.mimeType};base64,${compressed.base64}`);
          } else {
            setConfigQrisImageUrl(compressed.uri);
          }
        } catch {
          if (asset.base64) {
            setConfigQrisImageUrl(`data:${asset.mimeType || "image/jpeg"};base64,${asset.base64}`);
          } else {
            setConfigQrisImageUrl(asset.uri);
          }
        } finally {
          setUploadingQrisPhoto(false);
        }
      }
    } catch {
      Alert.alert("Error", "Gagal memotret QRIS.");
      setUploadingQrisPhoto(false);
    }
  };

  const handleSavePaymentConfig = async () => {
    try {
      setSavingPaymentConfig(true);
      const res = await adminUpdateGeoHeatPaymentSettings({
        qrisEnabled: configQrisEnabled,
        qrisImageUrl: configQrisImageUrl.trim(),
        qrisMerchantName: configQrisMerchantName.trim(),
        qrisNmid: configQrisNmid.trim(),
        bankName: configBankName.trim(),
        bankAccountNumber: configBankAccountNumber.trim(),
        bankAccountHolder: configBankAccountHolder.trim(),
        paymentInstructions: configPaymentInstructions.trim(),
        paymentDeadlineHours: Number(configPaymentDeadlineHours) || 48,
      });
      if (res.success && res.data) {
        setPaymentConfig(res.data);
        setPaymentConfigModalOpen(false);
        Alert.alert("Berhasil Disimpan", "Pengaturan QRIS & rekening pembayaran Geo-Heat telah diperbarui.");
      } else {
        Alert.alert("Gagal", res.message || "Gagal menyimpan konfigurasi.");
      }
    } catch {
      Alert.alert("Error", "Terjadi kesalahan saat menyimpan pengaturan.");
    } finally {
      setSavingPaymentConfig(false);
    }
  };

  // Open Supply Activation Modal
  const openActivateSupply = (reqItem: GeoHeatRequestItem) => {
    setSelectedRequest(reqItem);
    setMeterId(`MTR-GH-${reqItem.requestNumber.slice(-4)}`);
    setInitialMeterVal("0");
    setActivateSupplyModalOpen(true);
  };

  // Submit Supply Activation
  const handleActivateSupply = async () => {
    if (!selectedRequest) return;
    try {
      setSavingAction(true);
      const res = await adminActivateGeoHeatSupply(selectedRequest._id, {
        meterId,
        initialMeterReadingKwhth: Number(initialMeterVal) || 0,
        supplyNotes,
      });
      if (res.success) {
        Alert.alert("Pasokan Aktif! 🚀", "Aliran energi panas bumi resmi diaktifkan untuk pelanggan ini.");
        setActivateSupplyModalOpen(false);
        loadAllData();
      }
    } catch {
      Alert.alert("Error", "Gagal mengaktifkan pasokan.");
    } finally {
      setSavingAction(false);
    }
  };

  // Open Record Meter Modal
  const openRecordMeter = (reqItem: GeoHeatRequestItem) => {
    setSelectedRequest(reqItem);
    const lastReading = reqItem.supply?.currentMeterReadingKwhth || 0;
    setCurrentReadingInput(String(lastReading + 500));
    setMeterModalOpen(true);
  };

  // Submit Meter Reading
  const handleRecordMeter = async () => {
    if (!selectedRequest) return;
    try {
      setSavingAction(true);
      const res = await adminRecordMeterReading(selectedRequest._id, {
        currentReadingKwhth: Number(currentReadingInput) || 0,
        period: readingPeriod,
      });
      if (res.success) {
        Alert.alert("Pencatatan Berhasil", "Angka meter energi panas telah dicatat dan tagihan terhitung.");
        setMeterModalOpen(false);
        loadAllData();
      }
    } catch {
      Alert.alert("Error", "Gagal mencatat angka meter.");
    } finally {
      setSavingAction(false);
    }
  };

  const PRESET_GEO_HEAT_PHOTOS = [
    {
      label: "Uap Panas (Steam)",
      url: "https://images.unsplash.com/photo-1542382257-80ede9cfd1c5?w=800&auto=format&fit=crop&q=80",
    },
    {
      label: "Fluida Panas (Brine)",
      url: "https://images.unsplash.com/photo-1508873696983-2df5293cb32f?w=800&auto=format&fit=crop&q=80",
    },
    {
      label: "Pipa Distribusi Termal",
      url: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=800&auto=format&fit=crop&q=80",
    },
    {
      label: "Greenhouse Panas Bumi",
      url: "https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?w=800&auto=format&fit=crop&q=80",
    },
  ];

  // Open Create Product Modal
  const openCreateProduct = () => {
    setIsCreateMode(true);
    setSelectedProduct(null);
    setEditCode(`GH-${Date.now().toString().slice(-4)}`);
    setEditName("");
    setEditEnergyType("STEAM");
    setEditDescription("");
    setEditTariff("149.56");
    setEditCapacity("1000");
    setEditTemp("140 - 180 °C");
    setEditPressure("4 - 8 bar");
    setEditImageUrl(PRESET_GEO_HEAT_PHOTOS[0].url);
    setEditAvailable(true);
    setEditProductModalOpen(true);
  };

  // Open Edit Product Modal
  const openEditProduct = (p: GeoHeatProduct) => {
    setIsCreateMode(false);
    setSelectedProduct(p);
    setEditCode(p.code);
    setEditName(p.name);
    setEditEnergyType(p.energyType || "STEAM");
    setEditDescription(p.description || "");
    setEditTariff(String(p.tariffPerKwhth));
    setEditCapacity(String(p.totalCapacityKwth));
    setEditTemp(p.temperatureRange || "");
    setEditPressure(p.pressureRange || "");
    setEditImageUrl(p.imageUrl || "");
    setEditAvailable(p.isAvailable !== false);
    setEditProductModalOpen(true);
  };

  // Pick Image from Gallery
  const handlePickProductImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Izin Ditolak", "Izin akses galeri dibutuhkan untuk memilih foto produk.");
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [16, 9],
        quality: 0.8,
        base64: true,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setUploadingPhoto(true);
        try {
          const compressed = await compressImageIfNeeded(
            asset.uri,
            asset.base64 || undefined,
            asset.mimeType || "image/jpeg",
            1280,
            0.78
          );
          const res = await uploadFileToBackend(
            compressed.uri,
            asset.fileName || `gh_prod_${Date.now()}.jpg`,
            compressed.mimeType,
            compressed.base64
          );
          const cloudUrl = res?.data?.url || res?.url;
          if (cloudUrl) {
            setEditImageUrl(cloudUrl);
            Alert.alert("Foto Terunggah", "Foto fasilitas berhasil diunggah ke cloud storage.");
          } else {
            const fallbackUri = compressed.base64
              ? `data:${compressed.mimeType};base64,${compressed.base64}`
              : compressed.uri;
            setEditImageUrl(fallbackUri);
            Alert.alert("Foto Siap", "Foto berhasil diproses secara optimal. Tekan 'Simpan Perubahan' untuk memperbarui katalog.");
          }
        } catch {
          const fallbackUri = asset.base64
            ? `data:${asset.mimeType || "image/jpeg"};base64,${asset.base64}`
            : asset.uri;
          setEditImageUrl(fallbackUri);
          Alert.alert("Perhatian", "Foto disimpan sementara. Tekan 'Simpan Perubahan' untuk menyimpan.");
        } finally {
          setUploadingPhoto(false);
        }
      }
    } catch {
      Alert.alert("Error", "Gagal memilih foto dari galeri.");
      setUploadingPhoto(false);
    }
  };

  // Take photo from Camera
  const handleTakeProductPhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Izin Ditolak", "Izin kamera dibutuhkan untuk memotret fasilitas.");
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [16, 9],
        quality: 0.8,
        base64: true,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setUploadingPhoto(true);
        try {
          const compressed = await compressImageIfNeeded(
            asset.uri,
            asset.base64 || undefined,
            asset.mimeType || "image/jpeg",
            1280,
            0.78
          );
          const res = await uploadFileToBackend(
            compressed.uri,
            asset.fileName || `gh_cam_${Date.now()}.jpg`,
            compressed.mimeType,
            compressed.base64
          );
          const cloudUrl = res?.data?.url || res?.url;
          if (cloudUrl) {
            setEditImageUrl(cloudUrl);
            Alert.alert("Foto Terunggah", "Foto fasilitas berhasil diunggah ke cloud storage.");
          } else {
            const fallbackUri = compressed.base64
              ? `data:${compressed.mimeType};base64,${compressed.base64}`
              : compressed.uri;
            setEditImageUrl(fallbackUri);
            Alert.alert("Foto Siap", "Foto berhasil diproses secara optimal. Tekan 'Simpan Perubahan' untuk memperbarui katalog.");
          }
        } catch {
          const fallbackUri = asset.base64
            ? `data:${asset.mimeType || "image/jpeg"};base64,${asset.base64}`
            : asset.uri;
          setEditImageUrl(fallbackUri);
          Alert.alert("Perhatian", "Foto disimpan sementara. Tekan 'Simpan Perubahan' untuk menyimpan.");
        } finally {
          setUploadingPhoto(false);
        }
      }
    } catch {
      Alert.alert("Error", "Gagal membuka kamera.");
      setUploadingPhoto(false);
    }
  };

  // Delete Product Handler
  const handleDeleteProduct = (p: GeoHeatProduct) => {
    Alert.alert(
      "Hapus Produk",
      `Apakah Anda yakin ingin menghapus produk "${p.name}" (${p.code})?`,
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Hapus",
          style: "destructive",
          onPress: async () => {
            try {
              setSavingAction(true);
              const res = await adminDeleteGeoHeatProduct(p._id);
              if (res.success) {
                Alert.alert("Berhasil", res.message || "Produk berhasil dihapus.");
                loadAllData();
              } else {
                Alert.alert("Gagal", res.message || "Tidak dapat menghapus produk.");
              }
            } catch {
              Alert.alert("Error", "Gagal memproses penghapusan produk.");
            } finally {
              setSavingAction(false);
            }
          },
        },
      ]
    );
  };

  // Submit Product Updates
  const handleSaveProduct = async () => {
    if (isCreateMode) {
      if (!editName.trim()) {
        Alert.alert("Validasi", "Nama produk tidak boleh kosong.");
        return;
      }
      try {
        setSavingAction(true);
        const res = await adminCreateGeoHeatProduct({
          code: editCode.trim().toUpperCase() || `GH-${Date.now().toString().slice(-4)}`,
          name: editName.trim(),
          energyType: editEnergyType,
          description: editDescription.trim() || "Energi panas bumi ramah lingkungan PGE Kamojang.",
          tariffPerKwhth: Number(editTariff) || 149.56,
          totalCapacityKwth: Number(editCapacity) || 1000,
          temperatureRange: editTemp.trim() || "120 - 180 °C",
          pressureRange: editPressure.trim() || "3 - 7 bar",
          imageUrl: editImageUrl.trim(),
          isAvailable: editAvailable,
        });
        if (res.success) {
          Alert.alert("Berhasil", "Produk energi panas baru berhasil ditambahkan.");
          setEditProductModalOpen(false);
          if (res.data) {
            setProducts((prev) => [res.data!, ...prev.filter((p) => p.code !== res.data!.code)]);
          }
          loadAllData();
        } else {
          Alert.alert("Gagal", res.message || "Gagal menambahkan produk.");
        }
      } catch {
        Alert.alert("Error", "Gagal menambahkan data produk.");
      } finally {
        setSavingAction(false);
      }
    } else {
      if (!selectedProduct) return;
      try {
        setSavingAction(true);
        const targetId = selectedProduct._id || selectedProduct.code;
        const res = await adminUpdateGeoHeatProduct(targetId, {
          name: editName.trim() || selectedProduct.name,
          code: editCode.trim().toUpperCase() || selectedProduct.code,
          energyType: editEnergyType,
          description: editDescription.trim() || selectedProduct.description,
          tariffPerKwhth: Number(editTariff) || selectedProduct.tariffPerKwhth,
          totalCapacityKwth: Number(editCapacity) || selectedProduct.totalCapacityKwth,
          temperatureRange: editTemp,
          pressureRange: editPressure,
          imageUrl: editImageUrl.trim(),
          isAvailable: editAvailable,
        });
        if (res.success) {
          Alert.alert("Berhasil", "Data produk, tarif acuan, dan foto berhasil diperbarui.");
          setEditProductModalOpen(false);
          if (res.data) {
            setProducts((prev) =>
              prev.map((p) =>
                p._id === selectedProduct._id || p.code === selectedProduct.code ? res.data! : p
              )
            );
          }
          loadAllData();
        } else {
          Alert.alert("Gagal", res.message || "Gagal memperbarui data produk.");
        }
      } catch {
        Alert.alert("Error", "Gagal memperbarui data produk.");
      } finally {
        setSavingAction(false);
      }
    }
  };

  return (
    <View
      style={[
        styles.sectionContainer,
        {
          maxWidth: isDesktop ? 1200 : isTablet ? 840 : "100%",
          paddingHorizontal: isDesktop ? 16 : 0,
          paddingBottom: isDesktop ? 24 : 96,
        },
      ]}
    >
      {/* Admin Sub-navigation Header */}
      <View style={styles.headerBox}>
        <View style={styles.headerLeft}>
          <View style={styles.headerIconCircle}>
            <Zap size={18} color="#FFFFFF" />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              Manajemen Geo-Heat
            </Text>
            <Text style={styles.headerSubtitle} numberOfLines={1} ellipsizeMode="tail">
              Komersialisasi Energi Panas Bumi PGE Kamojang
            </Text>
          </View>
        </View>
        <TouchableOpacity
          style={styles.refreshBtn}
          onPress={loadAllData}
          activeOpacity={0.8}
          accessibilityLabel="Muat Ulang Data"
        >
          <RefreshCw size={15} color="#C2410C" />
        </TouchableOpacity>
      </View>

      {/* Sub-Tabs Selector */}
      <View style={styles.subTabContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.subTabScroll, { paddingRight: 14 }]}
        >
          {[
            { id: "REQUESTS", label: "Permohonan Masuk", icon: FileText },
            { id: "VERIFY_PAYMENT", label: "Verifikasi Bayar & Suplai", icon: CreditCard },
            { id: "MONITORING", label: "Pencatatan Meter", icon: Activity },
            { id: "PRODUCTS", label: "Katalog & Tarif", icon: Tag },
            { id: "OVERVIEW", label: "Ringkasan & Kuota", icon: TrendingUp },
          ].map((tab) => {
            const IconC = tab.icon;
            const isSel = subTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[styles.subTabButton, isSel && styles.subTabButtonActive]}
                onPress={() => setSubTab(tab.id as any)}
                activeOpacity={0.8}
              >
                <IconC size={13} color={isSel ? "#C2410C" : "#64748B"} />
                <Text style={[styles.subTabText, isSel && styles.subTabTextActive]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="small" color="#C2410C" />
          <Text style={styles.loadingText}>Memuat data Geo-Heat...</Text>
        </View>
      ) : (
        <View style={styles.contentWrap}>
          {/* ========================================== */}
          {/* 1. SUB-TAB: OVERVIEW / DASHBOARD           */}
          {/* ========================================== */}
          {subTab === "OVERVIEW" && stats && (
            <View style={styles.tabContent}>
              {/* KPI Cards Responsive Grid */}
              <View style={[styles.kpiGrid, isDesktop && styles.kpiGridDesktop, isTablet && !isDesktop && styles.kpiGridTablet]}>
                <View style={[styles.kpiCard, isDesktop && { width: "23.8%" }, isTablet && !isDesktop && { width: "48.5%" }]}>
                  <Text style={styles.kpiLabel}>Total Pengajuan</Text>
                  <Text style={styles.kpiVal}>{stats.totalRequests}</Text>
                  <Text style={styles.kpiSub}>{stats.pendingRequests} Menunggu Review</Text>
                </View>

                <View style={[styles.kpiCard, isDesktop && { width: "23.8%" }, isTablet && !isDesktop && { width: "48.5%" }]}>
                  <Text style={styles.kpiLabel}>Pasokan Aktif</Text>
                  <Text style={[styles.kpiVal, { color: "#15803D" }]}>
                    {stats.activeSupplyCount}
                  </Text>
                  <Text style={styles.kpiSub}>{stats.approvedRequests} Disetujui</Text>
                </View>

                <View style={[styles.kpiCard, isDesktop && { width: "23.8%" }, isTablet && !isDesktop && { width: "48.5%" }]}>
                  <Text style={styles.kpiLabel}>Kapasitas Dialokasikan</Text>
                  <Text style={[styles.kpiVal, { color: "#D97706" }]}>
                    {stats.totalAllocatedCapacityKwth} kWth
                  </Text>
                  <Text style={styles.kpiSub}>Sisa: {stats.remainingCapacityKwth} kWth</Text>
                </View>

                <View style={[styles.kpiCard, isDesktop && { width: "23.8%" }, isTablet && !isDesktop && { width: "48.5%" }]}>
                  <Text style={styles.kpiLabel}>Pembayaran Terverifikasi</Text>
                  <Text style={[styles.kpiVal, { color: "#0D7A53", fontSize: 15 }]}>
                    Rp {stats.totalVerifiedPayments.toLocaleString("id-ID")}
                  </Text>
                  <Text style={styles.kpiSub}>
                    Invoice: Rp {stats.totalInvoiceAmount.toLocaleString("id-ID")}
                  </Text>
                </View>
              </View>

              {/* Capacity Progress Bar */}
              <View style={styles.capacityCard}>
                <View style={styles.capacityCardHeader}>
                  <Text style={styles.capacityTitle}>Kapasitas Thermal PGE Kamojang</Text>
                  <Text style={styles.capacityRatio}>
                    {stats.totalAllocatedCapacityKwth} / {stats.totalCapacityKwth} kWth
                  </Text>
                </View>
                <View style={styles.progressBarBg}>
                  <View
                    style={[
                      styles.progressBarFill,
                      {
                        width: `${Math.min(
                          100,
                          Math.round(
                            (stats.totalAllocatedCapacityKwth / (stats.totalCapacityKwth || 1)) * 100
                          )
                        )}%`,
                      },
                    ]}
                  />
                </View>
                <Text style={styles.capacityNote}>
                  Sisa kapasitas thermal bebas alokasi:{" "}
                  <Text style={{ fontWeight: "800", color: "#0D7A53" }}>
                    {stats.remainingCapacityKwth} kWth
                  </Text>
                  . Pengajuan baru dievaluasi agar tidak melebihi kuota aman sumur.
                </Text>
              </View>
            </View>
          )}

          {/* ========================================== */}
          {/* 1. SUB-TAB: REQUESTS MANAGEMENT (PRIMARY)   */}
          {/* ========================================== */}
          {subTab === "REQUESTS" && (
            <View style={styles.tabContent}>
              {/* Search Bar */}
              <View style={styles.searchFilterRow}>
                <View style={styles.searchBox}>
                  <Search size={14} color="#64748B" />
                  <TextInput
                    style={styles.searchInput}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    placeholder="Cari no. pengajuan, nama pemohon, atau usaha..."
                    placeholderTextColor="#94A3B8"
                  />
                  {searchQuery.length > 0 && (
                    <TouchableOpacity onPress={() => setSearchQuery("")} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                      <X size={14} color="#94A3B8" />
                    </TouchableOpacity>
                  )}
                </View>
              </View>

              {/* Status Filter Chips */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={[styles.filterChipsScroll, { paddingRight: 16 }]}
              >
                {[
                  { id: "ALL", label: "Semua" },
                  { id: "PENDING_PAYMENT", label: "⚡ Perlu Verifikasi Bayar" },
                  { id: "PENDING_REVIEW", label: "Perlu Asesmen" },
                  { id: "TECHNICAL_ASSESSMENT", label: "Kajian Teknis" },
                  { id: "QUOTATION_SENT", label: "Penawaran Terkirim" },
                  { id: "APPROVED", label: "Disetujui" },
                  { id: "REJECTED", label: "Ditolak" },
                ].map((f) => {
                  const isSel = filterStatus === f.id;
                  return (
                    <TouchableOpacity
                      key={f.id}
                      style={[styles.filterChip, isSel && styles.filterChipActive]}
                      onPress={() => setFilterStatus(f.id)}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.filterChipText, isSel && styles.filterChipTextActive]}>
                        {f.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              {requests.length === 0 ? (
                <View style={styles.emptyStateBox}>
                  <FileText size={32} color="#94A3B8" />
                  <Text style={styles.emptyStateTitle}>Tidak ada pengajuan ditemukan</Text>
                  <Text style={styles.emptyStateSub}>
                    {filterStatus !== "ALL" || searchQuery
                      ? "Coba ubah kata kunci pencarian atau filter status pengajuan."
                      : "Belum ada permohonan pembelian energi panas bumi yang tercatat."}
                  </Text>
                </View>
              ) : isTablet ? (
                /* DESKTOP/TABLET DATA TABLE */
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ minWidth: "100%" }}>
                  <View style={styles.tableCard}>
                    {/* Table Header */}
                    <View style={styles.tableHeaderRow}>
                      <Text style={[styles.thCell, { width: 130 }]}>No. Pengajuan</Text>
                      <Text style={[styles.thCell, { width: 180 }]}>Pelanggan & Sektor</Text>
                      <Text style={[styles.thCell, { width: 140 }]}>Energi & Daya</Text>
                      <Text style={[styles.thCell, { width: 130 }]}>Status</Text>
                      <Text style={[styles.thCell, { width: 260, textAlign: "right" }]}>Aksi Operasional</Text>
                    </View>

                    {/* Table Body */}
                    {requests.map((item) => {
                      const st = getStatusBadge(item.status, item.payment?.status, Boolean(item.payment?.paymentProofUrl));
                      const hasProof = Boolean(item.payment?.paymentProofUrl);
                      const isUnverified = hasProof && item.payment?.status !== "PAID";
                      return (
                        <TouchableOpacity
                          key={item._id}
                          style={styles.tableDataRow}
                          onPress={() => {
                            setSelectedRequest(item);
                            setDetailModalOpen(true);
                          }}
                          activeOpacity={0.88}
                        >
                          <View style={{ width: 130 }}>
                            <Text style={styles.tdReqNumber}>{item.requestNumber}</Text>
                            <Text style={styles.tdDate}>
                              {new Date(item.createdAt).toLocaleDateString("id-ID")}
                            </Text>
                          </View>

                          <View style={{ width: 180 }}>
                            <Text style={styles.tdCustomerName}>{item.customerName}</Text>
                            <Text style={styles.tdCustomerSub}>
                              {item.customerType} • {item.businessCategory || "-"}
                            </Text>
                          </View>

                          <View style={{ width: 140 }}>
                            <Text style={styles.tdProduct}>{item.productName}</Text>
                            <Text style={styles.tdCapacity}>
                              {item.approvedCapacityKwth || item.requestedCapacityKwth} kWth
                            </Text>
                          </View>

                          <View style={{ width: 130 }}>
                            <View style={[styles.tableStatusPill, { backgroundColor: st.bg }]}>
                              <Text style={[styles.tableStatusText, { color: st.text }]}>{st.label}</Text>
                            </View>
                          </View>

                          <View style={[styles.tableActionsCol, { width: 300 }]}>
                            {isUnverified ? (
                              <TouchableOpacity
                                style={[styles.btnSmallPrimary, { backgroundColor: "#166534" }]}
                                onPress={(e) => {
                                  e.stopPropagation?.();
                                  openProofPreview(item);
                                }}
                              >
                                <Check size={12} color="#FFFFFF" />
                                <Text style={styles.btnSmallPrimaryText}>Verif Struk</Text>
                              </TouchableOpacity>
                            ) : null}

                            <TouchableOpacity
                              style={styles.btnSmallOutline}
                              onPress={() => {
                                setSelectedRequest(item);
                                setDetailModalOpen(true);
                              }}
                            >
                              <Eye size={12} color="#0F172A" />
                              <Text style={styles.btnSmallOutlineText}>Detail</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                              style={styles.btnSmallPrimary}
                              onPress={() => openAssessment(item)}
                            >
                              <ShieldCheck size={12} color="#FFFFFF" />
                              <Text style={styles.btnSmallPrimaryText}>Asesmen</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                              style={[styles.btnSmallPrimary, { backgroundColor: "#C2410C" }]}
                              onPress={() => openQuotation(item)}
                            >
                              <Tag size={12} color="#FFFFFF" />
                              <Text style={styles.btnSmallPrimaryText}>Penawaran</Text>
                            </TouchableOpacity>
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </ScrollView>
              ) : (
                /* MOBILE CARD VIEW */
                <View style={styles.requestList}>
                  {requests.map((item) => {
                    const st = getStatusBadge(item.status, item.payment?.status, Boolean(item.payment?.paymentProofUrl));
                    const hasProof = Boolean(item.payment?.paymentProofUrl);
                    const isUnverified = hasProof && item.payment?.status !== "PAID";
                    return (
                      <TouchableOpacity
                        key={item._id}
                        style={styles.adminRequestCard}
                        onPress={() => {
                          setSelectedRequest(item);
                          setDetailModalOpen(true);
                        }}
                        activeOpacity={0.88}
                      >
                        <View style={styles.cardTop}>
                          <View style={{ flex: 1, minWidth: 0, marginRight: 8 }}>
                            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                              <Text style={styles.reqNumber}>{item.requestNumber}</Text>
                              <ChevronRight size={13} color="#94A3B8" />
                            </View>
                            <Text style={styles.customerLine} numberOfLines={1}>
                              {item.customerName} {item.companyName ? `(${item.companyName})` : ""} •{" "}
                              <Text style={{ fontWeight: "700" }}>{item.customerType}</Text>
                            </Text>
                          </View>
                          <View style={[styles.reqStatusBadge, { backgroundColor: st.bg, flexShrink: 0 }]}>
                            <Text style={[styles.reqStatusText, { color: st.text }]}>{st.label}</Text>
                          </View>
                        </View>

                        <View style={styles.cardParamsRow}>
                          <View style={styles.cardParamBadge}>
                            <Text style={styles.cardParamText}>
                              Produk: <Text style={styles.bold}>{item.productName}</Text>
                            </Text>
                          </View>
                          <View style={styles.cardParamBadge}>
                            <Text style={styles.cardParamText}>
                              Daya:{" "}
                              <Text style={styles.bold}>
                                {item.approvedCapacityKwth || item.requestedCapacityKwth} kWth
                              </Text>
                            </Text>
                          </View>
                          <View style={styles.cardParamBadge}>
                            <Text style={styles.cardParamText}>
                              Total:{" "}
                              <Text style={styles.bold}>
                                {(item.estimatedEnergyKwhth || 0).toLocaleString()} kWhth
                              </Text>
                            </Text>
                          </View>
                        </View>

                        <View style={styles.cardActionsRow}>
                          {isUnverified ? (
                            <TouchableOpacity
                              style={[styles.actionBtnPrimary, { backgroundColor: "#166534" }]}
                              onPress={(e) => {
                                e.stopPropagation?.();
                                openProofPreview(item);
                              }}
                            >
                              <Check size={12} color="#FFFFFF" />
                              <Text style={styles.actionBtnPrimaryText}>Verif Struk</Text>
                            </TouchableOpacity>
                          ) : null}

                          <TouchableOpacity
                            style={styles.actionBtnOutline}
                            onPress={() => {
                              setSelectedRequest(item);
                              setDetailModalOpen(true);
                            }}
                          >
                            <Eye size={12} color="#0F172A" />
                            <Text style={styles.actionBtnOutlineText}>Lihat Detail</Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            style={styles.actionBtnPrimary}
                            onPress={() => openAssessment(item)}
                          >
                            <ShieldCheck size={12} color="#FFFFFF" />
                            <Text style={styles.actionBtnPrimaryText}>Asesmen</Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            style={[styles.actionBtnPrimary, { backgroundColor: "#C2410C" }]}
                            onPress={() => openQuotation(item)}
                          >
                            <Tag size={12} color="#FFFFFF" />
                            <Text style={styles.actionBtnPrimaryText}>Penawaran</Text>
                          </TouchableOpacity>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </View>
          )}

          {/* ========================================== */}
          {/* 4. SUB-TAB: PRODUCTS & TARIFFS             */}
          {/* ========================================== */}
          {subTab === "PRODUCTS" && (
            <View style={styles.tabContent}>
              <View style={styles.productsHeaderRow}>
                <View style={{ flex: 1, minWidth: 200 }}>
                  <Text style={styles.productsHeaderTitle}>Katalog & Tarif Energi Panas Bumi</Text>
                  <Text style={{ fontSize: 11, color: "#64748B", marginTop: 2 }}>
                    Kelola foto, spesifikasi, dan tarif acuan produk termal PGE Kamojang.
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.btnCreateProduct}
                  onPress={openCreateProduct}
                  activeOpacity={0.85}
                >
                  <Plus size={14} color="#FFFFFF" />
                  <Text style={styles.btnCreateProductText}>Tambah Produk</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.sectionNotice}>
                <Info size={14} color="#0D7A53" />
                <Text style={styles.sectionNoticeText}>
                  Foto dan tarif acuan yang Anda simpan di sini akan otomatis tampil secara visual di katalog sisi customer dan simulasi biaya.
                </Text>
              </View>

              <View style={[styles.productsGrid, isTablet && styles.productsGridTablet]}>
                {products.map((p) => (
                  <View key={p._id} style={[styles.adminProductCard, isTablet && { width: "48.8%" }]}>
                    {/* Product Photo Banner */}
                    <View style={styles.productCardImageWrap}>
                      {p.imageUrl ? (
                        <Image
                          source={{ uri: normalizeImageUrl(p.imageUrl) }}
                          style={styles.productCardImage}
                          resizeMode="cover"
                        />
                      ) : (
                        <View style={styles.productCardImagePlaceholder}>
                          <ImageIcon size={26} color="#94A3B8" />
                          <Text style={styles.productCardPlaceholderText}>Belum Ada Foto Fasilitas</Text>
                        </View>
                      )}
                      <View style={styles.productImageBadges}>
                        <View style={styles.productCodeBadge}>
                          <Text style={styles.productCodeBadgeText}>{p.code}</Text>
                        </View>
                        <View
                          style={[
                            styles.productStatusPill,
                            !p.isAvailable && { backgroundColor: "#FEE2E2" },
                          ]}
                        >
                          <Text
                            style={[
                              styles.productStatusPillText,
                              !p.isAvailable && { color: "#991B1B" },
                            ]}
                          >
                            {p.isAvailable ? "Tersedia" : "Pemeliharaan"}
                          </Text>
                        </View>
                      </View>
                    </View>

                    <Text style={styles.productCardName}>{p.name}</Text>
                    <Text style={styles.productCardDesc} numberOfLines={2}>
                      {p.description}
                    </Text>

                    <View style={styles.productTariffBox}>
                      <Text style={styles.tariffBoxLabel}>Tarif Acuan per kWhth:</Text>
                      <Text style={styles.tariffBoxVal}>
                        Rp {p.tariffPerKwhth.toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                      </Text>
                    </View>

                    <View style={styles.productSpecsList}>
                      <Text style={styles.specLine}>• Suhu: {p.temperatureRange}</Text>
                      <Text style={styles.specLine}>• Tekanan: {p.pressureRange}</Text>
                      <Text style={styles.specLine}>
                        • Kapasitas Total: {p.totalCapacityKwth} kWth (Teralokasi: {p.allocatedCapacityKwth} kWth)
                      </Text>
                    </View>

                    <View style={styles.adminProductActionRow}>
                      <TouchableOpacity
                        style={styles.btnEditProduct}
                        onPress={() => openEditProduct(p)}
                        activeOpacity={0.8}
                      >
                        <Edit3 size={13} color="#C2410C" />
                        <Text style={styles.btnEditProductText}>Sesuaikan & Ubah Foto</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.btnDeleteProduct}
                        onPress={() => handleDeleteProduct(p)}
                        activeOpacity={0.8}
                      >
                        <Trash2 size={13} color="#DC2626" />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* ========================================== */}
          {/* 4. SUB-TAB: VERIFY PAYMENT & SUPPLY        */}
          {/* ========================================== */}
          {subTab === "VERIFY_PAYMENT" && (
            <View style={styles.tabContent}>
              {/* Top Configuration Card: QRIS & Rekening Mandiri */}
              <View style={styles.qrisConfigBanner}>
                <View style={styles.qrisConfigBannerTop}>
                  <View style={styles.qrisConfigIconWrap}>
                    <QrCode size={22} color="#FFFFFF" />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                      <Text style={styles.qrisConfigTitle}>QRIS & Rekening Pembayaran PGE</Text>
                      <View
                        style={[
                          styles.qrisStatusPill,
                          { backgroundColor: paymentConfig.qrisEnabled ? "#DCFCE7" : "#FEE2E2" },
                        ]}
                      >
                        <Text
                          style={[
                            styles.qrisStatusPillText,
                            { color: paymentConfig.qrisEnabled ? "#15803D" : "#DC2626" },
                          ]}
                        >
                          {paymentConfig.qrisEnabled ? "QRIS Aktif" : "QRIS Nonaktif"}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.qrisConfigSubtitle} numberOfLines={1}>
                      {paymentConfig.qrisMerchantName} • NMID: {paymentConfig.qrisNmid}
                    </Text>
                    <Text style={styles.qrisConfigBankLine} numberOfLines={1}>
                      {paymentConfig.bankName} - {paymentConfig.bankAccountNumber} (a.n. {paymentConfig.bankAccountHolder})
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.btnEditQrisConfig}
                    onPress={openPaymentConfigModal}
                    activeOpacity={0.85}
                  >
                    <Edit3 size={13} color="#C2410C" />
                    <Text style={styles.btnEditQrisConfigText}>Kelola QRIS & Rekening</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Sub-Filters for Verification */}
              <View style={styles.verifyFilterRow}>
                {[
                  { id: "ALL", label: `Semua (${requests.length})` },
                  {
                    id: "PENDING",
                    label: `Perlu Verifikasi (${requests.filter((r) => r.payment?.status === "PENDING_VERIFICATION" || (Boolean(r.payment?.paymentProofUrl) && r.payment?.status !== "PAID")).length
                      })`,
                  },
                  {
                    id: "PAID",
                    label: `Lunas (${requests.filter((r) => r.payment?.status === "PAID").length})`,
                  },
                  {
                    id: "REJECTED",
                    label: `Ditolak (${requests.filter((r) => r.payment?.status === "REJECTED").length})`,
                  },
                ].map((f) => {
                  const active = verifyFilter === f.id;
                  return (
                    <TouchableOpacity
                      key={f.id}
                      style={[styles.verifyFilterPill, active && styles.verifyFilterPillActive]}
                      onPress={() => setVerifyFilter(f.id as any)}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.verifyFilterPillText, active && styles.verifyFilterPillTextActive]}>
                        {f.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Requests List for Payment Verification */}
              {(() => {
                const filteredList = requests.filter((r) => {
                  if (verifyFilter === "PENDING") {
                    return r.payment?.status === "PENDING_VERIFICATION" || (Boolean(r.payment?.paymentProofUrl) && r.payment?.status !== "PAID");
                  }
                  if (verifyFilter === "PAID") return r.payment?.status === "PAID";
                  if (verifyFilter === "REJECTED") return r.payment?.status === "REJECTED";
                  return true;
                }).sort(
                  (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
                );

                if (filteredList.length === 0) {
                  return (
                    <View style={styles.emptyVerificationBox}>
                      <ShieldCheck size={36} color="#94A3B8" />
                      <Text style={styles.emptyVerificationTitle}>Tidak Ada Pengajuan pada Kategori Ini</Text>
                      <Text style={styles.emptyVerificationSub}>
                        {verifyFilter === "PENDING"
                          ? "Semua bukti transfer yang masuk telah berhasil diverifikasi."
                          : "Belum ada transaksi pembayaran yang sesuai dengan filter yang dipilih."}
                      </Text>
                    </View>
                  );
                }

                return (
                  <View style={[styles.verifyGrid, isTablet && styles.verifyGridTablet]}>
                    {filteredList.map((item) => {
                      const payStatus = item.payment?.status || "UNPAID";
                      const hasProof = Boolean(item.payment?.paymentProofUrl);
                      const isPending = payStatus === "PENDING_VERIFICATION" || (hasProof && payStatus !== "PAID");
                      const isPaid = payStatus === "PAID";
                      const isRejected = payStatus === "REJECTED";
                      const hasQuotation = Boolean(item.quotation?.totalCost);

                      return (
                        <TouchableOpacity
                          key={item._id}
                          style={[styles.paymentVerifyCard, isTablet && { width: "48.8%" }]}
                          onPress={() => {
                            setSelectedRequest(item);
                            setDetailModalOpen(true);
                          }}
                          activeOpacity={0.92}
                        >
                          <View style={styles.payTopRow}>
                            <View style={{ flex: 1, minWidth: 0, marginRight: 8 }}>
                              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                                <Text style={styles.payReqNum}>{item.requestNumber}</Text>
                                <ChevronRight size={13} color="#94A3B8" />
                              </View>
                              <Text style={styles.payCustomer} numberOfLines={1}>
                                {item.customerName} {item.companyName ? `(${item.companyName})` : ""}
                              </Text>
                              <Text style={styles.payProductLine} numberOfLines={1}>
                                {item.productName} • {item.approvedCapacityKwth || item.requestedCapacityKwth || 100} kWth
                              </Text>
                            </View>
                            <View
                              style={[
                                styles.payBadge,
                                isPending && { backgroundColor: "#FEF3C7" },
                                isPaid && { backgroundColor: "#DCFCE7" },
                                isRejected && { backgroundColor: "#FEE2E2" },
                                !isPending && !isPaid && !isRejected && item.status === "QUOTATION_SENT" && { backgroundColor: "#EFF6FF" },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.payBadgeText,
                                  isPending && { color: "#92400E" },
                                  isPaid && { color: "#166534" },
                                  isRejected && { color: "#991B1B" },
                                  !isPending && !isPaid && !isRejected && item.status === "QUOTATION_SENT" && { color: "#1D4ED8" },
                                ]}
                              >
                                {isPending
                                  ? "Perlu Verifikasi"
                                  : isPaid
                                    ? "Lunas"
                                    : isRejected
                                      ? "Ditolak"
                                      : item.status === "QUOTATION_SENT"
                                        ? "Penawaran Masuk"
                                        : item.status === "PENDING_REVIEW"
                                          ? "Perlu Asesmen"
                                          : "Belum Bayar"}
                              </Text>
                            </View>
                          </View>

                          {/* Total Bill Row */}
                          {hasQuotation ? (
                            <View style={styles.payBillBox}>
                              <Text style={styles.payBillLabel}>Total Tagihan Resmi:</Text>
                              <Text style={styles.payBillAmount}>
                                Rp {(item.quotation?.totalCost || 0).toLocaleString("id-ID")}
                              </Text>
                            </View>
                          ) : (
                            <View style={[styles.payBillBox, { backgroundColor: "#FFF7ED", borderColor: "#FED7AA" }]}>
                              <View style={{ flex: 1, marginRight: 8 }}>
                                <Text style={[styles.payBillLabel, { color: "#C2410C", fontWeight: "700" }]}>
                                  Surat Penawaran Belum Diterbitkan
                                </Text>
                                <Text style={{ fontSize: 10.5, color: "#9A3412", marginTop: 1 }}>
                                  Estimasi Kebutuhan: {(item.estimatedEnergyKwhth || 0).toLocaleString("id-ID")} kWhth
                                </Text>
                              </View>
                              <TouchableOpacity
                                style={styles.btnSmallQuotationQuick}
                                onPress={(e) => {
                                  e.stopPropagation?.();
                                  openQuotation(item);
                                }}
                                activeOpacity={0.8}
                              >
                                <Tag size={12} color="#FFFFFF" />
                                <Text style={styles.btnSmallQuotationQuickText}>Penawaran</Text>
                              </TouchableOpacity>
                            </View>
                          )}

                          {/* Sender Details */}
                          {(item.payment?.senderName || item.payment?.senderBank || item.payment?.paidAt) && (
                            <View style={styles.senderInfoBox}>
                              <Text style={styles.senderInfoTitle}>Rincian Transfer Pelanggan:</Text>
                              <Text style={styles.senderInfoLine}>
                                • Pengirim:{" "}
                                <Text style={styles.boldText}>
                                  {item.payment?.senderName || "Tidak disebutkan"}
                                </Text>
                              </Text>
                              <Text style={styles.senderInfoLine}>
                                • Bank/Metode:{" "}
                                <Text style={styles.boldText}>
                                  {item.payment?.senderBank || item.payment?.bankName || "Transfer Mandiri"}
                                </Text>
                              </Text>
                              {item.payment?.paidAt && (
                                <Text style={styles.senderInfoLine}>
                                  • Waktu:{" "}
                                  <Text style={styles.boldText}>
                                    {new Date(item.payment.paidAt).toLocaleString("id-ID")}
                                  </Text>
                                </Text>
                              )}
                              {item.payment?.senderNotes ? (
                                <Text style={styles.senderInfoLine}>
                                  • Catatan: "{item.payment.senderNotes}"
                                </Text>
                              ) : null}
                            </View>
                          )}

                          {/* Rejection notice if previously rejected */}
                          {isRejected && (
                            <View style={styles.rejectionNoticeBox}>
                              <AlertCircle size={14} color="#DC2626" />
                              <Text style={styles.rejectionNoticeText}>
                                Alasan Ditolak: {item.payment?.rejectionReason || "Bukti transfer tidak sesuai."}
                              </Text>
                            </View>
                          )}

                          {/* Payment Proof Photo Section */}
                          {item.payment?.paymentProofUrl ? (
                            <View style={styles.proofSectionBox}>
                              <View style={styles.proofHeaderRow}>
                                <Text style={styles.proofSectionLabel}>Foto Bukti Transfer:</Text>
                                <TouchableOpacity
                                  style={styles.btnViewProofModal}
                                  onPress={(e) => {
                                    e.stopPropagation?.();
                                    openProofPreview(item);
                                  }}
                                  activeOpacity={0.8}
                                >
                                  <Eye size={12} color="#0D7A53" />
                                  <Text style={styles.btnViewProofModalText}>Perbesar / Detail</Text>
                                </TouchableOpacity>
                              </View>
                              <TouchableOpacity
                                style={styles.proofImageThumbWrap}
                                onPress={(e) => {
                                  e.stopPropagation?.();
                                  openProofPreview(item);
                                }}
                                activeOpacity={0.85}
                              >
                                <Image
                                  source={{ uri: normalizeImageUrl(item.payment.paymentProofUrl) }}
                                  style={styles.proofImageThumb}
                                  resizeMode="cover"
                                />
                                <View style={styles.proofImageOverlay}>
                                  <Eye size={16} color="#FFFFFF" />
                                  <Text style={styles.proofImageOverlayText}>Lihat Struk</Text>
                                </View>
                              </TouchableOpacity>
                            </View>
                          ) : (
                            <View style={styles.proofEmptyBox}>
                              <Info size={13} color="#94A3B8" />
                              <Text style={styles.proofEmptyText}>
                                Belum ada bukti transfer / struk yang diunggah pemohon.
                              </Text>
                            </View>
                          )}

                          {/* Action Buttons Row - ALWAYS FULLY ACTIONABLE */}
                          <View style={styles.payActionsRow}>
                            {/* Always allow viewing full details modal */}
                            <TouchableOpacity
                              style={styles.actionBtnOutlineSmall}
                              onPress={(e) => {
                                e.stopPropagation?.();
                                setSelectedRequest(item);
                                setDetailModalOpen(true);
                              }}
                              activeOpacity={0.8}
                            >
                              <Eye size={12} color="#0F172A" />
                              <Text style={styles.actionBtnOutlineSmallText}>Detail Lengkap</Text>
                            </TouchableOpacity>

                            {/* If in early assessment / review stage */}
                            {(item.status === "PENDING_REVIEW" || item.status === "TECHNICAL_ASSESSMENT") && (
                              <>
                                <TouchableOpacity
                                  style={[styles.actionBtnPrimarySmall, { backgroundColor: "#2563EB" }]}
                                  onPress={(e) => {
                                    e.stopPropagation?.();
                                    openAssessment(item);
                                  }}
                                  activeOpacity={0.85}
                                >
                                  <ShieldCheck size={12} color="#FFFFFF" />
                                  <Text style={styles.actionBtnPrimarySmallText}>Asesmen</Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                  style={[styles.actionBtnPrimarySmall, { backgroundColor: "#C2410C" }]}
                                  onPress={(e) => {
                                    e.stopPropagation?.();
                                    openQuotation(item);
                                  }}
                                  activeOpacity={0.85}
                                >
                                  <Tag size={12} color="#FFFFFF" />
                                  <Text style={styles.actionBtnPrimarySmallText}>Penawaran</Text>
                                </TouchableOpacity>
                              </>
                            )}

                            {/* If quotation has been sent */}
                            {item.status === "QUOTATION_SENT" && (
                              <TouchableOpacity
                                style={[styles.actionBtnPrimarySmall, { backgroundColor: "#C2410C" }]}
                                onPress={(e) => {
                                  e.stopPropagation?.();
                                  openQuotation(item);
                                }}
                                activeOpacity={0.85}
                              >
                                <Edit3 size={12} color="#FFFFFF" />
                                <Text style={styles.actionBtnPrimarySmallText}>Ubah Penawaran</Text>
                              </TouchableOpacity>
                            )}

                            {/* If approved and unpaid */}
                            {item.status === "APPROVED" && payStatus === "UNPAID" && (
                              <TouchableOpacity
                                style={styles.verifyManualBtn}
                                onPress={(e) => {
                                  e.stopPropagation?.();
                                  handleVerifyPayment(item._id, "APPROVE");
                                }}
                                activeOpacity={0.85}
                              >
                                <Check size={12} color="#166534" />
                                <Text style={styles.verifyManualBtnText}>Verifikasi Manual Lunas</Text>
                              </TouchableOpacity>
                            )}

                            {/* If pending verification (receipt uploaded) */}
                            {isPending && (
                              <>
                                <TouchableOpacity
                                  style={styles.verifyBtn}
                                  onPress={(e) => {
                                    e.stopPropagation?.();
                                    handleVerifyPayment(item._id, "APPROVE");
                                  }}
                                  activeOpacity={0.85}
                                >
                                  <Check size={14} color="#FFFFFF" />
                                  <Text style={styles.verifyBtnText}>Verifikasi Lunas</Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                  style={styles.rejectPayBtn}
                                  onPress={(e) => {
                                    e.stopPropagation?.();
                                    openRejectModal(item);
                                  }}
                                  activeOpacity={0.85}
                                >
                                  <X size={14} color="#DC2626" />
                                  <Text style={styles.rejectPayBtnText}>Tolak Pembayaran</Text>
                                </TouchableOpacity>
                              </>
                            )}

                            {/* If paid and supply not yet active */}
                            {isPaid && item.supply?.status !== "ACTIVE" && (
                              <TouchableOpacity
                                style={styles.activateSupplyBtn}
                                onPress={(e) => {
                                  e.stopPropagation?.();
                                  openActivateSupply(item);
                                }}
                                activeOpacity={0.85}
                              >
                                <Zap size={14} color="#FFFFFF" />
                                <Text style={styles.activateSupplyBtnText}>Aktifkan Pasokan Panas</Text>
                              </TouchableOpacity>
                            )}

                            {/* If supply active */}
                            {item.supply?.status === "ACTIVE" && (
                              <View style={styles.activeSupplyIndicator}>
                                <CheckCircle2 size={14} color="#15803D" />
                                <Text style={styles.activeSupplyText}>
                                  Pasokan Aktif • Meter: {item.supply.meterId}
                                </Text>
                              </View>
                            )}

                            {/* If rejected */}
                            {isRejected && (
                              <TouchableOpacity
                                style={styles.verifyManualBtn}
                                onPress={(e) => {
                                  e.stopPropagation?.();
                                  handleVerifyPayment(item._id, "APPROVE");
                                }}
                                activeOpacity={0.85}
                              >
                                <Text style={styles.verifyManualBtnText}>Setujui Manual</Text>
                              </TouchableOpacity>
                            )}
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                );
              })()}
            </View>
          )}

          {/* ========================================== */}
          {/* 5. SUB-TAB: METER MONITORING               */}
          {/* ========================================== */}
          {subTab === "MONITORING" && (
            <View style={styles.tabContent}>
              <Text style={styles.tabHeading}>Pencatatan Meter & Monitoring Energi</Text>
              <View style={[styles.meterGrid, isTablet && styles.meterGridTablet]}>
                {requests
                  .filter((r) => r.supply?.status === "ACTIVE")
                  .map((item) => (
                    <View key={item._id} style={[styles.meterCard, isTablet && { width: "48.8%" }]}>
                      <View style={styles.meterCardTop}>
                        <View style={{ flex: 1, minWidth: 0, marginRight: 8 }}>
                          <Text style={styles.meterCustomer} numberOfLines={1}>{item.customerName}</Text>
                          <Text style={styles.meterSub} numberOfLines={1}>
                            {item.requestNumber} • Meter ID: {item.supply.meterId || "MTR-001"}
                          </Text>
                        </View>
                        <TouchableOpacity
                          style={styles.recordMeterBtn}
                          onPress={() => openRecordMeter(item)}
                        >
                          <Plus size={12} color="#FFFFFF" />
                          <Text style={styles.recordMeterBtnText}>Input Meter</Text>
                        </TouchableOpacity>
                      </View>

                      <View style={styles.meterStats}>
                        <View style={styles.meterStatCol}>
                          <Text style={styles.mStatLabel}>Pembacaan Terakhir</Text>
                          <Text style={styles.mStatVal}>
                            {(item.supply?.currentMeterReadingKwhth || 0).toLocaleString()} kWhth
                          </Text>
                        </View>
                        <View style={styles.meterStatCol}>
                          <Text style={styles.mStatLabel}>Konsumsi Kumulatif</Text>
                          <Text style={[styles.mStatVal, { color: "#15803D" }]}>
                            {(item.supply?.totalConsumptionKwhth || 0).toLocaleString()} kWhth
                          </Text>
                        </View>
                      </View>
                    </View>
                  ))}
              </View>
            </View>
          )}
        </View>
      )}

      {/* ========================================== */}
      {/* MODAL: TECHNICAL ASSESSMENT                */}
      {/* ========================================== */}
      <Modal visible={assessmentModalOpen} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxWidth: isTablet ? 540 : "92%" }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalHeaderTitle}>Penilaian Teknis Kelayakan Panas</Text>
              <TouchableOpacity onPress={() => setAssessmentModalOpen(false)}>
                <X size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 420 }} showsVerticalScrollIndicator={false}>
              <Text style={styles.modalSubHeader}>
                Pemohon: {selectedRequest?.customerName} ({selectedRequest?.customerType})
              </Text>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Hasil Penilaian Kelayakan *</Text>
                <View style={styles.optionsRow}>
                  {["FEASIBLE", "NEED_DATA", "NEED_SURVEY", "NEED_INFRASTRUCTURE"].map((st) => (
                    <TouchableOpacity
                      key={st}
                      style={[
                        styles.optionChip,
                        feasibilityStatus === st && styles.optionChipActive,
                      ]}
                      onPress={() => setFeasibilityStatus(st)}
                    >
                      <Text
                        style={[
                          styles.optionChipText,
                          feasibilityStatus === st && styles.optionChipTextActive,
                        ]}
                      >
                        {st === "FEASIBLE"
                          ? "Layak"
                          : st === "NEED_DATA"
                            ? "Butuh Data"
                            : st === "NEED_SURVEY"
                              ? "Survei Lokasi"
                              : "Infrastruktur"}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Daya Thermal yang Disetujui (kWth) *</Text>
                <TextInput
                  style={styles.formInput}
                  keyboardType="numeric"
                  value={approvedKwth}
                  onChangeText={setApprovedKwth}
                  placeholder="100"
                />
              </View>

              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>Kebutuhan Pipa Jaringan Baru</Text>
                <Switch
                  value={pipelineNeeded}
                  onValueChange={setPipelineNeeded}
                  trackColor={{ false: "#CBD5E1", true: "#0D7A53" }}
                />
              </View>

              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>Kebutuhan Heat Exchanger Baru</Text>
                <Switch
                  value={heatExchangerNeeded}
                  onValueChange={setHeatExchangerNeeded}
                  trackColor={{ false: "#CBD5E1", true: "#0D7A53" }}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Catatan Teknis Pemeriksa</Text>
                <TextInput
                  style={[styles.formInput, { minHeight: 60, textAlignVertical: "top" }]}
                  multiline
                  value={technicalNotes}
                  onChangeText={setTechnicalNotes}
                  placeholder="Catatan inspeksi jarak sumur, suhu, dan tekanan..."
                />
              </View>
            </ScrollView>

            <TouchableOpacity
              style={styles.modalSubmitBtn}
              onPress={handleSaveAssessment}
              disabled={savingAction}
              activeOpacity={0.85}
            >
              {savingAction ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.modalSubmitBtnText}>Simpan Penilaian Teknis</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ========================================== */}
      {/* MODAL: SEND QUOTATION                      */}
      {/* ========================================== */}
      <Modal visible={quotationModalOpen} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxWidth: isTablet ? 560 : "94%" }]}>
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flex: 1, paddingRight: 8 }}>
                <View style={styles.quoteModalHeaderIcon}>
                  <Calculator size={18} color="#0D7A53" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalHeaderTitle} numberOfLines={1}>Terbitkan Surat Penawaran</Text>
                  <Text style={{ fontSize: 11, color: "#64748B" }} numberOfLines={1}>
                    Kalkulator Otomatis • {selectedRequest?.requestNumber || "GH-Req"}
                  </Text>
                </View>
              </View>
              <TouchableOpacity onPress={() => setQuotationModalOpen(false)}>
                <X size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 480 }} showsVerticalScrollIndicator={false}>
              {/* REAL-TIME CALCULATION SUMMARY CARD */}
              <View style={styles.quoteCalcCard}>
                <View style={styles.quoteCalcHeader}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                    <Sparkles size={16} color="#0D7A53" />
                    <Text style={styles.quoteCalcTitle}>Kalkulasi Biaya Otomatis</Text>
                  </View>
                  <View style={styles.quoteBadgeAuto}>
                    <Text style={styles.quoteBadgeAutoText}>Real-Time PGE</Text>
                  </View>
                </View>

                {/* Spec details row */}
                <View style={styles.quoteCalcSpecGrid}>
                  <View style={styles.quoteCalcSpecItem}>
                    <Text style={styles.quoteCalcSpecLabel}>Daya Disetujui</Text>
                    <Text style={styles.quoteCalcSpecVal}>{quoteCalc?.kw || 0} kWth</Text>
                  </View>
                  <View style={styles.quoteCalcSpecItem}>
                    <Text style={styles.quoteCalcSpecLabel}>Waktu Operasi</Text>
                    <Text style={styles.quoteCalcSpecVal}>
                      {quoteCalc?.dailyHours || 8}j × {quoteCalc?.daysPerMonth || 25}h ({quoteCalc?.durationMonths || 1} bln)
                    </Text>
                  </View>
                  <View style={styles.quoteCalcSpecItem}>
                    <Text style={styles.quoteCalcSpecLabel}>Total Kontrak Energi</Text>
                    <Text style={[styles.quoteCalcSpecVal, { color: "#0D7A53", fontWeight: "700" }]}>
                      {(quoteCalc?.totalEnergyKwhth || 0).toLocaleString("id-ID")} kWhth
                    </Text>
                  </View>
                </View>

                {/* Formula indicator */}
                <Text style={styles.quoteCalcFormulaText}>
                  Rumus: {quoteCalc?.kw || 0} kWth × {quoteCalc?.totalHours || 0} jam = {(quoteCalc?.totalEnergyKwhth || 0).toLocaleString("id-ID")} kWhth × Rp {(quoteCalc?.tariff || 0).toLocaleString("id-ID")}
                </Text>

                {/* Subtotals breakdown */}
                <View style={styles.quoteCalcBreakdown}>
                  <View style={styles.quoteCalcRow}>
                    <Text style={styles.quoteCalcRowLabel}>Biaya Energi Panas:</Text>
                    <Text style={styles.quoteCalcRowVal}>
                      Rp {(quoteCalc?.energyCost || 0).toLocaleString("id-ID")}
                    </Text>
                  </View>

                  {(Number(quoteCalc?.connection) > 0 || Number(quoteCalc?.installation) > 0) && (
                    <View style={styles.quoteCalcRow}>
                      <Text style={styles.quoteCalcRowLabel}>Biaya Sambungan & Instalasi:</Text>
                      <Text style={styles.quoteCalcRowVal}>
                        Rp {((quoteCalc?.connection || 0) + (quoteCalc?.installation || 0)).toLocaleString("id-ID")}
                      </Text>
                    </View>
                  )}

                  {Number(quoteCalc?.admin) > 0 && (
                    <View style={styles.quoteCalcRow}>
                      <Text style={styles.quoteCalcRowLabel}>Administrasi & Sertifikasi:</Text>
                      <Text style={styles.quoteCalcRowVal}>
                        Rp {(quoteCalc?.admin || 0).toLocaleString("id-ID")}
                      </Text>
                    </View>
                  )}

                  {Number(quoteCalc?.disc) > 0 && (
                    <View style={styles.quoteCalcRow}>
                      <Text style={[styles.quoteCalcRowLabel, { color: "#DC2626" }]}>Diskon Kemitraan:</Text>
                      <Text style={[styles.quoteCalcRowVal, { color: "#DC2626" }]}>
                        - Rp {(quoteCalc?.disc || 0).toLocaleString("id-ID")}
                      </Text>
                    </View>
                  )}
                </View>

                {/* Grand Total Box */}
                <View style={styles.quoteGrandTotalBox}>
                  <View>
                    <Text style={styles.quoteGrandTotalLabel}>TOTAL PENAWARAN RESMI</Text>
                    <Text style={styles.quoteGrandTotalSub}>Termasuk seluruh biaya & sertifikasi</Text>
                  </View>
                  <Text style={styles.quoteGrandTotalVal}>
                    Rp {(quoteCalc?.grandTotal || 0).toLocaleString("id-ID")}
                  </Text>
                </View>
              </View>

              {/* INPUT FIELDS WITH QUICK PRESET PILLS */}
              <View style={styles.formGroup}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                  <Text style={styles.formLabel}>Tarif Energi per kWhth (Rp) *</Text>
                  <Text style={{ fontSize: 10, color: "#64748B" }}>Acuan Komersial PGE</Text>
                </View>
                <TextInput
                  style={styles.formInput}
                  keyboardType="numeric"
                  value={quoteTariff}
                  onChangeText={setQuoteTariff}
                  placeholder="149.56"
                />
                <View style={styles.presetPillRow}>
                  <TouchableOpacity
                    style={[styles.presetPill, (quoteTariff === "149.56" || quoteTariff === "149,56") && styles.presetPillActive]}
                    onPress={() => setQuoteTariff("149.56")}
                  >
                    <Text style={[styles.presetPillText, (quoteTariff === "149.56" || quoteTariff === "149,56") && styles.presetPillTextActive]}>
                      Steam: Rp 149,56
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.presetPill, (quoteTariff === "116.00" || quoteTariff === "116,00" || quoteTariff === "116") && styles.presetPillActive]}
                    onPress={() => setQuoteTariff("116.00")}
                  >
                    <Text style={[styles.presetPillText, (quoteTariff === "116.00" || quoteTariff === "116,00" || quoteTariff === "116") && styles.presetPillTextActive]}>
                      Brine: Rp 116,00
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Biaya Koneksi Jaringan (Rp)</Text>
                <TextInput
                  style={styles.formInput}
                  keyboardType="numeric"
                  value={connectionFee}
                  onChangeText={setConnectionFee}
                  placeholder="0"
                />
                <View style={styles.presetPillRow}>
                  <TouchableOpacity
                    style={[styles.presetPill, connectionFee === "0" && styles.presetPillActive]}
                    onPress={() => setConnectionFee("0")}
                  >
                    <Text style={[styles.presetPillText, connectionFee === "0" && styles.presetPillTextActive]}>Bebas Biaya (Rp 0)</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.presetPill, connectionFee === "500000" && styles.presetPillActive]}
                    onPress={() => setConnectionFee("500000")}
                  >
                    <Text style={[styles.presetPillText, connectionFee === "500000" && styles.presetPillTextActive]}>Rp 500.000</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.presetPill, connectionFee === "1000000" && styles.presetPillActive]}
                    onPress={() => setConnectionFee("1000000")}
                  >
                    <Text style={[styles.presetPillText, connectionFee === "1000000" && styles.presetPillTextActive]}>Rp 1.000.000</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Biaya Instalasi Heat Exchanger (Rp)</Text>
                <TextInput
                  style={styles.formInput}
                  keyboardType="numeric"
                  value={installationFee}
                  onChangeText={setInstallationFee}
                  placeholder="0"
                />
                <View style={styles.presetPillRow}>
                  <TouchableOpacity
                    style={[styles.presetPill, installationFee === "0" && styles.presetPillActive]}
                    onPress={() => setInstallationFee("0")}
                  >
                    <Text style={[styles.presetPillText, installationFee === "0" && styles.presetPillTextActive]}>Mandiri (Rp 0)</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.presetPill, installationFee === "250000" && styles.presetPillActive]}
                    onPress={() => setInstallationFee("250000")}
                  >
                    <Text style={[styles.presetPillText, installationFee === "250000" && styles.presetPillTextActive]}>Rp 250.000</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.presetPill, installationFee === "500000" && styles.presetPillActive]}
                    onPress={() => setInstallationFee("500000")}
                  >
                    <Text style={[styles.presetPillText, installationFee === "500000" && styles.presetPillTextActive]}>Rp 500.000</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Biaya Administrasi & Sertifikasi (Rp)</Text>
                <TextInput
                  style={styles.formInput}
                  keyboardType="numeric"
                  value={adminFee}
                  onChangeText={setAdminFee}
                  placeholder="50000"
                />
                <View style={styles.presetPillRow}>
                  <TouchableOpacity
                    style={[styles.presetPill, adminFee === "0" && styles.presetPillActive]}
                    onPress={() => setAdminFee("0")}
                  >
                    <Text style={[styles.presetPillText, adminFee === "0" && styles.presetPillTextActive]}>Rp 0</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.presetPill, adminFee === "50000" && styles.presetPillActive]}
                    onPress={() => setAdminFee("50000")}
                  >
                    <Text style={[styles.presetPillText, adminFee === "50000" && styles.presetPillTextActive]}>Standar: Rp 50.000</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Diskon Kemitraan (Rp)</Text>
                <TextInput
                  style={styles.formInput}
                  keyboardType="numeric"
                  value={discount}
                  onChangeText={setDiscount}
                  placeholder="0"
                />
                <View style={styles.presetPillRow}>
                  <TouchableOpacity
                    style={[styles.presetPill, discount === "0" && styles.presetPillActive]}
                    onPress={() => setDiscount("0")}
                  >
                    <Text style={[styles.presetPillText, discount === "0" && styles.presetPillTextActive]}>Rp 0</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.presetPill}
                    onPress={() => {
                      if (quoteCalc) {
                        const disc5 = Math.round(quoteCalc.subtotalBeforeDiscount * 0.05);
                        setDiscount(String(disc5));
                      }
                    }}
                  >
                    <Text style={styles.presetPillText}>Diskon 5%</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.presetPill}
                    onPress={() => {
                      if (quoteCalc) {
                        const disc10 = Math.round(quoteCalc.subtotalBeforeDiscount * 0.1);
                        setDiscount(String(disc10));
                      }
                    }}
                  >
                    <Text style={styles.presetPillText}>Diskon 10%</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </ScrollView>

            <TouchableOpacity
              style={[styles.modalSubmitBtn, { backgroundColor: "#0D7A53" }]}
              onPress={handleSendQuotation}
              disabled={savingAction}
              activeOpacity={0.85}
            >
              {savingAction ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 }}>
                  <Send size={15} color="#FFFFFF" />
                  <Text style={styles.modalSubmitBtnText}>
                    Kirim Penawaran (Rp {(quoteCalc?.grandTotal || 0).toLocaleString("id-ID")}) ke Pelanggan
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ========================================== */}
      {/* MODAL: ACTIVATE SUPPLY                     */}
      {/* ========================================== */}
      <Modal visible={activateSupplyModalOpen} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxWidth: isTablet ? 540 : "92%" }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalHeaderTitle}>Aktivasi Pasokan Energi Panas</Text>
              <TouchableOpacity onPress={() => setActivateSupplyModalOpen(false)}>
                <X size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Nomor Seri / ID Meter Energi *</Text>
              <TextInput style={styles.formInput} value={meterId} onChangeText={setMeterId} />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Angka Awal Meter (kWhth)</Text>
              <TextInput
                style={styles.formInput}
                keyboardType="numeric"
                value={initialMeterVal}
                onChangeText={setInitialMeterVal}
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Catatan Pasokan & Keselamatan</Text>
              <TextInput
                style={[styles.formInput, { minHeight: 50, textAlignVertical: "top" }]}
                multiline
                value={supplyNotes}
                onChangeText={setSupplyNotes}
              />
            </View>

            <TouchableOpacity
              style={[styles.modalSubmitBtn, { backgroundColor: "#15803D" }]}
              onPress={handleActivateSupply}
              disabled={savingAction}
              activeOpacity={0.85}
            >
              {savingAction ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.modalSubmitBtnText}>Konfirmasi Pasokan Aktif</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ========================================== */}
      {/* MODAL: RECORD METER                        */}
      {/* ========================================== */}
      <Modal visible={meterModalOpen} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxWidth: isTablet ? 540 : "92%" }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalHeaderTitle}>Input Pembacaan Meter Energi</Text>
              <TouchableOpacity onPress={() => setMeterModalOpen(false)}>
                <X size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Periode Pencatatan (YYYY-MM)</Text>
              <TextInput
                style={styles.formInput}
                value={readingPeriod}
                onChangeText={setReadingPeriod}
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Angka Meter Kumulatif Saat Ini (kWhth) *</Text>
              <TextInput
                style={styles.formInput}
                keyboardType="numeric"
                value={currentReadingInput}
                onChangeText={setCurrentReadingInput}
              />
            </View>

            <TouchableOpacity
              style={styles.modalSubmitBtn}
              onPress={handleRecordMeter}
              disabled={savingAction}
              activeOpacity={0.85}
            >
              {savingAction ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.modalSubmitBtnText}>Simpan Catatan Meter</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ========================================== */}
      {/* MODAL: DETAIL APPLICATION                  */}
      {/* ========================================== */}
      <Modal visible={detailModalOpen} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxWidth: isTablet ? 640 : "94%", maxHeight: "90%" }]}>
            {selectedRequest && (
              <>
                <View style={styles.modalHeader}>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <Text style={styles.modalHeaderTitle}>{selectedRequest.requestNumber}</Text>
                      {(() => {
                        const st = getStatusBadge(selectedRequest.status);
                        return (
                          <View style={[styles.tableStatusPill, { backgroundColor: st.bg }]}>
                            <Text style={[styles.tableStatusText, { color: st.text }]}>{st.label}</Text>
                          </View>
                        );
                      })()}
                    </View>
                    <Text style={styles.detailDateText}>
                      Diajukan: {new Date(selectedRequest.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}
                    </Text>
                  </View>
                  <TouchableOpacity onPress={() => setDetailModalOpen(false)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                    <X size={20} color="#64748B" />
                  </TouchableOpacity>
                </View>

                <ScrollView style={{ flexShrink: 1, marginVertical: 8 }} showsVerticalScrollIndicator={false}>
                  {/* Section: Customer Profile */}
                  <View style={styles.detailSectionBox}>
                    <View style={styles.detailSectionHeader}>
                      <User size={14} color="#0D7A53" />
                      <Text style={styles.detailSectionTitle}>Data Pemohon & Usaha</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Nama Pemohon</Text>
                      <Text style={styles.detailVal}>{selectedRequest.customerName}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Kategori Pemohon</Text>
                      <Text style={styles.detailVal}>{selectedRequest.customerType} • {selectedRequest.businessCategory || "-"}</Text>
                    </View>
                    {selectedRequest.companyName ? (
                      <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Perusahaan</Text>
                        <Text style={styles.detailVal}>{selectedRequest.companyName}</Text>
                      </View>
                    ) : null}
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>WhatsApp / HP</Text>
                      <Text style={styles.detailVal}>{selectedRequest.customerPhone}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Email</Text>
                      <Text style={styles.detailVal}>{selectedRequest.customerEmail}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Alamat Domisili</Text>
                      <Text style={styles.detailVal}>{selectedRequest.businessAddress}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Lokasi Pemanfaatan</Text>
                      <Text style={styles.detailVal}>{selectedRequest.utilizationLocation || selectedRequest.businessAddress}</Text>
                    </View>
                  </View>

                  {/* Section: Technical & Energy */}
                  <View style={styles.detailSectionBox}>
                    <View style={styles.detailSectionHeader}>
                      <Zap size={14} color="#0D7A53" />
                      <Text style={styles.detailSectionTitle}>Spesifikasi Kebutuhan Thermal</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Produk Energi</Text>
                      <Text style={styles.detailVal}>{selectedRequest.productName} ({selectedRequest.energyType})</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Daya Diajukan</Text>
                      <Text style={styles.detailValBold}>{selectedRequest.requestedCapacityKwth} kWth</Text>
                    </View>
                    {selectedRequest.approvedCapacityKwth ? (
                      <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Daya Disetujui Asesmen</Text>
                        <Text style={[styles.detailValBold, { color: "#0D7A53" }]}>{selectedRequest.approvedCapacityKwth} kWth</Text>
                      </View>
                    ) : null}
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Pola Operasional</Text>
                      <Text style={styles.detailVal}>{selectedRequest.dailyHours} jam/hari • {selectedRequest.daysPerMonth} hari/bulan</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Durasi Pasokan</Text>
                      <Text style={styles.detailVal}>{selectedRequest.durationMonths} Bulan</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Estimasi Konsumsi Energi</Text>
                      <Text style={styles.detailVal}>{(selectedRequest.estimatedEnergyKwhth || 0).toLocaleString("id-ID")} kWhth / bulan</Text>
                    </View>
                    {selectedRequest.utilizationPurpose ? (
                      <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Tujuan Pemanfaatan</Text>
                        <Text style={styles.detailVal}>{selectedRequest.utilizationPurpose}</Text>
                      </View>
                    ) : null}
                  </View>

                  {/* Section: Technical Assessment Info */}
                  {selectedRequest.technicalAssessment && (
                    <View style={styles.detailSectionBox}>
                      <View style={styles.detailSectionHeader}>
                        <ShieldCheck size={14} color="#2563EB" />
                        <Text style={styles.detailSectionTitle}>Hasil Kajian Teknis PGE</Text>
                      </View>
                      <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Status Kelayakan</Text>
                        <Text style={styles.detailValBold}>
                          {selectedRequest.technicalAssessment.feasibilityStatus === "FEASIBLE"
                            ? "Layak (Feasible)"
                            : selectedRequest.technicalAssessment.feasibilityStatus === "NEED_DATA"
                              ? "Perlu Data Tambahan"
                              : selectedRequest.technicalAssessment.feasibilityStatus === "NEED_SURVEY"
                                ? "Perlu Survei Lapangan"
                                : "Perlu Infrastruktur"}
                        </Text>
                      </View>
                      <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Pipa Tambahan</Text>
                        <Text style={styles.detailVal}>{selectedRequest.technicalAssessment.pipelineNeeded ? "Perlu Dibangun" : "Memadai"}</Text>
                      </View>
                      <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Heat Exchanger</Text>
                        <Text style={styles.detailVal}>{selectedRequest.technicalAssessment.heatExchangerNeeded ? "Perlu Disediakan PGE" : "Disediakan Mandiri"}</Text>
                      </View>
                      {selectedRequest.technicalAssessment.technicalNotes ? (
                        <View style={styles.detailRow}>
                          <Text style={styles.detailLabel}>Catatan Inspeksi Teknis</Text>
                          <Text style={styles.detailVal}>{selectedRequest.technicalAssessment.technicalNotes}</Text>
                        </View>
                      ) : null}
                    </View>
                  )}

                  {/* Section: Quotation Info */}
                  {selectedRequest.quotation && (
                    <View style={styles.detailSectionBox}>
                      <View style={styles.detailSectionHeader}>
                        <Tag size={14} color="#0D7A53" />
                        <Text style={styles.detailSectionTitle}>Surat Penawaran Resmi (Quotation)</Text>
                      </View>
                      <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>No. Penawaran</Text>
                        <Text style={styles.detailValBold}>{selectedRequest.quotation.quotationNumber}</Text>
                      </View>
                      <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Tarif per kWhth</Text>
                        <Text style={styles.detailVal}>Rp {selectedRequest.quotation.tariffPerKwhth.toLocaleString("id-ID")}</Text>
                      </View>
                      <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Biaya Energi</Text>
                        <Text style={styles.detailVal}>Rp {selectedRequest.quotation.energyCost.toLocaleString("id-ID")}</Text>
                      </View>
                      <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Biaya Sambungan / Instalasi</Text>
                        <Text style={styles.detailVal}>Rp {(selectedRequest.quotation.connectionFee + selectedRequest.quotation.installationFee).toLocaleString("id-ID")}</Text>
                      </View>
                      <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Total Tagihan Penawaran</Text>
                        <Text style={[styles.detailValBold, { color: "#0D7A53", fontSize: 13 }]}>Rp {selectedRequest.quotation.totalCost.toLocaleString("id-ID")}</Text>
                      </View>
                      <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Tanggapan Pelanggan</Text>
                        <Text style={styles.detailValBold}>{selectedRequest.quotation.status === "ACCEPTED" ? "Disetujui Pelanggan ✅" : selectedRequest.quotation.status === "REJECTED" ? "Ditolak Pelanggan ❌" : "Menunggu Tanggapan"}</Text>
                      </View>
                    </View>
                  )}

                  {/* Section: Payment & Supply Status */}
                  <View style={styles.detailSectionBox}>
                    <View style={styles.detailSectionHeader}>
                      <CreditCard size={14} color="#D97706" />
                      <Text style={styles.detailSectionTitle}>Status Pembayaran & Pasokan</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Status Pembayaran</Text>
                      <Text style={styles.detailValBold}>
                        {selectedRequest.payment?.status === "PAID"
                          ? "Lunas Terverifikasi ✅"
                          : selectedRequest.payment?.status === "PENDING_VERIFICATION"
                            ? "Menunggu Verifikasi Admin ⏳"
                            : selectedRequest.payment?.paymentProofUrl
                              ? "Bukti Diunggah (Perlu Verifikasi) ⏳"
                              : "Belum Bayar"}
                      </Text>
                    </View>
                    {selectedRequest.payment?.bankName ? (
                      <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Rekening Tujuan</Text>
                        <Text style={styles.detailVal}>{selectedRequest.payment.bankName}</Text>
                      </View>
                    ) : null}
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Status Pasokan Panas</Text>
                      <Text style={styles.detailValBold}>
                        {selectedRequest.supply?.status === "ACTIVE"
                          ? `Aktif Mengalir 🚀 (Meter ID: ${selectedRequest.supply.meterId || "-"})`
                          : "Belum Aktif"}
                      </Text>
                    </View>
                  </View>

                  {/* Section: Bukti Pembayaran / Struk Transfer */}
                  <View style={[styles.detailSectionBox, Boolean(selectedRequest.payment?.paymentProofUrl) && { borderColor: "#86EFAC", backgroundColor: "#F0FDF4" }]}>
                    <View style={styles.detailSectionHeader}>
                      <ImageIcon size={14} color={selectedRequest.payment?.paymentProofUrl ? "#166534" : "#64748B"} />
                      <Text style={[styles.detailSectionTitle, selectedRequest.payment?.paymentProofUrl && { color: "#166534" }]}>
                        Bukti Pembayaran / Struk Transfer Pelanggan
                      </Text>
                    </View>

                    {selectedRequest.payment?.paymentProofUrl ? (
                      <View style={{ gap: 8, marginTop: 4 }}>
                        {/* Meta information */}
                        <View style={styles.detailProofMetaBox}>
                          {selectedRequest.payment.senderName ? (
                            <Text style={styles.detailProofMetaText}>
                              • Pengirim: <Text style={styles.boldText}>{selectedRequest.payment.senderName}</Text>
                            </Text>
                          ) : null}
                          {selectedRequest.payment.senderBank ? (
                            <Text style={styles.detailProofMetaText}>
                              • Rekening/Saluran: <Text style={styles.boldText}>{selectedRequest.payment.senderBank}</Text>
                            </Text>
                          ) : null}
                          {selectedRequest.payment.paidAt ? (
                            <Text style={styles.detailProofMetaText}>
                              • Waktu Unggah: <Text style={styles.boldText}>{new Date(selectedRequest.payment.paidAt).toLocaleString("id-ID")}</Text>
                            </Text>
                          ) : null}
                          {selectedRequest.payment.senderNotes ? (
                            <Text style={styles.detailProofMetaText}>
                              • Catatan: "{selectedRequest.payment.senderNotes}"
                            </Text>
                          ) : null}
                        </View>

                        {/* Struk Image Preview */}
                        <TouchableOpacity
                          style={styles.detailProofImgWrap}
                          onPress={() => openProofPreview(selectedRequest)}
                          activeOpacity={0.88}
                        >
                          <Image
                            source={{ uri: normalizeImageUrl(selectedRequest.payment.paymentProofUrl) }}
                            style={styles.detailProofImg}
                            resizeMode="contain"
                          />
                          <View style={styles.detailProofImgOverlay}>
                            <Eye size={13} color="#FFFFFF" />
                            <Text style={styles.detailProofImgOverlayText}>Perbesar Gambar Struk</Text>
                          </View>
                        </TouchableOpacity>

                        {/* Inline Verification Buttons inside the modal */}
                        {selectedRequest.payment.status !== "PAID" && (
                          <View style={styles.detailProofInlineActions}>
                            <TouchableOpacity
                              style={[styles.btnSmallPrimary, { backgroundColor: "#166534", flex: 1, paddingVertical: 10 }]}
                              onPress={() => {
                                setDetailModalOpen(false);
                                handleVerifyPayment(selectedRequest._id, "APPROVE");
                              }}
                            >
                              <Check size={14} color="#FFFFFF" />
                              <Text style={[styles.btnSmallPrimaryText, { fontSize: 12 }]}>Setujui & Lunas</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={[styles.btnSmallPrimary, { backgroundColor: "#DC2626", flex: 1, paddingVertical: 10 }]}
                              onPress={() => {
                                setDetailModalOpen(false);
                                openRejectModal(selectedRequest);
                              }}
                            >
                              <X size={14} color="#FFFFFF" />
                              <Text style={[styles.btnSmallPrimaryText, { fontSize: 12 }]}>Tolak Pembayaran</Text>
                            </TouchableOpacity>
                          </View>
                        )}
                      </View>
                    ) : (
                      <View style={styles.detailProofEmptyBox}>
                        <Info size={14} color="#94A3B8" />
                        <Text style={styles.detailProofEmptyText}>
                          Belum ada bukti transfer / struk yang diunggah pemohon untuk nomor pengajuan ini.
                        </Text>
                      </View>
                    )}
                  </View>
                </ScrollView>

                {/* Direct Action Footer */}
                <View style={styles.detailActionFooter}>
                  {/* Proof verification actions if proof uploaded */}
                  {Boolean(selectedRequest.payment?.paymentProofUrl) && selectedRequest.payment?.status !== "PAID" && (
                    <>
                      <TouchableOpacity
                        style={[styles.btnSmallPrimary, { backgroundColor: "#166534" }]}
                        onPress={() => {
                          setDetailModalOpen(false);
                          handleVerifyPayment(selectedRequest._id, "APPROVE");
                        }}
                      >
                        <Check size={13} color="#FFFFFF" />
                        <Text style={styles.btnSmallPrimaryText}>Verifikasi Lunas</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.btnSmallPrimary, { backgroundColor: "#DC2626" }]}
                        onPress={() => {
                          setDetailModalOpen(false);
                          openRejectModal(selectedRequest);
                        }}
                      >
                        <X size={13} color="#FFFFFF" />
                        <Text style={styles.btnSmallPrimaryText}>Tolak Bayar</Text>
                      </TouchableOpacity>
                    </>
                  )}

                  {/* Supply activation if paid */}
                  {selectedRequest.payment?.status === "PAID" && selectedRequest.supply?.status !== "ACTIVE" && (
                    <TouchableOpacity
                      style={[styles.btnSmallPrimary, { backgroundColor: "#C2410C" }]}
                      onPress={() => {
                        setDetailModalOpen(false);
                        openActivateSupply(selectedRequest);
                      }}
                    >
                      <Zap size={13} color="#FFFFFF" />
                      <Text style={styles.btnSmallPrimaryText}>Aktifkan Pasokan</Text>
                    </TouchableOpacity>
                  )}

                  <TouchableOpacity
                    style={styles.btnSmallPrimary}
                    onPress={() => {
                      setDetailModalOpen(false);
                      openAssessment(selectedRequest);
                    }}
                  >
                    <ShieldCheck size={13} color="#FFFFFF" />
                    <Text style={styles.btnSmallPrimaryText}>Asesmen Teknis</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.btnSmallPrimary, { backgroundColor: "#C2410C" }]}
                    onPress={() => {
                      setDetailModalOpen(false);
                      openQuotation(selectedRequest);
                    }}
                  >
                    <Tag size={13} color="#FFFFFF" />
                    <Text style={styles.btnSmallPrimaryText}>Penawaran</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.detailCloseBtn}
                    onPress={() => setDetailModalOpen(false)}
                  >
                    <Text style={styles.detailCloseBtnText}>Tutup</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* ========================================== */}
      {/* ========================================== */}
      {/* MODAL: PAYMENT CONFIGURATION (QRIS & BANK) */}
      {/* ========================================== */}
      <Modal visible={paymentConfigModalOpen} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxWidth: isTablet ? 560 : "92%" }]}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalHeaderTitle}>Konfigurasi QRIS & Rekening Mandiri</Text>
                <Text style={styles.modalSubHeader}>
                  Atur QRIS resmi dan rekening tujuan pembayaran manual Geo-Heat
                </Text>
              </View>
              <TouchableOpacity onPress={() => setPaymentConfigModalOpen(false)}>
                <X size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 460 }} showsVerticalScrollIndicator={false}>
              {/* Toggle QRIS Active */}
              <View style={styles.switchRow}>
                <View style={{ flex: 1, marginRight: 10 }}>
                  <Text style={styles.switchLabel}>Status Pembayaran QRIS</Text>
                  <Text style={styles.switchSubLabel}>
                    Tampilkan kode QRIS pada tagihan pelanggan yang telah disetujui.
                  </Text>
                </View>
                <Switch
                  value={configQrisEnabled}
                  onValueChange={setConfigQrisEnabled}
                  trackColor={{ false: "#CBD5E1", true: "#C2410C" }}
                />
              </View>

              {/* QRIS Image Upload Section */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Gambar QRIS Resmi *</Text>
                <View style={styles.qrisPreviewWrap}>
                  {uploadingQrisPhoto ? (
                    <ActivityIndicator size="small" color="#C2410C" />
                  ) : configQrisImageUrl ? (
                    <Image
                      source={{ uri: normalizeImageUrl(configQrisImageUrl) }}
                      style={styles.qrisPreviewImg}
                      resizeMode="contain"
                    />
                  ) : (
                    <View style={styles.qrisPlaceholder}>
                      <QrCode size={40} color="#94A3B8" />
                      <Text style={styles.qrisPlaceholderText}>Belum ada gambar QRIS dipilih</Text>
                    </View>
                  )}
                </View>

                {/* Upload Buttons */}
                <View style={styles.modalPhotoButtons}>
                  <TouchableOpacity
                    style={styles.modalPhotoBtn}
                    onPress={handlePickQrisImage}
                    disabled={uploadingQrisPhoto}
                    activeOpacity={0.8}
                  >
                    <ImageIcon size={14} color="#C2410C" />
                    <Text style={styles.modalPhotoBtnText}>Pilih dari Galeri</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.modalPhotoBtn}
                    onPress={handleCaptureQrisImage}
                    disabled={uploadingQrisPhoto}
                    activeOpacity={0.8}
                  >
                    <Camera size={14} color="#C2410C" />
                    <Text style={styles.modalPhotoBtnText}>Foto Kamera</Text>
                  </TouchableOpacity>

                  {configQrisImageUrl ? (
                    <TouchableOpacity
                      style={styles.modalPhotoBtnDelete}
                      onPress={() => setConfigQrisImageUrl("")}
                      activeOpacity={0.8}
                    >
                      <Trash2 size={14} color="#DC2626" />
                      <Text style={styles.modalPhotoBtnDeleteText}>Hapus</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>

                {/* Image URL text fallback */}
                <Text style={[styles.formLabel, { marginTop: 4 }]}>Atau Masukkan Tautan Gambar QRIS</Text>
                <TextInput
                  style={styles.formInput}
                  value={configQrisImageUrl}
                  onChangeText={setConfigQrisImageUrl}
                  placeholder="https://..."
                  placeholderTextColor="#94A3B8"
                  autoCapitalize="none"
                />
              </View>

              {/* Merchant & NMID */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Nama Merchant QRIS *</Text>
                <TextInput
                  style={styles.formInput}
                  value={configQrisMerchantName}
                  onChangeText={setConfigQrisMerchantName}
                  placeholder="Contoh: PGE Area Kamojang - Geo-Heat"
                  placeholderTextColor="#94A3B8"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>NMID (National Merchant ID)</Text>
                <TextInput
                  style={styles.formInput}
                  value={configQrisNmid}
                  onChangeText={setConfigQrisNmid}
                  placeholder="Contoh: ID1020088231019"
                  placeholderTextColor="#94A3B8"
                />
              </View>

              {/* Bank Details */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Nama Bank Tujuan Transfer *</Text>
                <TextInput
                  style={styles.formInput}
                  value={configBankName}
                  onChangeText={setConfigBankName}
                  placeholder="Bank Mandiri"
                  placeholderTextColor="#94A3B8"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Nomor Rekening Bank *</Text>
                <TextInput
                  style={styles.formInput}
                  value={configBankAccountNumber}
                  onChangeText={setConfigBankAccountNumber}
                  placeholder="130-00-1928374-1"
                  placeholderTextColor="#94A3B8"
                  keyboardType="numeric"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Nama Pemilik Rekening *</Text>
                <TextInput
                  style={styles.formInput}
                  value={configBankAccountHolder}
                  onChangeText={setConfigBankAccountHolder}
                  placeholder="PT Pertamina Geothermal Energy Tbk"
                  placeholderTextColor="#94A3B8"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Batas Waktu Pembayaran (Jam)</Text>
                <TextInput
                  style={styles.formInput}
                  value={configPaymentDeadlineHours}
                  onChangeText={setConfigPaymentDeadlineHours}
                  placeholder="48"
                  placeholderTextColor="#94A3B8"
                  keyboardType="numeric"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Petunjuk Pembayaran untuk Pelanggan</Text>
                <TextInput
                  style={[styles.formInput, { height: 75, textAlignVertical: "top" }]}
                  multiline
                  value={configPaymentInstructions}
                  onChangeText={setConfigPaymentInstructions}
                  placeholder="Langkah transfer atau scan QRIS..."
                  placeholderTextColor="#94A3B8"
                />
              </View>
            </ScrollView>

            <TouchableOpacity
              style={styles.modalSubmitBtn}
              onPress={handleSavePaymentConfig}
              disabled={savingPaymentConfig}
              activeOpacity={0.85}
            >
              {savingPaymentConfig ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.modalSubmitBtnText}>Simpan Pengaturan Pembayaran</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ========================================== */}
      {/* MODAL: REJECT PAYMENT                      */}
      {/* ========================================== */}
      <Modal visible={rejectPaymentModalOpen} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxWidth: isTablet ? 500 : "92%" }]}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.modalHeaderTitle, { color: "#DC2626" }]}>
                  Tolak Pembayaran Pelanggan
                </Text>
                <Text style={styles.modalSubHeader}>
                  Berikan alasan penolakan secara jelas agar pemohon dapat memperbaikinya
                </Text>
              </View>
              <TouchableOpacity onPress={() => setRejectPaymentModalOpen(false)}>
                <X size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
              {rejectTargetRequest && (
                <View style={styles.rejectInfoBox}>
                  <Text style={styles.rejectInfoTitle}>{rejectTargetRequest.requestNumber}</Text>
                  <Text style={styles.rejectInfoSub}>
                    Pemohon: {rejectTargetRequest.customerName} • Tagihan: Rp{" "}
                    {(rejectTargetRequest.quotation?.totalCost || 0).toLocaleString("id-ID")}
                  </Text>
                </View>
              )}

              <Text style={styles.presetsLabel}>Pilih Alasan Umum:</Text>
              <View style={styles.presetsRow}>
                {[
                  "Nominal transfer tidak sesuai",
                  "Bukti transfer buram / tidak terbaca",
                  "Dana belum masuk rekening PGE",
                  "Bukti transfer tidak valid / rekayasa",
                  "Salah rekening tujuan transfer",
                ].map((reason) => (
                  <TouchableOpacity
                    key={reason}
                    style={[
                      styles.presetChip,
                      rejectReason === reason && {
                        backgroundColor: "#FEF2F2",
                        borderColor: "#FECACA",
                      },
                    ]}
                    onPress={() => setRejectReason(reason)}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[
                        styles.presetChipText,
                        rejectReason === reason && { color: "#DC2626", fontWeight: "700" },
                      ]}
                    >
                      {reason}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Rincian Alasan Penolakan *</Text>
                <TextInput
                  style={[styles.formInput, { height: 80, textAlignVertical: "top" }]}
                  multiline
                  value={rejectReason}
                  onChangeText={setRejectReason}
                  placeholder="Tuliskan instruksi atau alasan spesifik bagi pelanggan..."
                  placeholderTextColor="#94A3B8"
                />
              </View>
            </ScrollView>

            <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
              <TouchableOpacity
                style={[styles.actionBtnOutline, { flex: 1 }]}
                onPress={() => setRejectPaymentModalOpen(false)}
                disabled={savingAction}
              >
                <Text style={styles.actionBtnOutlineText}>Batal</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalSubmitBtn, { flex: 2, backgroundColor: "#DC2626" }]}
                onPress={handleConfirmReject}
                disabled={savingAction}
                activeOpacity={0.85}
              >
                {savingAction ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.modalSubmitBtnText}>Konfirmasi Tolak Pembayaran</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ========================================== */}
      {/* MODAL: FULLSCREEN PROOF PREVIEW            */}
      {/* ========================================== */}
      <Modal visible={proofPreviewModalOpen} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxWidth: isTablet ? 600 : "94%", maxHeight: "90%" }]}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalHeaderTitle}>Bukti Transfer Pembayaran</Text>
                <Text style={styles.modalSubHeader}>
                  {proofPreviewRequest?.requestNumber} • {proofPreviewRequest?.customerName}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setProofPreviewModalOpen(false)}>
                <X size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 440 }} showsVerticalScrollIndicator={false}>
              {/* Sender summary */}
              <View style={styles.proofModalInfoBox}>
                <Text style={styles.proofModalInfoLine}>
                  • Nama Pengirim:{" "}
                  <Text style={styles.boldText}>
                    {proofPreviewRequest?.payment?.senderName || "Tidak disebutkan"}
                  </Text>
                </Text>
                <Text style={styles.proofModalInfoLine}>
                  • Bank/Metode:{" "}
                  <Text style={styles.boldText}>
                    {proofPreviewRequest?.payment?.senderBank || proofPreviewRequest?.payment?.bankName || "Mandiri"}
                  </Text>
                </Text>
                <Text style={styles.proofModalInfoLine}>
                  • Nominal Tagihan:{" "}
                  <Text style={[styles.boldText, { color: "#0D7A53" }]}>
                    Rp {(proofPreviewRequest?.quotation?.totalCost || 0).toLocaleString("id-ID")}
                  </Text>
                </Text>
                {proofPreviewRequest?.payment?.senderNotes ? (
                  <Text style={styles.proofModalInfoLine}>
                    • Catatan: "{proofPreviewRequest.payment.senderNotes}"
                  </Text>
                ) : null}
              </View>

              {/* Full Image */}
              {proofPreviewRequest?.payment?.paymentProofUrl ? (
                <View style={styles.proofModalImgWrap}>
                  <Image
                    source={{ uri: normalizeImageUrl(proofPreviewRequest.payment.paymentProofUrl) }}
                    style={styles.proofModalImg}
                    resizeMode="contain"
                  />
                </View>
              ) : (
                <View style={styles.proofEmptyBox}>
                  <Text style={styles.proofEmptyText}>Tautan bukti transfer tidak valid.</Text>
                </View>
              )}
            </ScrollView>

            {proofPreviewRequest?.payment?.status === "PENDING_VERIFICATION" ? (
              <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
                <TouchableOpacity
                  style={[styles.modalSubmitBtn, { flex: 1, backgroundColor: "#166534", marginTop: 0 }]}
                  onPress={() => {
                    const reqId = proofPreviewRequest._id;
                    setProofPreviewModalOpen(false);
                    handleVerifyPayment(reqId, "APPROVE");
                  }}
                  activeOpacity={0.85}
                >
                  <Text style={styles.modalSubmitBtnText}>✓ Verifikasi Lunas</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.modalSubmitBtn, { flex: 1, backgroundColor: "#DC2626", marginTop: 0 }]}
                  onPress={() => {
                    const target = proofPreviewRequest;
                    setProofPreviewModalOpen(false);
                    openRejectModal(target);
                  }}
                  activeOpacity={0.85}
                >
                  <Text style={styles.modalSubmitBtnText}>✕ Tolak Struk</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.detailCloseBtn, { width: 80, marginTop: 0 }]}
                  onPress={() => setProofPreviewModalOpen(false)}
                >
                  <Text style={styles.detailCloseBtnText}>Tutup</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                style={[styles.modalSubmitBtn, { marginTop: 10 }]}
                onPress={() => setProofPreviewModalOpen(false)}
              >
                <Text style={styles.modalSubmitBtnText}>Tutup Tampilan Bukti</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </Modal>
      {/* ========================================== */}
      <Modal visible={editProductModalOpen} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxWidth: isTablet ? 540 : "92%" }]}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalHeaderTitle}>
                  {isCreateMode ? "Tambah Produk Geo-Heat" : "Sesuaikan Produk & Foto"}
                </Text>
                <Text style={styles.modalSubHeader}>
                  {isCreateMode
                    ? "Input data teknis, tarif, dan foto visual fasilitas"
                    : `${selectedProduct?.name} (${selectedProduct?.code})`}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setEditProductModalOpen(false)}>
                <X size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 440 }} showsVerticalScrollIndicator={false}>
              {/* Photo Section */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Foto Fasilitas & Energi Termal</Text>
                <View style={styles.modalPhotoPreviewWrap}>
                  {uploadingPhoto ? (
                    <View style={{ alignItems: "center", gap: 6 }}>
                      <ActivityIndicator size="small" color="#C2410C" />
                      <Text style={{ fontSize: 11, color: "#64748B" }}>Memproses unggahan foto...</Text>
                    </View>
                  ) : editImageUrl ? (
                    <Image
                      source={{ uri: normalizeImageUrl(editImageUrl) }}
                      style={styles.modalPhotoPreview}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={{ alignItems: "center", gap: 4 }}>
                      <ImageIcon size={32} color="#94A3B8" />
                      <Text style={{ fontSize: 11, color: "#64748B" }}>Belum ada foto produk</Text>
                    </View>
                  )}
                </View>

                {/* Photo Action Buttons */}
                <View style={styles.modalPhotoButtons}>
                  <TouchableOpacity
                    style={styles.modalPhotoBtn}
                    onPress={handlePickProductImage}
                    activeOpacity={0.8}
                  >
                    <ImageIcon size={13} color="#C2410C" />
                    <Text style={styles.modalPhotoBtnText}>Galeri HP</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.modalPhotoBtn}
                    onPress={handleTakeProductPhoto}
                    activeOpacity={0.8}
                  >
                    <Camera size={13} color="#C2410C" />
                    <Text style={styles.modalPhotoBtnText}>Kamera</Text>
                  </TouchableOpacity>

                  {!!editImageUrl && (
                    <TouchableOpacity
                      style={styles.modalPhotoBtnDelete}
                      onPress={() => setEditImageUrl("")}
                      activeOpacity={0.8}
                    >
                      <Trash2 size={13} color="#DC2626" />
                      <Text style={styles.modalPhotoBtnDeleteText}>Hapus Foto</Text>
                    </TouchableOpacity>
                  )}
                </View>

                {/* Direct URL input */}
                <TextInput
                  style={[styles.formInput, { marginBottom: 8, fontSize: 11 }]}
                  value={editImageUrl}
                  onChangeText={setEditImageUrl}
                  placeholder="Tempel tautan URL foto (https://...)"
                />

                {/* Preset Fast Selection */}
                <Text style={styles.presetsLabel}>Atau pilih visual standar PGE Kamojang:</Text>
                <View style={styles.presetsRow}>
                  {PRESET_GEO_HEAT_PHOTOS.map((preset) => {
                    const isSelected = editImageUrl === preset.url;
                    return (
                      <TouchableOpacity
                        key={preset.label}
                        style={[styles.presetChip, isSelected && styles.presetChipActive]}
                        onPress={() => setEditImageUrl(preset.url)}
                        activeOpacity={0.7}
                      >
                        <Text style={[styles.presetChipText, isSelected && styles.presetChipTextActive]}>
                          {preset.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* Product Basic Info */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Kode Produk *</Text>
                <TextInput
                  style={styles.formInput}
                  value={editCode}
                  onChangeText={setEditCode}
                  placeholder="GH-STEAM"
                  autoCapitalize="characters"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Nama Produk *</Text>
                <TextInput
                  style={styles.formInput}
                  value={editName}
                  onChangeText={setEditName}
                  placeholder="Contoh: Geothermal Steam Kamojang"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Jenis Energi Termal *</Text>
                <View style={styles.optionsRow}>
                  {(["STEAM", "BRINE", "HOT_WATER", "OTHER"] as const).map((type) => (
                    <TouchableOpacity
                      key={type}
                      style={[
                        styles.optionChip,
                        editEnergyType === type && styles.optionChipActive,
                      ]}
                      onPress={() => setEditEnergyType(type)}
                    >
                      <Text
                        style={[
                          styles.optionChipText,
                          editEnergyType === type && styles.optionChipTextActive,
                        ]}
                      >
                        {type === "STEAM"
                          ? "Uap (Steam)"
                          : type === "BRINE"
                            ? "Fluida (Brine)"
                            : type === "HOT_WATER"
                              ? "Air Panas"
                              : "Lainnya"}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Deskripsi Singkat</Text>
                <TextInput
                  style={[styles.formInput, { height: 60, textAlignVertical: "top" }]}
                  multiline
                  value={editDescription}
                  onChangeText={setEditDescription}
                  placeholder="Deskripsi pemanfaatan energi panas bumi untuk pelanggan..."
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Tarif Acuan per kWhth (Rp) *</Text>
                <TextInput
                  style={styles.formInput}
                  keyboardType="numeric"
                  value={editTariff}
                  onChangeText={setEditTariff}
                  placeholder="149.56"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Kapasitas Total Sumur (kWth) *</Text>
                <TextInput
                  style={styles.formInput}
                  keyboardType="numeric"
                  value={editCapacity}
                  onChangeText={setEditCapacity}
                  placeholder="1500"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Rentang Suhu Operasi (°C)</Text>
                <TextInput
                  style={styles.formInput}
                  value={editTemp}
                  onChangeText={setEditTemp}
                  placeholder="140 - 180 °C"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Rentang Tekanan (bar)</Text>
                <TextInput
                  style={styles.formInput}
                  value={editPressure}
                  onChangeText={setEditPressure}
                  placeholder="4 - 8 bar"
                />
              </View>

              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>Status Ketersediaan Pasokan</Text>
                <Switch
                  value={editAvailable}
                  onValueChange={setEditAvailable}
                  trackColor={{ false: "#CBD5E1", true: "#C2410C" }}
                />
              </View>
            </ScrollView>

            <TouchableOpacity
              style={styles.modalSubmitBtn}
              onPress={handleSaveProduct}
              disabled={savingAction || uploadingPhoto}
              activeOpacity={0.85}
            >
              {savingAction ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.modalSubmitBtnText}>
                  {isCreateMode ? "Simpan & Tambahkan Produk" : "Simpan Perubahan Produk & Foto"}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  sectionContainer: {
    paddingHorizontal: 0,
    paddingTop: 4,
    gap: 12,
    width: "100%",
    alignSelf: "center",
  },
  headerBox: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 10,
  },
  headerLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  headerIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#C2410C",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  headerTitle: {
    fontSize: 14.5,
    fontWeight: "800",
    color: "#0F172A",
  },
  headerSubtitle: {
    fontSize: 11,
    color: "#64748B",
    lineHeight: 15,
  },
  refreshBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: "#FFF7ED",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#FED7AA",
    flexShrink: 0,
  },
  subTabContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  subTabScroll: {
    flexDirection: "row",
    gap: 6,
  },
  subTabButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: "transparent",
    flexShrink: 0,
  },
  subTabButtonActive: {
    backgroundColor: "#FFF7ED",
  },
  subTabText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#64748B",
  },
  subTabTextActive: {
    color: "#C2410C",
    fontWeight: "700",
  },
  loadingBox: {
    padding: 24,
    alignItems: "center",
    gap: 8,
  },
  loadingText: {
    fontSize: 12,
    color: "#64748B",
  },
  contentWrap: {
    gap: 12,
  },
  tabContent: {
    gap: 12,
  },

  /* KPI Grid */
  kpiGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  kpiGridTablet: {
    justifyContent: "space-between",
  },
  kpiGridDesktop: {
    flexWrap: "nowrap",
    justifyContent: "space-between",
  },
  kpiCard: {
    flex: 1,
    minWidth: 140,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 2,
  },
  kpiLabel: {
    fontSize: 10,
    color: "#64748B",
    fontWeight: "600",
    lineHeight: 14,
  },
  kpiVal: {
    fontSize: 16,
    fontWeight: "900",
    color: "#0F172A",
    marginVertical: 2,
    lineHeight: 22,
  },
  kpiSub: {
    fontSize: 10,
    color: "#64748B",
    lineHeight: 14,
  },
  capacityCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 8,
  },
  capacityCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  capacityTitle: {
    fontSize: 12,
    fontWeight: "800",
    color: "#0F172A",
  },
  capacityRatio: {
    fontSize: 12,
    fontWeight: "900",
    color: "#C2410C",
  },
  progressBarBg: {
    height: 8,
    borderRadius: 4,
    backgroundColor: "#F1F5F9",
    overflow: "hidden",
  },
  progressBarFill: {
    height: "100%",
    backgroundColor: "#C2410C",
    borderRadius: 4,
  },
  capacityNote: {
    fontSize: 11,
    color: "#475569",
    lineHeight: 16,
  },

  /* Search & Filters */
  searchFilterRow: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
  },
  searchBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: "#CBD5E1",
  },
  searchInput: {
    flex: 1,
    paddingVertical: 7,
    fontSize: 12,
    color: "#0F172A",
  },
  filterChip: {
    backgroundColor: "#F1F5F9",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    flexShrink: 0,
  },
  filterChipActive: {
    backgroundColor: "#C2410C",
  },
  filterChipText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#475569",
  },
  filterChipTextActive: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  filterChipsScroll: {
    flexDirection: "row",
    gap: 6,
    paddingVertical: 4,
  },
  emptyStateBox: {
    padding: 36,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 8,
  },
  emptyStateTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0F172A",
    marginTop: 4,
  },
  emptyStateSub: {
    fontSize: 12,
    color: "#64748B",
    textAlign: "center",
    maxWidth: 320,
    lineHeight: 18,
  },

  /* TABLE VIEW (Tablet & Desktop) */
  tableCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    overflow: "hidden",
    minWidth: 840,
  },
  tableHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  thCell: {
    fontSize: 11,
    fontWeight: "700",
    color: "#475569",
  },
  tableDataRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  tdReqNumber: {
    fontSize: 12,
    fontWeight: "700",
    color: "#0F172A",
  },
  tdDate: {
    fontSize: 10,
    color: "#94A3B8",
  },
  tdCustomerName: {
    fontSize: 12,
    fontWeight: "700",
    color: "#0F172A",
  },
  tdCustomerSub: {
    fontSize: 10,
    color: "#64748B",
  },
  tdProduct: {
    fontSize: 11,
    fontWeight: "600",
    color: "#0F172A",
  },
  tdCapacity: {
    fontSize: 10,
    color: "#C2410C",
    fontWeight: "700",
  },
  tableStatusPill: {
    alignSelf: "flex-start",
    backgroundColor: "#F1F5F9",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  tableStatusText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#334155",
  },
  tableActionsCol: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    gap: 6,
  },
  btnSmallOutline: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
  },
  btnSmallOutlineText: {
    fontSize: 11,
    color: "#0F172A",
    fontWeight: "600",
  },
  btnSmallPrimary: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#2563EB",
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
  },
  btnSmallPrimaryText: {
    fontSize: 11,
    color: "#FFFFFF",
    fontWeight: "700",
  },

  /* MOBILE CARD VIEW */
  requestList: {
    gap: 10,
  },
  adminRequestCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 8,
  },
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 8,
  },
  reqNumber: {
    fontSize: 12,
    fontWeight: "800",
    color: "#0F172A",
  },
  customerLine: {
    fontSize: 11,
    color: "#475569",
    marginTop: 2,
  },
  reqStatusBadge: {
    backgroundColor: "#F1F5F9",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  reqStatusText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#334155",
  },
  cardParamsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    paddingVertical: 4,
  },
  cardParamBadge: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#F1F5F9",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  cardParamText: {
    fontSize: 11,
    color: "#64748B",
  },
  bold: {
    fontWeight: "700",
    color: "#0F172A",
  },
  cardActionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  actionBtnOutline: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 7.5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "#F8FAFC",
  },
  actionBtnOutlineText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#0F172A",
  },
  actionBtnPrimary: {
    flex: 1.15,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    backgroundColor: "#2563EB",
    paddingVertical: 7.5,
    paddingHorizontal: 6,
    borderRadius: 8,
  },
  actionBtnPrimaryText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#FFFFFF",
  },

  /* Products Tab */
  productsHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 4,
  },
  productsHeaderTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#0F172A",
  },
  btnCreateProduct: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#C2410C",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  btnCreateProductText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  sectionNotice: {
    flexDirection: "row",
    gap: 8,
    backgroundColor: "#F0FDF4",
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#DCFCE7",
  },
  sectionNoticeText: {
    flex: 1,
    fontSize: 11,
    color: "#166534",
    lineHeight: 16,
  },
  productsGrid: {
    gap: 10,
  },
  productsGridTablet: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  adminProductCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 8,
    overflow: "hidden",
  },
  productCardImageWrap: {
    height: 150,
    borderRadius: 10,
    overflow: "hidden",
    backgroundColor: "#F1F5F9",
    position: "relative",
    marginBottom: 4,
  },
  productCardImage: {
    width: "100%",
    height: "100%",
  },
  productCardImagePlaceholder: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    backgroundColor: "#F8FAFC",
  },
  productCardPlaceholderText: {
    fontSize: 11,
    color: "#94A3B8",
    fontWeight: "600",
  },
  productImageBadges: {
    position: "absolute",
    top: 8,
    left: 8,
    right: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  productCodeBadge: {
    backgroundColor: "rgba(15, 23, 42, 0.8)",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  productCodeBadgeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  productCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  productCardCode: {
    fontSize: 11,
    fontWeight: "800",
    color: "#C2410C",
  },
  productStatusPill: {
    backgroundColor: "#F0FDF4",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  productStatusPillText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#15803D",
  },
  productCardName: {
    fontSize: 15,
    fontWeight: "800",
    color: "#0F172A",
  },
  productCardDesc: {
    fontSize: 11,
    color: "#475569",
    lineHeight: 16,
  },
  productTariffBox: {
    backgroundColor: "#F8FAFC",
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#F1F5F9",
  },
  tariffBoxLabel: {
    fontSize: 10,
    color: "#64748B",
  },
  tariffBoxVal: {
    fontSize: 14,
    fontWeight: "900",
    color: "#C2410C",
    marginTop: 2,
  },
  productSpecsList: {
    gap: 2,
  },
  specLine: {
    fontSize: 11,
    color: "#475569",
  },
  adminProductActionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 6,
  },
  btnEditProduct: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#FFF7ED",
    borderWidth: 1,
    borderColor: "#FED7AA",
    paddingVertical: 8,
    borderRadius: 8,
  },
  btnEditProductText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#C2410C",
  },
  btnDeleteProduct: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#FEE2E2",
    backgroundColor: "#FEF2F2",
    alignItems: "center",
    justifyContent: "center",
  },

  /* Modal Photo Edit Styles */
  modalPhotoPreviewWrap: {
    height: 150,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "#F8FAFC",
    overflow: "hidden",
    marginBottom: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  modalPhotoPreview: {
    width: "100%",
    height: "100%",
  },
  modalPhotoButtons: {
    flexDirection: "row",
    gap: 6,
    marginBottom: 10,
    flexWrap: "wrap",
  },
  modalPhotoBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: "#FFF7ED",
    borderWidth: 1,
    borderColor: "#FED7AA",
  },
  modalPhotoBtnText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#C2410C",
  },
  modalPhotoBtnDelete: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FECACA",
  },
  modalPhotoBtnDeleteText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#DC2626",
  },
  presetsLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: "#64748B",
    marginBottom: 6,
  },
  presetsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginBottom: 10,
  },
  presetChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  presetChipActive: {
    backgroundColor: "#FFF7ED",
    borderColor: "#FDBA74",
  },
  presetChipText: {
    fontSize: 10,
    color: "#475569",
    fontWeight: "600",
  },
  presetChipTextActive: {
    color: "#C2410C",
    fontWeight: "700",
  },

  /* Payment & Supply */
  tabHeading: {
    fontSize: 13,
    fontWeight: "800",
    color: "#0F172A",
  },
  verifyGrid: {
    gap: 10,
  },
  verifyGridTablet: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  paymentVerifyCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 8,
  },
  payTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 8,
  },
  payReqNum: {
    fontSize: 12,
    fontWeight: "800",
    color: "#0F172A",
  },
  payCustomer: {
    fontSize: 11,
    color: "#64748B",
  },
  payBadge: {
    backgroundColor: "#F1F5F9",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    flexShrink: 0,
  },
  payBadgeText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#334155",
  },
  payAmount: {
    fontSize: 12,
    color: "#475569",
  },
  proofText: {
    fontSize: 11,
    color: "#334155",
  },
  payActionsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 4,
  },
  verifyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#166534",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  verifyBtnText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  activateSupplyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#C2410C",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  activateSupplyBtnText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  activeSupplyIndicator: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#F0FDF4",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  activeSupplyText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#15803D",
  },

  /* QRIS & Verification Enhanced Styles */
  qrisConfigBanner: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "#FED7AA",
    borderLeftWidth: 4,
    borderLeftColor: "#C2410C",
    gap: 8,
    marginBottom: 8,
  },
  qrisConfigBannerTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    flexWrap: "wrap",
  },
  qrisConfigIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: "#C2410C",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  qrisConfigTitle: {
    fontSize: 13.5,
    fontWeight: "800",
    color: "#0F172A",
  },
  qrisStatusPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  qrisStatusPillText: {
    fontSize: 10,
    fontWeight: "700",
  },
  qrisConfigSubtitle: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 2,
  },
  qrisConfigBankLine: {
    fontSize: 11,
    color: "#0F172A",
    fontWeight: "600",
    marginTop: 1,
  },
  btnEditQrisConfig: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#FFF7ED",
    borderWidth: 1,
    borderColor: "#FDBA74",
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    alignSelf: "flex-start",
  },
  btnEditQrisConfigText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#C2410C",
  },
  verifyFilterRow: {
    flexDirection: "row",
    gap: 6,
    flexWrap: "wrap",
    paddingVertical: 2,
    marginBottom: 4,
  },
  verifyFilterPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  verifyFilterPillActive: {
    backgroundColor: "#C2410C",
    borderColor: "#C2410C",
  },
  verifyFilterPillText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#475569",
  },
  verifyFilterPillTextActive: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  emptyVerificationBox: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 30,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 8,
  },
  emptyVerificationTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#0F172A",
  },
  emptyVerificationSub: {
    fontSize: 11,
    color: "#64748B",
    textAlign: "center",
    maxWidth: 360,
  },
  payProductLine: {
    fontSize: 10.5,
    color: "#C2410C",
    fontWeight: "700",
    marginTop: 2,
  },
  payBillBox: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#F1F5F9",
  },
  payBillLabel: {
    fontSize: 11,
    color: "#64748B",
  },
  payBillAmount: {
    fontSize: 13,
    fontWeight: "800",
    color: "#0D7A53",
  },
  senderInfoBox: {
    backgroundColor: "#F8FAFC",
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#F1F5F9",
    gap: 3,
  },
  senderInfoTitle: {
    fontSize: 11,
    fontWeight: "700",
    color: "#0F172A",
    marginBottom: 2,
  },
  senderInfoLine: {
    fontSize: 11,
    color: "#475569",
  },
  boldText: {
    fontWeight: "700",
    color: "#0F172A",
  },
  rejectionNoticeBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
    backgroundColor: "#FEF2F2",
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#FECACA",
  },
  rejectionNoticeText: {
    flex: 1,
    fontSize: 11,
    color: "#DC2626",
    lineHeight: 16,
    fontWeight: "600",
  },
  proofSectionBox: {
    gap: 6,
  },
  proofHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  proofSectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#334155",
  },
  btnViewProofModal: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  btnViewProofModalText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#0D7A53",
  },
  proofImageThumbWrap: {
    height: 120,
    borderRadius: 8,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "#0F172A",
    position: "relative",
  },
  proofImageThumb: {
    width: "100%",
    height: "100%",
  },
  proofImageOverlay: {
    position: "absolute",
    bottom: 6,
    right: 6,
    backgroundColor: "rgba(15, 23, 42, 0.75)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  proofImageOverlayText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  proofEmptyBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#F8FAFC",
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  proofEmptyText: {
    flex: 1,
    fontSize: 11,
    color: "#94A3B8",
  },
  rejectPayBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FECACA",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  rejectPayBtnText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#DC2626",
  },
  rejectedWaitingBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#FEF2F2",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  rejectedWaitingText: {
    fontSize: 10.5,
    fontWeight: "600",
    color: "#991B1B",
  },
  actionBtnOutlineSmall: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 7,
  },
  actionBtnOutlineSmallText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#0F172A",
  },
  actionBtnPrimarySmall: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 7,
  },
  actionBtnPrimarySmallText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  btnSmallQuotationQuick: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#C2410C",
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
  },
  btnSmallQuotationQuickText: {
    fontSize: 10.5,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  verifyManualBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#F0FDF4",
    borderWidth: 1,
    borderColor: "#BBF7D0",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 7,
  },
  verifyManualBtnText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#166534",
  },
  qrisPreviewWrap: {
    height: 170,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "#FFFFFF",
    overflow: "hidden",
    marginBottom: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  qrisPreviewImg: {
    width: "100%",
    height: "100%",
  },
  qrisPlaceholder: {
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  qrisPlaceholderText: {
    fontSize: 11,
    color: "#94A3B8",
  },
  switchSubLabel: {
    fontSize: 10.5,
    color: "#64748B",
    marginTop: 2,
  },
  rejectInfoBox: {
    backgroundColor: "#FEF2F2",
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#FECACA",
    marginBottom: 10,
  },
  rejectInfoTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: "#991B1B",
  },
  rejectInfoSub: {
    fontSize: 11,
    color: "#7F1D1D",
    marginTop: 2,
  },
  proofModalInfoBox: {
    backgroundColor: "#F8FAFC",
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 4,
    marginBottom: 12,
  },
  proofModalInfoLine: {
    fontSize: 11.5,
    color: "#334155",
  },
  proofModalImgWrap: {
    minHeight: 280,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "#0F172A",
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "center",
  },
  proofModalImg: {
    width: "100%",
    height: 360,
  },

  /* Meter Monitoring */
  meterGrid: {
    gap: 10,
  },
  meterGridTablet: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  meterCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 8,
  },
  meterCardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  meterCustomer: {
    fontSize: 13,
    fontWeight: "800",
    color: "#0F172A",
  },
  meterSub: {
    fontSize: 11,
    color: "#64748B",
  },
  recordMeterBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#C2410C",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    flexShrink: 0,
  },
  recordMeterBtnText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  meterStats: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    backgroundColor: "#F8FAFC",
    padding: 10,
    borderRadius: 8,
  },
  meterStatCol: {
    flex: 1,
  },
  mStatLabel: {
    fontSize: 10,
    color: "#64748B",
  },
  mStatVal: {
    fontSize: 13,
    fontWeight: "800",
    color: "#0F172A",
    marginTop: 2,
  },

  /* Modals */
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
  },
  modalContent: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 18,
    gap: 12,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  modalHeaderTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#0F172A",
  },
  modalSubHeader: {
    fontSize: 12,
    color: "#64748B",
    marginBottom: 8,
  },
  formGroup: {
    gap: 4,
    marginBottom: 8,
  },
  formLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: "#334155",
  },
  formInput: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: 12,
    color: "#0F172A",
  },
  optionsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  optionChip: {
    backgroundColor: "#F1F5F9",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  optionChipActive: {
    backgroundColor: "#C2410C",
  },
  optionChipText: {
    fontSize: 11,
    color: "#475569",
    fontWeight: "600",
  },
  optionChipTextActive: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 6,
  },
  switchLabel: {
    fontSize: 12,
    color: "#334155",
  },
  modalSubmitBtn: {
    backgroundColor: "#C2410C",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 6,
  },
  modalSubmitBtnText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
  detailDateText: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 2,
  },
  detailSectionBox: {
    backgroundColor: "#F8FAFC",
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#F1F5F9",
    gap: 6,
  },
  detailSectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
    marginBottom: 4,
  },
  detailSectionTitle: {
    fontSize: 12,
    fontWeight: "800",
    color: "#0F172A",
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingVertical: 2,
    gap: 8,
  },
  detailLabel: {
    fontSize: 11,
    color: "#64748B",
    flex: 1,
    minWidth: 0,
  },
  detailVal: {
    fontSize: 11,
    color: "#1E293B",
    fontWeight: "600",
    flex: 1.4,
    minWidth: 0,
    textAlign: "right",
  },
  detailValBold: {
    fontSize: 12,
    fontWeight: "800",
    color: "#0F172A",
    flex: 1.4,
    minWidth: 0,
    textAlign: "right",
  },
  detailActionFooter: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  detailCloseBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  detailCloseBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#475569",
  },

  /* Quotation Real-time Calculator Styles */
  quoteModalHeaderIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: "#ECFDF5",
    alignItems: "center",
    justifyContent: "center",
  },
  quoteCalcCard: {
    backgroundColor: "#F0FDF4",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#BBF7D0",
    padding: 12,
    marginBottom: 12,
    gap: 8,
  },
  quoteCalcHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  quoteCalcTitle: {
    fontSize: 12.5,
    fontWeight: "700",
    color: "#065F46",
  },
  quoteBadgeAuto: {
    backgroundColor: "#DCFCE7",
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#86EFAC",
  },
  quoteBadgeAutoText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#166534",
  },
  quoteCalcSpecGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    backgroundColor: "#FFFFFF",
    borderRadius: 8,
    padding: 8,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 6,
  },
  quoteCalcSpecItem: {
    flex: 1,
    minWidth: 90,
  },
  quoteCalcSpecLabel: {
    fontSize: 9.5,
    color: "#64748B",
    fontWeight: "600",
  },
  quoteCalcSpecVal: {
    fontSize: 11.5,
    fontWeight: "700",
    color: "#0F172A",
    marginTop: 1,
  },
  quoteCalcFormulaText: {
    fontSize: 10,
    color: "#047857",
    backgroundColor: "#E6F4EA",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    fontWeight: "500",
  },
  quoteCalcBreakdown: {
    gap: 4,
    paddingVertical: 2,
  },
  quoteCalcRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  quoteCalcRowLabel: {
    fontSize: 10.5,
    color: "#334155",
  },
  quoteCalcRowVal: {
    fontSize: 10.5,
    fontWeight: "600",
    color: "#0F172A",
  },
  quoteGrandTotalBox: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#0D7A53",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginTop: 2,
  },
  quoteGrandTotalLabel: {
    fontSize: 9.5,
    fontWeight: "800",
    color: "#A7F3D0",
    letterSpacing: 0.5,
  },
  quoteGrandTotalSub: {
    fontSize: 9,
    color: "#E6F4EA",
  },
  quoteGrandTotalVal: {
    fontSize: 14,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  presetPillRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 6,
  },
  presetPill: {
    backgroundColor: "#F1F5F9",
    paddingHorizontal: 8,
    paddingVertical: 4.5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  presetPillActive: {
    backgroundColor: "#0D7A53",
    borderColor: "#0D7A53",
  },
  presetPillText: {
    fontSize: 10,
    fontWeight: "600",
    color: "#475569",
  },
  presetPillTextActive: {
    color: "#FFFFFF",
    fontWeight: "700",
  },

  /* Detail Modal Proof Styles */
  detailProofBox: {
    gap: 8,
    marginTop: 4,
  },
  detailProofHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  detailProofTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: "#0F172A",
  },
  detailProofZoomBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#DCFCE7",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  detailProofZoomText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#166534",
  },
  detailProofMetaBox: {
    backgroundColor: "#FFFFFF",
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 3,
  },
  detailProofMetaText: {
    fontSize: 11,
    color: "#334155",
  },
  detailProofImgWrap: {
    width: "100%",
    height: 220,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "#0F172A",
    overflow: "hidden",
    position: "relative",
    justifyContent: "center",
    alignItems: "center",
  },
  detailProofImg: {
    width: "100%",
    height: "100%",
  },
  detailProofImgOverlay: {
    position: "absolute",
    bottom: 6,
    right: 6,
    backgroundColor: "rgba(15, 23, 42, 0.75)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  detailProofImgOverlayText: {
    fontSize: 10,
    color: "#FFFFFF",
    fontWeight: "600",
  },
  detailProofInlineActions: {
    flexDirection: "row",
    gap: 8,
    marginTop: 4,
  },
  detailProofEmptyBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#F8FAFC",
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginTop: 4,
  },
  detailProofEmptyText: {
    fontSize: 11,
    color: "#64748B",
    flex: 1,
  },
  quickProofBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#DCFCE7",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#BBF7D0",
  },
  quickProofBtnText: {
    fontSize: 10.5,
    fontWeight: "700",
    color: "#166534",
  },
});
