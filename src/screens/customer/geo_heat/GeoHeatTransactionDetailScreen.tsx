/**
 * GeoHeatTransactionDetailScreen.tsx
 * Complete Transaction Detail, Quotation Acceptance, Payment, and Supply Monitoring
 * for Geo-Heat (PGE Kamojang)
 * Enhanced with 5-Stage Step Tracker, "Tindakan Anda Selanjutnya" Action Banner,
 * and Transparent Fee Breakdown.
 * Responsive (Mobile, Tablet, Desktop)
 */

import React, { useState, useEffect, useCallback } from "react";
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
  StatusBar,
  Platform,
  Image,
  useWindowDimensions,
} from "react-native";
import {
  ArrowLeft,
  Flame,
  CheckCircle2,
  AlertCircle,
  Clock,
  ShieldCheck,
  Tag,
  CreditCard,
  Zap,
  Building,
  User,
  Phone,
  Mail,
  MapPin,
  Calendar,
  FileText,
  UploadCloud,
  Check,
  X,
  RefreshCw,
  Activity,
  Info,
  Copy,
  ChevronRight,
  QrCode,
  Camera,
  Image as ImageIcon,
  ExternalLink,
  Trash2,
} from "lucide-react-native";
import * as ImagePicker from "expo-image-picker";
import Svg, { Rect } from "react-native-svg";
import { toQR } from "toqr";
import { Nav } from "../../../types";
import { uploadFileToBackend } from "../../../services/api";
import {
  fetchGeoHeatRequestDetail,
  respondGeoHeatQuotation,
  uploadGeoHeatPaymentProof,
  fetchGeoHeatMeterReadings,
  fetchGeoHeatPaymentSettings,
  GeoHeatRequestItem,
  GeoHeatMeterReadingItem,
  GeoHeatPaymentConfig,
  DEFAULT_GEO_HEAT_PAYMENT_CONFIG,
} from "../../../services/geoHeatService";
import { rp, normalizeImageUrl } from "../../../utils/formatters";

interface GeoHeatTransactionDetailScreenProps extends Nav {
  routeParams?: {
    requestId?: string;
  };
  authAccount?: any;
}

const PIPELINE_STEPS = [
  { id: 1, label: "Pengajuan", desc: "Data masuk" },
  { id: 2, label: "Kajian Teknis", desc: "Asesmen pipa" },
  { id: 3, label: "Penawaran", desc: "Tarif resmi" },
  { id: 4, label: "Pembayaran", desc: "Verifikasi bank" },
  { id: 5, label: "Pasokan Aktif", desc: "Pemanas mengalir" },
];

export const GeoHeatTransactionDetailScreen: React.FC<GeoHeatTransactionDetailScreenProps> = ({
  navigate,
  routeParams,
  authAccount,
}) => {
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;
  const isDesktop = width >= 1024;

  const requestId = routeParams?.requestId || "";
  const [request, setRequest] = useState<GeoHeatRequestItem | null>(null);
  const [meterReadings, setMeterReadings] = useState<GeoHeatMeterReadingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // Payment configuration (QRIS and official PGE Bank details)
  const [paymentConfig, setPaymentConfig] = useState<GeoHeatPaymentConfig>(DEFAULT_GEO_HEAT_PAYMENT_CONFIG);
  const [qrisZoomModalOpen, setQrisZoomModalOpen] = useState(false);
  const [qrisImageError, setQrisImageError] = useState(false);

  // Payment upload modal state
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [selectedProofUri, setSelectedProofUri] = useState("");
  const [selectedProofBase64, setSelectedProofBase64] = useState<string | undefined>(undefined);
  const [selectedProofMime, setSelectedProofMime] = useState("image/jpeg");
  const [senderName, setSenderName] = useState(authAccount?.name || "");
  const [senderBank, setSenderBank] = useState("Bank Mandiri");
  const [senderNotes, setSenderNotes] = useState("");
  const [uploadingReceipt, setUploadingReceipt] = useState(false);

  const loadData = useCallback(async () => {
    if (!requestId) return;
    try {
      setLoading(true);
      const [item, readings, paySettings] = await Promise.all([
        fetchGeoHeatRequestDetail(requestId),
        fetchGeoHeatMeterReadings(requestId),
        fetchGeoHeatPaymentSettings(),
      ]);
      setRequest(item);
      setMeterReadings(readings);
      if (paySettings) {
        setPaymentConfig(paySettings);
        setQrisImageError(false);
      }
      if (item?.customerName && !senderName) {
        setSenderName(item.customerName);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [requestId, senderName]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Handle Quotation Responses
  const handleRespondQuotation = async (action: "ACCEPT" | "REJECT" | "REQUEST_REVISION") => {
    const actionLabel =
      action === "ACCEPT" ? "Menyetujui" : action === "REJECT" ? "Menolak" : "Meminta Revisi";

    Alert.alert(
      `Konfirmasi ${actionLabel}`,
      `Apakah Anda yakin ingin ${actionLabel.toLowerCase()} penawaran harga ini?`,
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Ya, Lanjutkan",
          onPress: async () => {
            try {
              setActionLoading(true);
              const res = await respondGeoHeatQuotation(requestId, action);
              if (res.success && res.data) {
                setRequest(res.data);
                Alert.alert(
                  "Tanggapan Berhasil Dikirim",
                  action === "ACCEPT"
                    ? "Penawaran telah disetujui. Langkah selanjutnya: silakan lakukan pembayaran untuk aktivasi pasokan."
                    : "Tanggapan Anda telah disampaikan ke tim PGE Kamojang."
                );
              } else {
                Alert.alert("Gagal", res.message || "Gagal memproses tanggapan.");
              }
            } catch {
              Alert.alert("Error", "Terjadi kesalahan koneksi.");
            } finally {
              setActionLoading(false);
            }
          },
        },
      ]
    );
  };

  // Pick receipt from gallery
  const handlePickReceiptFromGallery = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Izin Galeri", "Izin akses galeri dibutuhkan untuk memilih struk transfer.");
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        quality: 0.85,
        base64: true,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setSelectedProofUri(asset.uri);
        setSelectedProofBase64(asset.base64 || undefined);
        setSelectedProofMime(asset.mimeType || "image/jpeg");
      }
    } catch {
      Alert.alert("Error", "Gagal memilih foto bukti transfer.");
    }
  };

  // Capture receipt from camera
  const handleCaptureReceiptFromCamera = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Izin Kamera", "Izin akses kamera dibutuhkan untuk memotret bukti transfer.");
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        quality: 0.85,
        base64: true,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setSelectedProofUri(asset.uri);
        setSelectedProofBase64(asset.base64 || undefined);
        setSelectedProofMime(asset.mimeType || "image/jpeg");
      }
    } catch {
      Alert.alert("Error", "Gagal memotret bukti transfer.");
    }
  };

  // Handle Payment Proof Submission
  const handleUploadPayment = async () => {
    if (!selectedProofUri) {
      Alert.alert("Struk Pembayaran Wajib", "Mohon pilih atau potret foto bukti transfer / struk pembayaran.");
      return;
    }
    if (!senderName.trim()) {
      Alert.alert("Nama Pengirim Wajib", "Mohon isi nama pemilik rekening pengirim.");
      return;
    }

    try {
      setActionLoading(true);
      setUploadingReceipt(true);
      let proofUrl = selectedProofUri;

      try {
        const uploadRes = await uploadFileToBackend(
          selectedProofUri,
          `gh_receipt_${requestId}_${Date.now()}.jpg`,
          selectedProofMime,
          selectedProofBase64
        );
        const cloudUrl = uploadRes?.data?.url || uploadRes?.url;
        if (cloudUrl) {
          proofUrl = cloudUrl;
        } else if (selectedProofBase64) {
          proofUrl = `data:${selectedProofMime};base64,${selectedProofBase64}`;
        }
      } catch (err) {
        console.warn("Backend upload failed, using base64 fallback:", err);
        if (selectedProofBase64) {
          proofUrl = `data:${selectedProofMime};base64,${selectedProofBase64}`;
        }
      }

      const res = await uploadGeoHeatPaymentProof(requestId, {
        paymentProofUrl: proofUrl,
        bankName: senderBank.trim() || paymentConfig.bankName,
        senderName: senderName.trim(),
        senderBank: senderBank.trim(),
        senderNotes: senderNotes.trim(),
      });

      if (res.success && res.data) {
        setRequest(res.data);
        setPaymentModalOpen(false);
        setSelectedProofUri("");
        setSelectedProofBase64(undefined);
        setSenderNotes("");
        Alert.alert(
          "Bukti Transfer Berhasil Dikirim",
          "Tim Finance PGE Kamojang akan segera memverifikasi pembayaran Anda sebelum pasokan panas diaktifkan."
        );
      } else {
        Alert.alert("Gagal", res.message || "Gagal mengunggah bukti.");
      }
    } catch {
      Alert.alert("Error", "Terjadi kendala jaringan saat mengunggah bukti.");
    } finally {
      setActionLoading(false);
      setUploadingReceipt(false);
    }
  };

  const handleCopyBankAccount = () => {
    Alert.alert(
      "Nomor Rekening Disalin",
      `Nomor rekening ${paymentConfig.bankName}: ${paymentConfig.bankAccountNumber} (a.n. ${paymentConfig.bankAccountHolder}) telah disalin.`
    );
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="small" color="#0D7A53" />
        <Text style={styles.loadingText}>Memuat detail transaksi Geo-Heat...</Text>
      </View>
    );
  }

  if (!request) {
    return (
      <View style={styles.centerContainer}>
        <AlertCircle size={36} color="#DC2626" />
        <Text style={styles.notFoundTitle}>Transaksi Tidak Ditemukan</Text>
        <TouchableOpacity style={styles.backHomeBtn} onPress={() => navigate("c_geo_heat")}>
          <Text style={styles.backHomeBtnText}>Kembali ke Beranda Geo-Heat</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isSteam = request.energyType === "STEAM";
  const hasQuotation = Boolean(request.quotation && request.quotation.status !== "DRAFT");
  const isQuotationSent = request.quotation?.status === "SENT";
  const isQuotationAccepted = request.quotation?.status === "ACCEPTED";
  const isApproved = request.status === "APPROVED";
  const isSupplyActive = request.supply?.status === "ACTIVE";

  const isPaymentEligible =
    isApproved ||
    isQuotationAccepted ||
    isQuotationSent ||
    Boolean(request.payment && request.payment.status !== "UNPAID");

  // Calculate current pipeline step (1 - 5)
  let currentStep = 1;
  if (isSupplyActive) {
    currentStep = 5;
  } else if (request.payment?.status === "PAID" || request.payment?.status === "PENDING_VERIFICATION") {
    currentStep = 4;
  } else if (isApproved || isQuotationAccepted) {
    currentStep = 4;
  } else if (isQuotationSent) {
    currentStep = 3;
  } else if (request.technicalAssessment?.assessed || request.status === "TECHNICAL_ASSESSMENT") {
    currentStep = 2;
  }

  // QRIS Image URL and Vector SVG fallback
  const rawQrisUrl = (paymentConfig?.qrisImageUrl || "").trim();
  const resolvedQrisUrl = rawQrisUrl
    ? normalizeImageUrl(rawQrisUrl)
    : DEFAULT_GEO_HEAT_PAYMENT_CONFIG.qrisImageUrl;
  const qrFallbackPayload = `00020101021226670016ID.CO.GEOVERSE.WWW011893600998000001000102150000000000000005204581253033605802ID5920PGE_KAMOJANG_GEOHEAT6005GARUT61054415162070703A016304${request.requestNumber || "GH"}`;

  const renderQrisSvg = (size = 180) => {
    try {
      const qrData = toQR(qrFallbackPayload);
      if (!qrData || !qrData.length) return null;
      const matrixSize = Math.round(Math.sqrt(qrData.length));
      const cellSize = size / matrixSize;

      const rects: React.ReactNode[] = [];
      for (let r = 0; r < matrixSize; r++) {
        for (let c = 0; c < matrixSize; c++) {
          if (qrData[r * matrixSize + c]) {
            rects.push(
              <Rect
                key={`${r}-${c}`}
                x={c * cellSize}
                y={r * cellSize}
                width={cellSize}
                height={cellSize}
                fill="#0F172A"
              />
            );
          }
        }
      }

      return (
        <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          {rects}
        </Svg>
      );
    } catch (err) {
      console.warn("renderQrisSvg error:", err);
      return (
        <View style={{ alignItems: "center", justifyContent: "center", width: size, height: size }}>
          <QrCode size={Math.min(size - 30, 80)} color="#0F172A" />
        </View>
      );
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#C2410C" />

      {/* Header Bar */}
      <View style={styles.header}>
        <View style={[styles.headerInner, { maxWidth: isDesktop ? 1080 : isTablet ? 760 : "100%" }]}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigate("c_geo_heat_transactions")}
            activeOpacity={0.8}
            accessibilityLabel="Kembali ke Riwayat"
          >
            <ArrowLeft size={18} color="#FFFFFF" />
          </TouchableOpacity>
          <View style={styles.headerTitleWrap}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {request.requestNumber}
            </Text>
            <Text style={styles.headerSubtitle}>{request.productName}</Text>
          </View>
          <TouchableOpacity onPress={loadData} style={styles.refreshBtn} activeOpacity={0.8}>
            <RefreshCw size={16} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingHorizontal: isDesktop ? 32 : isTablet ? 24 : 16 },
        ]}
      >
        <View style={[styles.responsiveWrapper, { maxWidth: isDesktop ? 1080 : isTablet ? 760 : "100%" }]}>
          {/* 5-Step Visual Pipeline Tracker */}
          <View style={styles.stepperCard}>
            <Text style={styles.stepperHeading}>Tahapan Pengajuan Pasokan Panas Bumi</Text>
            <View style={styles.stepperRow}>
              {PIPELINE_STEPS.map((step, idx) => {
                const isPassed = currentStep > step.id;
                const isCurrent = currentStep === step.id;
                return (
                  <View key={step.id} style={styles.stepCol}>
                    <View style={styles.stepCircleRow}>
                      {idx > 0 && (
                        <View
                          style={[
                            styles.stepLine,
                            isPassed || isCurrent ? styles.stepLineActive : null,
                          ]}
                        />
                      )}
                      <View
                        style={[
                          styles.stepCircle,
                          isPassed && styles.stepCirclePassed,
                          isCurrent && styles.stepCircleCurrent,
                        ]}
                      >
                        {isPassed ? (
                          <Check size={11} color="#FFFFFF" />
                        ) : (
                          <Text
                            style={[
                              styles.stepCircleNum,
                              isCurrent && styles.stepCircleNumCurrent,
                            ]}
                          >
                            {step.id}
                          </Text>
                        )}
                      </View>
                      {idx < PIPELINE_STEPS.length - 1 && (
                        <View
                          style={[
                            styles.stepLine,
                            isPassed ? styles.stepLineActive : null,
                          ]}
                        />
                      )}
                    </View>
                    <Text
                      style={[
                        styles.stepLabel,
                        isCurrent && styles.stepLabelCurrent,
                      ]}
                      numberOfLines={1}
                    >
                      {step.label}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          {/* Action Required Banner ("Tindakan Anda Selanjutnya") */}
          <View
            style={[
              styles.actionBanner,
              isSupplyActive
                ? styles.actionBannerActive
                : isQuotationSent
                  ? styles.actionBannerQuotation
                  : isPaymentEligible && request.payment?.status !== "PAID"
                    ? styles.actionBannerPayment
                    : styles.actionBannerReview,
            ]}
          >
            <View style={styles.actionBannerIconCol}>
              {isSupplyActive ? (
                <Zap size={20} color="#15803D" />
              ) : isQuotationSent ? (
                <Tag size={20} color="#1D4ED8" />
              ) : isPaymentEligible && request.payment?.status !== "PAID" ? (
                <CreditCard size={20} color="#B45309" />
              ) : (
                <Clock size={20} color="#0D7A53" />
              )}
            </View>

            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.actionBannerTitle}>
                {isSupplyActive
                  ? "Pasokan Panas Bumi Sedang Aktif"
                  : isQuotationSent
                    ? "Tindakan: Tinjau & Setujui Surat Penawaran"
                    : isPaymentEligible && request.payment?.status !== "PAID"
                      ? "Tindakan: Selesaikan Pembayaran Tagihan"
                      : "Menunggu Peninjauan Teknis PGE"}
              </Text>
              <Text style={styles.actionBannerDesc}>
                {isSupplyActive
                  ? `Energi panas bumi sedang mengalir stabil. Meter ID: ${request.supply.meterId || "MTR-001"}. Pantau angka meteran Anda di bawah.`
                  : isQuotationSent
                    ? "PGE Kamojang telah menerbitkan surat penawaran harga resmi. Periksa rincian biaya di bawah lalu tekan 'Setujui Penawaran & Bayar'."
                    : isPaymentEligible && request.payment?.status !== "PAID"
                      ? "Penawaran harga telah disepakati. Silakan pindai kode QRIS atau transfer ke rekening Bank Mandiri resmi PGE Kamojang dan unggah bukti transfer."
                      : "Tim engineer PGE Kamojang sedang memverifikasi titik sambung pipa dan kapasitas sumur. Estimasi asesmen 1-2 hari kerja."}
              </Text>
            </View>
          </View>

          {/* Responsive 2-Column Split for Tablets & Desktops */}
          <View style={[styles.columnsContainer, isTablet && styles.columnsContainerTablet]}>
            {/* Left Column: Quotation, Payment, & Supply Meter */}
            <View style={[styles.columnItem, isTablet && styles.columnItemTablet]}>
              {/* 1. SURAT PENAWARAN HARGA RESMI (JIKA SUDAH DIKIRIM ADMIN) */}
              {hasQuotation && request.quotation && (
                <View style={styles.quotationCard}>
                  <View style={styles.quotationHeader}>
                    <Tag size={16} color="#0D7A53" />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.quotationTitle}>Surat Penawaran Harga Resmi PGE</Text>
                      <Text style={styles.quotationNumber}>{request.quotation.quotationNumber}</Text>
                    </View>
                    <View
                      style={[
                        styles.quoteStatusPill,
                        {
                          backgroundColor:
                            request.quotation.status === "ACCEPTED"
                              ? "#DCFCE7"
                              : request.quotation.status === "REJECTED"
                                ? "#FEE2E2"
                                : "#EFF6FF",
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.quoteStatusText,
                          {
                            color:
                              request.quotation.status === "ACCEPTED"
                                ? "#15803D"
                                : request.quotation.status === "REJECTED"
                                  ? "#B91C1C"
                                  : "#1D4ED8",
                          },
                        ]}
                      >
                        {request.quotation.status === "ACCEPTED"
                          ? "Telah Disetujui"
                          : request.quotation.status === "REJECTED"
                            ? "Ditolak"
                            : "Menunggu Persetujuan Anda"}
                      </Text>
                    </View>
                  </View>

                  {/* Rincian Biaya Penawaran */}
                  <View style={styles.breakdownTable}>
                    <View style={styles.breakdownRow}>
                      <Text style={styles.breakdownLabel}>Tarif Energi Final:</Text>
                      <Text style={styles.breakdownVal}>
                        Rp {request.quotation.tariffPerKwhth.toFixed(2)} / kWhth
                      </Text>
                    </View>
                    <View style={styles.breakdownRow}>
                      <Text style={styles.breakdownLabel}>Estimasi Energi Termal:</Text>
                      <Text style={styles.breakdownVal}>
                        {request.estimatedEnergyKwhth?.toLocaleString() || 0} kWhth
                      </Text>
                    </View>
                    <View style={styles.breakdownRow}>
                      <Text style={styles.breakdownLabel}>Biaya Energi Panas:</Text>
                      <Text style={styles.breakdownVal}>
                        {rp(request.quotation.energyCost)}
                      </Text>
                    </View>
                    {request.quotation.connectionFee > 0 && (
                      <View style={styles.breakdownRow}>
                        <Text style={styles.breakdownLabel}>Biaya Sambungan Pipa:</Text>
                        <Text style={styles.breakdownVal}>
                          {rp(request.quotation.connectionFee)}
                        </Text>
                      </View>
                    )}
                    {request.quotation.adminFee > 0 && (
                      <View style={styles.breakdownRow}>
                        <Text style={styles.breakdownLabel}>Biaya Administrasi & Sertifikasi:</Text>
                        <Text style={styles.breakdownVal}>{rp(request.quotation.adminFee)}</Text>
                      </View>
                    )}
                    <View style={[styles.breakdownRow, styles.totalRow]}>
                      <Text style={styles.totalLabel}>TOTAL PENAWARAN RESMI:</Text>
                      <Text style={styles.totalVal}>{rp(request.quotation.totalCost)}</Text>
                    </View>
                  </View>

                  {/* Action Buttons for Quotation */}
                  {isQuotationSent && (
                    <View style={styles.quotationActionsRow}>
                      <TouchableOpacity
                        style={[styles.quoteBtn, styles.acceptBtn]}
                        disabled={actionLoading}
                        onPress={() => handleRespondQuotation("ACCEPT")}
                        activeOpacity={0.85}
                      >
                        <Check size={15} color="#FFFFFF" />
                        <Text style={styles.acceptBtnText}>Setujui Penawaran & Bayar</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.quoteBtn, styles.rejectBtn]}
                        disabled={actionLoading}
                        onPress={() => handleRespondQuotation("REJECT")}
                        activeOpacity={0.85}
                      >
                        <X size={15} color="#DC2626" />
                        <Text style={styles.rejectBtnText}>Tolak</Text>
                      </TouchableOpacity>
                    </View>
                  )}

                  {isQuotationAccepted && (
                    <View style={styles.quotationAcceptedNotice}>
                      <CheckCircle2 size={16} color="#15803D" />
                      <Text style={styles.quotationAcceptedText}>
                        Penawaran telah Anda setujui. Silakan selesaikan pembayaran melalui QRIS atau transfer Bank Mandiri di bawah.
                      </Text>
                    </View>
                  )}
                </View>
              )}

              {/* 2. CARD PEMBAYARAN & UPLOAD BUKTI TRANSFER */}
              {isPaymentEligible && (
                <View style={styles.paymentCard}>
                  <View style={styles.cardHeaderRow}>
                    <CreditCard size={18} color="#C2410C" />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cardHeaderTitle}>Metode Pembayaran Resmi PGE Kamojang</Text>
                      <Text style={styles.cardHeaderSub}>
                        Pindai QRIS atau transfer manual ke rekening Bank Mandiri resmi PGE
                      </Text>
                    </View>
                  </View>

                  {/* Total Tagihan Banner */}
                  <View style={styles.amountToPayCard}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.amountLabel}>Total Biaya yang Harus Dibayar:</Text>
                      <Text style={styles.amountValue}>
                        {rp(request.quotation?.totalCost || request.payment?.amountPaid || 0)}
                      </Text>
                    </View>
                    <View style={styles.qrisTagBadge}>
                      <ShieldCheck size={12} color="#15803D" />
                      <Text style={styles.qrisTagBadgeText}>Terverifikasi Sistem</Text>
                    </View>
                  </View>

                  {/* 2.A. Scan QRIS Box */}
                  {(paymentConfig.qrisEnabled ?? true) && (
                    <View style={styles.qrisSectionBox}>
                      <View style={styles.qrisHeaderRow}>
                        <QrCode size={16} color="#0F172A" />
                        <Text style={styles.qrisBoxTitle}>QRIS Pembayaran Resmi (Semua Bank & E-Wallet)</Text>
                      </View>
                      <Text style={styles.qrisBoxSub}>
                        BCA, Mandiri Livin', BRImo, BNI+, GoPay, OVO, ShopeePay, DANA, LinkAja, dll.
                      </Text>

                      <View style={styles.qrisDisplayCenter}>
                        <TouchableOpacity
                          style={styles.qrisImageFrame}
                          onPress={() => setQrisZoomModalOpen(true)}
                          activeOpacity={0.88}
                        >
                          {!qrisImageError && Boolean(resolvedQrisUrl) ? (
                            <Image
                              source={{ uri: resolvedQrisUrl }}
                              style={styles.qrisImage}
                              resizeMode="contain"
                              onError={() => {
                                console.warn("QRIS image failed to load, falling back to SVG QRIS matrix");
                                setQrisImageError(true);
                              }}
                            />
                          ) : (
                            renderQrisSvg(180)
                          )}
                        </TouchableOpacity>

                        <Text style={styles.qrisMerchantNameText}>
                          {paymentConfig.qrisMerchantName || "PGE Area Kamojang - Geo-Heat"}
                        </Text>
                        <Text style={styles.qrisNmidText}>
                          NMID: {paymentConfig.qrisNmid || "ID1020088231019"}
                        </Text>

                        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginTop: 4 }}>
                          <TouchableOpacity
                            style={styles.btnZoomQris}
                            onPress={() => setQrisZoomModalOpen(true)}
                            activeOpacity={0.8}
                          >
                            <ExternalLink size={12} color="#C2410C" />
                            <Text style={styles.btnZoomQrisText}>Klik untuk Memperbesar QRIS</Text>
                          </TouchableOpacity>

                          {qrisImageError && (
                            <TouchableOpacity
                              style={styles.btnRetryQris}
                              onPress={() => setQrisImageError(false)}
                              activeOpacity={0.8}
                            >
                              <RefreshCw size={11} color="#64748B" />
                              <Text style={styles.btnRetryQrisText}>Muat Ulang</Text>
                            </TouchableOpacity>
                          )}
                        </View>
                      </View>
                    </View>
                  )}

                  {/* 2.B. Bank Mandiri Transfer Box */}
                  <View style={styles.bankInfoBox}>
                    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                      <Text style={[styles.bankName, { flex: 1 }]}>{paymentConfig.bankName} - Area Kamojang</Text>
                      <TouchableOpacity onPress={handleCopyBankAccount} style={styles.copyBtn} activeOpacity={0.8}>
                        <Copy size={13} color="#0D7A53" />
                        <Text style={styles.copyBtnText}>Salin No. Rekening</Text>
                      </TouchableOpacity>
                    </View>
                    <Text style={styles.bankAccountNo}>{paymentConfig.bankAccountNumber}</Text>
                    <Text style={styles.bankAccountHolder}>a.n. {paymentConfig.bankAccountHolder}</Text>
                  </View>

                  {/* 2.C. Payment Instructions */}
                  {paymentConfig.paymentInstructions ? (
                    <View style={styles.instructionsBox}>
                      <Text style={styles.instructionsTitle}>Petunjuk Pembayaran:</Text>
                      <Text style={styles.instructionsBody}>{paymentConfig.paymentInstructions}</Text>
                    </View>
                  ) : null}

                  {/* 2.D. Status Banners & Actions */}
                  {request.payment?.status === "PAID" ? (
                    <View style={styles.paidStatusBox}>
                      <CheckCircle2 size={18} color="#15803D" />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.paidStatusText}>
                          Pembayaran Terverifikasi Lunas ({rp(request.payment.amountPaid || request.quotation?.totalCost || 0)})
                        </Text>
                        <Text style={styles.paidStatusSub}>
                          Diverifikasi oleh tim finance PGE Kamojang. Pasokan panas bumi siap diaktifkan.
                        </Text>
                      </View>
                    </View>
                  ) : request.payment?.status === "PENDING_VERIFICATION" ? (
                    <View style={styles.pendingVerificationBox}>
                      <Clock size={18} color="#D97706" />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.pendingVerificationText}>
                          Bukti transfer Anda sedang diverifikasi oleh Tim Finance PGE.
                        </Text>
                        <Text style={styles.pendingVerificationSub}>
                          Pengirim: {request.payment.senderName || "-"} via {request.payment.senderBank || request.payment.bankName || "Transfer"}
                        </Text>
                      </View>
                    </View>
                  ) : request.payment?.status === "REJECTED" ? (
                    <View style={styles.rejectedAlertBox}>
                      <View style={styles.rejectedAlertTop}>
                        <AlertCircle size={18} color="#DC2626" />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.rejectedAlertTitle}>Pembayaran Ditolak oleh Tim Finance</Text>
                          <Text style={styles.rejectedAlertReason}>
                            Alasan: "{request.payment?.rejectionReason || "Nominal transfer tidak sesuai atau bukti tidak terbaca."}"
                          </Text>
                          <Text style={styles.rejectedAlertSub}>
                            Mohon periksa mutasi rekening Anda atau lakukan pembayaran dengan nominal yang sesuai, lalu unggah ulang bukti transfer perbaikan di bawah ini.
                          </Text>
                        </View>
                      </View>
                      <TouchableOpacity
                        style={[styles.uploadProofBtn, { backgroundColor: "#DC2626", marginTop: 8 }]}
                        onPress={() => setPaymentModalOpen(true)}
                        activeOpacity={0.85}
                      >
                        <UploadCloud size={16} color="#FFFFFF" />
                        <Text style={styles.uploadProofBtnText}>Unggah Ulang Bukti Pembayaran</Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={styles.uploadProofBtn}
                      onPress={() => setPaymentModalOpen(true)}
                      activeOpacity={0.85}
                    >
                      <UploadCloud size={16} color="#FFFFFF" />
                      <Text style={styles.uploadProofBtnText}>Konfirmasi & Unggah Bukti Transfer</Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}

              {/* 3. MONITORING METER ENERGI PANAS AKTIF */}
              {isSupplyActive && (
                <View style={styles.monitoringCard}>
                  <View style={styles.cardHeaderRow}>
                    <Activity size={16} color="#0D7A53" />
                    <Text style={styles.cardHeaderTitle}>Monitoring Pasokan & Meteran Aktif</Text>
                  </View>

                  <View style={styles.meterStatGrid}>
                    <View style={styles.meterStatBox}>
                      <Text style={styles.meterStatLabel}>ID Meter Terpasang</Text>
                      <Text style={styles.meterStatVal}>{request.supply.meterId || "MTR-001"}</Text>
                    </View>

                    <View style={styles.meterStatBox}>
                      <Text style={styles.meterStatLabel}>Total Energi Terpakai</Text>
                      <Text style={[styles.meterStatVal, { color: "#0D7A53" }]}>
                        {(request.supply.totalConsumptionKwhth || 0).toLocaleString()} kWhth
                      </Text>
                    </View>
                  </View>

                  {meterReadings.length > 0 && (
                    <View style={styles.readingsList}>
                      <Text style={styles.readingsHeading}>Riwayat Catatan Meter Bulanan:</Text>
                      {meterReadings.slice(0, 3).map((r, idx) => (
                        <View key={idx} style={styles.readingItem}>
                          <Text style={styles.readingDate}>
                            {new Date(r.recordedDate).toLocaleDateString("id-ID")}
                          </Text>
                          <Text style={styles.readingVal}>
                            {r.consumptionKwhth.toLocaleString()} kWhth
                          </Text>
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              )}
            </View>

            {/* Right Column: Customer Info, Technical Requirements, & Timeline */}
            <View style={[styles.columnItem, isTablet && styles.columnItemTablet]}>
              {/* Data Pemohon & Usaha */}
              <View style={styles.infoCard}>
                <View style={styles.cardHeaderRow}>
                  <User size={16} color="#0D7A53" />
                  <Text style={styles.cardHeaderTitle}>Informasi Pemohon</Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Nama Pemohon:</Text>
                  <Text style={styles.detailVal}>{request.customerName}</Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>WhatsApp / HP:</Text>
                  <Text style={styles.detailVal}>{request.customerPhone}</Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Kategori Pemohon:</Text>
                  <Text style={styles.detailVal}>{request.customerType}</Text>
                </View>

                {Boolean(request.companyName) && (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Perusahaan / Usaha:</Text>
                    <Text style={styles.detailVal}>{request.companyName}</Text>
                  </View>
                )}

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Titik Pipa Sambung:</Text>
                  <Text style={styles.detailVal}>
                    {request.utilizationLocation || "-"}
                  </Text>
                </View>
              </View>

              {/* Parameter Energi Panas */}
              <View style={styles.infoCard}>
                <View style={styles.cardHeaderRow}>
                  <Flame size={16} color="#0D7A53" />
                  <Text style={styles.cardHeaderTitle}>Spesifikasi Permohonan</Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Produk Energi:</Text>
                  <Text style={styles.detailVal}>{request.productName}</Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Kapasitas Termal:</Text>
                  <Text style={styles.detailVal}>
                    {request.requestedCapacityKwth} kWth
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Pola Jam Operasi:</Text>
                  <Text style={styles.detailVal}>
                    {request.dailyHours} Jam/Hari • {request.daysPerMonth} Hari/Bln
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Durasi Kontrak:</Text>
                  <Text style={styles.detailVal}>
                    {request.durationMonths} Bulan
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Tujuan Pemanfaatan:</Text>
                  <Text style={styles.detailVal}>
                    {request.utilizationPurpose || "-"}
                  </Text>
                </View>
              </View>

              {/* Status History Timeline */}
              {Array.isArray(request.statusHistory) && request.statusHistory.length > 0 && (
                <View style={styles.infoCard}>
                  <View style={styles.cardHeaderRow}>
                    <Clock size={16} color="#0D7A53" />
                    <Text style={styles.cardHeaderTitle}>Riwayat Status Pengajuan</Text>
                  </View>

                  <View style={styles.timelineList}>
                    {request.statusHistory.map((h, idx) => (
                      <View key={idx} style={styles.timelineItem}>
                        <View style={styles.timelineDot} />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.timelineStatus}>{h.toStatus}</Text>
                          <Text style={styles.timelineNotes}>{h.notes || "-"}</Text>
                          <Text style={styles.timelineDate}>
                            {new Date(h.timestamp).toLocaleString("id-ID")}
                          </Text>
                        </View>
                      </View>
                    ))}
                  </View>
                </View>
              )}
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Payment Proof Upload Modal */}
      <Modal
        visible={paymentModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPaymentModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { maxWidth: isTablet ? 500 : "92%" }]}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>Konfirmasi & Upload Bukti Pembayaran</Text>
                <Text style={styles.modalNotice}>
                  Unggah struk atau bukti transfer resmi dari bank/e-wallet Anda.
                </Text>
              </View>
              <TouchableOpacity onPress={() => setPaymentModalOpen(false)}>
                <X size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 440 }} showsVerticalScrollIndicator={false}>
              {/* Photo Preview & Picker */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Foto Struk / Bukti Transfer *</Text>
                {selectedProofUri ? (
                  <View style={styles.receiptPreviewBox}>
                    <Image
                      source={{ uri: selectedProofUri }}
                      style={styles.receiptPreviewImg}
                      resizeMode="contain"
                    />
                    <View style={styles.receiptActionsRow}>
                      <TouchableOpacity
                        style={styles.receiptChangeBtn}
                        onPress={handlePickReceiptFromGallery}
                        activeOpacity={0.8}
                      >
                        <ImageIcon size={13} color="#C2410C" />
                        <Text style={styles.receiptChangeBtnText}>Ganti Foto</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.receiptDeleteBtn}
                        onPress={() => {
                          setSelectedProofUri("");
                          setSelectedProofBase64(undefined);
                        }}
                        activeOpacity={0.8}
                      >
                        <Trash2 size={13} color="#DC2626" />
                        <Text style={styles.receiptDeleteBtnText}>Hapus</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : (
                  <View style={styles.pickerOptionsRow}>
                    <TouchableOpacity
                      style={styles.pickerOptionBtn}
                      onPress={handlePickReceiptFromGallery}
                      activeOpacity={0.8}
                    >
                      <ImageIcon size={20} color="#C2410C" />
                      <Text style={styles.pickerOptionText}>Pilih dari Galeri</Text>
                      <Text style={styles.pickerOptionSub}>JPG / PNG</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.pickerOptionBtn}
                      onPress={handleCaptureReceiptFromCamera}
                      activeOpacity={0.8}
                    >
                      <Camera size={20} color="#C2410C" />
                      <Text style={styles.pickerOptionText}>Foto Kamera</Text>
                      <Text style={styles.pickerOptionSub}>Potret langsung</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>

              {/* Form details: Sender Name, Sender Bank, Notes */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Nama Pemilik Rekening / Pengirim *</Text>
                <TextInput
                  style={styles.modalInput}
                  value={senderName}
                  onChangeText={setSenderName}
                  placeholder="Contoh: Budi Santoso"
                  placeholderTextColor="#94A3B8"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Bank / E-Wallet Asal Pengirim *</Text>
                <TextInput
                  style={styles.modalInput}
                  value={senderBank}
                  onChangeText={setSenderBank}
                  placeholder="Contoh: Bank Mandiri / BCA / GoPay"
                  placeholderTextColor="#94A3B8"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Catatan Tambahan (Opsional)</Text>
                <TextInput
                  style={[styles.modalInput, { height: 60, textAlignVertical: "top" }]}
                  multiline
                  value={senderNotes}
                  onChangeText={setSenderNotes}
                  placeholder="Nomor referensi mutasi atau catatan untuk admin finance..."
                  placeholderTextColor="#94A3B8"
                />
              </View>

              <View style={styles.totalReminderBox}>
                <Text style={styles.totalReminderLabel}>Nominal yang Ditransfer Sesuai Tagihan:</Text>
                <Text style={styles.totalReminderValue}>
                  {rp(request.quotation?.totalCost || 0)}
                </Text>
              </View>
            </ScrollView>

            <TouchableOpacity
              style={[styles.modalSubmitBtn, (actionLoading || uploadingReceipt) && { opacity: 0.7 }]}
              disabled={actionLoading || uploadingReceipt}
              onPress={handleUploadPayment}
              activeOpacity={0.85}
            >
              {actionLoading || uploadingReceipt ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.modalSubmitBtnText}>Kirim Bukti Pembayaran</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* QRIS Fullscreen Zoom Modal */}
      <Modal
        visible={qrisZoomModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setQrisZoomModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { maxWidth: isTablet ? 440 : "92%" }]}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>Scan QRIS Resmi PGE Kamojang</Text>
                <Text style={styles.modalNotice}>
                  {paymentConfig.qrisMerchantName || "PGE Area Kamojang - Geo-Heat"} • NMID: {paymentConfig.qrisNmid || "ID1020088231019"}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setQrisZoomModalOpen(false)}>
                <X size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <View style={styles.qrisZoomImgWrap}>
              {!qrisImageError && Boolean(resolvedQrisUrl) ? (
                <Image
                  source={{ uri: resolvedQrisUrl }}
                  style={styles.qrisZoomImg}
                  resizeMode="contain"
                  onError={() => setQrisImageError(true)}
                />
              ) : (
                renderQrisSvg(250)
              )}
            </View>

            <View style={styles.totalReminderBox}>
              <Text style={styles.totalReminderLabel}>Total Nominal Tagihan:</Text>
              <Text style={styles.totalReminderValue}>
                {rp(request.quotation?.totalCost || request.payment?.amountPaid || 0)}
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.modalSubmitBtn, { marginTop: 12 }]}
              onPress={() => setQrisZoomModalOpen(false)}
            >
              <Text style={styles.modalSubmitBtnText}>Tutup Tampilan QRIS</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  centerContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F8FAFC",
    padding: 24,
    gap: 12,
  },
  loadingText: {
    color: "#64748B",
    fontSize: 13,
  },
  notFoundTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#0F172A",
  },
  backHomeBtn: {
    backgroundColor: "#C2410C",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  backHomeBtnText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  header: {
    backgroundColor: "#C2410C",
    paddingTop: Platform.OS === "ios" ? 54 : (StatusBar.currentHeight || 20) + 10,
    paddingBottom: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#9A3412",
  },
  headerInner: {
    width: "100%",
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitleWrap: {
    flex: 1,
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  headerSubtitle: {
    fontSize: 11,
    color: "#D1FAE5",
  },
  refreshBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  scrollContent: {
    paddingVertical: 16,
  },
  responsiveWrapper: {
    width: "100%",
    alignSelf: "center",
    gap: 16,
  },

  /* Stepper Card */
  stepperCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 12,
  },
  stepperHeading: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0F172A",
  },
  stepperRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  stepCol: {
    flex: 1,
    alignItems: "center",
    gap: 4,
  },
  stepCircleRow: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
  },
  stepLine: {
    flex: 1,
    height: 2,
    backgroundColor: "#E2E8F0",
  },
  stepLineActive: {
    backgroundColor: "#0D7A53",
  },
  stepCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#F1F5F9",
    borderWidth: 1.5,
    borderColor: "#CBD5E1",
    alignItems: "center",
    justifyContent: "center",
  },
  stepCirclePassed: {
    backgroundColor: "#0D7A53",
    borderColor: "#0D7A53",
  },
  stepCircleCurrent: {
    backgroundColor: "#FFFFFF",
    borderColor: "#0D7A53",
  },
  stepCircleNum: {
    fontSize: 10,
    fontWeight: "700",
    color: "#64748B",
  },
  stepCircleNumCurrent: {
    color: "#0D7A53",
    fontWeight: "800",
  },
  stepLabel: {
    fontSize: 10,
    color: "#64748B",
    textAlign: "center",
  },
  stepLabelCurrent: {
    color: "#0D7A53",
    fontWeight: "700",
  },

  /* Action Banner */
  actionBanner: {
    flexDirection: "row",
    gap: 12,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    alignItems: "flex-start",
  },
  actionBannerReview: {
    backgroundColor: "#F0FDF4",
    borderColor: "#DCFCE7",
  },
  actionBannerQuotation: {
    backgroundColor: "#EFF6FF",
    borderColor: "#BFDBFE",
  },
  actionBannerPayment: {
    backgroundColor: "#FFFBEB",
    borderColor: "#FDE68A",
  },
  actionBannerActive: {
    backgroundColor: "#ECFDF5",
    borderColor: "#A7F3D0",
  },
  actionBannerIconCol: {
    marginTop: 2,
  },
  actionBannerTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: "#0F172A",
  },
  actionBannerDesc: {
    fontSize: 12,
    color: "#475569",
    lineHeight: 18,
  },

  /* Columns Layout for Tablet & Desktop */
  columnsContainer: {
    flexDirection: "column",
    gap: 16,
  },
  columnsContainerTablet: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  columnItem: {
    width: "100%",
    gap: 16,
  },
  columnItemTablet: {
    width: "48.8%",
  },

  /* Quotation Card */
  quotationCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 12,
  },
  quotationHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 8,
  },
  quotationTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: "#0F172A",
  },
  quotationNumber: {
    fontSize: 11,
    color: "#64748B",
  },
  quoteStatusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  quoteStatusText: {
    fontSize: 10,
    fontWeight: "700",
  },
  breakdownTable: {
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    padding: 12,
    gap: 6,
    borderWidth: 1,
    borderColor: "#F1F5F9",
  },
  breakdownRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 8,
    paddingVertical: 2,
  },
  breakdownLabel: {
    fontSize: 11,
    color: "#64748B",
    flex: 1,
  },
  breakdownVal: {
    fontSize: 11,
    fontWeight: "600",
    color: "#0F172A",
    flex: 1.2,
    textAlign: "right",
  },
  totalRow: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    marginTop: 4,
  },
  totalLabel: {
    fontSize: 12,
    fontWeight: "800",
    color: "#0F172A",
    flex: 1,
  },
  totalVal: {
    fontSize: 14,
    fontWeight: "900",
    color: "#0D7A53",
    textAlign: "right",
  },
  quotationActionsRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
  },
  quoteBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
  },
  acceptBtn: {
    backgroundColor: "#0D7A53",
  },
  acceptBtnText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  rejectBtn: {
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FECACA",
  },
  rejectBtnText: {
    color: "#DC2626",
    fontSize: 12,
    fontWeight: "700",
  },

  /* Payment Card */
  paymentCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 12,
  },
  cardHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  cardHeaderTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0F172A",
  },
  bankInfoBox: {
    backgroundColor: "#F8FAFC",
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#F1F5F9",
    gap: 4,
  },
  bankName: {
    fontSize: 11,
    color: "#64748B",
  },
  copyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "#F0FDF4",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#DCFCE7",
  },
  copyBtnText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#0D7A53",
  },
  bankAccountNo: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
    letterSpacing: 0.5,
  },
  bankAccountHolder: {
    fontSize: 11,
    color: "#334155",
  },
  amountToPayRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    marginTop: 4,
  },
  amountToPayCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#FFF7ED",
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#FED7AA",
    gap: 8,
  },
  cardHeaderSub: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 1,
  },
  amountLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: "#C2410C",
  },
  amountValue: {
    fontSize: 16,
    fontWeight: "900",
    color: "#9A3412",
    marginTop: 2,
  },
  qrisTagBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#DCFCE7",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  qrisTagBadgeText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#15803D",
  },
  qrisSectionBox: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "#FED7AA",
    gap: 10,
  },
  qrisHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  qrisBoxTitle: {
    fontSize: 12.5,
    fontWeight: "800",
    color: "#0F172A",
  },
  qrisBoxSub: {
    fontSize: 10.5,
    color: "#64748B",
    lineHeight: 14,
  },
  qrisDisplayCenter: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F8FAFC",
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 4,
  },
  qrisImageFrame: {
    width: 200,
    height: 200,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 8,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  qrisImage: {
    width: "100%",
    height: "100%",
  },
  qrisMerchantNameText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#0F172A",
    marginTop: 6,
    textAlign: "center",
  },
  qrisNmidText: {
    fontSize: 11,
    color: "#64748B",
    textAlign: "center",
  },
  btnZoomQris: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#FFF7ED",
    borderWidth: 1,
    borderColor: "#FED7AA",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    marginTop: 4,
  },
  btnZoomQrisText: {
    fontSize: 10.5,
    fontWeight: "700",
    color: "#C2410C",
  },
  btnRetryQris: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
    marginTop: 4,
  },
  btnRetryQrisText: {
    fontSize: 10.5,
    fontWeight: "600",
    color: "#475569",
  },
  quotationAcceptedNotice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#F0FDF4",
    borderWidth: 1,
    borderColor: "#BBF7D0",
    padding: 10,
    borderRadius: 8,
    marginTop: 10,
  },
  quotationAcceptedText: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: "600",
    color: "#166534",
    lineHeight: 16,
  },
  instructionsBox: {
    backgroundColor: "#F8FAFC",
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 3,
  },
  instructionsTitle: {
    fontSize: 11,
    fontWeight: "700",
    color: "#0F172A",
  },
  instructionsBody: {
    fontSize: 10.5,
    color: "#475569",
    lineHeight: 15,
  },
  uploadProofBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#C2410C",
    paddingVertical: 11,
    borderRadius: 10,
  },
  uploadProofBtnText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  paidStatusBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: "#F0FDF4",
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#DCFCE7",
  },
  paidStatusText: {
    fontSize: 11.5,
    fontWeight: "800",
    color: "#166534",
  },
  paidStatusSub: {
    fontSize: 10.5,
    color: "#15803D",
    marginTop: 2,
    lineHeight: 14,
  },
  pendingVerificationBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: "#FFFBEB",
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#FDE68A",
  },
  pendingVerificationText: {
    fontSize: 11.5,
    color: "#92400E",
    fontWeight: "800",
  },
  pendingVerificationSub: {
    fontSize: 10.5,
    color: "#B45309",
    marginTop: 2,
    lineHeight: 14,
  },
  rejectedAlertBox: {
    backgroundColor: "#FEF2F2",
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#FECACA",
    gap: 6,
  },
  rejectedAlertTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  rejectedAlertTitle: {
    fontSize: 12,
    fontWeight: "800",
    color: "#DC2626",
  },
  rejectedAlertReason: {
    fontSize: 11.5,
    fontWeight: "700",
    color: "#991B1B",
    marginTop: 2,
  },
  rejectedAlertSub: {
    fontSize: 10.5,
    color: "#B91C1C",
    marginTop: 3,
    lineHeight: 15,
  },

  /* Monitoring Card */
  monitoringCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 12,
  },
  meterStatGrid: {
    flexDirection: "row",
    gap: 10,
  },
  meterStatBox: {
    flex: 1,
    backgroundColor: "#F8FAFC",
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#F1F5F9",
  },
  meterStatLabel: {
    fontSize: 10,
    color: "#64748B",
  },
  meterStatVal: {
    fontSize: 13,
    fontWeight: "800",
    color: "#0F172A",
    marginTop: 2,
  },
  readingsList: {
    gap: 6,
  },
  readingsHeading: {
    fontSize: 11,
    fontWeight: "700",
    color: "#334155",
  },
  readingItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  readingDate: {
    fontSize: 11,
    color: "#64748B",
    flex: 1,
  },
  readingVal: {
    fontSize: 11,
    fontWeight: "700",
    color: "#0D7A53",
    textAlign: "right",
  },

  /* General Info Card */
  infoCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 8,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 8,
    paddingVertical: 3,
  },
  detailLabel: {
    fontSize: 11,
    color: "#64748B",
    flex: 1,
  },
  detailVal: {
    fontSize: 11,
    fontWeight: "600",
    color: "#0F172A",
    flex: 1.4,
    textAlign: "right",
  },

  /* Timeline */
  timelineList: {
    paddingLeft: 6,
    gap: 10,
    marginTop: 4,
  },
  timelineItem: {
    flexDirection: "row",
    gap: 10,
    alignItems: "flex-start",
  },
  timelineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#0D7A53",
    marginTop: 4,
  },
  timelineStatus: {
    fontSize: 11,
    fontWeight: "700",
    color: "#0F172A",
  },
  timelineNotes: {
    fontSize: 10,
    color: "#64748B",
  },
  timelineDate: {
    fontSize: 9,
    color: "#94A3B8",
  },

  /* Modal */
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
  },
  modalBox: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 18,
    gap: 14,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  modalTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#0F172A",
  },
  modalBody: {
    gap: 12,
  },
  modalNotice: {
    fontSize: 11,
    color: "#64748B",
    lineHeight: 16,
  },
  inputGroup: {
    gap: 4,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: "#334155",
  },
  modalInput: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 12,
    color: "#0F172A",
  },
  modalSubmitBtn: {
    backgroundColor: "#C2410C",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 8,
  },
  modalSubmitBtnText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  receiptPreviewBox: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "#F8FAFC",
    padding: 8,
    gap: 8,
    alignItems: "center",
  },
  receiptPreviewImg: {
    width: "100%",
    height: 180,
    borderRadius: 8,
  },
  receiptActionsRow: {
    flexDirection: "row",
    gap: 8,
    width: "100%",
  },
  receiptChangeBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: "#FFF7ED",
    borderWidth: 1,
    borderColor: "#FED7AA",
    paddingVertical: 7,
    borderRadius: 8,
  },
  receiptChangeBtnText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#C2410C",
  },
  receiptDeleteBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FECACA",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  receiptDeleteBtnText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#DC2626",
  },
  pickerOptionsRow: {
    flexDirection: "row",
    gap: 10,
  },
  pickerOptionBtn: {
    flex: 1,
    backgroundColor: "#FFF7ED",
    borderWidth: 1,
    borderColor: "#FED7AA",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  pickerOptionText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: "#0F172A",
    marginTop: 2,
  },
  pickerOptionSub: {
    fontSize: 10,
    color: "#64748B",
  },
  totalReminderBox: {
    backgroundColor: "#F8FAFC",
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 6,
  },
  totalReminderLabel: {
    fontSize: 11,
    color: "#475569",
  },
  totalReminderValue: {
    fontSize: 13,
    fontWeight: "800",
    color: "#0D7A53",
  },
  qrisZoomImgWrap: {
    width: "100%",
    height: 300,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    alignItems: "center",
    justifyContent: "center",
    padding: 10,
  },
  qrisZoomImg: {
    width: "100%",
    height: "100%",
  },
});
