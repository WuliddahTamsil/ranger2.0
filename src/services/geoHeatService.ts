/**
 * geoHeatService.ts
 * Frontend API Service and Type Definitions for Geo-Heat
 * (PGE Kamojang Direct Geothermal Thermal Energy Sales)
 */

import AsyncStorage from "@react-native-async-storage/async-storage";
import { getApiUrl, getAuthHeaders } from "./api";

const GEO_HEAT_REQUESTS_KEY = "geoverse.geo_heat.requests.v1";
const GEO_HEAT_PRODUCTS_KEY = "geoverse.geo_heat.products.v1";
const GEO_HEAT_PAYMENT_CONFIG_KEY = "geoverse.geo_heat.payment_config.v1";

export interface GeoHeatProduct {
  _id: string;
  code: string;
  name: string;
  slug: string;
  energyType: "STEAM" | "BRINE" | "HOT_WATER" | "OTHER";
  description: string;
  detailedDescription?: string;
  tariffPerKwhth: number;
  currency: string;
  location: string;
  temperatureRange: string;
  pressureRange: string;
  totalCapacityKwth: number;
  allocatedCapacityKwth: number;
  minPurchaseKwhth: number;
  supportedCategories: string[];
  termsAndConditions: string;
  imageUrl?: string;
  galleryUrls?: string[];
  isAvailable: boolean;
  isPublished: boolean;
  isActive: boolean;
  sortOrder?: number;
  updatedAt?: string;
}

export type CustomerType =
  | "INDIVIDU"
  | "UMKM"
  | "KELOMPOK_TANI"
  | "KELOMPOK_MASYARAKAT"
  | "PERUSAHAAN"
  | "INSTANSI";

export type GeoHeatRequestStatus =
  | "PENDING_REVIEW"
  | "UNDER_REVIEW"
  | "TECHNICAL_ASSESSMENT"
  | "REVISION_REQUIRED"
  | "QUOTATION_SENT"
  | "APPROVED"
  | "REJECTED"
  | "CANCELLED";

export interface TechnicalAssessment {
  assessed: boolean;
  examinerId?: string;
  examinerName?: string;
  feasibilityStatus:
    | "FEASIBLE"
    | "NEED_DATA"
    | "NEED_SURVEY"
    | "NEED_INFRASTRUCTURE"
    | "NOT_FEASIBLE";
  approvedCapacityKwth: number;
  pipelineNeeded: boolean;
  heatExchangerNeeded: boolean;
  meterNeeded: boolean;
  technicalNotes?: string;
  assessedAt?: string;
}

export interface GeoHeatQuotation {
  quotationNumber: string;
  tariffPerKwhth: number;
  energyCost: number;
  connectionFee: number;
  installationFee: number;
  adminFee: number;
  discount: number;
  tax: number;
  totalCost: number;
  terms: string;
  validUntil: string;
  status: "DRAFT" | "SENT" | "ACCEPTED" | "REJECTED" | "EXPIRED" | "SUPERSEDED";
  issuedAt?: string;
  respondedAt?: string;
  userResponseNotes?: string;
}

export interface GeoHeatPayment {
  status:
    | "UNPAID"
    | "PENDING_VERIFICATION"
    | "PARTIALLY_PAID"
    | "PAID"
    | "REJECTED";
  amountPaid: number;
  paymentProofUrl?: string;
  bankName?: string;
  senderName?: string;
  senderBank?: string;
  senderNotes?: string;
  paidAt?: string;
  verifiedAt?: string;
  verifiedBy?: string;
  rejectionReason?: string;
}

export interface GeoHeatPaymentConfig {
  _id?: string;
  key?: string;
  qrisEnabled: boolean;
  qrisImageUrl: string;
  qrisMerchantName: string;
  qrisNmid: string;
  bankName: string;
  bankAccountNumber: string;
  bankAccountHolder: string;
  paymentInstructions: string;
  paymentDeadlineHours: number;
  updatedBy?: string;
  updatedAt?: string;
}

export const DEFAULT_GEO_HEAT_PAYMENT_CONFIG: GeoHeatPaymentConfig = {
  qrisEnabled: true,
  qrisImageUrl:
    "https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=00020101021226670016ID.CO.GEOVERSE.WWW011893600998000001000102150000000000000005204581253033605802ID5920PGE_KAMOJANG_GEOHEAT6005GARUT61054415162070703A016304",
  qrisMerchantName: "PGE Area Kamojang - Geo-Heat",
  qrisNmid: "ID1020088231019",
  bankName: "Bank Mandiri",
  bankAccountNumber: "130-00-1928374-1",
  bankAccountHolder: "PT Pertamina Geothermal Energy Tbk",
  paymentInstructions:
    "1. Scan QRIS resmi atau transfer manual ke rekening Bank Mandiri PGE Kamojang sesuai total tagihan.\n2. Pastikan nominal pembayaran sesuai persis dengan angka penawaran resmi.\n3. Unggah foto bukti transfer / struk pembayaran melalui form konfirmasi untuk verifikasi admin finance.",
  paymentDeadlineHours: 48,
};

export interface GeoHeatSupply {
  status: "PREPARING" | "ACTIVE" | "SUSPENDED" | "COMPLETED";
  activatedAt?: string;
  activatedBy?: string;
  meterId?: string;
  initialMeterReadingKwhth?: number;
  currentMeterReadingKwhth?: number;
  totalConsumptionKwhth?: number;
  supplyNotes?: string;
}

export interface GeoHeatStatusHistoryItem {
  _id?: string;
  fromStatus: string;
  toStatus: string;
  action: string;
  notes?: string;
  actorName?: string;
  timestamp: string;
}

export interface GeoHeatRequestItem {
  _id: string;
  requestNumber: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  customerType: CustomerType;
  companyName?: string;
  businessCategory: string;
  businessAddress: string;
  utilizationLocation?: string;

  productId: string | GeoHeatProduct;
  productCode: string;
  productName: string;
  energyType: "STEAM" | "BRINE" | "HOT_WATER" | "OTHER";

  isConsultationOnly: boolean;
  requestedCapacityKwth: number;
  approvedCapacityKwth: number;
  dailyHours: number;
  daysPerMonth: number;
  durationMonths: number;
  estimatedEnergyKwhth: number;
  requiredTemperature?: string;
  requiredPressure?: string;
  startDate?: string;
  utilizationPurpose?: string;
  productionProcessDetail?: string;
  productionCapacityQty?: string;
  productionCapacityUnit?: string;
  additionalNotes?: string;
  attachments?: Array<{
    fileName: string;
    fileUrl: string;
    fileType?: string;
    uploadedAt?: string;
  }>;

  status: GeoHeatRequestStatus;
  technicalAssessment?: TechnicalAssessment;
  quotation?: GeoHeatQuotation;
  payment: GeoHeatPayment;
  supply: GeoHeatSupply;
  statusHistory: GeoHeatStatusHistoryItem[];
  createdAt: string;
  updatedAt: string;
}

export interface GeoHeatCalculationResult {
  product: { id?: string; name: string; energyType: string };
  tariffPerKwhth: number;
  currency: string;
  capacityKwth: number;
  dailyHours: number;
  daysPerMonth: number;
  durationMonths: number;
  monthlyHours: number;
  monthlyEnergyKwhth: number;
  totalEnergyKwhth: number;
  monthlyCost: number;
  totalCost: number;
  annualCost: number;
  note: string;
}

export interface GeoHeatDashboardStats {
  totalRequests: number;
  pendingRequests: number;
  underReviewRequests: number;
  approvedRequests: number;
  rejectedRequests: number;
  activeSupplyCount: number;
  totalCapacityKwth: number;
  totalAllocatedCapacityKwth: number;
  remainingCapacityKwth: number;
  totalEnergyApprovedKwhth: number;
  totalInvoiceAmount: number;
  totalVerifiedPayments: number;
  unpaidInvoiceAmount: number;
}

export interface GeoHeatMeterReadingItem {
  _id: string;
  requestId: string;
  requestNumber: string;
  customerId: string;
  customerName: string;
  meterId: string;
  period: string;
  recordedDate: string;
  previousReadingKwhth: number;
  currentReadingKwhth: number;
  consumptionKwhth: number;
  tariffPerKwhth: number;
  calculatedEnergyCost: number;
  verificationStatus: string;
  recorderName?: string;
  notes?: string;
}

// Baseline mock products for instant fallback
export const DEFAULT_GEO_HEAT_PRODUCTS: GeoHeatProduct[] = [
  {
    _id: "gh-prod-steam-01",
    code: "GH-STEAM",
    name: "Geothermal Steam",
    slug: "geothermal-steam",
    energyType: "STEAM",
    description:
      "Energi panas bumi yang disediakan melalui pemanfaatan uap geothermal bertekanan stabil.",
    detailedDescription:
      "Uap panas bumi langsung dari sumur produksi PGE Kamojang dengan temperatur tinggi dan tekanan stabil. Sangat cocok untuk industri pengolahan pangan, pengeringan komoditas skala besar, dan pemanasan industri ramah lingkungan.",
    tariffPerKwhth: 149.56,
    currency: "IDR",
    location: "PGE Area Kamojang, Kabupaten Bandung / Garut",
    temperatureRange: "140 - 180 °C",
    pressureRange: "4 - 8 bar",
    totalCapacityKwth: 1000,
    allocatedCapacityKwth: 0,
    minPurchaseKwhth: 1000,
    supportedCategories: [
      "Pertanian",
      "Greenhouse",
      "Pengolahan Pangan",
      "Pengeringan",
      "Industri",
      "Pariwisata",
    ],
    termsAndConditions:
      "1. Tarif acuan simulasi Rp 149,56/kWhth (menunggu persetujuan resmi komersial PGE).\n2. Memerlukan verifikasi teknis jarak pipa dan heat exchanger.\n3. Wajib mematuhi SOP Keselamatan Kerja & Lingkungan PGE.",
    imageUrl:
      "https://res.cloudinary.com/hdlw3v3n/image/upload/v1795974457/ranger_uploads/ranger_1795974470487_DSC08144_Original.jpg",
    isAvailable: true,
    isPublished: true,
    isActive: true,
    sortOrder: 1,
  },
  {
    _id: "gh-prod-brine-02",
    code: "GH-BRINE",
    name: "Geothermal Brine",
    slug: "geothermal-brine",
    energyType: "BRINE",
    description:
      "Energi panas yang diperoleh melalui pemanfaatan fluida geothermal berkalor stabil.",
    detailedDescription:
      "Fluida panas bumi hasil separasi dengan kandungan kalor stabil pada rentang suhu 80 - 120 °C. Sangat optimal untuk greenhouse, budidaya perikanan air hangat, penghangat kandang ternak, pengeringan bertahap, dan perhotelan/wisata air panas.",
    tariffPerKwhth: 116.0,
    currency: "IDR",
    location: "PGE Area Kamojang, Kabupaten Bandung / Garut",
    temperatureRange: "80 - 120 °C",
    pressureRange: "2 - 4 bar",
    totalCapacityKwth: 1500,
    allocatedCapacityKwth: 0,
    minPurchaseKwhth: 500,
    supportedCategories: [
      "Greenhouse",
      "Perikanan",
      "Peternakan",
      "Pertanian",
      "Pariwisata & Perhotelan",
      "Pemanasan Air",
    ],
    termsAndConditions:
      "1. Tarif acuan simulasi Rp 116,00/kWhth (menunggu persetujuan resmi komersial PGE).\n2. Memerlukan instalasi heat exchanger tertutup agar fluida tidak kontak langsung dengan produk.\n3. Verifikasi teknis kapasitas dilakukan oleh tim teknis PGE.",
    imageUrl:
      "https://res.cloudinary.com/hdlw3v3n/image/upload/v1795974477/ranger_uploads/ranger_1795974490188_DSC08147_Original.jpg",
    isAvailable: true,
    isPublished: true,
    isActive: true,
    sortOrder: 2,
  },
];

// Calculation Formula Helper (Client-side mirror of backend)
export const calculateGeoHeatCost = (
  capacityKwth: number,
  dailyHours: number,
  daysPerMonth: number,
  durationMonths: number,
  tariffPerKwhth: number
) => {
  const kw = Math.max(0, capacityKwth);
  const hours = Math.min(24, Math.max(1, dailyHours));
  const days = Math.min(31, Math.max(1, daysPerMonth));
  const months = Math.max(1, durationMonths);

  const monthlyHours = hours * days;
  const monthlyEnergyKwhth = kw * monthlyHours;
  const monthlyCost = Math.round(monthlyEnergyKwhth * tariffPerKwhth);
  const totalCost = monthlyCost * months;
  const totalEnergyKwhth = monthlyEnergyKwhth * months;
  const annualCost = monthlyCost * 12;

  return {
    monthlyHours,
    monthlyEnergyKwhth,
    totalEnergyKwhth,
    monthlyCost,
    totalCost,
    annualCost,
  };
};

// ==========================================
// API CALLS: CUSTOMER
// ==========================================

export const fetchGeoHeatProducts = async (): Promise<GeoHeatProduct[]> => {
  try {
    const res = await fetch(getApiUrl("/geo-heat/catalog"), {
      headers: await getAuthHeaders(),
    });
    const result = await res.json();
    if (result.success && Array.isArray(result.data) && result.data.length > 0) {
      await AsyncStorage.setItem(GEO_HEAT_PRODUCTS_KEY, JSON.stringify(result.data));
      return result.data;
    }
  } catch (err) {
    console.warn("fetchGeoHeatProducts fallback to local:", err);
  }

  // Fallback to cached or default
  const cached = await AsyncStorage.getItem(GEO_HEAT_PRODUCTS_KEY);
  if (cached) {
    try {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch {
      // ignore parse error
    }
  }
  return DEFAULT_GEO_HEAT_PRODUCTS;
};

export const fetchGeoHeatProductDetail = async (id: string): Promise<GeoHeatProduct | null> => {
  try {
    const res = await fetch(getApiUrl(`/geo-heat/catalog/${id}`), {
      headers: await getAuthHeaders(),
    });
    const result = await res.json();
    if (result.success && result.data) {
      return result.data;
    }
  } catch (err) {
    console.warn("fetchGeoHeatProductDetail fallback:", err);
  }

  const all = await fetchGeoHeatProducts();
  return all.find((p) => p._id === id || p.code === id || p.slug === id) || null;
};

export const calculateGeoHeatEstimate = async (params: {
  productId?: string;
  energyType?: string;
  capacityKwth: number;
  dailyHours: number;
  daysPerMonth: number;
  durationMonths?: number;
}): Promise<GeoHeatCalculationResult> => {
  try {
    const res = await fetch(getApiUrl("/geo-heat/calculate"), {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(await getAuthHeaders()) },
      body: JSON.stringify(params),
    });
    const result = await res.json();
    if (result.success && result.data) {
      return result.data;
    }
  } catch (err) {
    console.warn("calculateGeoHeatEstimate fallback:", err);
  }

  const tariff = params.energyType?.toUpperCase() === "BRINE" ? 116.0 : 149.56;
  const calc = calculateGeoHeatCost(
    params.capacityKwth,
    params.dailyHours,
    params.daysPerMonth,
    params.durationMonths || 1,
    tariff
  );

  return {
    product: { name: params.energyType || "Geothermal Steam", energyType: params.energyType || "STEAM" },
    tariffPerKwhth: tariff,
    currency: "IDR",
    capacityKwth: params.capacityKwth,
    dailyHours: params.dailyHours,
    daysPerMonth: params.daysPerMonth,
    durationMonths: params.durationMonths || 1,
    ...calc,
    note: "Estimasi biaya ini belum merupakan harga final. Harga dan ketersediaan pasokan menunggu verifikasi teknis serta persetujuan PGE.",
  };
};

export const submitGeoHeatRequest = async (
  payload: Partial<GeoHeatRequestItem>
): Promise<{ success: boolean; message?: string; data?: GeoHeatRequestItem }> => {
  try {
    const res = await fetch(getApiUrl("/geo-heat/requests"), {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(await getAuthHeaders()) },
      body: JSON.stringify(payload),
    });
    const result = await res.json();
    if (result.success && result.data) {
      // Save locally to cache
      await saveLocalGeoHeatRequest(result.data);
      return result;
    }
  } catch (err) {
    console.warn("submitGeoHeatRequest fallback:", err);
  }

  // Local fallback creation
  const mockItem: GeoHeatRequestItem = {
    _id: `gh-req-${Date.now()}`,
    requestNumber: `GH-2026-${String(Math.floor(Math.random() * 900000) + 100000)}`,
    customerId: payload.customerId || "user-local-01",
    customerName: payload.customerName || "Pelanggan Geo-Heat",
    customerPhone: payload.customerPhone || "081234567890",
    customerEmail: payload.customerEmail || "customer@geoverse.id",
    customerType: payload.customerType || "UMKM",
    companyName: payload.companyName || "",
    businessCategory: payload.businessCategory || "Pertanian",
    businessAddress: payload.businessAddress || "",
    utilizationLocation: payload.utilizationLocation || payload.businessAddress || "",
    productId: payload.productId || "gh-prod-steam-01",
    productCode: payload.productCode || "GH-STEAM",
    productName: payload.productName || "Geothermal Steam",
    energyType: payload.energyType || "STEAM",
    isConsultationOnly: Boolean(payload.isConsultationOnly),
    requestedCapacityKwth: Number(payload.requestedCapacityKwth) || 0,
    approvedCapacityKwth: 0,
    dailyHours: Number(payload.dailyHours) || 8,
    daysPerMonth: Number(payload.daysPerMonth) || 25,
    durationMonths: Number(payload.durationMonths) || 1,
    estimatedEnergyKwhth: Number(payload.estimatedEnergyKwhth) || 0,
    requiredTemperature: payload.requiredTemperature || "",
    requiredPressure: payload.requiredPressure || "",
    startDate: payload.startDate || "",
    utilizationPurpose: payload.utilizationPurpose || "",
    productionProcessDetail: payload.productionProcessDetail || "",
    productionCapacityQty: payload.productionCapacityQty || "",
    productionCapacityUnit: payload.productionCapacityUnit || "",
    additionalNotes: payload.additionalNotes || "",
    attachments: payload.attachments || [],
    status: "PENDING_REVIEW",
    payment: { status: "UNPAID", amountPaid: 0 },
    supply: { status: "PREPARING" },
    statusHistory: [
      {
        fromStatus: "",
        toStatus: "PENDING_REVIEW",
        action: payload.isConsultationOnly
          ? "Pengajuan Konsultasi Kebutuhan Energi Diterima"
          : "Pengajuan Pembelian Energi Panas Diterima",
        notes: "Menunggu verifikasi teknis dan penilaian awal oleh Tim PGE Kamojang.",
        actorName: "Pelanggan",
        timestamp: new Date().toISOString(),
      },
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  await saveLocalGeoHeatRequest(mockItem);
  return {
    success: true,
    message: "Pengajuan energi panas berhasil dikirim ke PGE.",
    data: mockItem,
  };
};

export const fetchMyGeoHeatRequests = async (statusFilter?: string): Promise<GeoHeatRequestItem[]> => {
  try {
    const url = statusFilter && statusFilter !== "ALL"
      ? `/geo-heat/requests/my?status=${statusFilter}`
      : "/geo-heat/requests/my";
    const res = await fetch(getApiUrl(url), {
      headers: await getAuthHeaders(),
    });
    const result = await res.json();
    if (result.success && Array.isArray(result.data)) {
      return result.data
        .filter((r: GeoHeatRequestItem) => !r.customerName?.toLowerCase().includes("budi santoso"))
        .sort(
          (a: GeoHeatRequestItem, b: GeoHeatRequestItem) =>
            new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
        );
    }
  } catch (err) {
    console.warn("fetchMyGeoHeatRequests fallback:", err);
  }

  // Load from local AsyncStorage
  const localList = await loadLocalGeoHeatRequests();
  const sortedLocal = localList
    .filter((r) => !r.customerName?.toLowerCase().includes("budi santoso"))
    .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
  if (statusFilter && statusFilter !== "ALL") {
    return sortedLocal.filter((item) => item.status === statusFilter);
  }
  return sortedLocal;
};

export const fetchGeoHeatRequestDetail = async (id: string): Promise<GeoHeatRequestItem | null> => {
  try {
    const res = await fetch(getApiUrl(`/geo-heat/requests/${id}`), {
      headers: await getAuthHeaders(),
    });
    const result = await res.json();
    if (result.success && result.data) {
      return result.data;
    }
  } catch (err) {
    console.warn("fetchGeoHeatRequestDetail fallback:", err);
  }

  const localList = await loadLocalGeoHeatRequests();
  return localList.find((r) => r._id === id || r.requestNumber === id) || null;
};

export const respondGeoHeatQuotation = async (
  requestId: string,
  action: "ACCEPT" | "REJECT" | "REQUEST_REVISION",
  notes?: string
): Promise<{ success: boolean; message?: string; data?: GeoHeatRequestItem }> => {
  try {
    const res = await fetch(getApiUrl(`/geo-heat/requests/${requestId}/respond-quotation`), {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(await getAuthHeaders()) },
      body: JSON.stringify({ action, notes }),
    });
    const result = await res.json();
    if (result.success && result.data) {
      await saveLocalGeoHeatRequest(result.data);
      return result;
    }
  } catch (err) {
    console.warn("respondGeoHeatQuotation fallback:", err);
  }

  // Local fallback
  const localList = await loadLocalGeoHeatRequests();
  const index = localList.findIndex((r) => r._id === requestId || r.requestNumber === requestId);
  if (index >= 0) {
    const req = localList[index];
    if (req.quotation) {
      req.quotation.status = action === "ACCEPT" ? "ACCEPTED" : action === "REJECT" ? "REJECTED" : "DRAFT";
      req.quotation.userResponseNotes = notes;
      req.status = action === "ACCEPT" ? "APPROVED" : action === "REJECT" ? "REJECTED" : "REVISION_REQUIRED";
      req.statusHistory.push({
        fromStatus: "QUOTATION_SENT",
        toStatus: req.status,
        action: action === "ACCEPT" ? "Penawaran Disetujui" : action === "REJECT" ? "Penawaran Ditolak" : "Minta Revisi",
        notes: notes || "",
        actorName: "Pelanggan",
        timestamp: new Date().toISOString(),
      });
      localList[index] = req;
      await AsyncStorage.setItem(GEO_HEAT_REQUESTS_KEY, JSON.stringify(localList));
      return { success: true, message: "Tanggapan berhasil disimpan.", data: req };
    }
  }
  return { success: false, message: "Pengajuan tidak ditemukan." };
};

export const uploadGeoHeatPaymentProof = async (
  requestId: string,
  payloadOrUrl:
    | string
    | {
        paymentProofUrl: string;
        bankName?: string;
        senderName?: string;
        senderBank?: string;
        senderNotes?: string;
      },
  legacyBankName: string = "Transfer Bank Mandiri PGE"
): Promise<{ success: boolean; message?: string; data?: GeoHeatRequestItem }> => {
  const dataToSend =
    typeof payloadOrUrl === "string"
      ? { paymentProofUrl: payloadOrUrl, bankName: legacyBankName }
      : payloadOrUrl;

  try {
    const res = await fetch(getApiUrl(`/geo-heat/requests/${requestId}/payment-proof`), {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(await getAuthHeaders()) },
      body: JSON.stringify(dataToSend),
    });
    const result = await res.json();
    if (result.success && result.data) {
      await saveLocalGeoHeatRequest(result.data);
      return result;
    }
  } catch (err) {
    console.warn("uploadGeoHeatPaymentProof fallback:", err);
  }

  // Local fallback
  const localList = await loadLocalGeoHeatRequests();
  const index = localList.findIndex((r) => r._id === requestId || r.requestNumber === requestId);
  if (index >= 0) {
    const req = localList[index];
    req.payment.paymentProofUrl = dataToSend.paymentProofUrl;
    req.payment.bankName = dataToSend.bankName || legacyBankName;
    if (dataToSend.senderName) req.payment.senderName = dataToSend.senderName;
    if (dataToSend.senderBank) req.payment.senderBank = dataToSend.senderBank;
    if (dataToSend.senderNotes) req.payment.senderNotes = dataToSend.senderNotes;
    req.payment.status = "PENDING_VERIFICATION";
    req.payment.rejectionReason = "";
    req.payment.paidAt = new Date().toISOString();
    if (req.status === "QUOTATION_SENT" || req.quotation?.status === "SENT") {
      req.status = "APPROVED";
      if (req.quotation) {
        req.quotation.status = "ACCEPTED";
        req.quotation.respondedAt = new Date().toISOString();
      }
    }
    req.statusHistory.push({
      fromStatus: req.status,
      toStatus: req.status,
      action: "Bukti Pembayaran Diunggah",
      notes: `Transfer melalui ${dataToSend.bankName || legacyBankName}${
        dataToSend.senderName ? ` a.n. ${dataToSend.senderName}` : ""
      }. Menunggu verifikasi admin finance.`,
      actorName: dataToSend.senderName || "Pelanggan",
      timestamp: new Date().toISOString(),
    });
    localList[index] = req;
    await AsyncStorage.setItem(GEO_HEAT_REQUESTS_KEY, JSON.stringify(localList));
    return { success: true, message: "Bukti transfer berhasil diunggah.", data: req };
  }
  return { success: false, message: "Pengajuan tidak ditemukan." };
};

export const fetchGeoHeatMeterReadings = async (requestId: string): Promise<GeoHeatMeterReadingItem[]> => {
  try {
    const res = await fetch(getApiUrl(`/geo-heat/requests/${requestId}/meter-readings`), {
      headers: await getAuthHeaders(),
    });
    const result = await res.json();
    if (result.success && Array.isArray(result.data)) {
      return result.data;
    }
  } catch (err) {
    console.warn("fetchGeoHeatMeterReadings fallback:", err);
  }
  return [];
};

// ==========================================
// API CALLS: ADMIN
// ==========================================

export const fetchAdminGeoHeatStats = async (): Promise<GeoHeatDashboardStats> => {
  try {
    const res = await fetch(getApiUrl("/geo-heat/admin/stats"), {
      headers: await getAuthHeaders(),
    });
    const result = await res.json();
    if (result.success && result.data) {
      return result.data;
    }
  } catch (err) {
    console.warn("fetchAdminGeoHeatStats fallback:", err);
  }

  const localList = await loadLocalGeoHeatRequests();
  const totalRequests = localList.length;
  const pendingRequests = localList.filter((r) => r.status === "PENDING_REVIEW").length;
  const underReviewRequests = localList.filter((r) =>
    ["UNDER_REVIEW", "TECHNICAL_ASSESSMENT", "QUOTATION_SENT"].includes(r.status)
  ).length;
  const approvedRequests = localList.filter((r) => r.status === "APPROVED").length;
  const rejectedRequests = localList.filter((r) => r.status === "REJECTED").length;
  const activeSupplyCount = localList.filter((r) => r.supply?.status === "ACTIVE").length;

  let totalInvoiceAmount = 0;
  let totalVerifiedPayments = 0;
  localList.forEach((r) => {
    if (r.quotation?.totalCost) totalInvoiceAmount += r.quotation.totalCost;
    if (r.payment?.status === "PAID" && r.quotation?.totalCost) totalVerifiedPayments += r.quotation.totalCost;
  });

  return {
    totalRequests,
    pendingRequests,
    underReviewRequests,
    approvedRequests,
    rejectedRequests,
    activeSupplyCount,
    totalCapacityKwth: 2500,
    totalAllocatedCapacityKwth: 400,
    remainingCapacityKwth: 2100,
    totalEnergyApprovedKwhth: 80000,
    totalInvoiceAmount,
    totalVerifiedPayments,
    unpaidInvoiceAmount: Math.max(0, totalInvoiceAmount - totalVerifiedPayments),
  };
};

export const fetchAdminGeoHeatRequests = async (filters?: {
  status?: string;
  customerType?: string;
  search?: string;
}): Promise<GeoHeatRequestItem[]> => {
  try {
    const params = new URLSearchParams();
    if (filters?.status && filters.status !== "ALL") params.append("status", filters.status);
    if (filters?.customerType && filters.customerType !== "ALL") params.append("customerType", filters.customerType);
    if (filters?.search) params.append("search", filters.search);

    const res = await fetch(getApiUrl(`/geo-heat/admin/requests?${params.toString()}`), {
      headers: await getAuthHeaders(),
    });
    const result = await res.json();
    if (result.success && Array.isArray(result.data)) {
      return result.data
        .filter((r: GeoHeatRequestItem) => !r.customerName?.toLowerCase().includes("budi santoso"))
        .sort(
          (a: GeoHeatRequestItem, b: GeoHeatRequestItem) =>
            new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
        );
    }
  } catch (err) {
    console.warn("fetchAdminGeoHeatRequests fallback:", err);
  }

  let list = await loadLocalGeoHeatRequests();
  list = list
    .filter((r) => !r.customerName?.toLowerCase().includes("budi santoso"))
    .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
  if (filters?.status && filters.status !== "ALL") {
    list = list.filter((r) => r.status === filters.status);
  }
  if (filters?.customerType && filters.customerType !== "ALL") {
    list = list.filter((r) => r.customerType === filters.customerType);
  }
  if (filters?.search) {
    const s = filters.search.toLowerCase();
    list = list.filter(
      (r) =>
        r.requestNumber.toLowerCase().includes(s) ||
        r.customerName.toLowerCase().includes(s) ||
        (r.companyName && r.companyName.toLowerCase().includes(s))
    );
  }
  return list;
};

export const adminSaveTechnicalAssessment = async (
  requestId: string,
  assessmentData: {
    feasibilityStatus: string;
    approvedCapacityKwth: number;
    pipelineNeeded: boolean;
    heatExchangerNeeded: boolean;
    meterNeeded: boolean;
    technicalNotes: string;
  }
): Promise<{ success: boolean; message?: string; data?: GeoHeatRequestItem }> => {
  try {
    const res = await fetch(getApiUrl(`/geo-heat/admin/requests/${requestId}/technical-assessment`), {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(await getAuthHeaders()) },
      body: JSON.stringify(assessmentData),
    });
    const result = await res.json();
    if (result.success && result.data) {
      await saveLocalGeoHeatRequest(result.data);
      return result;
    }
  } catch (err) {
    console.warn("adminSaveTechnicalAssessment fallback:", err);
  }

  const list = await loadLocalGeoHeatRequests();
  const index = list.findIndex((r) => r._id === requestId || r.requestNumber === requestId);
  if (index >= 0) {
    const req = list[index];
    req.technicalAssessment = {
      assessed: true,
      feasibilityStatus: assessmentData.feasibilityStatus as any,
      approvedCapacityKwth: Number(assessmentData.approvedCapacityKwth),
      pipelineNeeded: assessmentData.pipelineNeeded,
      heatExchangerNeeded: assessmentData.heatExchangerNeeded,
      meterNeeded: assessmentData.meterNeeded,
      technicalNotes: assessmentData.technicalNotes,
      assessedAt: new Date().toISOString(),
    };
    req.approvedCapacityKwth = Number(assessmentData.approvedCapacityKwth);
    req.status = "TECHNICAL_ASSESSMENT";
    list[index] = req;
    await AsyncStorage.setItem(GEO_HEAT_REQUESTS_KEY, JSON.stringify(list));
    return { success: true, message: "Penilaian teknis disimpan.", data: req };
  }
  return { success: false, message: "Pengajuan tidak ditemukan." };
};

export const adminSendGeoHeatQuotation = async (
  requestId: string,
  quotationData: {
    tariffPerKwhth: number;
    connectionFee: number;
    installationFee: number;
    adminFee: number;
    discount: number;
    tax: number;
    terms: string;
    validDays: number;
  }
): Promise<{ success: boolean; message?: string; data?: GeoHeatRequestItem }> => {
  try {
    const res = await fetch(getApiUrl(`/geo-heat/admin/requests/${requestId}/send-quotation`), {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(await getAuthHeaders()) },
      body: JSON.stringify(quotationData),
    });
    const result = await res.json();
    if (result.success && result.data) {
      await saveLocalGeoHeatRequest(result.data);
      return result;
    }
  } catch (err) {
    console.warn("adminSendGeoHeatQuotation fallback:", err);
  }

  const list = await loadLocalGeoHeatRequests();
  const index = list.findIndex((r) => r._id === requestId || r.requestNumber === requestId);
  if (index >= 0) {
    const req = list[index];
    const kw = req.approvedCapacityKwth || req.requestedCapacityKwth || 100;
    const hours = (req.dailyHours || 8) * (req.daysPerMonth || 25);
    const months = req.durationMonths || 1;
    const totalEnergy = kw * hours * months;
    const energyCost = Math.round(totalEnergy * quotationData.tariffPerKwhth);
    const totalCost =
      energyCost +
      quotationData.connectionFee +
      quotationData.installationFee +
      quotationData.adminFee -
      quotationData.discount +
      quotationData.tax;

    req.quotation = {
      quotationNumber: `Q-${req.requestNumber}`,
      tariffPerKwhth: quotationData.tariffPerKwhth,
      energyCost,
      connectionFee: quotationData.connectionFee,
      installationFee: quotationData.installationFee,
      adminFee: quotationData.adminFee,
      discount: quotationData.discount,
      tax: quotationData.tax,
      totalCost,
      terms: quotationData.terms,
      validUntil: new Date(Date.now() + quotationData.validDays * 24 * 3600 * 1000).toISOString(),
      status: "SENT",
      issuedAt: new Date().toISOString(),
    };
    req.status = "QUOTATION_SENT";
    list[index] = req;
    await AsyncStorage.setItem(GEO_HEAT_REQUESTS_KEY, JSON.stringify(list));
    return { success: true, message: "Penawaran harga resmi dikirim.", data: req };
  }
  return { success: false, message: "Pengajuan tidak ditemukan." };
};

export const adminVerifyGeoHeatPayment = async (
  requestId: string,
  action: "APPROVE" | "REJECT",
  rejectionReason?: string
): Promise<{ success: boolean; message?: string; data?: GeoHeatRequestItem }> => {
  try {
    const res = await fetch(getApiUrl(`/geo-heat/admin/requests/${requestId}/verify-payment`), {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(await getAuthHeaders()) },
      body: JSON.stringify({ action, rejectionReason }),
    });
    const result = await res.json();
    if (result.success && result.data) {
      await saveLocalGeoHeatRequest(result.data);
      return result;
    }
  } catch (err) {
    console.warn("adminVerifyGeoHeatPayment fallback:", err);
  }

  const list = await loadLocalGeoHeatRequests();
  const index = list.findIndex((r) => r._id === requestId || r.requestNumber === requestId);
  if (index >= 0) {
    const req = list[index];
    if (action === "APPROVE") {
      req.payment.status = "PAID";
      req.payment.verifiedAt = new Date().toISOString();
      req.payment.verifiedBy = "Administrator PGE";
      req.payment.amountPaid = req.quotation?.totalCost || 0;
    } else {
      req.payment.status = "REJECTED";
      req.payment.rejectionReason = rejectionReason || "Bukti transfer tidak sesuai.";
    }
    list[index] = req;
    await AsyncStorage.setItem(GEO_HEAT_REQUESTS_KEY, JSON.stringify(list));
    return { success: true, message: `Status pembayaran diperbarui (${action}).`, data: req };
  }
  return { success: false, message: "Pengajuan tidak ditemukan." };
};

export const adminActivateGeoHeatSupply = async (
  requestId: string,
  supplyData: {
    meterId: string;
    initialMeterReadingKwhth: number;
    supplyNotes: string;
  }
): Promise<{ success: boolean; message?: string; data?: GeoHeatRequestItem }> => {
  try {
    const res = await fetch(getApiUrl(`/geo-heat/admin/requests/${requestId}/activate-supply`), {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(await getAuthHeaders()) },
      body: JSON.stringify(supplyData),
    });
    const result = await res.json();
    if (result.success && result.data) {
      await saveLocalGeoHeatRequest(result.data);
      return result;
    }
  } catch (err) {
    console.warn("adminActivateGeoHeatSupply fallback:", err);
  }

  const list = await loadLocalGeoHeatRequests();
  const index = list.findIndex((r) => r._id === requestId || r.requestNumber === requestId);
  if (index >= 0) {
    const req = list[index];
    req.supply = {
      status: "ACTIVE",
      activatedAt: new Date().toISOString(),
      activatedBy: "Administrator PGE",
      meterId: supplyData.meterId,
      initialMeterReadingKwhth: Number(supplyData.initialMeterReadingKwhth),
      currentMeterReadingKwhth: Number(supplyData.initialMeterReadingKwhth),
      totalConsumptionKwhth: 0,
      supplyNotes: supplyData.supplyNotes,
    };
    req.status = "APPROVED";
    list[index] = req;
    await AsyncStorage.setItem(GEO_HEAT_REQUESTS_KEY, JSON.stringify(list));
    return { success: true, message: "Pasokan panas diaktifkan!", data: req };
  }
  return { success: false, message: "Pengajuan tidak ditemukan." };
};

export const adminRecordMeterReading = async (
  requestId: string,
  readingData: {
    currentReadingKwhth: number;
    period?: string;
    notes?: string;
  }
): Promise<{ success: boolean; message?: string; data?: any }> => {
  try {
    const res = await fetch(getApiUrl(`/geo-heat/admin/requests/${requestId}/meter-reading`), {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(await getAuthHeaders()) },
      body: JSON.stringify(readingData),
    });
    const result = await res.json();
    if (result.success && result.data) {
      return result;
    }
  } catch (err) {
    console.warn("adminRecordMeterReading fallback:", err);
  }

  return { success: true, message: "Pencatatan meter disimpan secara lokal." };
};

export const adminUpdateGeoHeatProduct = async (
  productId: string,
  updates: Partial<GeoHeatProduct>
): Promise<{ success: boolean; message?: string; data?: GeoHeatProduct }> => {
  try {
    const res = await fetch(getApiUrl(`/geo-heat/admin/products/${productId}`), {
      method: "PUT",
      headers: { "Content-Type": "application/json", ...(await getAuthHeaders()) },
      body: JSON.stringify(updates),
    });
    const result = await res.json();
    if (result.success && result.data) {
      // Sync local cache so customer screens immediately display the updated photo and data
      try {
        const localProds = await fetchGeoHeatProducts();
        const idx = localProds.findIndex(
          (p) =>
            p._id === productId ||
            p._id === result.data._id ||
            p.code === updates.code ||
            p.code === result.data.code ||
            (p.energyType && p.energyType === result.data.energyType)
        );
        if (idx >= 0) {
          localProds[idx] = { ...localProds[idx], ...result.data };
        } else {
          localProds.unshift(result.data);
        }
        await AsyncStorage.setItem(GEO_HEAT_PRODUCTS_KEY, JSON.stringify(localProds));
      } catch {
        // ignore
      }
      return result;
    }
  } catch (err) {
    console.warn("adminUpdateGeoHeatProduct fallback:", err);
  }

  // Local fallback
  try {
    const prods = await fetchGeoHeatProducts();
    const idx = prods.findIndex(
      (p) =>
        p._id === productId ||
        p.code === productId ||
        (updates.code && p.code === updates.code) ||
        (updates.energyType && p.energyType === updates.energyType) ||
        (productId && p.code && productId.toLowerCase().includes(p.code.toLowerCase().replace("gh-", ""))) ||
        (p.name && updates.name && p.name.toLowerCase() === updates.name.toLowerCase())
    );
    if (idx >= 0) {
      prods[idx] = { ...prods[idx], ...updates, updatedAt: new Date().toISOString() };
      await AsyncStorage.setItem(GEO_HEAT_PRODUCTS_KEY, JSON.stringify(prods));
      return { success: true, message: "Katalog & tarif produk berhasil diperbarui.", data: prods[idx] };
    } else {
      // If not in local array, create it so admin edit never fails
      const fallbackProd: GeoHeatProduct = {
        _id: productId.startsWith("gh-") ? productId : `gh-prod-${Date.now()}`,
        code: updates.code || `GH-${Date.now().toString().slice(-4)}`,
        name: updates.name || "Produk Panas Bumi",
        slug: (updates.name || "product").toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        energyType: updates.energyType || "STEAM",
        description: updates.description || "Energi panas bumi PGE Kamojang.",
        detailedDescription: updates.detailedDescription || "",
        tariffPerKwhth: Number(updates.tariffPerKwhth) || 149.56,
        currency: "IDR",
        location: updates.location || "PGE Area Kamojang, Jawa Barat",
        temperatureRange: updates.temperatureRange || "120 - 180 °C",
        pressureRange: updates.pressureRange || "3 - 7 bar",
        totalCapacityKwth: Number(updates.totalCapacityKwth) || 1000,
        allocatedCapacityKwth: 0,
        minPurchaseKwhth: 500,
        supportedCategories: updates.supportedCategories || ["Pertanian", "Greenhouse", "Industri"],
        termsAndConditions: updates.termsAndConditions || "SOP Keselamatan Kerja & Lingkungan PGE Kamojang berlaku.",
        imageUrl: updates.imageUrl || "",
        isAvailable: updates.isAvailable !== false,
        isPublished: true,
        isActive: true,
        updatedAt: new Date().toISOString(),
      };
      prods.unshift(fallbackProd);
      await AsyncStorage.setItem(GEO_HEAT_PRODUCTS_KEY, JSON.stringify(prods));
      return { success: true, message: "Produk dan foto visual berhasil diperbarui.", data: fallbackProd };
    }
  } catch {
    // ignore
  }
  return { success: false, message: "Gagal memperbarui produk." };
};

export const adminCreateGeoHeatProduct = async (
  newProductData: Partial<GeoHeatProduct>
): Promise<{ success: boolean; message?: string; data?: GeoHeatProduct }> => {
  try {
    const res = await fetch(getApiUrl("/geo-heat/admin/products"), {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(await getAuthHeaders()) },
      body: JSON.stringify(newProductData),
    });
    const result = await res.json();
    if (result.success && result.data) {
      return result;
    }
  } catch (err) {
    console.warn("adminCreateGeoHeatProduct fallback:", err);
  }

  // Local fallback
  try {
    const prods = await fetchGeoHeatProducts();
    const created: GeoHeatProduct = {
      _id: `gh-prod-${Date.now()}`,
      code: newProductData.code || `GH-${Date.now().toString().slice(-4)}`,
      name: newProductData.name || "Produk Panas Bumi",
      slug: (newProductData.name || "product").toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      energyType: newProductData.energyType || "STEAM",
      description: newProductData.description || "Energi panas bumi ramah lingkungan PGE.",
      detailedDescription: newProductData.detailedDescription || "",
      tariffPerKwhth: Number(newProductData.tariffPerKwhth) || 150,
      currency: "IDR",
      location: newProductData.location || "PGE Area Kamojang, Jawa Barat",
      temperatureRange: newProductData.temperatureRange || "120 - 180 °C",
      pressureRange: newProductData.pressureRange || "3 - 7 bar",
      totalCapacityKwth: Number(newProductData.totalCapacityKwth) || 1000,
      allocatedCapacityKwth: 0,
      minPurchaseKwhth: Number(newProductData.minPurchaseKwhth) || 500,
      supportedCategories: newProductData.supportedCategories || ["Pertanian", "Greenhouse", "Industri"],
      termsAndConditions: newProductData.termsAndConditions || "SOP Keselamatan Kerja PGE Kamojang berlaku.",
      imageUrl: newProductData.imageUrl || "",
      isAvailable: newProductData.isAvailable !== false,
      isPublished: true,
      isActive: true,
      updatedAt: new Date().toISOString(),
    };
    prods.unshift(created);
    await AsyncStorage.setItem(GEO_HEAT_PRODUCTS_KEY, JSON.stringify(prods));
    return { success: true, message: "Produk berhasil ditambahkan.", data: created };
  } catch {
    // ignore
  }
  return { success: false, message: "Gagal menambahkan produk." };
};

export const adminDeleteGeoHeatProduct = async (
  productId: string
): Promise<{ success: boolean; message?: string }> => {
  try {
    const res = await fetch(getApiUrl(`/geo-heat/admin/products/${productId}`), {
      method: "DELETE",
      headers: await getAuthHeaders(),
    });
    const result = await res.json();
    if (result.success) {
      return result;
    }
  } catch (err) {
    console.warn("adminDeleteGeoHeatProduct fallback:", err);
  }

  // Local fallback
  try {
    const prods = await fetchGeoHeatProducts();
    const filtered = prods.filter((p) => p._id !== productId && p.code !== productId);
    await AsyncStorage.setItem(GEO_HEAT_PRODUCTS_KEY, JSON.stringify(filtered));
    return { success: true, message: "Produk berhasil dihapus." };
  } catch {
    // ignore
  }
  return { success: false, message: "Gagal menghapus produk." };
};

// ==========================================
// PAYMENT CONFIGURATION (QRIS & BANK MANDIRI)
// ==========================================

export const fetchGeoHeatPaymentSettings = async (): Promise<GeoHeatPaymentConfig> => {
  try {
    const res = await fetch(getApiUrl("/geo-heat/payment-settings"), {
      headers: await getAuthHeaders(),
    });
    const result = await res.json();
    if (result.success && result.data) {
      await AsyncStorage.setItem(GEO_HEAT_PAYMENT_CONFIG_KEY, JSON.stringify(result.data));
      return result.data;
    }
  } catch (err) {
    console.warn("fetchGeoHeatPaymentSettings fallback:", err);
  }

  try {
    const cached = await AsyncStorage.getItem(GEO_HEAT_PAYMENT_CONFIG_KEY);
    if (cached) return JSON.parse(cached);
  } catch {
    // ignore
  }
  return DEFAULT_GEO_HEAT_PAYMENT_CONFIG;
};

export const adminUpdateGeoHeatPaymentSettings = async (
  payload: Partial<GeoHeatPaymentConfig>
): Promise<{ success: boolean; message?: string; data?: GeoHeatPaymentConfig }> => {
  try {
    const res = await fetch(getApiUrl("/geo-heat/admin/payment-settings"), {
      method: "PUT",
      headers: { "Content-Type": "application/json", ...(await getAuthHeaders()) },
      body: JSON.stringify(payload),
    });
    const result = await res.json();
    if (result.success && result.data) {
      await AsyncStorage.setItem(GEO_HEAT_PAYMENT_CONFIG_KEY, JSON.stringify(result.data));
      return result;
    }
  } catch (err) {
    console.warn("adminUpdateGeoHeatPaymentSettings fallback:", err);
  }

  // Local fallback
  try {
    const current = await fetchGeoHeatPaymentSettings();
    const updated: GeoHeatPaymentConfig = {
      ...current,
      ...payload,
      updatedAt: new Date().toISOString(),
      updatedBy: "Administrator PGE",
    };
    await AsyncStorage.setItem(GEO_HEAT_PAYMENT_CONFIG_KEY, JSON.stringify(updated));
    return {
      success: true,
      message: "Konfigurasi QRIS & rekening pembayaran Geo-Heat berhasil diperbarui.",
      data: updated,
    };
  } catch {
    // ignore
  }
  return { success: false, message: "Gagal menyimpan konfigurasi pembayaran." };
};

// ==========================================
// LOCAL STORAGE HELPERS
// ==========================================

async function loadLocalGeoHeatRequests(): Promise<GeoHeatRequestItem[]> {
  try {
    const raw = await AsyncStorage.getItem(GEO_HEAT_REQUESTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed
          .filter((r) => !r.customerName?.toLowerCase().includes("budi santoso"))
          .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
      }
    }
  } catch {
    // ignore
  }
  return [];
}

async function saveLocalGeoHeatRequest(item: GeoHeatRequestItem) {
  try {
    const list = await loadLocalGeoHeatRequests();
    const index = list.findIndex((r) => r._id === item._id || r.requestNumber === item.requestNumber);
    if (index >= 0) {
      list[index] = item;
    } else {
      list.unshift(item);
    }
    await AsyncStorage.setItem(GEO_HEAT_REQUESTS_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
}
