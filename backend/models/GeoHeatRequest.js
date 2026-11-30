/**
 * GeoHeatRequest.js
 * Mongoose Schema for Geo-Heat Purchase & Technical Consultation Requests
 */

const mongoose = require("mongoose");

const statusHistorySchema = new mongoose.Schema(
  {
    fromStatus: { type: String, default: "" },
    toStatus: { type: String, required: true },
    action: { type: String, required: true },
    notes: { type: String, default: "" },
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    actorName: { type: String, default: "System" },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: true }
);

const geoHeatRequestSchema = new mongoose.Schema(
  {
    requestNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    }, // e.g. "GH-2026-000001"

    // 1. Customer Information
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    customerName: { type: String, required: true, trim: true },
    customerPhone: { type: String, required: true, trim: true },
    customerEmail: { type: String, required: true, trim: true },
    customerType: {
      type: String,
      enum: [
        "INDIVIDU",
        "UMKM",
        "KELOMPOK_TANI",
        "KELOMPOK_MASYARAKAT",
        "PERUSAHAAN",
        "INSTANSI",
      ],
      default: "UMKM",
    },
    companyName: { type: String, default: "" },
    businessCategory: { type: String, default: "Pertanian" },
    businessAddress: { type: String, default: "" },
    utilizationLocation: { type: String, default: "" },

    // 2. Product & Thermal Requirements
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "GeoHeatProduct",
      required: true,
    },
    productCode: { type: String, default: "GH-STEAM" },
    productName: { type: String, required: true },
    energyType: {
      type: String,
      enum: ["STEAM", "BRINE", "HOT_WATER", "OTHER"],
      default: "STEAM",
    },
    isConsultationOnly: {
      type: Boolean,
      default: false,
    }, // true when customer does not know kWth yet
    requestedCapacityKwth: {
      type: Number,
      default: 0,
    },
    approvedCapacityKwth: {
      type: Number,
      default: 0,
    },
    dailyHours: {
      type: Number,
      default: 8,
    },
    daysPerMonth: {
      type: Number,
      default: 25,
    },
    durationMonths: {
      type: Number,
      default: 1,
    },
    estimatedEnergyKwhth: {
      type: Number,
      default: 0,
    }, // kWth * dailyHours * daysPerMonth * durationMonths
    requiredTemperature: { type: String, default: "" },
    requiredPressure: { type: String, default: "" },
    startDate: { type: String, default: "" },
    utilizationPurpose: { type: String, default: "" },
    productionProcessDetail: { type: String, default: "" },
    productionCapacityQty: { type: String, default: "" },
    productionCapacityUnit: { type: String, default: "" },
    additionalNotes: { type: String, default: "" },
    attachments: [
      {
        fileName: String,
        fileUrl: String,
        fileType: String,
        uploadedAt: { type: Date, default: Date.now },
      },
    ],

    // 3. Status Workflow
    status: {
      type: String,
      enum: [
        "PENDING_REVIEW", // Menunggu verifikasi
        "UNDER_REVIEW", // Sedang diperiksa
        "TECHNICAL_ASSESSMENT", // Penilaian teknis
        "REVISION_REQUIRED", // Membutuhkan revisi data
        "QUOTATION_SENT", // Penawaran harga dikirim
        "APPROVED", // Penawaran disetujui
        "REJECTED", // Ditolak
        "CANCELLED", // Dibatalkan
      ],
      default: "PENDING_REVIEW",
    },

    // 4. Technical Assessment (Penilaian Teknis)
    technicalAssessment: {
      assessed: { type: Boolean, default: false },
      examinerId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      examinerName: { type: String, default: "" },
      feasibilityStatus: {
        type: String,
        enum: [
          "FEASIBLE", // Layak
          "NEED_DATA", // Butuh kelengkapan data
          "NEED_SURVEY", // Butuh survei lokasi
          "NEED_INFRASTRUCTURE", // Butuh persiapan infrastruktur
          "NOT_FEASIBLE", // Tidak layak
        ],
        default: "FEASIBLE",
      },
      approvedCapacityKwth: { type: Number, default: 0 },
      pipelineNeeded: { type: Boolean, default: false },
      heatExchangerNeeded: { type: Boolean, default: false },
      meterNeeded: { type: Boolean, default: true },
      technicalNotes: { type: String, default: "" },
      assessedAt: { type: Date },
    },

    // 5. Quotation (Penawaran Harga Resmi)
    quotation: {
      quotationNumber: { type: String, default: "" }, // e.g. "Q-GH-2026-000001"
      tariffPerKwhth: { type: Number, default: 0 },
      energyCost: { type: Number, default: 0 },
      connectionFee: { type: Number, default: 0 },
      installationFee: { type: Number, default: 0 },
      adminFee: { type: Number, default: 0 },
      discount: { type: Number, default: 0 },
      tax: { type: Number, default: 0 },
      totalCost: { type: Number, default: 0 },
      terms: { type: String, default: "" },
      validUntil: { type: Date },
      status: {
        type: String,
        enum: ["DRAFT", "SENT", "ACCEPTED", "REJECTED", "EXPIRED", "SUPERSEDED"],
        default: "DRAFT",
      },
      issuedAt: { type: Date },
      respondedAt: { type: Date },
      userResponseNotes: { type: String, default: "" },
    },

    // 6. Payment Information
    payment: {
      status: {
        type: String,
        enum: [
          "UNPAID",
          "PENDING_VERIFICATION",
          "PARTIALLY_PAID",
          "PAID",
          "REJECTED",
        ],
        default: "UNPAID",
      },
      amountPaid: { type: Number, default: 0 },
      paymentProofUrl: { type: String, default: "" },
      bankName: { type: String, default: "" },
      senderName: { type: String, default: "" },
      senderBank: { type: String, default: "" },
      senderNotes: { type: String, default: "" },
      paidAt: { type: Date },
      verifiedAt: { type: Date },
      verifiedBy: { type: String, default: "" },
      rejectionReason: { type: String, default: "" },
    },

    // 7. Supply & Activation (Aktivasi Pasokan)
    supply: {
      status: {
        type: String,
        enum: ["PREPARING", "ACTIVE", "SUSPENDED", "COMPLETED"],
        default: "PREPARING",
      },
      activatedAt: { type: Date },
      activatedBy: { type: String, default: "" },
      meterId: { type: String, default: "" },
      initialMeterReadingKwhth: { type: Number, default: 0 },
      currentMeterReadingKwhth: { type: Number, default: 0 },
      totalConsumptionKwhth: { type: Number, default: 0 },
      supplyNotes: { type: String, default: "" },
    },

    // 8. Audit Trail / History
    statusHistory: [statusHistorySchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model("GeoHeatRequest", geoHeatRequestSchema);
