/**
 * AdminGeoDirectSection.tsx
 * Comprehensive Admin Management Section for Geo Direct Use
 * Covers Stats, Equipment CRUD & Parameter Config, Pricing Config,
 * Payment Methods (QRIS & Banks), Bookings Table, Payment Verification,
 * and Approval / Rejection with DP Credit Ledger Integrity.
 */

import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Modal,
  Switch,
  Platform,
  Linking,
} from "react-native";
import {
  Flame,
  Plus,
  RefreshCw,
  Search,
  Filter,
  Eye,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  Clock,
  ShieldCheck,
  CreditCard,
  QrCode,
  Coins,
  FileText,
  DollarSign,
  TrendingUp,
  AlertCircle,
  ExternalLink,
  ChevronRight,
  Layers,
  Cpu,
  X,
  Check,
  Info,
  Camera,
  Image as ImageIcon,
  Upload,
  Star,
} from "lucide-react-native";
import * as ImagePicker from "expo-image-picker";
import { uploadFileToBackend, API_BASE_URL } from "../services/api";
import {
  resolveGeoDirectPhotoSource,
  DRYHOUSE_PHOTOS,
} from "../screens/customer/geo_direct/geoDirectAssets";
import {
  fetchAdminGeoStats,
  fetchAdminGeoBookings,
  fetchEquipments,
  fetchPaymentMethods,
  adminCreateEquipment,
  adminUpdateEquipment,
  adminDeleteEquipment,
  adminUpdatePaymentMethods,
  adminVerifyPayment,
  adminRejectPayment,
  adminApproveBooking,
  adminRejectBooking,
  adminUpdateDryingProgress,
  fetchAdminDpLedgers,
  setAdminGeoDirectTokenOverride,
  resolveAdminToken,
  GeoDirectEquipment,
  GeoDirectBooking,
  GeoDirectDashboardStats,
  GeoPaymentMethodsConfig,
  GeoDirectDpLedgerItem,
  GeoBankAccount,
  DryingStage,
} from "../services/geoDirectService";
import { rp } from "../utils/formatters";
import { GeoDirectInvoiceModal } from "../screens/customer/geo_direct/GeoDirectInvoiceModal";
import { loadAuthToken } from "../screens/auth/authTokenStorage";
import { loadAccounts } from "../screens/auth/authStorage";

interface AdminGeoDirectSectionProps {
  authAccount?: any;
}

export const AdminGeoDirectSection: React.FC<AdminGeoDirectSectionProps> = ({ authAccount }) => {
  // Navigation Sub-tab: "OVERVIEW" | "EQUIPMENT" | "BOOKINGS" | "PAYMENT_CONFIG" | "DP_LEDGER"
  const [subTab, setSubTab] = useState<
    "OVERVIEW" | "EQUIPMENT" | "BOOKINGS" | "PAYMENT_CONFIG" | "DP_LEDGER"
  >("OVERVIEW");

  // Keep token override synced if authAccount prop is supplied or load from admin accounts
  const ensureAdminToken = useCallback(async () => {
    if (authAccount?.token) {
      setAdminGeoDirectTokenOverride(authAccount.token);
      return;
    }
    if (authAccount?.id) {
      const tok = await loadAuthToken(authAccount.id);
      if (tok) {
        setAdminGeoDirectTokenOverride(tok);
        return;
      }
    }
    try {
      const accs = await loadAccounts();
      const adm = accs.find((a) =>
        ["admin", "superadmin", "super_admin"].includes(String(a.role || "").toLowerCase()) &&
        (a.token || a.id)
      );
      if (adm) {
        const tok = adm.token || (await loadAuthToken(adm.id));
        if (tok) {
          setAdminGeoDirectTokenOverride(tok);
          return;
        }
      }
    } catch { }
    await resolveAdminToken();
  }, [authAccount?.token, authAccount?.id]);

  useEffect(() => {
    ensureAdminToken();
  }, [ensureAdminToken]);

  // State
  const [stats, setStats] = useState<GeoDirectDashboardStats | null>(null);
  const [equipments, setEquipments] = useState<GeoDirectEquipment[]>([]);
  const [bookings, setBookings] = useState<GeoDirectBooking[]>([]);
  const [paymentConfig, setPaymentConfig] = useState<GeoPaymentMethodsConfig | null>(null);
  const [dpLedgers, setDpLedgers] = useState<GeoDirectDpLedgerItem[]>([]);
  const [loading, setLoading] = useState(false);

  // Filters & Search
  const [bookingStatusFilter, setBookingStatusFilter] = useState("ALL");
  const [bookingSearch, setBookingSearch] = useState("");

  // Modals
  const [selectedBookingForDetail, setSelectedBookingForDetail] = useState<GeoDirectBooking | null>(null);
  const [selectedBookingForInvoice, setSelectedBookingForInvoice] = useState<GeoDirectBooking | null>(null);
  const [previewProofModalUrl, setPreviewProofModalUrl] = useState<string | null>(null);

  // Helper to reliably resolve payment proof image URL across devices & platforms
  const resolvePaymentProofUrl = (rawUrl?: string): string => {
    if (!rawUrl) return "";
    let url = rawUrl.trim();
    if (url.startsWith("data:")) return url;

    const apiHost = (API_BASE_URL || "").replace(/\/api\/?$/, "");

    if (url.includes("localhost:5000") || url.includes("127.0.0.1:5000")) {
      if (Platform.OS === "android") {
        url = url.replace(/localhost|127\.0\.0\.1/, "10.0.2.2");
      } else if (apiHost && !apiHost.includes("localhost") && !apiHost.includes("127.0.0.1")) {
        url = url.replace(/http:\/\/(localhost|127\.0\.0\.1):5000/, apiHost);
      }
    }

    if (url.startsWith("/")) {
      url = `${apiHost || "http://localhost:5000"}${url}`;
    }

    return url;
  };

  // Equipment Form Modal
  const [isEquipModalOpen, setIsEquipModalOpen] = useState(false);
  const [editingEquipId, setEditingEquipId] = useState<string | null>(null);
  const [formCode, setFormCode] = useState("");
  const [formName, setFormName] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formSpec, setFormSpec] = useState("");
  const [formFunc, setFormFunc] = useState("");
  const [formCapacity, setFormCapacity] = useState("");
  const [formTerms, setFormTerms] = useState("");
  const [formBasePrice, setFormBasePrice] = useState("0");
  const [formPricingUnit, setFormPricingUnit] = useState("per_hari");
  const [formDpPercent, setFormDpPercent] = useState("30");
  const [formFormula, setFormFormula] = useState("STANDARD_DAILY");
  const [formTotalUnits, setFormTotalUnits] = useState("4");
  const [formMaxBatchCapacityKg, setFormMaxBatchCapacityKg] = useState("6000");
  const [formSystemStatus, setFormSystemStatus] = useState<"OPERATIONAL" | "MAINTENANCE" | "OFFLINE">("OPERATIONAL");
  const [formMaintenanceNote, setFormMaintenanceNote] = useState("");
  const [formBlackoutDates, setFormBlackoutDates] = useState("");
  const [formImgUrl, setFormImgUrl] = useState("");
  const [formGalleryList, setFormGalleryList] = useState<string[]>([]);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [uploadProgressText, setUploadProgressText] = useState("");
  const [formPatentNumber, setFormPatentNumber] = useState("IDS000008612");
  const [formFeature1Title, setFormFeature1Title] = useState("Suhu Terkontrol");
  const [formFeature1Desc, setFormFeature1Desc] = useState("Suhu konstan 40–50°C tanpa risiko kegosongan");
  const [formFeature2Title, setFormFeature2Title] = useState("Bebas Cuaca");
  const [formFeature2Desc, setFormFeature2Desc] = useState("Terlindung dari hujan, debu, & over-fermentasi");
  const [formFeature3Title, setFormFeature3Title] = useState("Mutu Specialty");
  const [formFeature3Desc, setFormFeature3Desc] = useState("Meningkatkan cup quality dan keseragaman green bean");
  const [formIsAvailable, setFormIsAvailable] = useState(true);
  const [formIsActive, setFormIsActive] = useState(true);
  const [savingEquip, setSavingEquip] = useState(false);

  // Reject / Reason Modal
  const [isActionModalOpen, setIsActionModalOpen] = useState(false);
  const [actionType, setActionType] = useState<"REJECT_PAYMENT" | "REJECT_BOOKING" | "APPROVE_BOOKING">("APPROVE_BOOKING");
  const [targetBookingId, setTargetBookingId] = useState<string | null>(null);
  const [actionReason, setActionReason] = useState("");
  const [submittingAction, setSubmittingAction] = useState(false);

  // Payment Config Form
  const [qrisEnabled, setQrisEnabled] = useState(false);
  const [qrisImgUrl, setQrisImgUrl] = useState("");
  const [qrisMerchant, setQrisMerchant] = useState("");
  const [qrisNmid, setQrisNmid] = useState("");
  const [bankAccountsList, setBankAccountsList] = useState<GeoBankAccount[]>([]);
  const [savingConfig, setSavingConfig] = useState(false);

  // Drying Progress Operator Form
  const [dryingStageInput, setDryingStageInput] = useState<DryingStage>("WAITING_CONFIRMATION");
  const [finalWeightInput, setFinalWeightInput] = useState("");
  const [moistureInput, setMoistureInput] = useState("");
  const [dryingNotesInput, setDryingNotesInput] = useState("");
  const [savingDryingProgress, setSavingDryingProgress] = useState(false);

  useEffect(() => {
    if (selectedBookingForDetail) {
      const p = selectedBookingForDetail.dryingProgress;
      setDryingStageInput(p?.currentStage || "WAITING_CONFIRMATION");
      setFinalWeightInput(
        p?.finalWeightKg !== undefined && p?.finalWeightKg !== null ? String(p.finalWeightKg) : ""
      );
      setMoistureInput(
        p?.moistureContentPercent !== undefined && p?.moistureContentPercent !== null
          ? String(p.moistureContentPercent)
          : ""
      );
      setDryingNotesInput(p?.operatorNotes || "");
    }
  }, [selectedBookingForDetail]);

  const handleSaveDryingProgress = async () => {
    const bookingId = selectedBookingForDetail?._id;
    if (!bookingId) {
      Alert.alert("Galat", "ID Booking tidak valid atau belum dipilih.");
      return;
    }
    try {
      setSavingDryingProgress(true);
      const cleanWeight = finalWeightInput ? finalWeightInput.trim() : "";
      const cleanMoisture = moistureInput ? moistureInput.trim() : "";
      const parsedWeight =
        cleanWeight && cleanWeight !== "null" && !isNaN(parseFloat(cleanWeight))
          ? parseFloat(cleanWeight)
          : undefined;
      const parsedMoisture =
        cleanMoisture && cleanMoisture !== "null" && !isNaN(parseFloat(cleanMoisture))
          ? parseFloat(cleanMoisture)
          : undefined;

      const isFinishing = dryingStageInput === "COMPLETED";

      const updated = await adminUpdateDryingProgress(bookingId, {
        stage: dryingStageInput,
        finalWeightKg: parsedWeight,
        moistureContentPercent: parsedMoisture,
        notes: dryingNotesInput.trim(),
      });

      if (updated && updated._id) {
        setSelectedBookingForDetail({
          ...updated,
          bookingStatus: isFinishing ? "COMPLETED" : updated.bookingStatus,
        });
      } else if (updated) {
        setSelectedBookingForDetail((prev) =>
          prev
            ? {
              ...prev,
              bookingStatus: isFinishing ? "COMPLETED" : prev.bookingStatus,
              dryingProgress: (updated as any).dryingProgress || (updated as any),
            }
            : null
        );
      }

      if (isFinishing) {
        setBookingStatusFilter("COMPLETED");
        Alert.alert(
          "Transaksi Selesai! 🎉",
          "Progres pengeringan selesai! Status pesanan kini telah diperbarui menjadi SELESAI dan otomatis tersimpan di Tab 'Selesai'."
        );
      } else {
        Alert.alert("Sukses! 🍃", "Progres operasional dan hasil pengeringan berhasil diperbarui.");
      }
      refreshAll();
    } catch (err: any) {
      Alert.alert("Gagal", err.message || "Gagal memperbarui progres pengeringan.");
    } finally {
      setSavingDryingProgress(false);
    }
  };

  // Pending Review Count
  const pendingReviewCount =
    (stats?.paymentReviewCount ?? 0) ||
    bookings.filter(
      (b) => b.bookingStatus === "PAYMENT_REVIEW" || b.paymentStatus === "WAITING_VERIFICATION"
    ).length;

  // Load All Section Data
  const refreshAll = useCallback(async () => {
    try {
      setLoading(true);
      await ensureAdminToken();

      const [statsData, equipData, bookingsData, payData, ledgerData] = await Promise.all([
        fetchAdminGeoStats().catch((err) => {
          console.warn("[AdminGeoDirect] fetchAdminGeoStats error:", err?.message || err);
          return null;
        }),
        fetchEquipments().catch((err) => {
          console.warn("[AdminGeoDirect] fetchEquipments error:", err?.message || err);
          return [];
        }),
        fetchAdminGeoBookings({ status: bookingStatusFilter, search: bookingSearch }).catch((err) => {
          console.warn("[AdminGeoDirect] fetchAdminGeoBookings error:", err?.message || err);
          return {
            bookings: [],
            totalCount: 0,
            currentPage: 1,
            totalPages: 1,
          };
        }),
        fetchPaymentMethods().catch(() => null),
        fetchAdminDpLedgers().catch(() => []),
      ]);

      if (statsData) {
        setStats(statsData);
      } else if (bookingsData?.bookings && bookingsData.bookings.length > 0) {
        // Fallback calculation from bookings if stats endpoint had transient auth delay
        const bks = bookingsData.bookings;
        setStats({
          totalEquipments: equipData.length,
          totalBookings: bookingsData.totalCount || bks.length,
          waitingPaymentCount: bks.filter((b) => b.bookingStatus === "WAITING_PAYMENT").length,
          paymentReviewCount: bks.filter((b) => b.bookingStatus === "PAYMENT_REVIEW" || b.paymentStatus === "WAITING_VERIFICATION").length,
          waitingApprovalCount: bks.filter((b) => b.bookingStatus === "WAITING_APPROVAL" || (b.paymentStatus === "VERIFIED" && b.bookingStatus !== "APPROVED")).length,
          approvedCount: bks.filter((b) => b.bookingStatus === "APPROVED").length,
          rejectedCount: bks.filter((b) => b.bookingStatus === "REJECTED").length,
          totalGmv: bks.reduce((sum, b) => sum + (b.pricingSnapshot?.totalRentalCost || 0), 0),
          totalVerifiedDp: bks.reduce((sum, b) => sum + (b.paymentStatus === "VERIFIED" ? (b.pricingSnapshot?.requiredDpAmount || 0) : 0), 0),
        });
      }

      setEquipments(equipData);
      setBookings(bookingsData.bookings);
      if (payData) {
        setPaymentConfig(payData);
        setQrisEnabled(payData.qrisEnabled);
        setQrisImgUrl(payData.qrisImageUrl || "");
        setQrisMerchant(payData.qrisMerchantName || "");
        setQrisNmid(payData.qrisNmid || "");
        setBankAccountsList(payData.bankAccounts || []);
      }
      setDpLedgers(ledgerData);
    } catch (err) {
      console.warn("Failed to load admin Geo Direct data:", err);
    } finally {
      setLoading(false);
    }
  }, [bookingStatusFilter, bookingSearch, ensureAdminToken]);

  useEffect(() => {
    refreshAll();
    const timer = setInterval(() => {
      refreshAll();
    }, 4000);
    return () => clearInterval(timer);
  }, [refreshAll]);

  // Media Gallery Picker & Uploader
  const handlePickGalleryImages = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Izin Akses", "Izin akses galeri foto diperlukan untuk memilih foto fasilitas.");
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsMultipleSelection: true,
        selectionLimit: 10,
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setUploadingGallery(true);
        setUploadProgressText(`Mengunggah ${result.assets.length} foto dari galeri...`);

        const newlyUploaded: string[] = [];
        for (let i = 0; i < result.assets.length; i++) {
          const asset = result.assets[i];
          setUploadProgressText(`Mengunggah foto ${i + 1} dari ${result.assets.length}...`);
          try {
            const res = await uploadFileToBackend(
              asset.uri,
              asset.fileName || `geodirect_${Date.now()}_${i}.jpg`,
              asset.mimeType || "image/jpeg",
              asset.base64 || undefined
            );
            const cloudUrl = res?.data?.url || res?.url;
            if (cloudUrl) {
              newlyUploaded.push(cloudUrl);
            } else {
              const fallbackUri = asset.base64
                ? `data:${asset.mimeType || "image/jpeg"};base64,${asset.base64}`
                : asset.uri;
              newlyUploaded.push(fallbackUri);
            }
          } catch (uploadErr) {
            console.warn("Upload note, using local fallback:", uploadErr);
            const fallbackUri = asset.base64
              ? `data:${asset.mimeType || "image/jpeg"};base64,${asset.base64}`
              : asset.uri;
            newlyUploaded.push(fallbackUri);
          }
        }

        setFormGalleryList((prev) => [...prev, ...newlyUploaded]);
        if (!formImgUrl && newlyUploaded.length > 0) {
          setFormImgUrl(newlyUploaded[0]);
        }
        setUploadingGallery(false);
        setUploadProgressText("");
      }
    } catch (err: any) {
      console.warn("Error picking gallery:", err);
      Alert.alert("Gagal Memilih Foto", err?.message || "Terjadi kesalahan saat membuka galeri.");
      setUploadingGallery(false);
      setUploadProgressText("");
    }
  };

  const handlePickCameraPhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Izin Akses", "Izin kamera diperlukan untuk mengambil foto fasilitas langsung.");
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ["images"],
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setUploadingGallery(true);
        setUploadProgressText("Mengunggah foto hasil kamera...");
        const asset = result.assets[0];
        try {
          const res = await uploadFileToBackend(
            asset.uri,
            asset.fileName || `geodirect_cam_${Date.now()}.jpg`,
            asset.mimeType || "image/jpeg",
            asset.base64 || undefined
          );
          const cloudUrl = res?.data?.url || res?.url;
          const finalPhoto =
            cloudUrl ||
            (asset.base64 ? `data:${asset.mimeType || "image/jpeg"};base64,${asset.base64}` : asset.uri);
          setFormGalleryList((prev) => [...prev, finalPhoto]);
          if (!formImgUrl) setFormImgUrl(finalPhoto);
        } catch (err) {
          const fallbackUri = asset.base64
            ? `data:${asset.mimeType || "image/jpeg"};base64,${asset.base64}`
            : asset.uri;
          setFormGalleryList((prev) => [...prev, fallbackUri]);
          if (!formImgUrl) setFormImgUrl(fallbackUri);
        } finally {
          setUploadingGallery(false);
          setUploadProgressText("");
        }
      }
    } catch (err: any) {
      Alert.alert("Gagal Membuka Kamera", err?.message || "Terjadi kesalahan.");
      setUploadingGallery(false);
      setUploadProgressText("");
    }
  };

  const handleRemoveGalleryImage = (idxToRemove: number) => {
    setFormGalleryList((prev) => {
      const updated = prev.filter((_, idx) => idx !== idxToRemove);
      if (prev[idxToRemove] === formImgUrl) {
        setFormImgUrl(updated[0] || "");
      }
      return updated;
    });
  };

  const handleSetMainPhoto = (imgUri: string) => {
    setFormImgUrl(imgUri);
  };

  const handleResetToOfficialCoEPhotos = () => {
    setFormGalleryList([
      "/uploads/geo_direct/dryhouse_main.jpg",
      "/uploads/geo_direct/dryhouse_meja_pengering.jpg",
      "/uploads/geo_direct/dryhouse_operator.jpg",
      "/uploads/geo_direct/dryhouse_pipa_geothermal.jpg",
      "/uploads/geo_direct/dryhouse_paten_info.jpg",
    ]);
    setFormImgUrl("/uploads/geo_direct/dryhouse_main.jpg");
    Alert.alert("Berhasil", "Galeri foto direset ke 5 foto resmi fasilitas PGE Center of Excellence.");
  };

  // Open Add/Edit Equipment
  const openEquipmentModal = (item?: GeoDirectEquipment) => {
    if (item) {
      setEditingEquipId(item._id);
      setFormCode(item.code);
      setFormName(item.name);
      setFormDesc(item.description || "");
      setFormSpec(item.specification || "");
      setFormFunc(item.function || "");
      setFormCapacity(item.capacity || "");
      setFormTerms(item.rentalTerms || "");
      setFormBasePrice(String(item.basePrice || 0));
      setFormPricingUnit(item.pricingUnit || "per_hari");
      setFormDpPercent(String(item.dpPercentage || 30));
      setFormFormula(item.pricingFormulaType || "STANDARD_DAILY");
      setFormTotalUnits(String(item.totalUnits || 4));
      setFormMaxBatchCapacityKg(String(item.maxBatchCapacityKg || 6000));
      setFormSystemStatus(item.systemStatus || "OPERATIONAL");
      setFormMaintenanceNote(item.maintenanceNote || "");
      setFormBlackoutDates(Array.isArray(item.blackoutDates) ? item.blackoutDates.join(", ") : "");
      setFormImgUrl(item.imageUrl || "");
      setFormGalleryList(
        Array.isArray(item.galleryImages) && item.galleryImages.length > 0
          ? item.galleryImages
          : [
              "/uploads/geo_direct/dryhouse_main.jpg",
              "/uploads/geo_direct/dryhouse_meja_pengering.jpg",
              "/uploads/geo_direct/dryhouse_operator.jpg",
              "/uploads/geo_direct/dryhouse_pipa_geothermal.jpg",
              "/uploads/geo_direct/dryhouse_paten_info.jpg",
            ]
      );
      setFormPatentNumber(item.patentNumber || "IDS000008612");
      if (item.features && item.features.length >= 3) {
        setFormFeature1Title(item.features[0]?.title || "Suhu Terkontrol");
        setFormFeature1Desc(item.features[0]?.desc || "Suhu konstan 40–50°C tanpa risiko kegosongan");
        setFormFeature2Title(item.features[1]?.title || "Bebas Cuaca");
        setFormFeature2Desc(item.features[1]?.desc || "Terlindung dari hujan, debu, & over-fermentasi");
        setFormFeature3Title(item.features[2]?.title || "Mutu Specialty");
        setFormFeature3Desc(item.features[2]?.desc || "Meningkatkan cup quality dan keseragaman green bean");
      } else {
        setFormFeature1Title("Suhu Terkontrol");
        setFormFeature1Desc("Suhu konstan 40–50°C tanpa risiko kegosongan");
        setFormFeature2Title("Bebas Cuaca");
        setFormFeature2Desc("Terlindung dari hujan, debu, & over-fermentasi");
        setFormFeature3Title("Mutu Specialty");
        setFormFeature3Desc("Meningkatkan cup quality dan keseragaman green bean");
      }
      setFormIsAvailable(item.isAvailable === true && item.comingSoon !== true);
      setFormIsActive(item.isActive !== false);
    } else {
      setEditingEquipId(null);
      setFormCode(`EQ-0${equipments.length + 1}`);
      setFormName(`Equipment 0${equipments.length + 1}`);
      setFormDesc("Layanan penyewaan alat PGE Center of Excellence Kamojang.");
      setFormSpec("Spesifikasi teknis dapat disesuaikan.");
      setFormFunc("Pemanfaatan langsung energi panas bumi.");
      setFormCapacity("Sesuai standar operasional PGE.");
      setFormTerms("1. Mematuhi SOP Keselamatan PGE.\n2. Wajib membawa Nota Persetujuan.");
      setFormBasePrice("0");
      setFormPricingUnit("per_hari");
      setFormDpPercent("30");
      setFormFormula("STANDARD_DAILY");
      setFormTotalUnits("4");
      setFormMaxBatchCapacityKg("6000");
      setFormSystemStatus("OPERATIONAL");
      setFormMaintenanceNote("");
      setFormBlackoutDates("");
      setFormImgUrl("/uploads/geo_direct/dryhouse_main.jpg");
      setFormGalleryList([
        "/uploads/geo_direct/dryhouse_main.jpg",
        "/uploads/geo_direct/dryhouse_meja_pengering.jpg",
        "/uploads/geo_direct/dryhouse_operator.jpg",
        "/uploads/geo_direct/dryhouse_pipa_geothermal.jpg",
        "/uploads/geo_direct/dryhouse_paten_info.jpg",
      ]);
      setFormPatentNumber("IDS000008612");
      setFormFeature1Title("Suhu Terkontrol");
      setFormFeature1Desc("Suhu konstan 40–50°C tanpa risiko kegosongan");
      setFormFeature2Title("Bebas Cuaca");
      setFormFeature2Desc("Terlindung dari hujan, debu, & over-fermentasi");
      setFormFeature3Title("Mutu Specialty");
      setFormFeature3Desc("Meningkatkan cup quality dan keseragaman green bean");
      setFormIsAvailable(true);
      setFormIsActive(true);
    }
    setIsEquipModalOpen(true);
  };

  const handleSaveEquipment = async () => {
    if (!formCode.trim() || !formName.trim()) {
      Alert.alert("Perhatian", "Kode alat dan Nama alat wajib diisi.");
      return;
    }

    try {
      setSavingEquip(true);
      const payload: Partial<GeoDirectEquipment> = {
        code: formCode.trim().toUpperCase(),
        name: formName.trim(),
        description: formDesc.trim(),
        specification: formSpec.trim(),
        function: formFunc.trim(),
        capacity: formCapacity.trim(),
        rentalTerms: formTerms.trim(),
        basePrice: Math.max(0, parseFloat(formBasePrice) || 0),
        pricingUnit: formPricingUnit,
        dpPercentage: Math.min(100, Math.max(0, parseFloat(formDpPercent) || 30)),
        pricingFormulaType: formFormula,
        totalUnits: Math.max(1, parseInt(formTotalUnits, 10) || 4),
        maxBatchCapacityKg: Math.max(100, parseInt(formMaxBatchCapacityKg, 10) || 6000),
        systemStatus: formSystemStatus,
        maintenanceNote: formMaintenanceNote.trim(),
        blackoutDates: formBlackoutDates
          .split(",")
          .map((s) => s.trim())
          .filter((s) => s.length > 0),
        imageUrl: formImgUrl.trim() || formGalleryList[0] || "/uploads/geo_direct/dryhouse_main.jpg",
        galleryImages: formGalleryList.filter(Boolean),
        patentNumber: formPatentNumber.trim() || "IDS000008612",
        features: [
          {
            title: formFeature1Title.trim() || "Suhu Terkontrol",
            desc: formFeature1Desc.trim() || "Suhu konstan 40–50°C tanpa risiko kegosongan",
            icon: "thermometer",
          },
          {
            title: formFeature2Title.trim() || "Bebas Cuaca",
            desc: formFeature2Desc.trim() || "Terlindung dari hujan, debu, & over-fermentasi",
            icon: "sun",
          },
          {
            title: formFeature3Title.trim() || "Mutu Specialty",
            desc: formFeature3Desc.trim() || "Meningkatkan cup quality dan keseragaman green bean",
            icon: "sparkles",
          },
        ],
        isAvailable: formIsAvailable,
        comingSoon: !formIsAvailable,
        isActive: formIsActive,
      };

      if (editingEquipId) {
        await adminUpdateEquipment(editingEquipId, payload);
        Alert.alert("Berhasil", "Data alat berhasil diperbarui.");
      } else {
        await adminCreateEquipment(payload);
        Alert.alert("Berhasil", "Alat baru berhasil ditambahkan.");
      }

      setIsEquipModalOpen(false);
      refreshAll();
    } catch (err: any) {
      Alert.alert("Gagal Menyimpan", err.message || "Terjadi kesalahan.");
    } finally {
      setSavingEquip(false);
    }
  };

  const handleDeleteEquipment = (id: string, name: string) => {
    Alert.alert("Konfirmasi Hapus", `Apakah Anda yakin ingin menghapus atau menonaktifkan '${name}'?`, [
      { text: "Batal", style: "cancel" },
      {
        text: "Hapus",
        style: "destructive",
        onPress: async () => {
          try {
            await adminDeleteEquipment(id);
            refreshAll();
          } catch (err: any) {
            Alert.alert("Gagal", err.message || "Gagal menghapus alat.");
          }
        },
      },
    ]);
  };

  // Save Payment Configuration
  const handleSavePaymentConfig = async () => {
    try {
      setSavingConfig(true);
      await adminUpdatePaymentMethods({
        qrisEnabled,
        qrisImageUrl: qrisImgUrl.trim(),
        qrisMerchantName: qrisMerchant.trim(),
        qrisNmid: qrisNmid.trim(),
        bankAccounts: bankAccountsList,
      });
      Alert.alert("Berhasil", "Konfigurasi QRIS & Rekening Bank berhasil disimpan.");
      refreshAll();
    } catch (err: any) {
      Alert.alert("Gagal", err.message || "Gagal menyimpan konfigurasi.");
    } finally {
      setSavingConfig(false);
    }
  };

  // Add Bank Account item
  const handleAddBankAccount = () => {
    setBankAccountsList([
      ...bankAccountsList,
      {
        bankName: "Bank Mandiri",
        accountNumber: "131-00-XXXX-X",
        accountHolder: "PT Pertamina Geothermal Energy Tbk",
        branch: "Kamojang",
        isActive: true,
      },
    ]);
  };

  const handleUpdateBankField = (index: number, field: keyof GeoBankAccount, value: any) => {
    const updated = [...bankAccountsList];
    updated[index] = { ...updated[index], [field]: value };
    setBankAccountsList(updated);
  };

  const handleRemoveBank = (index: number) => {
    const updated = [...bankAccountsList];
    updated.splice(index, 1);
    setBankAccountsList(updated);
  };

  // Action Triggers: Approve, Reject Payment, Reject Booking
  const triggerVerifyPayment = async (b?: GeoDirectBooking | null) => {
    const target = b || selectedBookingForDetail;
    const bookingId = target?._id;
    if (!bookingId) {
      Alert.alert("Galat", "ID Booking tidak valid.");
      return;
    }
    Alert.alert(
      "Verifikasi Pembayaran DP",
      `Konfirmasi bahwa transfer DP sebesar ${rp(target?.pricingSnapshot?.requiredDpAmount || 0)} telah diterima secara valid di rekening/QRIS PGE?`,
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Verifikasi Sekarang",
          onPress: async () => {
            try {
              const res = await adminVerifyPayment(bookingId);
              Alert.alert("Sukses! 💳", "Pembayaran DP berhasil diverifikasi. Status pengajuan kini Siap Approve.");
              refreshAll();
              if (selectedBookingForDetail?._id === bookingId) {
                if (res && res._id) {
                  setSelectedBookingForDetail(res);
                } else {
                  setSelectedBookingForDetail((prev) =>
                    prev
                      ? {
                        ...prev,
                        paymentStatus: "VERIFIED",
                        bookingStatus: "WAITING_APPROVAL",
                        dryingProgress: prev.dryingProgress
                          ? { ...prev.dryingProgress, currentStage: "CONFIRMED" }
                          : { currentStage: "CONFIRMED" },
                      }
                      : null
                  );
                }
              }
            } catch (err: any) {
              Alert.alert("Gagal", err.message || "Gagal memverifikasi pembayaran.");
            }
          },
        },
      ]
    );
  };

  const openActionModal = (
    type: "REJECT_PAYMENT" | "REJECT_BOOKING" | "APPROVE_BOOKING",
    bookingId: string
  ) => {
    setActionType(type);
    setTargetBookingId(bookingId);
    setActionReason(
      type === "APPROVE_BOOKING"
        ? "Disetujui oleh Administrator PGE Kamojang."
        : ""
    );
    setIsActionModalOpen(true);
  };

  const handleExecuteAction = async () => {
    if (!targetBookingId) return;
    if (
      (actionType === "REJECT_PAYMENT" || actionType === "REJECT_BOOKING") &&
      !actionReason.trim()
    ) {
      Alert.alert("Wajib Diisi", "Alasan / catatan penolakan wajib dicantumkan.");
      return;
    }

    try {
      setSubmittingAction(true);
      if (actionType === "APPROVE_BOOKING") {
        await adminApproveBooking(targetBookingId, actionReason.trim());
        Alert.alert("Penyewaan Disetujui! 🍃", "Nota resmi berhasil diterbitkan untuk customer.");
      } else if (actionType === "REJECT_PAYMENT") {
        await adminRejectPayment(targetBookingId, actionReason.trim());
        Alert.alert("Sukses", "Bukti pembayaran ditolak dengan catatan.");
      } else if (actionType === "REJECT_BOOKING") {
        await adminRejectBooking(targetBookingId, actionReason.trim());
        Alert.alert(
          "Pengajuan Ditolak",
          "Catatan revisi telah dikirim ke customer. Saldo DP terverifikasi (jika ada) otomatis dicatat di deposit kredit customer."
        );
      }

      setIsActionModalOpen(false);
      setSelectedBookingForDetail(null);
      refreshAll();
    } catch (err: any) {
      Alert.alert("Gagal", err.message || "Terjadi kesalahan.");
    } finally {
      setSubmittingAction(false);
    }
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "-";
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <View style={styles.container}>
      {/* Top Section Header */}
      <View style={styles.topHeader}>
        <View style={styles.topHeaderTitleRow}>
          <View style={styles.headerIconWrap}>
            <Flame size={20} color="#0D7A53" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle} numberOfLines={1}>Manajemen Geo Direct Use</Text>
            <Text style={styles.headerSubtitle} numberOfLines={1}>
              Penyewaan Alat PGE Center of Excellence Area Kamojang
            </Text>
          </View>
        </View>

        <TouchableOpacity onPress={refreshAll} style={styles.refreshBtn} activeOpacity={0.75}>
          <RefreshCw size={13} color="#0D7A53" />
          <Text style={styles.refreshBtnText}>Perbarui</Text>
        </TouchableOpacity>
      </View>

      {/* Sub-Tabs Navigator */}
      <View style={{ backgroundColor: "#FFFFFF", borderBottomWidth: 1, borderBottomColor: "#E2E8F0" }}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.subTabsRow}
        >
          {[
            { key: "OVERVIEW", label: "Statistik", icon: TrendingUp },
            { key: "EQUIPMENT", label: "Katalog Alat", icon: Layers },
            {
              key: "BOOKINGS",
              label: pendingReviewCount > 0 ? `Pengajuan & Transaksi (${pendingReviewCount})` : "Pengajuan & Transaksi",
              icon: FileText,
              hasBadge: pendingReviewCount > 0,
            },
            {
              key: "COMPLETED_TAB",
              label: `Transaksi Selesai (${stats?.completedCount ?? bookings.filter((b) => b.bookingStatus === "COMPLETED").length})`,
              icon: CheckCircle2,
            },
            { key: "PAYMENT_CONFIG", label: "Metode Bayar", icon: QrCode },
            { key: "DP_LEDGER", label: "Ledger Saldo DP", icon: Coins },
          ].map((tab) => {
            const Icon = tab.icon;
            const active =
              tab.key === "COMPLETED_TAB"
                ? subTab === "BOOKINGS" && bookingStatusFilter === "COMPLETED"
                : subTab === tab.key && !(tab.key === "BOOKINGS" && bookingStatusFilter === "COMPLETED");
            return (
              <TouchableOpacity
                key={tab.key}
                style={[
                  styles.subTabBtn,
                  active && styles.subTabBtnActive,
                  tab.hasBadge && !active && { borderColor: "#F59E0B", backgroundColor: "#FFFBEB" },
                ]}
                onPress={() => {
                  if (tab.key === "COMPLETED_TAB") {
                    setBookingStatusFilter("COMPLETED");
                    setSubTab("BOOKINGS");
                  } else {
                    if (tab.key === "BOOKINGS" && bookingStatusFilter === "COMPLETED") {
                      setBookingStatusFilter("ALL");
                    }
                    setSubTab(tab.key as any);
                  }
                }}
                activeOpacity={0.8}
              >
                <Icon size={14} color={active ? "#0D7A53" : tab.hasBadge ? "#B45309" : "#64748B"} />
                <Text
                  style={[
                    styles.subTabBtnText,
                    active && styles.subTabBtnTextActive,
                    tab.hasBadge && !active && { color: "#B45309", fontWeight: "700" },
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {loading && (
        <View style={styles.inlineLoading}>
          <ActivityIndicator size="small" color="#0D7A53" />
          <Text style={styles.inlineLoadingText}>Menyelaraskan data...</Text>
        </View>
      )}

      {/* SUB-TAB 1: OVERVIEW */}
      {subTab === "OVERVIEW" && (
        <View style={styles.tabContentInner}>
          {/* Key Metric Cards */}
          <View style={styles.statsGrid}>
            <TouchableOpacity
              style={styles.statCard}
              onPress={() => setSubTab("EQUIPMENT")}
              activeOpacity={0.75}
            >
              <Text style={styles.statLabel}>Total Alat CoE</Text>
              <Text style={styles.statVal}>{stats?.totalEquipments || equipments.length}</Text>
              <Text style={styles.statSub} numberOfLines={1}>Placeholder & Aktif →</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.statCard}
              onPress={() => {
                setBookingStatusFilter("ALL");
                setSubTab("BOOKINGS");
              }}
              activeOpacity={0.75}
            >
              <Text style={styles.statLabel}>Total Pengajuan</Text>
              <Text style={styles.statVal}>{stats?.totalBookings ?? bookings.length}</Text>
              <Text style={styles.statSub} numberOfLines={1}>Seluruh Transaksi →</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.statCard,
                { backgroundColor: "#FFFBEB", borderColor: "#FDE68A" },
                pendingReviewCount > 0 && { borderWidth: 2, borderColor: "#F59E0B" },
              ]}
              onPress={() => {
                setBookingStatusFilter("PAYMENT_REVIEW");
                setSubTab("BOOKINGS");
              }}
              activeOpacity={0.75}
            >
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <Text style={[styles.statLabel, { color: "#92400E" }]}>Review Pembayaran</Text>
                {pendingReviewCount > 0 && <Clock size={12} color="#B45309" />}
              </View>
              <Text style={[styles.statVal, { color: "#B45309" }]}>
                {stats?.paymentReviewCount ?? pendingReviewCount}
              </Text>
              <Text style={[styles.statSub, { color: "#B45309", fontWeight: "700" }]} numberOfLines={1}>
                {pendingReviewCount > 0 ? "Verifikasi Sekarang →" : "Perlu Verifikasi Bukti"}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.statCard, { backgroundColor: "#EFF6FF", borderColor: "#BFDBFE" }]}
              onPress={() => {
                setBookingStatusFilter("WAITING_APPROVAL");
                setSubTab("BOOKINGS");
              }}
              activeOpacity={0.75}
            >
              <Text style={[styles.statLabel, { color: "#1E40AF" }]}>Menunggu Approval</Text>
              <Text style={[styles.statVal, { color: "#1D4ED8" }]}>
                {stats?.waitingApprovalCount || 0}
              </Text>
              <Text style={[styles.statSub, { color: "#1D4ED8" }]} numberOfLines={1}>DP Terverifikasi →</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.statCard, { backgroundColor: "#F0FDF4", borderColor: "#BBF7D0" }]}
              onPress={() => {
                setBookingStatusFilter("APPROVED");
                setSubTab("BOOKINGS");
              }}
              activeOpacity={0.75}
            >
              <Text style={[styles.statLabel, { color: "#166534" }]}>Disetujui (Approved)</Text>
              <Text style={[styles.statVal, { color: "#15803D" }]}>
                {stats?.approvedCount || 0}
              </Text>
              <Text style={[styles.statSub, { color: "#15803D" }]} numberOfLines={1}>Nota Diterbitkan →</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.statCard, { backgroundColor: "#ECFDF5", borderColor: "#6EE7B7" }]}
              onPress={() => {
                setBookingStatusFilter("COMPLETED");
                setSubTab("BOOKINGS");
              }}
              activeOpacity={0.75}
            >
              <Text style={[styles.statLabel, { color: "#065F46" }]}>Selesai (Completed)</Text>
              <Text style={[styles.statVal, { color: "#059669" }]}>
                {stats?.completedCount ?? bookings.filter((b) => b.bookingStatus === "COMPLETED").length}
              </Text>
              <Text style={[styles.statSub, { color: "#059669" }]} numberOfLines={1}>Pengeringan Selesai →</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.statCard, { backgroundColor: "#FEF2F2", borderColor: "#FECACA" }]}
              onPress={() => {
                setBookingStatusFilter("REJECTED");
                setSubTab("BOOKINGS");
              }}
              activeOpacity={0.75}
            >
              <Text style={[styles.statLabel, { color: "#991B1B" }]}>Ditolak (Revisi)</Text>
              <Text style={[styles.statVal, { color: "#DC2626" }]}>
                {stats?.rejectedCount || 0}
              </Text>
              <Text style={[styles.statSub, { color: "#DC2626" }]} numberOfLines={1}>DP di Ledger →</Text>
            </TouchableOpacity>
          </View>

          {/* Quick Verification Alert Box */}
          {pendingReviewCount > 0 && (
            <View
              style={{
                backgroundColor: "#FFFBEB",
                borderWidth: 1.5,
                borderColor: "#F59E0B",
                borderRadius: 12,
                padding: 14,
                marginBottom: 16,
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6 }}>
                <Clock size={16} color="#B45309" />
                <Text style={{ fontSize: 14, fontWeight: "700", color: "#92400E", flex: 1 }}>
                  Ada {pendingReviewCount} Pembayaran DP Menunggu Verifikasi Admin
                </Text>
              </View>
              <Text style={{ fontSize: 12, color: "#78350F", lineHeight: 18, marginBottom: 12 }}>
                Customer telah mengunggah bukti pembayaran transfer bank/QRIS. Silakan klik tombol di bawah untuk memeriksa struk dan memvalidasi DP.
              </Text>
              <TouchableOpacity
                style={{
                  backgroundColor: "#0D7A53",
                  borderRadius: 10,
                  paddingVertical: 11,
                  paddingHorizontal: 14,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                }}
                onPress={() => {
                  setBookingStatusFilter("PAYMENT_REVIEW");
                  setSubTab("BOOKINGS");
                }}
                activeOpacity={0.8}
              >
                <CheckCircle2 size={16} color="#FFFFFF" />
                <Text style={{ color: "#FFFFFF", fontSize: 13, fontWeight: "700" }}>
                  Buka & Verifikasi Bukti Pembayaran DP ({pendingReviewCount})
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Financial Summary */}
          <View style={styles.financialBanner}>
            <View style={styles.finBannerCol}>
              <Text style={styles.finBannerLabel}>TOTAL ESTIMASI TRANSAKSI (GMV)</Text>
              <Text style={styles.finBannerVal}>{rp(stats?.totalGmv || 0)}</Text>
            </View>
            <View style={styles.finBannerDivider} />
            <View style={styles.finBannerCol}>
              <Text style={styles.finBannerLabel}>TOTAL DP TERVERIFIKASI</Text>
              <Text style={[styles.finBannerVal, { color: "#0D7A53" }]}>
                {rp(stats?.totalVerifiedDp || 0)}
              </Text>
            </View>
          </View>

          {/* Quick Guidance Box */}
          <View style={styles.guidanceBox}>
            <Text style={styles.guidanceTitle}>Panduan Operasional Admin PGE Kamojang:</Text>
            <Text style={styles.guidanceText}>
              1. Empat alat awal (Equipment 01–04) adalah placeholder dinamis. Anda dapat mengubah nama, spesifikasi,
              kapasitas, dan harga dasar di tab "Katalog Alat" kapan pun spesifikasi resmi PGE ditetapkan.{"\n"}
              2. Unggah gambar QRIS PGE dan nomor rekening bank di tab "Metode Bayar" agar customer dapat mentransfer DP.{"\n"}
              3. Ketika customer mengunggah bukti transfer, verifikasi pembayarannya terlebih dahulu sebelum memberikan
              persetujuan (approval) sewa.{"\n"}
              4. Jika pengajuan ditolak karena kesalahan jadwal atau dokumen, DP yang sudah diverifikasi tidak hilang,
              melainkan tersimpan di tab "Ledger Saldo DP" untuk digunakan saat customer mengajukan revisi.
            </Text>
          </View>
        </View>
      )}

      {/* SUB-TAB 2: EQUIPMENT MANAGEMENT */}
      {subTab === "EQUIPMENT" && (
        <View style={styles.tabContentInner}>
          <View style={styles.actionHeaderRow}>
            <Text style={styles.actionHeaderTitle}>Daftar Alat CoE ({equipments.length})</Text>
            <TouchableOpacity style={styles.btnAdd} onPress={() => openEquipmentModal()} activeOpacity={0.8}>
              <Plus size={16} color="#FFFFFF" />
              <Text style={styles.btnAddText}>Tambah Alat</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.tableCard}>
            {equipments.map((eq) => (
              <View key={eq._id} style={styles.equipRow}>
                {/* Top Section: Thumb + Titles + Action Buttons */}
                <View style={styles.equipTopRow}>
                  {/* Consistent Thumbnail Box */}
                  <View style={styles.equipThumbBox}>
                    {eq.imageUrl || eq.facilityType === "DRYHOUSE" || eq.code === "EQ-01" ? (
                      <Image
                        source={resolveGeoDirectPhotoSource(
                          eq.imageUrl || (eq.facilityType === "DRYHOUSE" || eq.code === "EQ-01" ? "/uploads/geo_direct/dryhouse_main.jpg" : undefined)
                        )}
                        style={styles.equipThumbImg}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={styles.equipThumbFallback}>
                        <Flame size={20} color="#0D7A53" />
                      </View>
                    )}
                    <View style={styles.equipCodeBadgeOverlay}>
                      <Text style={styles.equipCodeBadgeOverlayText}>{eq.code}</Text>
                    </View>
                  </View>

                  {/* Title, Status, Subtitle */}
                  <View style={styles.equipInfoCol}>
                    <View style={styles.equipTitleRow}>
                      <Text style={styles.equipName} numberOfLines={1}>{eq.name}</Text>
                      {(() => {
                        const isAvail = eq.isAvailable === true && eq.comingSoon !== true;
                        const isComing = eq.comingSoon === true;
                        const isMaint = eq.systemStatus === "MAINTENANCE";
                        const isOffline = eq.systemStatus === "OFFLINE";
                        const bg = isAvail ? "#DCFCE7" : isComing || isMaint ? "#FEF3C7" : "#FEE2E2";
                        const textColor = isAvail ? "#15803D" : isComing || isMaint ? "#B45309" : "#DC2626";
                        const label = isAvail
                          ? "Tersedia"
                          : isComing
                          ? "Coming Soon"
                          : isMaint
                          ? "Maintenance"
                          : isOffline
                          ? "Offline"
                          : "Digunakan";

                        return (
                          <View style={[styles.equipStatusBadge, { backgroundColor: bg }]}>
                            <Text style={[styles.equipStatusBadgeText, { color: textColor }]}>
                              {label}
                            </Text>
                          </View>
                        );
                      })()}
                    </View>
                    <Text style={styles.equipSub} numberOfLines={1}>
                      {eq.description || "Fasilitas pemanfaatan panas bumi PGE Kamojang"}
                    </Text>
                  </View>

                  {/* Action Buttons: Edit & Delete */}
                  <View style={styles.equipActions}>
                    <TouchableOpacity
                      style={styles.actionIconBtn}
                      onPress={() => openEquipmentModal(eq)}
                      activeOpacity={0.75}
                      accessibilityRole="button"
                      accessibilityLabel={`Edit ${eq.name}`}
                    >
                      <Edit2 size={14} color="#0D7A53" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.actionIconBtn, { backgroundColor: "#FEE2E2", borderColor: "#FECACA" }]}
                      onPress={() => handleDeleteEquipment(eq._id, eq.name)}
                      activeOpacity={0.75}
                      accessibilityRole="button"
                      accessibilityLabel={`Hapus ${eq.name}`}
                    >
                      <Trash2 size={14} color="#DC2626" />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Subtle Divider between Top info and Bottom meta pills */}
                <View style={styles.equipDivider} />

                {/* Bottom Section: Clean horizontal meta pills */}
                <View style={styles.equipMetaRow}>
                  <View style={styles.metaPricePill}>
                    <Text style={styles.metaPriceLabel}>Tarif:</Text>
                    <Text style={styles.metaPriceVal}>
                      {eq.basePrice > 0 ? `${rp(eq.basePrice)}/${eq.pricingUnit}` : "Menunggu PGE"}
                    </Text>
                  </View>

                  <View style={styles.metaDpPill}>
                    <Text style={styles.metaDpText}>DP: {eq.dpPercentage}%</Text>
                  </View>

                  <View style={styles.metaUnitPill}>
                    <Text style={styles.metaUnitText}>{eq.totalUnits || 4} Unit Fasilitas</Text>
                  </View>

                  <View style={styles.metaCapPill}>
                    <Text style={styles.metaCapText}>
                      Max {(eq.maxBatchCapacityKg || 6000).toLocaleString("id-ID")} kg/batch
                    </Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* SUB-TAB 3: BOOKINGS & APPROVALS */}
      {subTab === "BOOKINGS" && (
        <View style={styles.tabContentInner}>
          {/* Search & Filter Bar */}
          <View style={styles.filterBar}>
            <View style={styles.searchBox}>
              <Search size={16} color="#94A3B8" />
              <TextInput
                style={styles.searchInput}
                value={bookingSearch}
                onChangeText={setBookingSearch}
                placeholder="Cari kode booking atau nama customer..."
                placeholderTextColor="#94A3B8"
              />
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterPills}>
              {["ALL", "WAITING_PAYMENT", "PAYMENT_REVIEW", "WAITING_APPROVAL", "APPROVED", "COMPLETED", "REJECTED"].map((st) => (
                <TouchableOpacity
                  key={st}
                  style={[styles.filterPill, bookingStatusFilter === st && styles.filterPillActive]}
                  onPress={() => setBookingStatusFilter(st)}
                  activeOpacity={0.75}
                >
                  <Text style={[styles.filterPillText, bookingStatusFilter === st && styles.filterPillTextActive]}>
                    {st === "ALL"
                      ? "Semua"
                      : st === "WAITING_PAYMENT"
                        ? "Menunggu DP"
                        : st === "PAYMENT_REVIEW"
                          ? "Verifikasi DP"
                          : st === "WAITING_APPROVAL"
                            ? "Siap Approve"
                            : st === "APPROVED"
                              ? "Operasional Pengeringan"
                              : st === "COMPLETED"
                                ? "Selesai ✅"
                                : "Ditolak/Revisi"}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Bookings List */}
          <View style={styles.bookingsTable}>
            {bookings.length === 0 ? (
              <View style={styles.emptyTableBox}>
                <Text style={styles.emptyTableText}>Tidak ada transaksi booking pada filter ini.</Text>
              </View>
            ) : (
              bookings.map((b) => (
                <View key={b._id} style={styles.bookingTableRow}>
                  <View style={styles.bookingRowHeader}>
                    <View>
                      <Text style={styles.tableBookingCode}>{b.bookingCode}</Text>
                      <Text style={styles.tableCustomerName}>
                        {b.customerSnapshot?.name || "Customer"} ({b.customerSnapshot?.company || "Pribadi"})
                      </Text>
                    </View>
                    <View style={styles.tableBadges}>
                      {b.bookingStatus === "COMPLETED" || b.dryingProgress?.currentStage === "COMPLETED" ? (
                        <View style={{ backgroundColor: "#DCFCE7", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, borderWidth: 1, borderColor: "#86EFAC", flexDirection: "row", alignItems: "center", gap: 3 }}>
                          <CheckCircle2 size={11} color="#15803D" />
                          <Text style={{ fontSize: 10, fontWeight: "700", color: "#15803D" }}>Selesai</Text>
                        </View>
                      ) : (
                        b.bookingStatus === "APPROVED" && b.dryingProgress?.currentStage && (
                          <View style={{ backgroundColor: "#ECFDF5", paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6, borderWidth: 1, borderColor: "#A7F3D0" }}>
                            <Text style={{ fontSize: 10, fontWeight: "700", color: "#065F46" }}>
                              ♨️ {b.dryingProgress.currentStage === "WAITING_COFFEE_RECEIPT"
                                ? "Penerimaan Kopi"
                                : b.dryingProgress.currentStage === "DRYING_IN_PROGRESS"
                                  ? "Pengeringan Aktif"
                                  : b.dryingProgress.currentStage === "DRYING_COMPLETED"
                                    ? "Pengeringan Selesai"
                                    : b.dryingProgress.currentStage === "READY_FOR_PICKUP"
                                      ? "Siap Diambil"
                                      : "Dikonfirmasi"}
                            </Text>
                          </View>
                        )
                      )}
                      <View
                        style={[
                          styles.tableStatusBadge,
                          {
                            backgroundColor:
                              b.bookingStatus === "COMPLETED" || b.dryingProgress?.currentStage === "COMPLETED"
                                ? "#DCFCE7"
                                : b.bookingStatus === "APPROVED"
                                  ? "#DCFCE7"
                                  : b.bookingStatus === "REJECTED"
                                    ? "#FEE2E2"
                                    : "#FEF3C7",
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.tableStatusBadgeText,
                            {
                              color:
                                b.bookingStatus === "COMPLETED" || b.dryingProgress?.currentStage === "COMPLETED"
                                  ? "#15803D"
                                  : b.bookingStatus === "APPROVED"
                                    ? "#15803D"
                                    : b.bookingStatus === "REJECTED"
                                      ? "#B91C1C"
                                      : "#B45309",
                            },
                          ]}
                        >
                          {b.bookingStatus === "COMPLETED" || b.dryingProgress?.currentStage === "COMPLETED" ? "SELESAI" : b.bookingStatus}
                        </Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.tableRowDetails}>
                    <Text style={styles.tableDetailText}>
                      Alat: <Text style={{ fontWeight: "700" }}>{b.equipmentSnapshot?.name || "Dryhouse"}</Text> • Durasi:{" "}
                      {b.rentalSchedule?.durationDays || 0} Hari
                    </Text>
                    <Text style={styles.tableDetailText}>
                      Biaya: {rp(b.pricingSnapshot?.totalRentalCost || 0)} • DP ({b.pricingSnapshot?.dpPercentage || 30}%):{" "}
                      {rp(b.pricingSnapshot?.requiredDpAmount || 0)} (Status DP: {b.paymentStatus || "UNPAID"})
                    </Text>
                  </View>

                  {/* Actions Row */}
                  <View style={styles.tableActionRow}>
                    <TouchableOpacity
                      style={styles.btnDetailSmall}
                      onPress={() => setSelectedBookingForDetail(b)}
                      activeOpacity={0.75}
                    >
                      <Eye size={13} color="#0D7A53" />
                      <Text style={styles.btnDetailSmallText}>Lihat Detail & Bukti</Text>
                    </TouchableOpacity>

                    {b.bookingStatus === "COMPLETED" || b.dryingProgress?.currentStage === "COMPLETED" ? (
                      <View style={{ flexDirection: "row", gap: 6 }}>
                        <TouchableOpacity
                          style={styles.btnInvoiceSmall}
                          onPress={() => setSelectedBookingForInvoice(b)}
                          activeOpacity={0.75}
                        >
                          <FileText size={12} color="#FFFFFF" />
                          <Text style={styles.btnInvoiceSmallText}>Nota (PDF)</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[styles.btnProgressSmall, { backgroundColor: "#047857" }]}
                          onPress={() => setSelectedBookingForDetail(b)}
                          activeOpacity={0.75}
                        >
                          <CheckCircle2 size={12} color="#FFFFFF" />
                          <Text style={styles.btnProgressSmallText}>Detail Selesai</Text>
                        </TouchableOpacity>
                      </View>
                    ) : b.bookingStatus === "APPROVED" ? (
                      <View style={{ flexDirection: "row", gap: 6 }}>
                        <TouchableOpacity
                          style={styles.btnProgressSmall}
                          onPress={() => setSelectedBookingForDetail(b)}
                          activeOpacity={0.75}
                        >
                          <Flame size={12} color="#FFFFFF" />
                          <Text style={styles.btnProgressSmallText}>Update Progres</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={styles.btnInvoiceSmall}
                          onPress={() => setSelectedBookingForInvoice(b)}
                          activeOpacity={0.75}
                        >
                          <FileText size={12} color="#FFFFFF" />
                          <Text style={styles.btnInvoiceSmallText}>Nota (PDF)</Text>
                        </TouchableOpacity>
                      </View>
                    ) : (
                      <View style={{ flexDirection: "row", gap: 6 }}>
                        {b.paymentStatus === "WAITING_VERIFICATION" && (
                          <TouchableOpacity
                            style={styles.btnVerifySmall}
                            onPress={() => triggerVerifyPayment(b)}
                            activeOpacity={0.75}
                          >
                            <CheckCircle2 size={13} color="#FFFFFF" />
                            <Text style={styles.btnVerifySmallText}>Verifikasi DP</Text>
                          </TouchableOpacity>
                        )}

                        {b.paymentStatus === "VERIFIED" && b.bookingStatus !== "REJECTED" && (
                          <TouchableOpacity
                            style={styles.btnApproveSmall}
                            onPress={() => openActionModal("APPROVE_BOOKING", b._id)}
                            activeOpacity={0.75}
                          >
                            <ShieldCheck size={13} color="#FFFFFF" />
                            <Text style={styles.btnApproveSmallText}>Approve</Text>
                          </TouchableOpacity>
                        )}

                        {b.bookingStatus !== "REJECTED" && (
                          <TouchableOpacity
                            style={styles.btnRejectSmall}
                            onPress={() => openActionModal("REJECT_BOOKING", b._id)}
                            activeOpacity={0.75}
                          >
                            <XCircle size={13} color="#DC2626" />
                            <Text style={styles.btnRejectSmallText}>Tolak/Revisi</Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    )}
                  </View>
                </View>
              ))
            )}
          </View>
        </View>
      )}

      {/* SUB-TAB 4: PAYMENT CONFIGURATION */}
      {subTab === "PAYMENT_CONFIG" && (
        <View style={styles.tabContentInner}>
          <View style={styles.configCard}>
            <Text style={styles.configCardTitle}>Pengaturan QRIS PGE Area Kamojang</Text>
            <View style={styles.configSwitchRow}>
              <Text style={styles.configSwitchLabel}>Aktifkan Pembayaran QRIS</Text>
              <Switch
                value={qrisEnabled}
                onValueChange={setQrisEnabled}
                trackColor={{ false: "#CBD5E1", true: "#86EFAC" }}
                thumbColor={qrisEnabled ? "#0D7A53" : "#F1F5F9"}
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>URL Gambar QRIS Resmi</Text>
              <TextInput
                style={styles.formInput}
                value={qrisImgUrl}
                onChangeText={setQrisImgUrl}
                placeholder="https://... URL gambar QRIS PGE"
                placeholderTextColor="#94A3B8"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Nama Merchant QRIS</Text>
              <TextInput
                style={styles.formInput}
                value={qrisMerchant}
                onChangeText={setQrisMerchant}
                placeholder="PGE Area Kamojang - Geo Direct Use"
                placeholderTextColor="#94A3B8"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>NMID QRIS</Text>
              <TextInput
                style={styles.formInput}
                value={qrisNmid}
                onChangeText={setQrisNmid}
                placeholder="ID NMID resmi"
                placeholderTextColor="#94A3B8"
              />
            </View>
          </View>

          {/* Bank Accounts List */}
          <View style={styles.configCard}>
            <View style={styles.actionHeaderRow}>
              <Text style={styles.configCardTitle}>Daftar Rekening Bank Transfer PGE</Text>
              <TouchableOpacity style={styles.btnAddSmall} onPress={handleAddBankAccount} activeOpacity={0.8}>
                <Plus size={14} color="#0D7A53" />
                <Text style={styles.btnAddSmallText}>Tambah Rekening</Text>
              </TouchableOpacity>
            </View>

            {bankAccountsList.map((bank, idx) => (
              <View key={idx} style={styles.bankFormItem}>
                <View style={styles.bankFormHeader}>
                  <Text style={styles.bankFormIndex}>Rekening #{idx + 1}</Text>
                  <TouchableOpacity onPress={() => handleRemoveBank(idx)}>
                    <Trash2 size={15} color="#DC2626" />
                  </TouchableOpacity>
                </View>

                <View style={styles.formRow}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <Text style={styles.formLabelSmall}>Nama Bank</Text>
                    <TextInput
                      style={styles.formInputSmall}
                      value={bank.bankName}
                      onChangeText={(v) => handleUpdateBankField(idx, "bankName", v)}
                    />
                  </View>
                  <View style={{ flex: 1.5 }}>
                    <Text style={styles.formLabelSmall}>Nomor Rekening</Text>
                    <TextInput
                      style={styles.formInputSmall}
                      value={bank.accountNumber}
                      onChangeText={(v) => handleUpdateBankField(idx, "accountNumber", v)}
                    />
                  </View>
                </View>

                <View style={[styles.formRow, { marginTop: 6 }]}>
                  <View style={{ flex: 1.5, marginRight: 8 }}>
                    <Text style={styles.formLabelSmall}>Atas Nama (Pemilik)</Text>
                    <TextInput
                      style={styles.formInputSmall}
                      value={bank.accountHolder}
                      onChangeText={(v) => handleUpdateBankField(idx, "accountHolder", v)}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.formLabelSmall}>Cabang</Text>
                    <TextInput
                      style={styles.formInputSmall}
                      value={bank.branch}
                      onChangeText={(v) => handleUpdateBankField(idx, "branch", v)}
                    />
                  </View>
                </View>
              </View>
            ))}

            <TouchableOpacity
              style={[styles.btnSaveConfig, savingConfig && styles.btnDisabled]}
              onPress={handleSavePaymentConfig}
              disabled={savingConfig}
              activeOpacity={0.85}
            >
              {savingConfig ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.btnSaveConfigText}>Simpan Konfigurasi Pembayaran</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* SUB-TAB 5: DP BALANCE LEDGER */}
      {subTab === "DP_LEDGER" && (
        <View style={styles.tabContentInner}>
          <View style={styles.guidanceBox}>
            <Text style={styles.guidanceTitle}>Audit Trail Saldo DP Customer (Financial Integrity)</Text>
            <Text style={styles.guidanceText}>
              Setiap penolakan booking yang DP-nya sudah diverifikasi otomatis dikreditkan ke saldo customer di bawah ini.
              Saat customer mengajukan perbaikan, saldo langsung didebit dengan aman dan tanpa risiko double-crediting.
            </Text>
          </View>

          <View style={styles.tableCard}>
            {dpLedgers.length === 0 ? (
              <View style={styles.emptyTableBox}>
                <Text style={styles.emptyTableText}>Belum ada catatan mutasi deposit DP.</Text>
              </View>
            ) : (
              dpLedgers.map((item) => (
                <View key={item._id} style={styles.ledgerRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.ledgerCustomer}>Customer ID: {String(item.customer).slice(-8)}</Text>
                    <Text style={styles.ledgerNote}>{item.notes}</Text>
                    <Text style={styles.ledgerDate}>{formatDate(item.createdAt)}</Text>
                  </View>
                  <View style={{ alignItems: "flex-end" }}>
                    <Text
                      style={[
                        styles.ledgerAmount,
                        { color: item.transactionType.includes("CREDIT") ? "#16A34A" : "#DC2626" },
                      ]}
                    >
                      {item.transactionType.includes("CREDIT") ? "+" : "-"} {rp(item.amount)}
                    </Text>
                    <Text style={styles.ledgerBalanceAfter}>Saldo: {rp(item.balanceAfter)}</Text>
                  </View>
                </View>
              ))
            )}
          </View>
        </View>
      )}

      {/* Equipment Add/Edit Modal */}
      <Modal visible={isEquipModalOpen} animationType="slide" transparent onRequestClose={() => setIsEquipModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCardLarge}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{editingEquipId ? "Edit Alat CoE" : "Tambah Alat Baru"}</Text>
              <TouchableOpacity onPress={() => setIsEquipModalOpen(false)}>
                <X size={18} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScrollBody}>
              <View style={styles.formRow}>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={styles.formLabel}>Kode Alat *</Text>
                  <TextInput style={styles.formInput} value={formCode} onChangeText={setFormCode} placeholder="EQ-01" />
                </View>
                <View style={{ flex: 2 }}>
                  <Text style={styles.formLabel}>Nama Alat *</Text>
                  <TextInput style={styles.formInput} value={formName} onChangeText={setFormName} placeholder="Equipment 01" />
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Harga Dasar Pokok (IDR) - 0 jika menunggu PGE</Text>
                <TextInput
                  style={styles.formInput}
                  value={formBasePrice}
                  onChangeText={setFormBasePrice}
                  keyboardType="numeric"
                />
              </View>

              <View style={styles.formRow}>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={styles.formLabel}>Satuan Harga</Text>
                  <TextInput style={styles.formInput} value={formPricingUnit} onChangeText={setFormPricingUnit} placeholder="per_hari" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.formLabel}>Persentase DP (%)</Text>
                  <TextInput style={styles.formInput} value={formDpPercent} onChangeText={setFormDpPercent} keyboardType="numeric" />
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Deskripsi Singkat * (Tampil di Hero Banner Customer)</Text>
                <TextInput style={[styles.formInput, { height: 60 }]} value={formDesc} onChangeText={setFormDesc} multiline />
                <Text style={{ fontSize: 10, color: "#64748B", marginTop: 2 }}>
                  Deskripsi alat ini langsung sinkron dan tampil di banner utama pelanggan.
                </Text>
              </View>

              {/* PENGATURAN 3 KARTU FITUR UNGGULAN */}
              <View style={{ backgroundColor: "#EFF6FF", padding: 12, borderRadius: 10, borderWidth: 1, borderColor: "#BFDBFE", marginVertical: 8 }}>
                <Text style={{ fontSize: 13, fontWeight: "700", color: "#1E40AF", marginBottom: 4 }}>
                  ✨ Pengaturan 3 Kartu Fitur Unggulan (Tampil di Customer)
                </Text>
                <Text style={{ fontSize: 10.5, color: "#3B82F6", marginBottom: 10 }}>
                  Sesuaikan judul dan deskripsi 3 kartu keunggulan fitur yang terlihat di halaman detail customer.
                </Text>

                {/* Fitur 1 */}
                <View style={{ backgroundColor: "#FFFFFF", padding: 10, borderRadius: 8, marginBottom: 8, borderWidth: 1, borderColor: "#DBEAFE" }}>
                  <Text style={{ fontSize: 11, fontWeight: "700", color: "#1E3A8A", marginBottom: 4 }}>Fitur #1 (Ikon Termometer)</Text>
                  <TextInput
                    style={[styles.formInput, { marginBottom: 6 }]}
                    value={formFeature1Title}
                    onChangeText={setFormFeature1Title}
                    placeholder="Judul Fitur 1 (Contoh: Suhu Terkontrol)"
                  />
                  <TextInput
                    style={[styles.formInput, { height: 42 }]}
                    value={formFeature1Desc}
                    onChangeText={setFormFeature1Desc}
                    placeholder="Deskripsi Fitur 1 (Contoh: Suhu konstan 40–50°C tanpa risiko kegosongan)"
                    multiline
                  />
                </View>

                {/* Fitur 2 */}
                <View style={{ backgroundColor: "#FFFFFF", padding: 10, borderRadius: 8, marginBottom: 8, borderWidth: 1, borderColor: "#DBEAFE" }}>
                  <Text style={{ fontSize: 11, fontWeight: "700", color: "#1E3A8A", marginBottom: 4 }}>Fitur #2 (Ikon Cuaca/Matahari)</Text>
                  <TextInput
                    style={[styles.formInput, { marginBottom: 6 }]}
                    value={formFeature2Title}
                    onChangeText={setFormFeature2Title}
                    placeholder="Judul Fitur 2 (Contoh: Bebas Cuaca)"
                  />
                  <TextInput
                    style={[styles.formInput, { height: 42 }]}
                    value={formFeature2Desc}
                    onChangeText={setFormFeature2Desc}
                    placeholder="Deskripsi Fitur 2 (Contoh: Terlindung dari hujan, debu, & over-fermentasi)"
                    multiline
                  />
                </View>

                {/* Fitur 3 */}
                <View style={{ backgroundColor: "#FFFFFF", padding: 10, borderRadius: 8, borderWidth: 1, borderColor: "#DBEAFE" }}>
                  <Text style={{ fontSize: 11, fontWeight: "700", color: "#1E3A8A", marginBottom: 4 }}>Fitur #3 (Ikon Mutu/Bintang)</Text>
                  <TextInput
                    style={[styles.formInput, { marginBottom: 6 }]}
                    value={formFeature3Title}
                    onChangeText={setFormFeature3Title}
                    placeholder="Judul Fitur 3 (Contoh: Mutu Specialty)"
                  />
                  <TextInput
                    style={[styles.formInput, { height: 42 }]}
                    value={formFeature3Desc}
                    onChangeText={setFormFeature3Desc}
                    placeholder="Deskripsi Fitur 3 (Contoh: Meningkatkan cup quality dan keseragaman green bean)"
                    multiline
                  />
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Spesifikasi Teknis</Text>
                <TextInput style={[styles.formInput, { height: 50 }]} value={formSpec} onChangeText={setFormSpec} multiline />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Fungsi / Kegunaan</Text>
                <TextInput style={[styles.formInput, { height: 50 }]} value={formFunc} onChangeText={setFormFunc} multiline />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Kapasitas Alat (Teks Label)</Text>
                <TextInput style={styles.formInput} value={formCapacity} onChangeText={setFormCapacity} placeholder="Contoh: 4 Unit • Maksimal 6.000 kg / batch" />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Ketentuan & SOP Sewa</Text>
                <TextInput style={[styles.formInput, { height: 60 }]} value={formTerms} onChangeText={setFormTerms} multiline />
              </View>

              {/* MEDIA & FOTO FASILITAS (UPLOAD LANGSUNG DARI GALERI HP) */}
              <View style={{ backgroundColor: "#F8FAFC", padding: 12, borderRadius: 12, borderWidth: 1, borderColor: "#CBD5E1", marginVertical: 8 }}>
                <View style={{ marginBottom: 8 }}>
                  <Text style={{ fontSize: 13, fontWeight: "700", color: "#0F172A" }}>
                    📸 Foto & Galeri Fasilitas ({formGalleryList.length} Foto)
                  </Text>
                  <Text style={{ fontSize: 10.5, color: "#64748B", marginTop: 2 }}>
                    Upload foto fasilitas langsung dari galeri HP atau kamera (bukan link URL teks).
                  </Text>
                </View>

                {/* Upload Action Buttons */}
                <View style={{ flexDirection: "row", gap: 8, marginBottom: 12 }}>
                  <TouchableOpacity
                    style={styles.btnPickFromGallery}
                    onPress={handlePickGalleryImages}
                    activeOpacity={0.8}
                    disabled={uploadingGallery}
                  >
                    <ImageIcon size={15} color="#FFFFFF" />
                    <Text style={styles.btnPickFromGalleryText}>+ Unggah dari Galeri</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.btnPickFromCamera}
                    onPress={handlePickCameraPhoto}
                    activeOpacity={0.8}
                    disabled={uploadingGallery}
                  >
                    <Camera size={15} color="#0D7A53" />
                    <Text style={styles.btnPickFromCameraText}>Kamera</Text>
                  </TouchableOpacity>
                </View>

                {/* Upload Progress Indicator */}
                {uploadingGallery && (
                  <View style={styles.uploadProgressBox}>
                    <ActivityIndicator size="small" color="#0D7A53" />
                    <Text style={styles.uploadProgressText}>
                      {uploadProgressText || "Sedang memproses & mengunggah foto..."}
                    </Text>
                  </View>
                )}

                {/* Gallery Thumbnails Grid */}
                {formGalleryList.length > 0 ? (
                  <View style={styles.galleryGridContainer}>
                    {formGalleryList.map((imgUri, idx) => {
                      const isMain = formImgUrl ? imgUri === formImgUrl : idx === 0;
                      return (
                        <View key={`gal_${idx}`} style={[styles.galleryThumbCard, isMain && styles.galleryThumbCardMain]}>
                          <Image
                            source={resolveGeoDirectPhotoSource(imgUri)}
                            style={styles.galleryThumbImg}
                            resizeMode="cover"
                          />

                          {/* Top-Right Remove Button */}
                          <TouchableOpacity
                            style={styles.galleryThumbRemoveBtn}
                            onPress={() => handleRemoveGalleryImage(idx)}
                            activeOpacity={0.8}
                          >
                            <X size={12} color="#FFFFFF" />
                          </TouchableOpacity>

                          {/* Main Badge / Set as Main Button */}
                          {isMain ? (
                            <View style={styles.galleryThumbMainBadge}>
                              <Star size={9} color="#FFFFFF" fill="#FFFFFF" />
                              <Text style={styles.galleryThumbMainBadgeText}>Utama</Text>
                            </View>
                          ) : (
                            <TouchableOpacity
                              style={styles.galleryThumbSetMainBtn}
                              onPress={() => handleSetMainPhoto(imgUri)}
                              activeOpacity={0.8}
                            >
                              <Text style={styles.galleryThumbSetMainBtnText}>Set Utama</Text>
                            </TouchableOpacity>
                          )}
                        </View>
                      );
                    })}
                  </View>
                ) : (
                  <View style={styles.emptyGalleryBox}>
                    <ImageIcon size={28} color="#94A3B8" />
                    <Text style={styles.emptyGalleryText}>Belum ada foto yang diunggah.</Text>
                    <Text style={styles.emptyGallerySub}>
                      Ketuk tombol "+ Unggah dari Galeri" di atas untuk menambahkan foto.
                    </Text>
                  </View>
                )}

                {/* Reset to PGE CoE Official Preset */}
                <TouchableOpacity
                  style={styles.btnResetCoE}
                  onPress={handleResetToOfficialCoEPhotos}
                  activeOpacity={0.8}
                >
                  <RefreshCw size={12} color="#0D7A53" />
                  <Text style={styles.btnResetCoEText}>Pasang 5 Foto Resmi PGE CoE</Text>
                </TouchableOpacity>

                {/* Patent Number */}
                <View style={[styles.formGroup, { marginTop: 12 }]}>
                  <Text style={styles.formLabel}>Nomor Paten Resmi Inovasi PGE</Text>
                  <TextInput
                    style={styles.formInput}
                    value={formPatentNumber}
                    onChangeText={setFormPatentNumber}
                    placeholder="IDS000008612"
                  />
                </View>
              </View>

              {/* Pengaturan Ketersediaan, Kapasitas & Jadwal Sistem */}
              <View style={{ backgroundColor: "#F0FDF4", padding: 12, borderRadius: 10, borderWidth: 1, borderColor: "#BBF7D0", marginVertical: 8 }}>
                <Text style={{ fontSize: 13, fontWeight: "700", color: "#166534", marginBottom: 8 }}>
                  ⚙️ Pengaturan Unit, Kapasitas & Ketersediaan Sistem
                </Text>

                <View style={styles.formRow}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <Text style={styles.formLabel}>Jumlah Unit Alat *</Text>
                    <TextInput
                      style={styles.formInput}
                      value={formTotalUnits}
                      onChangeText={setFormTotalUnits}
                      placeholder="4"
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.formLabel}>Kapasitas Batch (kg) *</Text>
                    <TextInput
                      style={styles.formInput}
                      value={formMaxBatchCapacityKg}
                      onChangeText={setFormMaxBatchCapacityKg}
                      placeholder="6000"
                      keyboardType="numeric"
                    />
                  </View>
                </View>

                <View style={{ marginTop: 8 }}>
                  <Text style={styles.formLabel}>Status Kesediaan Sistem / Fasilitas</Text>
                  <View style={{ flexDirection: "row", gap: 6, marginTop: 4 }}>
                    {[
                      { key: "OPERATIONAL", label: "🟢 Beroperasi" },
                      { key: "MAINTENANCE", label: "🟡 Maintenance" },
                      { key: "OFFLINE", label: "🔴 Offline" },
                    ].map((st) => (
                      <TouchableOpacity
                        key={st.key}
                        style={{
                          flex: 1,
                          paddingVertical: 8,
                          borderRadius: 8,
                          alignItems: "center",
                          backgroundColor: formSystemStatus === st.key ? "#0D7A53" : "#FFFFFF",
                          borderWidth: 1,
                          borderColor: formSystemStatus === st.key ? "#0D7A53" : "#CBD5E1",
                        }}
                        onPress={() => setFormSystemStatus(st.key as any)}
                        activeOpacity={0.8}
                      >
                        <Text
                          style={{
                            fontSize: 11,
                            fontWeight: "700",
                            color: formSystemStatus === st.key ? "#FFFFFF" : "#475569",
                          }}
                        >
                          {st.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                {formSystemStatus !== "OPERATIONAL" && (
                  <View style={{ marginTop: 8 }}>
                    <Text style={styles.formLabel}>Catatan Pemeliharaan / Alasan Tutup</Text>
                    <TextInput
                      style={[styles.formInput, { height: 44 }]}
                      value={formMaintenanceNote}
                      onChangeText={setFormMaintenanceNote}
                      placeholder="Contoh: Pemeliharaan turbin panas bumi & kalibrasi sensor suhu"
                    />
                  </View>
                )}

                <View style={{ marginTop: 8 }}>
                  <Text style={styles.formLabel}>Tanggal Ditutup / Blackout (YYYY-MM-DD)</Text>
                  <TextInput
                    style={styles.formInput}
                    value={formBlackoutDates}
                    onChangeText={setFormBlackoutDates}
                    placeholder="Contoh: 2026-12-25, 2026-12-31 (pisahkan koma)"
                  />
                  <Text style={{ fontSize: 10, color: "#64748B", marginTop: 2 }}>
                    Tanggal yang dimasukkan otomatis diblokir dari pilihan booking customer.
                  </Text>
                </View>
              </View>

              <View style={styles.configSwitchRow}>
                <Text style={styles.configSwitchLabel}>Status Ketersediaan (Tersedia / Booking)</Text>
                <Switch value={formIsAvailable} onValueChange={setFormIsAvailable} />
              </View>

              <View style={styles.configSwitchRow}>
                <Text style={styles.configSwitchLabel}>Tampilkan di Katalog Customer (Aktif)</Text>
                <Switch value={formIsActive} onValueChange={setFormIsActive} />
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[styles.btnSaveModal, savingEquip && styles.btnDisabled]}
                onPress={handleSaveEquipment}
                disabled={savingEquip}
                activeOpacity={0.85}
              >
                {savingEquip ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.btnSaveModalText}>Simpan Alat</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Booking Detail Modal with Payment Proof View */}
      <Modal visible={!!selectedBookingForDetail} animationType="slide" transparent onRequestClose={() => setSelectedBookingForDetail(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCardLarge}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Detail Booking {selectedBookingForDetail?.bookingCode}</Text>
              <TouchableOpacity onPress={() => setSelectedBookingForDetail(null)}>
                <X size={18} color="#64748B" />
              </TouchableOpacity>
            </View>

            {selectedBookingForDetail && (
              <ScrollView style={styles.modalScrollBody}>
                {/* Completion Status Alert Banner */}
                {(selectedBookingForDetail.bookingStatus === "COMPLETED" ||
                  selectedBookingForDetail.dryingProgress?.currentStage === "COMPLETED") && (
                  <View
                    style={{
                      backgroundColor: "#ECFDF5",
                      borderRadius: 10,
                      padding: 12,
                      borderWidth: 1,
                      borderColor: "#A7F3D0",
                      marginBottom: 12,
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 10,
                    }}
                  >
                    <CheckCircle2 size={22} color="#059669" />
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 13, fontWeight: "800", color: "#065F46" }}>
                        Transaksi Selesai & Tuntas ✅
                      </Text>
                      <Text style={{ fontSize: 11, color: "#047857", marginTop: 2 }}>
                        Seluruh tahapan pengeringan batch telah selesai dan pesanan tersimpan di Tab Transaksi Selesai.
                      </Text>
                    </View>
                  </View>
                )}

                {/* Proof Preview */}
                {selectedBookingForDetail.paymentProof?.fileUrl ? (
                  <View style={styles.detailProofBox}>
                    <View style={styles.detailProofHeaderRow}>
                      <Text style={styles.detailProofTitle}>Bukti Transfer Pembayaran Customer:</Text>
                      <TouchableOpacity
                        style={styles.btnOpenProofLink}
                        onPress={() => {
                          const targetUrl = resolvePaymentProofUrl(selectedBookingForDetail.paymentProof?.fileUrl);
                          if (targetUrl) {
                            Linking.openURL(targetUrl).catch(() => {
                              Alert.alert("Perhatian", "Tidak dapat membuka berkas bukti pembayaran di browser.");
                            });
                          }
                        }}
                        activeOpacity={0.75}
                      >
                        <ExternalLink size={12} color="#0D7A53" />
                        <Text style={styles.btnOpenProofLinkText}>Buka Asli</Text>
                      </TouchableOpacity>
                    </View>

                    <TouchableOpacity
                      activeOpacity={0.9}
                      onPress={() => {
                        const targetUrl = resolvePaymentProofUrl(selectedBookingForDetail.paymentProof?.fileUrl);
                        if (targetUrl) setPreviewProofModalUrl(targetUrl);
                      }}
                      style={styles.detailProofImgWrapper}
                    >
                      <Image
                        source={{ uri: resolvePaymentProofUrl(selectedBookingForDetail.paymentProof.fileUrl) }}
                        style={styles.detailProofImg}
                        resizeMode="contain"
                      />
                      <View style={styles.proofTapHintOverlay}>
                        <Eye size={12} color="#FFFFFF" />
                        <Text style={styles.proofTapHintText}>Ketuk untuk perbesar</Text>
                      </View>
                    </TouchableOpacity>

                    <Text style={styles.detailProofDate}>
                      Diupload: {formatDate(selectedBookingForDetail.paymentProof.uploadedAt)}
                      {selectedBookingForDetail.paymentProof.transferToBank ? ` • ${selectedBookingForDetail.paymentProof.transferToBank}` : ""}
                    </Text>
                  </View>
                ) : (
                  <View style={styles.detailNoProofBox}>
                    <Info size={16} color="#94A3B8" />
                    <Text style={styles.detailNoProofText}>Customer belum mengunggah bukti pembayaran.</Text>
                  </View>
                )}

                <View style={styles.detailSection}>
                  <Text style={styles.detailSecTitle}>Data Customer</Text>
                  <Text style={styles.detailText}>Nama: {selectedBookingForDetail.customerSnapshot?.name || "-"}</Text>
                  <Text style={styles.detailText}>Kontak: {selectedBookingForDetail.customerSnapshot?.phone || "-"}</Text>
                  <Text style={styles.detailText}>Instansi: {selectedBookingForDetail.customerSnapshot?.company || "-"}</Text>
                  <Text style={styles.detailText}>Alamat: {selectedBookingForDetail.customerSnapshot?.address || "-"}</Text>
                </View>

                <View style={styles.detailSection}>
                  <Text style={styles.detailSecTitle}>Informasi Sewa</Text>
                  <Text style={styles.detailText}>
                    Alat: {selectedBookingForDetail.equipmentSnapshot?.name || "-"} ({selectedBookingForDetail.equipmentSnapshot?.code || "-"})
                  </Text>
                  <Text style={styles.detailText}>
                    Jadwal: {formatDate(selectedBookingForDetail.rentalSchedule?.startDate)} -{" "}
                    {formatDate(selectedBookingForDetail.rentalSchedule?.endDate)} ({selectedBookingForDetail.rentalSchedule?.durationDays || 0} Hari)
                  </Text>
                  <Text style={styles.detailText}>Tujuan: {selectedBookingForDetail.usagePurpose || "-"}</Text>
                  <Text style={styles.detailText}>Lokasi: {selectedBookingForDetail.usageLocation || "-"}</Text>
                </View>

                <View style={styles.detailSection}>
                  <Text style={styles.detailSecTitle}>Rincian Finansial</Text>
                  <Text style={styles.detailText}>Total Biaya Sewa: {rp(selectedBookingForDetail.pricingSnapshot?.totalRentalCost || 0)}</Text>
                  <Text style={styles.detailText}>Down Payment: {rp(selectedBookingForDetail.pricingSnapshot?.requiredDpAmount || 0)}</Text>
                  <Text style={styles.detailText}>Status Pembayaran: {selectedBookingForDetail.paymentStatus}</Text>
                  <Text style={styles.detailText}>
                    Status Pengajuan:{" "}
                    <Text
                      style={{
                        fontWeight: "800",
                        color:
                          selectedBookingForDetail.bookingStatus === "COMPLETED" ||
                          selectedBookingForDetail.dryingProgress?.currentStage === "COMPLETED"
                            ? "#15803D"
                            : selectedBookingForDetail.bookingStatus === "APPROVED"
                              ? "#15803D"
                              : "#0D7A53",
                      }}
                    >
                      {selectedBookingForDetail.bookingStatus === "COMPLETED" ||
                      selectedBookingForDetail.dryingProgress?.currentStage === "COMPLETED"
                        ? "SELESAI (COMPLETED) ✅"
                        : selectedBookingForDetail.bookingStatus}
                    </Text>
                  </Text>
                </View>

                {/* Operator Drying Progress Section */}
                <View style={styles.detailSection}>
                  <Text style={[styles.detailSecTitle, { color: "#0D7A53" }]}>
                    Operasional & Progres Pengeringan Dryhouse
                  </Text>

                  <Text style={styles.formLabelSmall}>Tahapan Pengeringan Saat Ini:</Text>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginVertical: 6 }}>
                    {[
                      { key: "WAITING_CONFIRMATION", label: "1. Menunggu Konfirmasi" },
                      { key: "CONFIRMED", label: "2. Dikonfirmasi" },
                      { key: "WAITING_COFFEE_RECEIPT", label: "3. Penerimaan Kopi" },
                      { key: "DRYING_IN_PROGRESS", label: "4. Pengeringan Aktif" },
                      { key: "DRYING_COMPLETED", label: "5. Selesai Pengeringan" },
                      { key: "READY_FOR_PICKUP", label: "6. Siap Diambil" },
                      { key: "COMPLETED", label: "7. Selesai" },
                    ].map((stg) => {
                      const isActive = dryingStageInput === stg.key;
                      return (
                        <TouchableOpacity
                          key={stg.key}
                          style={{
                            paddingHorizontal: 8,
                            paddingVertical: 5,
                            borderRadius: 6,
                            backgroundColor: isActive ? "#0D7A53" : "#F1F5F9",
                          }}
                          onPress={() => setDryingStageInput(stg.key as DryingStage)}
                        >
                          <Text
                            style={{
                              fontSize: 10.5,
                              fontWeight: "700",
                              color: isActive ? "#FFFFFF" : "#475569",
                            }}
                          >
                            {stg.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  {dryingStageInput === "COMPLETED" && (
                    <View
                      style={{
                        backgroundColor: "#ECFDF5",
                        padding: 8,
                        borderRadius: 6,
                        marginVertical: 4,
                        borderWidth: 1,
                        borderColor: "#A7F3D0",
                      }}
                    >
                      <Text style={{ fontSize: 11, color: "#065F46", fontWeight: "600" }}>
                        ℹ️ Memilih "7. Selesai" akan menandai pesanan SELESAI dan memindahkannya ke Tab Transaksi Selesai.
                      </Text>
                    </View>
                  )}

                  <View style={[styles.formRow, { marginTop: 6 }]}>
                    <View style={{ flex: 1, marginRight: 8 }}>
                      <Text style={styles.formLabelSmall}>Berat Akhir Green Bean (kg)</Text>
                      <TextInput
                        style={styles.formInputSmall}
                        value={finalWeightInput}
                        onChangeText={setFinalWeightInput}
                        placeholder="Contoh: 105"
                        keyboardType="numeric"
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.formLabelSmall}>Kadar Air Akhir (%)</Text>
                      <TextInput
                        style={styles.formInputSmall}
                        value={moistureInput}
                        onChangeText={setMoistureInput}
                        placeholder="Contoh: 11.5"
                        keyboardType="numeric"
                      />
                    </View>
                  </View>

                  <Text style={[styles.formLabelSmall, { marginTop: 8 }]}>Catatan Teknis Operator:</Text>
                  <TextInput
                    style={[styles.formInputSmall, { height: 50 }]}
                    value={dryingNotesInput}
                    onChangeText={setDryingNotesInput}
                    placeholder="Catatan kondisi batch pengeringan CoE..."
                    multiline
                  />

                  <TouchableOpacity
                    style={[styles.btnSaveProgress, savingDryingProgress && styles.btnDisabled]}
                    onPress={handleSaveDryingProgress}
                    disabled={savingDryingProgress}
                    activeOpacity={0.8}
                  >
                    {savingDryingProgress ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Text style={styles.btnSaveProgressText}>Simpan Progres Pengeringan</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </ScrollView>
            )}

            <View style={styles.modalFooterActions}>
              {selectedBookingForDetail?.bookingStatus === "COMPLETED" ||
              selectedBookingForDetail?.dryingProgress?.currentStage === "COMPLETED" ? (
                <View style={{ flexDirection: "row", gap: 10, width: "100%" }}>
                  <TouchableOpacity
                    style={[styles.modalActionApprove, { backgroundColor: "#0D7A53", flex: 1 }]}
                    onPress={() => {
                      setSelectedBookingForInvoice(selectedBookingForDetail);
                    }}
                    activeOpacity={0.8}
                  >
                    <FileText size={15} color="#FFFFFF" />
                    <Text style={styles.modalActionText}>Unduh Nota Resmi</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.modalActionReject,
                      {
                        flex: 1,
                        backgroundColor: "#F1F5F9",
                        borderColor: "#CBD5E1",
                        justifyContent: "center",
                        alignItems: "center",
                      },
                    ]}
                    onPress={() => setSelectedBookingForDetail(null)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.modalActionText, { color: "#475569" }]}>Tutup</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <>
                  {selectedBookingForDetail?.paymentStatus === "WAITING_VERIFICATION" && (
                    <TouchableOpacity
                      style={styles.modalActionVerify}
                      onPress={() => triggerVerifyPayment(selectedBookingForDetail)}
                      activeOpacity={0.8}
                    >
                      <CheckCircle2 size={15} color="#FFFFFF" />
                      <Text style={styles.modalActionText}>Verifikasi DP</Text>
                    </TouchableOpacity>
                  )}

                  {selectedBookingForDetail?.paymentStatus === "VERIFIED" &&
                    selectedBookingForDetail?.bookingStatus !== "APPROVED" && (
                      <TouchableOpacity
                        style={styles.modalActionApprove}
                        onPress={() => openActionModal("APPROVE_BOOKING", selectedBookingForDetail._id)}
                        activeOpacity={0.8}
                      >
                        <ShieldCheck size={15} color="#FFFFFF" />
                        <Text style={styles.modalActionText}>Approve Pengajuan</Text>
                      </TouchableOpacity>
                    )}

                  {selectedBookingForDetail?.bookingStatus !== "APPROVED" && (
                    <TouchableOpacity
                      style={styles.modalActionReject}
                      onPress={() => openActionModal("REJECT_BOOKING", selectedBookingForDetail!._id)}
                      activeOpacity={0.8}
                    >
                      <XCircle size={15} color="#DC2626" />
                      <Text style={[styles.modalActionText, { color: "#DC2626" }]}>Tolak / Minta Revisi</Text>
                    </TouchableOpacity>
                  )}
                </>
              )}
            </View>
          </View>
        </View>
      </Modal>

      {/* Proof Fullscreen Lightbox Modal */}
      <Modal
        visible={Boolean(previewProofModalUrl)}
        animationType="fade"
        transparent
        onRequestClose={() => setPreviewProofModalUrl(null)}
      >
        <View style={styles.proofLightboxOverlay}>
          <View style={styles.proofLightboxContainer}>
            <View style={styles.proofLightboxHeader}>
              <Text style={styles.proofLightboxTitle}>Bukti Transfer Pembayaran</Text>
              <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
                <TouchableOpacity
                  style={styles.btnLightboxOpenUrl}
                  onPress={() => {
                    if (previewProofModalUrl) {
                      Linking.openURL(previewProofModalUrl).catch(() => {
                        Alert.alert("Perhatian", "Tidak dapat membuka berkas bukti pembayaran di browser.");
                      });
                    }
                  }}
                  activeOpacity={0.8}
                >
                  <ExternalLink size={13} color="#0D7A53" />
                  <Text style={styles.btnLightboxOpenUrlText}>Buka Asli</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setPreviewProofModalUrl(null)}
                  style={styles.btnCloseLightbox}
                  activeOpacity={0.8}
                >
                  <X size={18} color="#0F172A" />
                </TouchableOpacity>
              </View>
            </View>
            {previewProofModalUrl && (
              <ScrollView
                maximumZoomScale={4}
                minimumZoomScale={1}
                contentContainerStyle={styles.proofLightboxScrollContent}
              >
                <Image
                  source={{ uri: previewProofModalUrl }}
                  style={styles.proofLightboxImage}
                  resizeMode="contain"
                />
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* Action / Reason Prompt Modal */}
      <Modal visible={isActionModalOpen} animationType="fade" transparent onRequestClose={() => setIsActionModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCardSmall}>
            <Text style={styles.modalSmallTitle}>
              {actionType === "APPROVE_BOOKING"
                ? "Persetujuan Penyewaan Alat"
                : actionType === "REJECT_PAYMENT"
                  ? "Alasan Penolakan Bukti Pembayaran"
                  : "Alasan Penolakan / Catatan Revisi"}
            </Text>

            <TextInput
              style={[styles.formInput, { height: 80, marginTop: 12 }]}
              value={actionReason}
              onChangeText={setActionReason}
              placeholder="Tuliskan catatan untuk customer..."
              placeholderTextColor="#94A3B8"
              multiline
            />

            <View style={styles.modalSmallFooter}>
              <TouchableOpacity style={styles.btnCancelSmall} onPress={() => setIsActionModalOpen(false)}>
                <Text style={styles.btnCancelSmallText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.btnConfirmSmall,
                  actionType === "APPROVE_BOOKING" ? styles.bgGreen : styles.bgRed,
                ]}
                onPress={handleExecuteAction}
                disabled={submittingAction}
              >
                {submittingAction ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.btnConfirmSmallText}>
                    {actionType === "APPROVE_BOOKING" ? "Setujui & Terbitkan Nota" : "Kirim Keputusan"}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Invoice PDF Modal */}
      <GeoDirectInvoiceModal
        visible={!!selectedBookingForInvoice}
        onClose={() => setSelectedBookingForInvoice(null)}
        booking={selectedBookingForInvoice}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  topHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 14,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
    gap: 10,
  },
  topHeaderTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    minWidth: 0,
  },
  headerIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#EAF8F0",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
    flexShrink: 0,
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#0F172A",
  },
  headerSubtitle: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 1,
  },
  refreshBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#EAF8F0",
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 8,
    flexShrink: 0,
  },
  refreshBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#0D7A53",
  },
  subTabsRow: {
    flexDirection: "row",
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
    alignItems: "center",
  },
  subTabBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  subTabBtnActive: {
    backgroundColor: "#FFFFFF",
    borderColor: "#0D7A53",
    shadowColor: "#0D7A53",
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  subTabBtnText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#64748B",
  },
  subTabBtnTextActive: {
    color: "#0D7A53",
    fontWeight: "700",
  },
  inlineLoading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 6,
    backgroundColor: "#F0FDF4",
  },
  inlineLoadingText: {
    fontSize: 11,
    color: "#0D7A53",
  },
  tabContent: {
    flex: 1,
  },
  tabContentInner: {
    padding: 16,
    paddingBottom: 40,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    minWidth: "46%",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 13,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  statLabel: {
    fontSize: 11,
    color: "#64748B",
    fontWeight: "600",
  },
  statVal: {
    fontSize: 22,
    fontWeight: "800",
    color: "#0F172A",
    marginVertical: 4,
  },
  statSub: {
    fontSize: 10,
    color: "#94A3B8",
  },
  financialBanner: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  finBannerCol: {
    flex: 1,
  },
  finBannerDivider: {
    width: 1,
    backgroundColor: "#E2E8F0",
    marginHorizontal: 14,
  },
  finBannerLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: "#64748B",
    letterSpacing: 0.5,
  },
  finBannerVal: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
    marginTop: 4,
  },
  guidanceBox: {
    backgroundColor: "#F8FAFC",
    borderLeftWidth: 4,
    borderLeftColor: "#0D7A53",
    padding: 14,
    borderRadius: 8,
    marginBottom: 16,
  },
  guidanceTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: "#0D7A53",
    marginBottom: 4,
  },
  guidanceText: {
    fontSize: 11,
    color: "#475569",
    lineHeight: 18,
  },
  actionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  actionHeaderTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0F172A",
  },
  btnAdd: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#0D7A53",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  btnAddText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  btnAddSmall: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#EAF8F0",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  btnAddSmallText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#0D7A53",
  },
  tableCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    overflow: "hidden",
  },
  equipRow: {
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  equipTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  equipThumbBox: {
    width: 50,
    height: 50,
    borderRadius: 10,
    overflow: "hidden",
    position: "relative",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#F1F5F9",
  },
  equipThumbImg: {
    width: "100%",
    height: "100%",
  },
  equipThumbFallback: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F0FDF4",
  },
  equipCodeBadgeOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(15, 23, 42, 0.8)",
    paddingVertical: 1,
    alignItems: "center",
  },
  equipCodeBadgeOverlayText: {
    fontSize: 8.5,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  equipInfoCol: {
    flex: 1,
    minWidth: 0,
    marginHorizontal: 10,
  },
  equipTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
  },
  equipName: {
    fontSize: 14,
    fontWeight: "800",
    color: "#0F172A",
  },
  equipStatusBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  equipStatusBadgeText: {
    fontSize: 9.5,
    fontWeight: "700",
  },
  equipSub: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 2,
  },
  equipActions: {
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
    flexShrink: 0,
  },
  actionIconBtn: {
    padding: 7,
    borderRadius: 8,
    backgroundColor: "#EAF8F0",
    borderWidth: 1,
    borderColor: "#A7F3D0",
  },
  equipDivider: {
    height: 1,
    backgroundColor: "#F1F5F9",
    marginVertical: 10,
  },
  equipMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
  },
  metaPricePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#ECFDF5",
    borderWidth: 1,
    borderColor: "#A7F3D0",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  metaPriceLabel: {
    fontSize: 10,
    color: "#065F46",
    fontWeight: "600",
  },
  metaPriceVal: {
    fontSize: 10.5,
    fontWeight: "800",
    color: "#047857",
  },
  metaDpPill: {
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  metaDpText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#475569",
  },
  metaUnitPill: {
    backgroundColor: "#E0F2FE",
    borderWidth: 1,
    borderColor: "#BAE6FD",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  metaUnitText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#0369A1",
  },
  metaCapPill: {
    backgroundColor: "#FEF3C7",
    borderWidth: 1,
    borderColor: "#FDE68A",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  metaCapText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#B45309",
  },
  filterBar: {
    marginBottom: 14,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 12,
    color: "#0F172A",
  },
  filterPills: {
    flexDirection: "row",
    gap: 6,
  },
  filterPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: "#F1F5F9",
    marginRight: 6,
  },
  filterPillActive: {
    backgroundColor: "#0D7A53",
  },
  filterPillText: {
    fontSize: 11,
    color: "#64748B",
    fontWeight: "600",
  },
  filterPillTextActive: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  bookingsTable: {
    gap: 12,
  },
  emptyTableBox: {
    padding: 24,
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  emptyTableText: {
    fontSize: 12,
    color: "#94A3B8",
  },
  bookingTableRow: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  bookingRowHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  tableBookingCode: {
    fontSize: 13,
    fontWeight: "800",
    color: "#0F172A",
  },
  tableCustomerName: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 2,
  },
  tableBadges: {
    alignItems: "flex-end",
  },
  tableStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  tableStatusBadgeText: {
    fontSize: 10,
    fontWeight: "700",
  },
  tableRowDetails: {
    marginVertical: 8,
    paddingVertical: 6,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#F1F5F9",
  },
  tableDetailText: {
    fontSize: 11,
    color: "#475569",
    lineHeight: 16,
  },
  tableActionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    rowGap: 6,
    gap: 8,
    marginTop: 4,
  },
  btnDetailSmall: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    flexShrink: 0,
  },
  btnDetailSmallText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#0D7A53",
  },
  btnProgressSmall: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#0D7A53",
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 6,
  },
  btnProgressSmallText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  btnInvoiceSmall: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#0284C7",
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 6,
  },
  btnInvoiceSmallText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  btnVerifySmall: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#D97706",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  btnVerifySmallText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  btnApproveSmall: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#0D7A53",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  btnApproveSmallText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  btnRejectSmall: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#FEE2E2",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  btnRejectSmallText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#DC2626",
  },
  configCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  configCardTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0F172A",
    marginBottom: 12,
  },
  configSwitchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
    marginBottom: 10,
  },
  configSwitchLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#334155",
  },
  formGroup: {
    marginBottom: 10,
  },
  formLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: "#475569",
    marginBottom: 4,
  },
  formInput: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 12,
    color: "#0F172A",
  },
  formRow: {
    flexDirection: "row",
  },
  bankFormItem: {
    backgroundColor: "#F8FAFC",
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  bankFormHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  bankFormIndex: {
    fontSize: 11,
    fontWeight: "700",
    color: "#0D7A53",
  },
  formLabelSmall: {
    fontSize: 10,
    color: "#64748B",
    marginBottom: 2,
  },
  formInputSmall: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 6,
    fontSize: 11,
  },
  btnSaveConfig: {
    backgroundColor: "#0D7A53",
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 10,
  },
  btnSaveConfigText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  ledgerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  ledgerCustomer: {
    fontSize: 11,
    fontWeight: "700",
    color: "#0F172A",
  },
  ledgerNote: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 2,
  },
  ledgerDate: {
    fontSize: 10,
    color: "#94A3B8",
    marginTop: 2,
  },
  ledgerAmount: {
    fontSize: 13,
    fontWeight: "800",
  },
  ledgerBalanceAfter: {
    fontSize: 10,
    color: "#64748B",
    marginTop: 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
  },
  modalCardLarge: {
    width: "100%",
    maxWidth: 520,
    maxHeight: "90%",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  modalTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#0F172A",
  },
  modalScrollBody: {
    marginBottom: 12,
  },
  modalFooter: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
  },
  btnSaveModal: {
    backgroundColor: "#0D7A53",
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  btnSaveModalText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  modalCardSmall: {
    width: "100%",
    maxWidth: 400,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 16,
  },
  modalSmallTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0F172A",
  },
  modalSmallFooter: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 8,
    marginTop: 14,
  },
  btnCancelSmall: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: "#F1F5F9",
  },
  btnCancelSmallText: {
    fontSize: 12,
    color: "#475569",
    fontWeight: "600",
  },
  btnConfirmSmall: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 6,
  },
  btnConfirmSmallText: {
    fontSize: 12,
    color: "#FFFFFF",
    fontWeight: "700",
  },
  bgGreen: {
    backgroundColor: "#0D7A53",
  },
  bgRed: {
    backgroundColor: "#DC2626",
  },
  detailProofBox: {
    backgroundColor: "#F8FAFC",
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  detailProofHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  detailProofTitle: {
    fontSize: 11,
    fontWeight: "700",
    color: "#334155",
  },
  btnOpenProofLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: "#E6F4EA",
  },
  btnOpenProofLinkText: {
    fontSize: 10.5,
    fontWeight: "700",
    color: "#0D7A53",
  },
  detailProofImgWrapper: {
    position: "relative",
    borderRadius: 8,
    overflow: "hidden",
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  detailProofImg: {
    width: "100%",
    height: 220,
    borderRadius: 8,
    backgroundColor: "#F8FAFC",
  },
  proofTapHintOverlay: {
    position: "absolute",
    bottom: 6,
    right: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(15, 23, 42, 0.75)",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  proofTapHintText: {
    fontSize: 9.5,
    color: "#FFFFFF",
    fontWeight: "600",
  },
  detailProofDate: {
    fontSize: 10,
    color: "#94A3B8",
    marginTop: 6,
  },
  proofLightboxOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.88)",
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
  },
  proofLightboxContainer: {
    width: "100%",
    maxWidth: 680,
    maxHeight: "92%",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 10,
  },
  proofLightboxHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
    backgroundColor: "#F8FAFC",
  },
  proofLightboxTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#0F172A",
  },
  btnLightboxOpenUrl: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: "#E6F4EA",
  },
  btnLightboxOpenUrlText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#0D7A53",
  },
  btnCloseLightbox: {
    padding: 4,
  },
  proofLightboxScrollContent: {
    alignItems: "center",
    justifyContent: "center",
    padding: 12,
    minHeight: 380,
  },
  proofLightboxImage: {
    width: "100%",
    height: 480,
    maxWidth: 620,
    borderRadius: 8,
  },
  detailNoProofBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#FFFBEB",
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
  },
  detailNoProofText: {
    fontSize: 11,
    color: "#B45309",
  },
  detailSection: {
    marginBottom: 10,
  },
  detailSecTitle: {
    fontSize: 11,
    fontWeight: "800",
    color: "#0D7A53",
    textTransform: "uppercase",
    marginBottom: 2,
  },
  detailText: {
    fontSize: 12,
    color: "#334155",
    lineHeight: 18,
  },
  modalFooterActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
  },
  modalActionVerify: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#D97706",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
  },
  modalActionApprove: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#0D7A53",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
  },
  modalActionReject: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#FEE2E2",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
  },
  modalActionText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  btnDisabled: {
    backgroundColor: "#94A3B8",
  },
  btnSaveProgress: {
    backgroundColor: "#0D7A53",
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 10,
  },
  btnSaveProgressText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  btnPickFromGallery: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#0D7A53",
    paddingVertical: 10,
    borderRadius: 8,
  },
  btnPickFromGalleryText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  btnPickFromCamera: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#EAF8F0",
    borderWidth: 1,
    borderColor: "#A7F3D0",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
  },
  btnPickFromCameraText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#0D7A53",
  },
  uploadProgressBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#ECFDF5",
    borderWidth: 1,
    borderColor: "#A7F3D0",
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
  },
  uploadProgressText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#065F46",
  },
  galleryGridContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 4,
  },
  galleryThumbCard: {
    width: 78,
    height: 78,
    borderRadius: 10,
    overflow: "hidden",
    position: "relative",
    borderWidth: 1.5,
    borderColor: "#CBD5E1",
    backgroundColor: "#0F172A",
  },
  galleryThumbCardMain: {
    borderColor: "#0D7A53",
    borderWidth: 2,
  },
  galleryThumbImg: {
    width: "100%",
    height: "100%",
  },
  galleryThumbRemoveBtn: {
    position: "absolute",
    top: 3,
    right: 3,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "rgba(220, 38, 38, 0.9)",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },
  galleryThumbMainBadge: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(13, 122, 83, 0.9)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    paddingVertical: 2,
  },
  galleryThumbMainBadgeText: {
    fontSize: 8.5,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  galleryThumbSetMainBtn: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(15, 23, 42, 0.75)",
    paddingVertical: 2,
    alignItems: "center",
  },
  galleryThumbSetMainBtnText: {
    fontSize: 8.5,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  emptyGalleryBox: {
    alignItems: "center",
    justifyContent: "center",
    padding: 18,
    backgroundColor: "#F1F5F9",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderStyle: "dashed",
  },
  emptyGalleryText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#475569",
    marginTop: 6,
  },
  emptyGallerySub: {
    fontSize: 10.5,
    color: "#64748B",
    marginTop: 2,
    textAlign: "center",
  },
  btnResetCoE: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 8,
    marginTop: 10,
    backgroundColor: "#FFFFFF",
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#CBD5E1",
  },
  btnResetCoEText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#0D7A53",
  },
});
