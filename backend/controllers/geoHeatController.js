/**
 * geoHeatController.js
 * Comprehensive Controller for Geo-Heat (PGE Kamojang Direct Thermal Energy Sales)
 * Handles Product Catalog, Pricing Engine, Requests, Technical Assessments,
 * Quotations, Payments, Supply Activation, Meter Readings, and Analytics.
 */

const mongoose = require("mongoose");
const GeoHeatProduct = require("../models/GeoHeatProduct");
const GeoHeatRequest = require("../models/GeoHeatRequest");
const GeoHeatTariff = require("../models/GeoHeatTariff");
const GeoHeatMeterReading = require("../models/GeoHeatMeterReading");
const Notification = require("../models/Notification");
const User = require("../models/User");
const GeoHeatPaymentConfig = require("../models/GeoHeatPaymentConfig");

// Helper: Ensure default payment configuration exists
async function getOrCreatePaymentSettings() {
  let settings = await GeoHeatPaymentConfig.findOne({ key: "DEFAULT_SETTINGS" });
  if (!settings) {
    settings = await GeoHeatPaymentConfig.create({
      key: "DEFAULT_SETTINGS",
      qrisEnabled: true,
      qrisImageUrl:
        "https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=00020101021226670016ID.CO.GEOVERSE.WWW011893600998000001000102150000000000000005204581253033605802ID5920PGE_KAMOJANG_GEOHEAT6005GARUT61054415162070703A016304",
      qrisMerchantName: "PGE Area Kamojang - Geo-Heat",
      qrisNmid: "ID1020088231019",
      bankName: "Bank Mandiri",
      bankAccountNumber: "130-00-1928374-1",
      bankAccountHolder: "PT Pertamina Geothermal Energy Tbk",
      paymentInstructions:
        "1. Scan QRIS atau transfer ke rekening resmi Bank Mandiri PGE Kamojang sesuai total tagihan.\n2. Pastikan nominal transfer sesuai dengan rincian biaya.\n3. Simpan struk/bukti transfer yang jelas dan unggah melalui form konfirmasi pembayaran.",
      paymentDeadlineHours: 48,
    });
  }
  return settings;
}

// Helper: Resolve Admin Actor for Audit Logging
async function resolveAdminActor(authUser) {
  let adminId = authUser?._id;
  let adminName = authUser?.name;
  if (!adminId || !mongoose.Types.ObjectId.isValid(adminId)) {
    const adminUser = await User.findOne({ role: "admin" }).select("_id name").lean();
    if (adminUser) {
      adminId = adminUser._id;
      adminName = adminName || adminUser.name || "Administrator PGE";
    } else {
      adminId = null;
      adminName = adminName || "Administrator PGE";
    }
  }
  return { adminId, adminName: adminName || "Administrator PGE" };
}

// Helper: Robustly find a GeoHeatRequest by Mongo ObjectId or Request Number (e.g. GH-2026-000001)
async function findRequestByIdOrNumber(id) {
  if (!id) return null;
  const cleanId = String(id).trim();
  if (mongoose.Types.ObjectId.isValid(cleanId)) {
    const doc = await GeoHeatRequest.findById(cleanId);
    if (doc) return doc;
  }
  return await GeoHeatRequest.findOne({ requestNumber: cleanId.toUpperCase() });
}

// Helper: Ensure default baseline products (Steam & Brine) exist
async function ensureDefaultProducts() {
  const count = await GeoHeatProduct.countDocuments();
  if (count === 0) {
    const defaultProducts = [
      {
        code: "GH-STEAM",
        name: "Geothermal Steam",
        slug: "geothermal-steam",
        energyType: "STEAM",
        description:
          "Energi panas bumi yang disediakan melalui pemanfaatan uap geothermal berkualitas tinggi.",
        detailedDescription:
          "Uap panas bumi langsung dari reservoir geothermal PGE Kamojang dengan temperatur tinggi dan tekanan stabil. Sangat cocok untuk industri pengolahan pangan, pengeringan komoditas skala besar, dan pemanasan industri.",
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
          "https://images.unsplash.com/photo-1542382257-80ede9cfd1c5?w=800&auto=format&fit=crop&q=80",
        isAvailable: true,
        isPublished: true,
        isActive: true,
        sortOrder: 1,
      },
      {
        code: "GH-BRINE",
        name: "Geothermal Brine",
        slug: "geothermal-brine",
        energyType: "BRINE",
        description:
          "Energi panas yang diperoleh melalui pemanfaatan fluida geothermal berkalor stabil.",
        detailedDescription:
          "Fluida panas bumi hasil pemisahan uap dengan kandungan kalor stabil pada rentang suhu 80 - 120 °C. Sangat optimal untuk greenhouse, budidaya perikanan air hangat, penghangat kandang ternak, pengeringan bertahap, dan perhotelan/wisata air panas.",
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
          "https://images.unsplash.com/photo-1508873696983-2df5293cb32f?w=800&auto=format&fit=crop&q=80",
        isAvailable: true,
        isPublished: true,
        isActive: true,
        sortOrder: 2,
      },
    ];

    await GeoHeatProduct.insertMany(defaultProducts);

    // Also record baseline tariffs
    for (const p of defaultProducts) {
      const created = await GeoHeatProduct.findOne({ code: p.code });
      if (created) {
        await GeoHeatTariff.create({
          productId: created._id,
          tariffName: "Tarif Acuan Simulasi",
          energyType: p.energyType,
          pricePerKwhth: p.tariffPerKwhth,
          currency: "IDR",
          effectiveFrom: new Date(),
          customerCategory: "ALL",
          status: "ACTIVE",
          approvalNotes: "Baseline tarif simulasi dokumen perencanaan PGE Kamojang",
        });
      }
    }
  }
}

// Generate unique sequential request code
async function generateRequestNumber() {
  const year = new Date().getFullYear();
  const prefix = `GH-${year}-`;
  const latest = await GeoHeatRequest.findOne({
    requestNumber: new RegExp(`^${prefix}`),
  })
    .sort({ createdAt: -1 })
    .select("requestNumber")
    .lean();

  let nextSequence = 1;
  if (latest && latest.requestNumber) {
    const parts = latest.requestNumber.split("-");
    const lastNum = parseInt(parts[parts.length - 1], 10);
    if (!isNaN(lastNum)) {
      nextSequence = lastNum + 1;
    }
  }

  return `${prefix}${String(nextSequence).padStart(6, "0")}`;
}

// ==========================================
// 1. CUSTOMER CATALOG & PRICING APIS
// ==========================================

exports.getProducts = async (req, res) => {
  try {
    await ensureDefaultProducts();
    const products = await GeoHeatProduct.find({
      isActive: true,
      isPublished: true,
    })
      .sort({ sortOrder: 1, createdAt: 1 })
      .lean();

    return res.json({
      success: true,
      count: products.length,
      data: products,
    });
  } catch (err) {
    console.error("geoHeat.getProducts error:", err);
    return res.status(500).json({
      success: false,
      message: "Gagal memuat katalog produk Geo-Heat.",
      error: err.message,
    });
  }
};

exports.getProductDetail = async (req, res) => {
  try {
    const { id } = req.params;
    let product = null;

    if (mongoose.Types.ObjectId.isValid(id)) {
      product = await GeoHeatProduct.findById(id).lean();
    }
    if (!product) {
      product = await GeoHeatProduct.findOne({
        $or: [{ code: id.toUpperCase() }, { slug: id.toLowerCase() }],
      }).lean();
    }

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Produk energi panas tidak ditemukan.",
      });
    }

    // Get active tariff
    const activeTariff = await GeoHeatTariff.findOne({
      productId: product._id,
      status: "ACTIVE",
    })
      .sort({ effectiveFrom: -1 })
      .lean();

    return res.json({
      success: true,
      data: {
        ...product,
        currentTariff: activeTariff || {
          pricePerKwhth: product.tariffPerKwhth,
          currency: product.currency,
        },
      },
    });
  } catch (err) {
    console.error("geoHeat.getProductDetail error:", err);
    return res.status(500).json({
      success: false,
      message: "Gagal memuat rincian produk Geo-Heat.",
      error: err.message,
    });
  }
};

exports.calculateEstimate = async (req, res) => {
  try {
    const {
      productId,
      energyType,
      capacityKwth,
      dailyHours,
      daysPerMonth,
      durationMonths = 1,
    } = req.body;

    let product = null;
    if (productId && mongoose.Types.ObjectId.isValid(productId)) {
      product = await GeoHeatProduct.findById(productId).lean();
    } else if (energyType) {
      product = await GeoHeatProduct.findOne({
        energyType: energyType.toUpperCase(),
        isActive: true,
      }).lean();
    }

    const kwth = Math.max(0, Number(capacityKwth) || 0);
    const hours = Math.min(24, Math.max(1, Number(dailyHours) || 8));
    const days = Math.min(31, Math.max(1, Number(daysPerMonth) || 25));
    const months = Math.max(1, Number(durationMonths) || 1);

    const tariff =
      product?.tariffPerKwhth ||
      (energyType?.toUpperCase() === "BRINE" ? 116.0 : 149.56);

    // Formula Specification:
    // Total jam penggunaan bulanan = Jam penggunaan per hari × Jumlah hari penggunaan per bulan.
    const monthlyHours = hours * days;

    // Kebutuhan energi bulanan (kWhth) = Kapasitas thermal (kWth) × Total jam penggunaan bulanan.
    const monthlyEnergyKwhth = kwth * monthlyHours;

    // Estimasi biaya bulanan = Kebutuhan energi bulanan × Tarif energi per kWhth.
    const monthlyCost = Math.round(monthlyEnergyKwhth * tariff);

    // Estimasi biaya periode kerja sama = Estimasi biaya bulanan × Jumlah bulan penggunaan.
    const totalCost = monthlyCost * months;
    const totalEnergyKwhth = monthlyEnergyKwhth * months;
    const annualCost = monthlyCost * 12;

    return res.json({
      success: true,
      data: {
        product: product
          ? { id: product._id, name: product.name, energyType: product.energyType }
          : { name: energyType || "Geothermal Energy", energyType: energyType || "STEAM" },
        tariffPerKwhth: tariff,
        currency: "IDR",
        capacityKwth: kwth,
        dailyHours: hours,
        daysPerMonth: days,
        durationMonths: months,
        monthlyHours,
        monthlyEnergyKwhth,
        totalEnergyKwhth,
        monthlyCost,
        totalCost,
        annualCost,
        note:
          "Estimasi biaya ini belum merupakan harga final. Harga dan ketersediaan pasokan menunggu verifikasi teknis serta persetujuan PGE.",
      },
    });
  } catch (err) {
    console.error("geoHeat.calculateEstimate error:", err);
    return res.status(500).json({
      success: false,
      message: "Gagal menghitung estimasi biaya.",
      error: err.message,
    });
  }
};

// ==========================================
// 2. CUSTOMER REQUEST & TRANSACTIONS
// ==========================================

exports.createRequest = async (req, res) => {
  try {
    const authUser = req.user;
    const {
      productId,
      customerType = "UMKM",
      companyName = "",
      businessCategory = "Pertanian",
      businessAddress = "",
      utilizationLocation = "",
      isConsultationOnly = false,
      requestedCapacityKwth = 0,
      dailyHours = 8,
      daysPerMonth = 25,
      durationMonths = 1,
      requiredTemperature = "",
      requiredPressure = "",
      startDate = "",
      utilizationPurpose = "",
      productionProcessDetail = "",
      productionCapacityQty = "",
      productionCapacityUnit = "",
      additionalNotes = "",
      attachments = [],
    } = req.body;

    // Find Product
    let product = null;
    if (productId && mongoose.Types.ObjectId.isValid(productId)) {
      product = await GeoHeatProduct.findById(productId);
    }
    if (!product) {
      product = await GeoHeatProduct.findOne({ isActive: true });
    }

    if (!product) {
      return res.status(400).json({
        success: false,
        message: "Produk energi panas tidak valid.",
      });
    }

    const requestNumber = await generateRequestNumber();

    // Calculate initial estimated energy
    const kwth = Number(requestedCapacityKwth) || 0;
    const hours = Math.min(24, Math.max(1, Number(dailyHours) || 8));
    const days = Math.min(31, Math.max(1, Number(daysPerMonth) || 25));
    const months = Math.max(1, Number(durationMonths) || 1);
    const estimatedEnergy = isConsultationOnly ? 0 : kwth * hours * days * months;

    const newRequest = new GeoHeatRequest({
      requestNumber,
      customerId: authUser?._id || new mongoose.Types.ObjectId("6acccf5a8931baef62204624"),
      customerName: authUser?.name || req.body.customerName || "Pelanggan Geo-Heat",
      customerPhone: authUser?.phone || req.body.customerPhone || "081234567890",
      customerEmail: authUser?.email || req.body.customerEmail || "customer@geoverse.id",
      customerType: customerType.toUpperCase(),
      companyName,
      businessCategory,
      businessAddress,
      utilizationLocation: utilizationLocation || businessAddress,

      productId: product._id,
      productCode: product.code,
      productName: product.name,
      energyType: product.energyType,

      isConsultationOnly: Boolean(isConsultationOnly),
      requestedCapacityKwth: kwth,
      approvedCapacityKwth: 0,
      dailyHours: hours,
      daysPerMonth: days,
      durationMonths: months,
      estimatedEnergyKwhth: estimatedEnergy,
      requiredTemperature,
      requiredPressure,
      startDate,
      utilizationPurpose,
      productionProcessDetail,
      productionCapacityQty,
      productionCapacityUnit,
      additionalNotes,
      attachments,

      status: "PENDING_REVIEW",
      statusHistory: [
        {
          fromStatus: "",
          toStatus: "PENDING_REVIEW",
          action: isConsultationOnly
            ? "Pengajuan Konsultasi Kebutuhan Energi Diterima"
            : "Pengajuan Pembelian Energi Panas Diterima",
          notes: "Menunggu verifikasi teknis dan penilaian awal oleh Tim PGE Kamojang.",
          actorId: authUser?._id,
          actorName: authUser?.name || "Pelanggan",
          timestamp: new Date(),
        },
      ],
    });

    await newRequest.save();

    // Create Notification for Admin
    try {
      await Notification.create({
        recipientRole: "admin",
        title: `Pengajuan Geo-Heat Baru: ${requestNumber}`,
        message: `${newRequest.customerName} (${newRequest.customerType}) mengajukan ${
          newRequest.isConsultationOnly
            ? "Konsultasi Teknis Panas Bumi"
            : `Pembelian ${newRequest.productName} (${newRequest.requestedCapacityKwth} kWth)`
        }.`,
        type: "GEO_HEAT_REQUEST",
        referenceId: newRequest._id.toString(),
        isRead: false,
      });
    } catch (notifErr) {
      console.warn("Notification error:", notifErr.message);
    }

    return res.status(201).json({
      success: true,
      message: "Pengajuan energi panas berhasil dikirim ke PGE.",
      data: newRequest,
    });
  } catch (err) {
    console.error("geoHeat.createRequest error:", err);
    return res.status(500).json({
      success: false,
      message: "Gagal menyimpan pengajuan Geo-Heat.",
      error: err.message,
    });
  }
};

exports.getMyRequests = async (req, res) => {
  try {
    const userId = req.user?._id;
    const query = {};
    if (userId) {
      query.customerId = userId;
    }

    const { status } = req.query;
    if (status && status !== "ALL") {
      query.status = status;
    }

    const requests = await GeoHeatRequest.find(query)
      .sort({ createdAt: -1 })
      .lean();

    return res.json({
      success: true,
      count: requests.length,
      data: requests,
    });
  } catch (err) {
    console.error("geoHeat.getMyRequests error:", err);
    return res.status(500).json({
      success: false,
      message: "Gagal memuat transaksi Geo-Heat Anda.",
      error: err.message,
    });
  }
};

exports.getRequestDetail = async (req, res) => {
  try {
    const { id } = req.params;
    let request = null;

    if (mongoose.Types.ObjectId.isValid(id)) {
      request = await GeoHeatRequest.findById(id).populate("productId").lean();
    }
    if (!request) {
      request = await GeoHeatRequest.findOne({ requestNumber: id.toUpperCase() })
        .populate("productId")
        .lean();
    }

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Data pengajuan Geo-Heat tidak ditemukan.",
      });
    }

    return res.json({
      success: true,
      data: request,
    });
  } catch (err) {
    console.error("geoHeat.getRequestDetail error:", err);
    return res.status(500).json({
      success: false,
      message: "Gagal memuat detail pengajuan.",
      error: err.message,
    });
  }
};

exports.respondQuotation = async (req, res) => {
  try {
    const { id } = req.params;
    const { action, notes = "" } = req.body; // action: "ACCEPT" | "REJECT" | "REQUEST_REVISION"
    const authUser = req.user;

    const request = await findRequestByIdOrNumber(id);
    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Pengajuan tidak ditemukan.",
      });
    }

    if (!request.quotation || request.quotation.status !== "SENT") {
      return res.status(400).json({
        success: false,
        message: "Tidak ada penawaran aktif yang dapat ditindaklanjuti saat ini.",
      });
    }

    if (action === "ACCEPT") {
      request.quotation.status = "ACCEPTED";
      request.quotation.respondedAt = new Date();
      request.quotation.userResponseNotes = notes;
      request.status = "APPROVED";
      request.payment.status = "UNPAID";

      request.statusHistory.push({
        fromStatus: "QUOTATION_SENT",
        toStatus: "APPROVED",
        action: "Penawaran Harga Disetujui Pelanggan",
        notes: notes || "Pelanggan menyetujui surat penawaran harga resmi PGE.",
        actorId: authUser?._id,
        actorName: authUser?.name || "Pelanggan",
        timestamp: new Date(),
      });
    } else if (action === "REJECT") {
      request.quotation.status = "REJECTED";
      request.quotation.respondedAt = new Date();
      request.quotation.userResponseNotes = notes;
      request.status = "REJECTED";

      request.statusHistory.push({
        fromStatus: "QUOTATION_SENT",
        toStatus: "REJECTED",
        action: "Penawaran Harga Ditolak Pelanggan",
        notes: notes || "Pelanggan menolak penawaran harga.",
        actorId: authUser?._id,
        actorName: authUser?.name || "Pelanggan",
        timestamp: new Date(),
      });
    } else if (action === "REQUEST_REVISION") {
      request.status = "REVISION_REQUIRED";
      request.quotation.userResponseNotes = notes;

      request.statusHistory.push({
        fromStatus: "QUOTATION_SENT",
        toStatus: "REVISION_REQUIRED",
        action: "Pelanggan Meminta Revisi Penawaran",
        notes: notes || "Permintaan penyesuaian parameter energi atau skema pembiayaan.",
        actorId: authUser?._id,
        actorName: authUser?.name || "Pelanggan",
        timestamp: new Date(),
      });
    }

    await request.save();

    // Broadcast Real-Time Socket Event
    try {
      const io = req.app.get("io");
      if (io) {
        io.emit("geo_heat:payment_verified", {
          requestId: request._id,
          requestNumber: request.requestNumber,
          action,
          paymentStatus: request.payment.status,
          status: request.status,
        });
        io.emit("geo_heat:request_updated", { requestId: request._id });
      }
    } catch (socketErr) {
      console.warn("Socket emit warning:", socketErr.message);
    }

    return res.json({
      success: true,
      message: `Tanggapan penawaran berhasil disimpan (${action}).`,
      data: request,
    });
  } catch (err) {
    console.error("geoHeat.respondQuotation error:", err);
    return res.status(500).json({
      success: false,
      message: "Gagal memproses tanggapan penawaran.",
      error: err.message,
    });
  }
};

exports.uploadPaymentProof = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      paymentProofUrl,
      bankName = "QRIS / Transfer Bank Mandiri PGE",
      senderName = "",
      senderBank = "",
      senderNotes = "",
    } = req.body;
    const authUser = req.user;

    const request = await findRequestByIdOrNumber(id);
    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Pengajuan tidak ditemukan.",
      });
    }

    if (!paymentProofUrl) {
      return res.status(400).json({
        success: false,
        message: "Bukti transfer / struk pembayaran wajib dilampirkan.",
      });
    }

    request.payment.paymentProofUrl = paymentProofUrl;
    request.payment.bankName = bankName;
    if (senderName) request.payment.senderName = senderName;
    if (senderBank) request.payment.senderBank = senderBank;
    if (senderNotes) request.payment.senderNotes = senderNotes;
    request.payment.paidAt = new Date();
    request.payment.status = "PENDING_VERIFICATION";
    request.payment.rejectionReason = ""; // Clear previous rejection if resubmitted

    // If quotation was issued and awaiting customer action, advance status to APPROVED / ACCEPTED
    if (request.status === "QUOTATION_SENT" || request.quotation?.status === "SENT") {
      request.status = "APPROVED";
      if (request.quotation) {
        request.quotation.status = "ACCEPTED";
        request.quotation.respondedAt = new Date();
      }
    }

    request.statusHistory.push({
      fromStatus: request.status,
      toStatus: request.status,
      action: "Bukti Pembayaran Diunggah Pelanggan",
      notes: `Bukti transfer diunggah pelanggan (${bankName}${senderName ? ` - a.n ${senderName}` : ""}). Menunggu verifikasi admin finance.`,
      actorId: authUser?._id,
      actorName: authUser?.name || "Pelanggan",
      timestamp: new Date(),
    });

    await request.save();

    // Broadcast Real-Time Socket Event
    try {
      const io = req.app.get("io");
      if (io) {
        io.emit("geo_heat:payment_proof_uploaded", {
          requestId: request._id,
          requestNumber: request.requestNumber,
          customerName: request.customerName,
          paymentProofUrl: request.payment.paymentProofUrl,
          paymentStatus: request.payment.status,
          status: request.status,
        });
        io.emit("geo_heat:request_updated", { requestId: request._id });
      }
    } catch (socketErr) {
      console.warn("Socket emit warning:", socketErr.message);
    }

    // Create Notification for Admin Users
    try {
      const adminUsers = await User.find({ role: "admin" }).select("_id").lean();
      for (const adm of adminUsers) {
        await Notification.create({
          userId: adm._id,
          title: `Bukti Pembayaran Masuk: ${request.requestNumber}`,
          message: `${request.customerName} telah mengunggah bukti transfer (${bankName}${senderName ? ` a.n ${senderName}` : ""}). Silakan verifikasi.`,
          type: "payment_confirmed",
          relatedId: request._id,
          isRead: false,
        });
      }
    } catch (notifErr) {
      console.warn("Admin notification creation skipped:", notifErr.message);
    }

    return res.json({
      success: true,
      message: "Bukti transfer berhasil diunggah. Menunggu verifikasi admin finance.",
      data: request,
    });
  } catch (err) {
    console.error("geoHeat.uploadPaymentProof error:", err);
    return res.status(500).json({
      success: false,
      message: "Gagal mengunggah bukti pembayaran.",
      error: err.message,
    });
  }
};

exports.getMyMeterReadings = async (req, res) => {
  try {
    const { id } = req.params;
    const readings = await GeoHeatMeterReading.find({ requestId: id })
      .sort({ recordedDate: -1 })
      .lean();

    return res.json({
      success: true,
      count: readings.length,
      data: readings,
    });
  } catch (err) {
    console.error("geoHeat.getMyMeterReadings error:", err);
    return res.status(500).json({
      success: false,
      message: "Gagal memuat catatan meter energi.",
      error: err.message,
    });
  }
};

// ==========================================
// 3. ADMIN MANAGEMENT & APPROVALS
// ==========================================

exports.adminGetDashboardStats = async (req, res) => {
  try {
    await ensureDefaultProducts();

    const [
      totalRequests,
      pendingRequests,
      underReviewRequests,
      approvedRequests,
      rejectedRequests,
      products,
      allRequests,
    ] = await Promise.all([
      GeoHeatRequest.countDocuments(),
      GeoHeatRequest.countDocuments({ status: "PENDING_REVIEW" }),
      GeoHeatRequest.countDocuments({
        status: { $in: ["UNDER_REVIEW", "TECHNICAL_ASSESSMENT", "QUOTATION_SENT"] },
      }),
      GeoHeatRequest.countDocuments({ status: "APPROVED" }),
      GeoHeatRequest.countDocuments({ status: "REJECTED" }),
      GeoHeatProduct.find().lean(),
      GeoHeatRequest.find().select("quotation payment supply approvedCapacityKwth").lean(),
    ]);

    // Financial & Capacity aggregates
    let totalEnergyApprovedKwhth = 0;
    let totalInvoiceAmount = 0;
    let totalVerifiedPayments = 0;
    let totalAllocatedCapacityKwth = 0;
    let totalCapacityKwth = 0;
    let activeSupplyCount = 0;

    products.forEach((p) => {
      totalCapacityKwth += p.totalCapacityKwth || 0;
      totalAllocatedCapacityKwth += p.allocatedCapacityKwth || 0;
    });

    allRequests.forEach((r) => {
      if (r.approvedCapacityKwth) {
        totalEnergyApprovedKwhth += r.approvedCapacityKwth * 8 * 25; // standard monthly kWhth
      }
      if (r.quotation?.totalCost) {
        totalInvoiceAmount += r.quotation.totalCost;
      }
      if (r.payment?.status === "PAID" && r.quotation?.totalCost) {
        totalVerifiedPayments += r.quotation.totalCost;
      }
      if (r.supply?.status === "ACTIVE") {
        activeSupplyCount += 1;
      }
    });

    return res.json({
      success: true,
      data: {
        totalRequests,
        pendingRequests,
        underReviewRequests,
        approvedRequests,
        rejectedRequests,
        activeSupplyCount,
        totalCapacityKwth,
        totalAllocatedCapacityKwth,
        remainingCapacityKwth: Math.max(0, totalCapacityKwth - totalAllocatedCapacityKwth),
        totalEnergyApprovedKwhth,
        totalInvoiceAmount,
        totalVerifiedPayments,
        unpaidInvoiceAmount: Math.max(0, totalInvoiceAmount - totalVerifiedPayments),
      },
    });
  } catch (err) {
    console.error("geoHeat.adminGetDashboardStats error:", err);
    return res.status(500).json({
      success: false,
      message: "Gagal memuat statistik admin Geo-Heat.",
      error: err.message,
    });
  }
};

exports.adminGetRequests = async (req, res) => {
  try {
    const { status, customerType, search, limit = 50, page = 1 } = req.query;
    const query = {};

    if (status && status !== "ALL") {
      query.status = status;
    }
    if (customerType && customerType !== "ALL") {
      query.customerType = customerType.toUpperCase();
    }
    if (search) {
      const regex = new RegExp(search, "i");
      query.$or = [
        { requestNumber: regex },
        { customerName: regex },
        { customerPhone: regex },
        { companyName: regex },
        { productName: regex },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [requests, total] = await Promise.all([
      GeoHeatRequest.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .populate("productId")
        .lean(),
      GeoHeatRequest.countDocuments(query),
    ]);

    return res.json({
      success: true,
      count: requests.length,
      total,
      data: requests,
    });
  } catch (err) {
    console.error("geoHeat.adminGetRequests error:", err);
    return res.status(500).json({
      success: false,
      message: "Gagal memuat daftar pengajuan admin.",
      error: err.message,
    });
  }
};

exports.adminSaveTechnicalAssessment = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      feasibilityStatus = "FEASIBLE",
      approvedCapacityKwth = 0,
      pipelineNeeded = false,
      heatExchangerNeeded = false,
      meterNeeded = true,
      technicalNotes = "",
    } = req.body;

    const { adminId, adminName } = await resolveAdminActor(req.user);
    const request = await findRequestByIdOrNumber(id);

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Pengajuan tidak ditemukan.",
      });
    }

    const approvedKw = Number(approvedCapacityKwth) || request.requestedCapacityKwth || 100;

    request.technicalAssessment = {
      assessed: true,
      examinerId: adminId,
      examinerName: adminName,
      feasibilityStatus,
      approvedCapacityKwth: approvedKw,
      pipelineNeeded: Boolean(pipelineNeeded),
      heatExchangerNeeded: Boolean(heatExchangerNeeded),
      meterNeeded: Boolean(meterNeeded),
      technicalNotes,
      assessedAt: new Date(),
    };

    request.approvedCapacityKwth = approvedKw;
    request.status = "TECHNICAL_ASSESSMENT";

    request.statusHistory.push({
      fromStatus: request.status,
      toStatus: "TECHNICAL_ASSESSMENT",
      action: "Hasil Penilaian Teknis Disimpan",
      notes: `Status: ${feasibilityStatus}, Daya Disetujui: ${approvedKw} kWth. ${technicalNotes}`,
      actorId: adminId,
      actorName: adminName,
      timestamp: new Date(),
    });

    await request.save();

    // Broadcast Real-Time Socket Event
    try {
      const io = req.app.get("io");
      if (io) {
        io.emit("geo_heat:payment_verified", {
          requestId: request._id,
          requestNumber: request.requestNumber,
          action,
          paymentStatus: request.payment.status,
          status: request.status,
        });
        io.emit("geo_heat:request_updated", { requestId: request._id });
      }
    } catch (socketErr) {
      console.warn("Socket emit warning:", socketErr.message);
    }

    return res.json({
      success: true,
      message: "Hasil penilaian teknis berhasil disimpan.",
      data: request,
    });
  } catch (err) {
    console.error("geoHeat.adminSaveTechnicalAssessment error:", err);
    return res.status(500).json({
      success: false,
      message: "Gagal menyimpan penilaian teknis.",
      error: err.message,
    });
  }
};

exports.adminSendQuotation = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      tariffPerKwhth,
      connectionFee = 0,
      installationFee = 0,
      adminFee = 50000,
      discount = 0,
      tax = 0,
      terms = "",
      validDays = 14,
    } = req.body;

    const { adminId, adminName } = await resolveAdminActor(req.user);
    const request = await findRequestByIdOrNumber(id);
    if (request && typeof request.populate === "function") {
      await request.populate("productId");
    }

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Pengajuan tidak ditemukan.",
      });
    }

    const productTariff =
      Number(tariffPerKwhth) ||
      request.productId?.tariffPerKwhth ||
      (request.energyType === "BRINE" ? 116.0 : 149.56);

    const approvedKw = request.approvedCapacityKwth || request.requestedCapacityKwth || 100;
    const monthlyHours = (request.dailyHours || 8) * (request.daysPerMonth || 25);
    const durationMonths = request.durationMonths || 1;
    const totalEnergyKwhth = approvedKw * monthlyHours * durationMonths;

    // Energy cost calculation
    const energyCost = Math.round(totalEnergyKwhth * productTariff);
    const totalCost = Math.max(
      0,
      energyCost +
        Number(connectionFee) +
        Number(installationFee) +
        Number(adminFee) -
        Number(discount) +
        Number(tax)
    );

    const quotationNumber = `Q-${request.requestNumber}`;
    const validUntil = new Date(Date.now() + Number(validDays) * 24 * 60 * 60 * 1000);

    request.quotation = {
      quotationNumber,
      tariffPerKwhth: productTariff,
      energyCost,
      connectionFee: Number(connectionFee),
      installationFee: Number(installationFee),
      adminFee: Number(adminFee),
      discount: Number(discount),
      tax: Number(tax),
      totalCost,
      terms:
        terms ||
        `1. Surat Penawaran Resmi PGE Kamojang berlaku hingga ${validUntil.toLocaleDateString("id-ID")}.\n2. Pasokan panas bumi aktif setelah konfirmasi pembayaran DP/biaya koneksi.\n3. Skema penyaluran energi berbasis Heat Purchase Agreement (HPA).`,
      validUntil,
      status: "SENT",
      issuedAt: new Date(),
    };

    request.status = "QUOTATION_SENT";

    request.statusHistory.push({
      fromStatus: request.status,
      toStatus: "QUOTATION_SENT",
      action: "Surat Penawaran Harga Resmi Dikirimkan",
      notes: `Total penawaran: Rp ${totalCost.toLocaleString("id-ID")} (${totalEnergyKwhth.toLocaleString()} kWhth @ Rp ${productTariff}/kWhth).`,
      actorId: adminId,
      actorName: adminName,
      timestamp: new Date(),
    });

    await request.save();

    // Broadcast Real-Time Socket Event
    try {
      const io = req.app.get("io");
      if (io) {
        io.emit("geo_heat:payment_verified", {
          requestId: request._id,
          requestNumber: request.requestNumber,
          action,
          paymentStatus: request.payment.status,
          status: request.status,
        });
        io.emit("geo_heat:request_updated", { requestId: request._id });
      }
    } catch (socketErr) {
      console.warn("Socket emit warning:", socketErr.message);
    }

    return res.json({
      success: true,
      message: "Surat penawaran harga resmi berhasil diterbitkan dan dikirim ke pelanggan.",
      data: request,
    });
  } catch (err) {
    console.error("geoHeat.adminSendQuotation error:", err);
    return res.status(500).json({
      success: false,
      message: "Gagal menerbitkan penawaran harga.",
      error: err.message,
    });
  }
};

exports.adminVerifyPayment = async (req, res) => {
  try {
    const { id } = req.params;
    const { action = "APPROVE", rejectionReason = "" } = req.body;
    const { adminId, adminName } = await resolveAdminActor(req.user);

    const request = await findRequestByIdOrNumber(id);
    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Pengajuan tidak ditemukan.",
      });
    }

    if (action === "APPROVE") {
      request.payment.status = "PAID";
      request.payment.verifiedAt = new Date();
      request.payment.verifiedBy = adminName;
      request.payment.amountPaid = request.quotation?.totalCost || 0;
      request.status = "APPROVED";

      request.statusHistory.push({
        fromStatus: request.status,
        toStatus: request.status,
        action: "Pembayaran Diverifikasi Lunas",
        notes: `Pembayaran sebesar Rp ${(request.quotation?.totalCost || 0).toLocaleString(
          "id-ID"
        )} telah diverifikasi dan disetujui.`,
        actorId: adminId,
        actorName: adminName,
        timestamp: new Date(),
      });
    } else {
      request.payment.status = "REJECTED";
      request.payment.rejectionReason = rejectionReason || "Bukti transfer tidak terbaca / nominal tidak sesuai.";

      request.statusHistory.push({
        fromStatus: request.status,
        toStatus: request.status,
        action: "Pembayaran Ditolak",
        notes: `Alasan penolakan: ${request.payment.rejectionReason}`,
        actorId: adminId,
        actorName: adminName,
        timestamp: new Date(),
      });
    }

    await request.save();

    // Broadcast Real-Time Socket Event
    try {
      const io = req.app.get("io");
      if (io) {
        io.emit("geo_heat:payment_verified", {
          requestId: request._id,
          requestNumber: request.requestNumber,
          action,
          paymentStatus: request.payment.status,
          status: request.status,
        });
        io.emit("geo_heat:request_updated", { requestId: request._id });
      }
    } catch (socketErr) {
      console.warn("Socket emit warning:", socketErr.message);
    }

    return res.json({
      success: true,
      message: `Status pembayaran berhasil diperbarui (${action}).`,
      data: request,
    });
  } catch (err) {
    console.error("geoHeat.adminVerifyPayment error:", err);
    return res.status(500).json({
      success: false,
      message: "Gagal memverifikasi pembayaran.",
      error: err.message,
    });
  }
};

exports.adminActivateSupply = async (req, res) => {
  try {
    const { id } = req.params;
    const { meterId = "MTR-GH-001", initialMeterReadingKwhth = 0, supplyNotes = "" } = req.body;
    const { adminId, adminName } = await resolveAdminActor(req.user);

    const request = await findRequestByIdOrNumber(id);
    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Pengajuan tidak ditemukan.",
      });
    }

    request.supply = {
      status: "ACTIVE",
      activatedAt: new Date(),
      activatedBy: adminName,
      meterId,
      initialMeterReadingKwhth: Number(initialMeterReadingKwhth) || 0,
      currentMeterReadingKwhth: Number(initialMeterReadingKwhth) || 0,
      totalConsumptionKwhth: 0,
      supplyNotes,
    };

    request.status = "APPROVED";

    // Update allocated capacity in product
    if (request.approvedCapacityKwth && request.productId) {
      await GeoHeatProduct.findByIdAndUpdate(request.productId, {
        $inc: { allocatedCapacityKwth: request.approvedCapacityKwth },
      });
    }

    request.statusHistory.push({
      fromStatus: request.status,
      toStatus: "APPROVED",
      action: "Pasokan Panas Bumi Resmi Diaktifkan (Supply Active)",
      notes: `Aliran energi panas aktif ke lokasi pelanggan. Meter ID: ${meterId}, Pembacaan Awal: ${initialMeterReadingKwhth} kWhth.`,
      actorId: adminId,
      actorName: adminName,
      timestamp: new Date(),
    });

    await request.save();

    // Broadcast Real-Time Socket Event
    try {
      const io = req.app.get("io");
      if (io) {
        io.emit("geo_heat:payment_verified", {
          requestId: request._id,
          requestNumber: request.requestNumber,
          action,
          paymentStatus: request.payment.status,
          status: request.status,
        });
        io.emit("geo_heat:request_updated", { requestId: request._id });
      }
    } catch (socketErr) {
      console.warn("Socket emit warning:", socketErr.message);
    }

    return res.json({
      success: true,
      message: "Pasokan energi panas berhasil diaktifkan!",
      data: request,
    });
  } catch (err) {
    console.error("geoHeat.adminActivateSupply error:", err);
    return res.status(500).json({
      success: false,
      message: "Gagal mengaktifkan pasokan panas.",
      error: err.message,
    });
  }
};

exports.adminRecordMeterReading = async (req, res) => {
  try {
    const { id } = req.params; // request id
    const { currentReadingKwhth, period = new Date().toISOString().slice(0, 7), notes = "" } = req.body;
    const { adminId, adminName } = await resolveAdminActor(req.user);

    const request = await findRequestByIdOrNumber(id);
    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Pengajuan tidak ditemukan.",
      });
    }

    const current = Number(currentReadingKwhth);
    const previous = request.supply?.currentMeterReadingKwhth || request.supply?.initialMeterReadingKwhth || 0;

    if (current < previous) {
      return res.status(400).json({
        success: false,
        message: "Angka meter baru tidak boleh lebih kecil dari pembacaan sebelumnya.",
      });
    }

    const consumption = current - previous;
    const tariff = request.quotation?.tariffPerKwhth || 149.56;
    const calculatedCost = Math.round(consumption * tariff);

    const reading = new GeoHeatMeterReading({
      requestId: request._id,
      requestNumber: request.requestNumber,
      customerId: request.customerId,
      customerName: request.customerName,
      meterId: request.supply?.meterId || "MTR-001",
      period,
      recordedDate: new Date(),
      previousReadingKwhth: previous,
      currentReadingKwhth: current,
      consumptionKwhth: consumption,
      tariffPerKwhth: tariff,
      calculatedEnergyCost: calculatedCost,
      recordedBy: adminId,
      recorderName: adminName,
      verificationStatus: "VERIFIED",
      notes,
    });

    await reading.save();

    // Update request state
    request.supply.currentMeterReadingKwhth = current;
    request.supply.totalConsumptionKwhth = (request.supply.totalConsumptionKwhth || 0) + consumption;
    await request.save();

    return res.status(201).json({
      success: true,
      message: "Catatan meter energi panas berhasil dicatat.",
      data: reading,
    });
  } catch (err) {
    console.error("geoHeat.adminRecordMeterReading error:", err);
    return res.status(500).json({
      success: false,
      message: "Gagal mencatat pembacaan meter.",
      error: err.message,
    });
  }
};

// CRUD Product
exports.adminCreateProduct = async (req, res) => {
  try {
    const {
      code,
      name,
      energyType,
      tariffPerKwhth,
      totalCapacityKwth,
      description,
      detailedDescription,
      temperatureRange,
      pressureRange,
      imageUrl,
      galleryUrls,
      supportedCategories,
      termsAndConditions,
      location,
    } = req.body;
    const cleanCode = (code || `GH-${Date.now().toString().slice(-4)}`).toUpperCase();
    const slug = (name || cleanCode).toLowerCase().replace(/[^a-z0-9]+/g, "-");

    // Check if product code already exists, if so update it
    let existing = await GeoHeatProduct.findOne({ code: cleanCode });
    if (existing) {
      existing.name = name || existing.name;
      existing.energyType = energyType || existing.energyType;
      existing.tariffPerKwhth = Number(tariffPerKwhth) || existing.tariffPerKwhth;
      existing.totalCapacityKwth = Number(totalCapacityKwth) || existing.totalCapacityKwth;
      existing.description = description || existing.description;
      existing.detailedDescription = detailedDescription || existing.detailedDescription;
      existing.temperatureRange = temperatureRange || existing.temperatureRange;
      existing.pressureRange = pressureRange || existing.pressureRange;
      existing.location = location || existing.location;
      if (imageUrl !== undefined) existing.imageUrl = imageUrl;
      existing.isActive = true;
      existing.isPublished = true;
      existing.isAvailable = true;
      await existing.save();

      return res.status(200).json({
        success: true,
        message: "Data produk dan foto visual berhasil diperbarui.",
        data: existing,
      });
    }

    const newProduct = new GeoHeatProduct({
      code: cleanCode,
      name: name || "Produk Geo-Heat",
      slug,
      energyType: energyType || "STEAM",
      tariffPerKwhth: Number(tariffPerKwhth) || 149.56,
      totalCapacityKwth: Number(totalCapacityKwth) || 1000,
      description: description || "Energi panas bumi ramah lingkungan PGE Kamojang.",
      detailedDescription: detailedDescription || "",
      temperatureRange: temperatureRange || "120 - 180 °C",
      pressureRange: pressureRange || "3 - 7 bar",
      location: location || "PGE Area Kamojang, Jawa Barat",
      imageUrl: imageUrl || "",
      galleryUrls: Array.isArray(galleryUrls) ? galleryUrls : [],
      supportedCategories: Array.isArray(supportedCategories)
        ? supportedCategories
        : ["Pertanian", "Greenhouse", "Pengolahan Pangan", "Industri"],
      termsAndConditions: termsAndConditions || undefined,
      isAvailable: true,
      isPublished: true,
      isActive: true,
    });

    await newProduct.save();

    return res.status(201).json({
      success: true,
      message: "Produk energi panas berhasil ditambahkan.",
      data: newProduct,
    });
  } catch (err) {
    console.error("geoHeat.adminCreateProduct error:", err);
    return res.status(500).json({
      success: false,
      message: "Gagal menambahkan produk.",
      error: err.message,
    });
  }
};

exports.adminUpdateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    await ensureDefaultProducts();

    let product = null;
    if (mongoose.Types.ObjectId.isValid(id)) {
      product = await GeoHeatProduct.findById(id);
    }

    if (!product) {
      const cleanId = String(id || "").trim();
      const queries = [];
      if (cleanId) {
        queries.push({ code: cleanId.toUpperCase() });
        queries.push({ slug: cleanId.toLowerCase() });
      }
      if (req.body?.code) {
        queries.push({ code: String(req.body.code).trim().toUpperCase() });
      }
      if (req.body?.slug) {
        queries.push({ slug: String(req.body.slug).trim().toLowerCase() });
      }
      if (req.body?.energyType) {
        queries.push({ energyType: String(req.body.energyType).trim().toUpperCase() });
      }
      if (cleanId.toLowerCase().includes("steam") || req.body?.name?.toLowerCase().includes("steam")) {
        queries.push({ energyType: "STEAM" });
      }
      if (cleanId.toLowerCase().includes("brine") || req.body?.name?.toLowerCase().includes("brine")) {
        queries.push({ energyType: "BRINE" });
      }

      if (queries.length > 0) {
        product = await GeoHeatProduct.findOne({ $or: queries });
      }
    }

    if (!product) {
      // Upsert / create if not found in database yet
      const code = (req.body?.code || (String(id).startsWith("GH-") ? id : `GH-${Date.now().toString().slice(-4)}`)).toUpperCase();
      const name =
        req.body?.name ||
        (code.includes("STEAM")
          ? "Geothermal Steam"
          : code.includes("BRINE")
          ? "Geothermal Brine"
          : "Produk Geo-Heat");
      const slug = (name || code).toLowerCase().replace(/[^a-z0-9]+/g, "-");
      product = await GeoHeatProduct.create({
        ...req.body,
        code,
        name,
        slug,
        energyType: req.body?.energyType || (code.includes("STEAM") ? "STEAM" : "BRINE"),
        tariffPerKwhth: Number(req.body?.tariffPerKwhth) || 149.56,
        totalCapacityKwth: Number(req.body?.totalCapacityKwth) || 1000,
        imageUrl: req.body?.imageUrl || "",
        isActive: req.body?.isActive !== false,
        isPublished: req.body?.isPublished !== false,
        isAvailable: req.body?.isAvailable !== false,
      });
      return res.json({ success: true, message: "Produk dan foto visual berhasil disimpan.", data: product });
    }

    // Update existing product fields
    Object.keys(req.body).forEach((key) => {
      if (key !== "_id" && key !== "__v") {
        product[key] = req.body[key];
      }
    });

    if (req.body.tariffPerKwhth !== undefined) {
      product.tariffPerKwhth = Number(req.body.tariffPerKwhth);
    }
    if (req.body.totalCapacityKwth !== undefined) {
      product.totalCapacityKwth = Number(req.body.totalCapacityKwth);
    }
    if (req.body.imageUrl !== undefined) {
      product.imageUrl = req.body.imageUrl;
    }

    await product.save();

    // Sync active tariff
    if (req.body.tariffPerKwhth) {
      await GeoHeatTariff.findOneAndUpdate(
        { productId: product._id, status: "ACTIVE" },
        {
          productId: product._id,
          tariffName: "Tarif Acuan Terkini",
          energyType: product.energyType,
          pricePerKwhth: Number(req.body.tariffPerKwhth),
          effectiveFrom: new Date(),
          status: "ACTIVE",
        },
        { upsert: true, new: true }
      );
    }

    return res.json({
      success: true,
      message: "Data produk dan foto visual berhasil diperbarui.",
      data: product,
    });
  } catch (err) {
    console.error("geoHeat.adminUpdateProduct error:", err);
    return res.status(500).json({ success: false, message: "Gagal memperbarui produk.", error: err.message });
  }
};

exports.adminDeleteProduct = async (req, res) => {
  try {
    const { id } = req.params;
    let product = null;
    if (mongoose.Types.ObjectId.isValid(id)) {
      product = await GeoHeatProduct.findById(id);
    }
    if (!product) {
      product = await GeoHeatProduct.findOne({
        $or: [{ code: String(id).toUpperCase() }, { slug: String(id).toLowerCase() }],
      });
    }

    if (!product) {
      return res.status(404).json({ success: false, message: "Produk tidak ditemukan." });
    }

    // Check if requests exist for this product
    const requestCount = await GeoHeatRequest.countDocuments({ productId: product._id });
    if (requestCount > 0) {
      // Soft-delete: mark inactive
      product.isActive = false;
      product.isPublished = false;
      await product.save();
      return res.json({
        success: true,
        message: "Produk dinonaktifkan (diarsipkan karena memiliki histori transaksi).",
      });
    }
    await GeoHeatProduct.findByIdAndDelete(product._id);
    return res.json({ success: true, message: "Produk berhasil dihapus." });
  } catch (err) {
    console.error("geoHeat.adminDeleteProduct error:", err);
    return res.status(500).json({ success: false, message: "Gagal menghapus produk.", error: err.message });
  }
};

// ==========================================
// 8. PAYMENT CONFIGURATION & QRIS SETTINGS
// ==========================================

exports.getPaymentSettings = async (req, res) => {
  try {
    const settings = await getOrCreatePaymentSettings();
    return res.json({
      success: true,
      data: settings,
    });
  } catch (err) {
    console.error("geoHeat.getPaymentSettings error:", err);
    return res.status(500).json({
      success: false,
      message: "Gagal memuat pengaturan pembayaran Geo-Heat.",
      error: err.message,
    });
  }
};

exports.adminUpdatePaymentSettings = async (req, res) => {
  try {
    const {
      qrisEnabled,
      qrisImageUrl,
      qrisMerchantName,
      qrisNmid,
      bankName,
      bankAccountNumber,
      bankAccountHolder,
      paymentInstructions,
      paymentDeadlineHours,
    } = req.body;

    const { adminName } = await resolveAdminActor(req.user);
    const settings = await getOrCreatePaymentSettings();

    if (qrisEnabled !== undefined) settings.qrisEnabled = Boolean(qrisEnabled);
    if (qrisImageUrl !== undefined) settings.qrisImageUrl = qrisImageUrl;
    if (qrisMerchantName !== undefined) settings.qrisMerchantName = qrisMerchantName;
    if (qrisNmid !== undefined) settings.qrisNmid = qrisNmid;
    if (bankName !== undefined) settings.bankName = bankName;
    if (bankAccountNumber !== undefined) settings.bankAccountNumber = bankAccountNumber;
    if (bankAccountHolder !== undefined) settings.bankAccountHolder = bankAccountHolder;
    if (paymentInstructions !== undefined) settings.paymentInstructions = paymentInstructions;
    if (paymentDeadlineHours !== undefined)
      settings.paymentDeadlineHours = Math.max(1, Number(paymentDeadlineHours) || 48);
    settings.updatedBy = adminName;

    await settings.save();

    return res.json({
      success: true,
      message: "Konfigurasi QRIS dan rekening pembayaran Geo-Heat berhasil diperbarui.",
      data: settings,
    });
  } catch (err) {
    console.error("geoHeat.adminUpdatePaymentSettings error:", err);
    return res.status(500).json({
      success: false,
      message: "Gagal memperbarui pengaturan pembayaran.",
      error: err.message,
    });
  }
};
