/**
 * geoDirectController.js
 * Comprehensive Controller for PGE Geo Direct Use Service
 * Handles Catalog, Pricing Engine, Booking, Payments, Ledger, and Admin Approvals.
 */

const mongoose = require("mongoose");
const GeoDirectEquipment = require("../models/GeoDirectEquipment");
const GeoDirectBooking = require("../models/GeoDirectBooking");
const GeoDirectPaymentMethod = require("../models/GeoDirectPaymentMethod");
const GeoDirectDpLedger = require("../models/GeoDirectDpLedger");
const GeoDirectAuditLog = require("../models/GeoDirectAuditLog");
const Notification = require("../models/Notification");
const User = require("../models/User");
const { calculateRentalCost } = require("../services/geoDirectPricingEngine");

// Helper: Resolve Admin Actor for Audit Log & Operations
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

// Helper: Seed & Ensure Default 3 Geothermal Facilities
async function ensureDefaultEquipments() {
  const count = await GeoDirectEquipment.countDocuments();
  if (count === 0) {
    const defaultList = [
      {
        code: "EQ-01",
        facilityType: "DRYHOUSE",
        name: "Geothermal Dry House",
        description:
          "Layanan pemanfaatan fasilitas pengeringan berbasis geothermal yang memungkinkan petani, koperasi, dan pelaku UMKM mengakses teknologi pengeringan secara praktis, terukur, dan efisien melalui pemesanan digital.",
        specification:
          "4 Unit Dryhouse dengan kapasitas total 6.000 kg per batch. Dilengkapi pengontrol suhu dan konveksi termal alami panas bumi PGE Kamojang.",
        function:
          "Pengeringan hasil tani & kopi (Geothermal Wash, Honey Skin Contact, Natural Quick Dry) dengan kelembapan terkontrol stabil.",
        capacity: "4 Unit • Maksimal 6.000 kg / batch (Min. 100 kg)",
        maxCapacityKgPerDay: 6000,
        rentalTerms:
          "1. Penggunaan fasilitas wajib mematuhi SOP Keselamatan Kerja PGE Kamojang.\n2. Customer wajib membawa Nota Sewa Resmi yang disetujui saat penyerahan bahan baku.\n3. Pembayaran DP diverifikasi oleh Admin PGE.",
        imageUrl: "",
        isAvailable: true,
        comingSoon: false,
        isActive: true,
        basePrice: 1000,
        pricingUnit: "per_kg",
        dpPercentage: 30,
        pricingFormulaType: "DRYHOUSE_TIERED",
        productionParameters: [
          {
            paramKey: "coffeeType",
            paramLabel: "Jenis Kopi",
            paramType: "select",
            options: ["Arabika", "Robusta", "Liberika", "Excelsa", "Lainnya"],
            required: true,
            helperText: "Pilih komoditas/varietas kopi yang akan dikeringkan",
          },
          {
            paramKey: "dryingMethod",
            paramLabel: "Metode Pengeringan",
            paramType: "select",
            options: ["Geothermal Wash", "Honey Skin Contact", "Natural Quick Dry"],
            required: true,
            helperText: "Pilih metode pengeringan geothermal",
          },
          {
            paramKey: "rawMaterialKg",
            paramLabel: "Berat Kopi Cherry (kg)",
            paramType: "number",
            unit: "kg",
            required: true,
            ratePerUnit: 0,
            helperText: "Volume bahan baku kopi cherry (Minimal 100 kg, Maksimal 6.000 kg per batch)",
          },
        ],
      },
      {
        code: "EQ-02",
        facilityType: "DEHYDRATOR",
        name: "Geothermal Dehydrator",
        description:
          "Fasilitas dehidrasi presisi bersuhu rendah untuk komoditas hortikultura, teh, dan bahan pangan olahan bernilai tinggi.",
        specification:
          "Sistem tray bersirkulasi otomatis dengan sensor kelembapan dan distribusi udara hangat geotermal terkontrol.",
        function: "Dehidrasi buah, sayuran, herba, teh premium, dan rempah.",
        capacity: "Dalam Tahap Riset & Pengujian PGE",
        maxCapacityKgPerDay: 1000,
        rentalTerms: "Layanan dalam pengembangan riset PGE Kamojang.",
        imageUrl: "",
        isAvailable: false,
        comingSoon: true,
        isActive: true,
        basePrice: 0,
        pricingUnit: "per_batch",
        dpPercentage: 30,
        pricingFormulaType: "STANDARD_DAILY",
        productionParameters: [],
      },
      {
        code: "EQ-03",
        facilityType: "DRY_TUBE",
        name: "Geothermal Dry Tube",
        description:
          "Teknologi pengeringan tabung rotary berkesinambungan memanfaatkan uap panas bumi untuk kapasitas volume massal terstandarisasi.",
        specification:
          "Rotary drum berbahan stainless steel food grade dengan injeksi panas geothermal indirect.",
        function: "Pengeringan massal biji-bijian, gabah, dan komoditas curah.",
        capacity: "Dalam Tahap Riset & Pengujian PGE",
        maxCapacityKgPerDay: 5000,
        rentalTerms: "Layanan dalam pengembangan riset PGE Kamojang.",
        imageUrl: "",
        isAvailable: false,
        comingSoon: true,
        isActive: true,
        basePrice: 0,
        pricingUnit: "per_ton",
        dpPercentage: 30,
        pricingFormulaType: "STANDARD_DAILY",
        productionParameters: [],
      },
    ];

    await GeoDirectEquipment.insertMany(defaultList);
  }
}

// Helper: Get or Init Payment Methods
async function getOrCreatePaymentSettings() {
  let settings = await GeoDirectPaymentMethod.findOne({
    key: "DEFAULT_SETTINGS",
  });
  if (!settings) {
    settings = await GeoDirectPaymentMethod.create({
      key: "DEFAULT_SETTINGS",
      qrisEnabled: false,
      qrisImageUrl: "",
      qrisMerchantName: "PGE Area Kamojang - Geo Direct Use",
      bankAccounts: [
        {
          bankName: "Bank Mandiri",
          accountNumber: "131-00-1234567-8",
          accountHolder: "PT Pertamina Geothermal Energy Tbk",
          branch: "Area Kamojang",
          isActive: true,
        },
      ],
      paymentInstructions:
        "1. Lakukan transfer DP sesuai nominal yang tertera.\n2. Pastikan nominal dan nomor rekening tujuan tepat.\n3. Simpan dan unggah bukti transfer yang jelas.\n4. Tim Admin PGE akan melakukan verifikasi berkas dan pembayaran.",
      paymentDeadlineHours: 24,
    });
  }
  return settings;
}

// Helper: Calculate Customer DP Balance from Ledger
async function calculateCustomerDpBalance(customerId) {
  if (!customerId) return 0;
  const entries = await GeoDirectDpLedger.find({ customer: customerId }).sort({
    createdAt: 1,
  });
  let balance = 0;
  for (const entry of entries) {
    if (entry.transactionType === "CREDIT_FROM_REJECTION" || entry.transactionType === "MANUAL_ADJUSTMENT") {
      balance += entry.amount;
    } else if (entry.transactionType === "DEBIT_APPLIED_TO_BOOKING") {
      balance = Math.max(0, balance - entry.amount);
    }
  }
  return balance;
}

// Helper: Send in-app notification
async function sendSystemNotification({ userId, title, message, relatedId }) {
  try {
    if (!userId) return;
    await Notification.create({
      userId,
      title,
      message,
      type: "booking_new",
      relatedId,
      isRead: false,
    });
  } catch (err) {
    console.warn("⚠️ Failed to send in-app notification:", err.message);
  }
}

// ==========================================
// 1. CATALOG & EQUIPMENT CONTROLLERS
// ==========================================

exports.getEquipments = async (req, res) => {
  try {
    await ensureDefaultEquipments();
    const query = req.authUser?.role === "admin" ? {} : { isActive: true };
    const equipments = await GeoDirectEquipment.find(query).sort({ code: 1 });
    return res.status(200).json({
      success: true,
      data: equipments,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Gagal memuat katalog alat Geo Direct Use: " + error.message,
    });
  }
};

exports.getEquipmentDetail = async (req, res) => {
  try {
    const { id } = req.params;
    let equipment = null;
    if (mongoose.Types.ObjectId.isValid(id)) {
      equipment = await GeoDirectEquipment.findById(id);
    }
    if (!equipment) {
      const codeOrType = String(id).toUpperCase();
      equipment = await GeoDirectEquipment.findOne({
        $or: [
          { code: codeOrType },
          { facilityType: codeOrType },
          ...(codeOrType.includes("DRYHOUSE") || codeOrType === "EQ-01"
            ? [{ code: "EQ-01" }, { facilityType: "DRYHOUSE" }]
            : []),
          ...(codeOrType.includes("DEHYDRATOR") || codeOrType === "EQ-02"
            ? [{ code: "EQ-02" }, { facilityType: "DEHYDRATOR" }]
            : []),
          ...(codeOrType.includes("TUBE") || codeOrType === "EQ-03"
            ? [{ code: "EQ-03" }, { facilityType: "DRY_TUBE" }]
            : []),
        ],
      });
    }

    if (!equipment) {
      equipment =
        (await GeoDirectEquipment.findOne({ facilityType: "DRYHOUSE", isActive: true })) ||
        (await GeoDirectEquipment.findOne({ code: "EQ-01" }));
    }

    if (!equipment) {
      return res.status(404).json({
        success: false,
        message: "Fasilitas Geo Direct Use tidak ditemukan.",
      });
    }

    return res.status(200).json({
      success: true,
      data: equipment,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Gagal memuat detail alat: " + error.message,
    });
  }
};

exports.adminCreateEquipment = async (req, res) => {
  try {
    const {
      code,
      name,
      description,
      specification,
      function: funcText,
      capacity,
      rentalTerms,
      imageUrl,
      basePrice,
      pricingUnit,
      dpPercentage,
      pricingFormulaType,
      productionParameters,
      isAvailable,
      isActive,
    } = req.body;

    if (!code || !name) {
      return res.status(400).json({
        success: false,
        message: "Kode alat dan Nama alat wajib diisi.",
      });
    }

    const existing = await GeoDirectEquipment.findOne({
      code: String(code).trim().toUpperCase(),
    });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: `Alat dengan kode '${code}' sudah terdaftar.`,
      });
    }

    const { adminId, adminName } = await resolveAdminActor(req.authUser);
    const equipment = await GeoDirectEquipment.create({
      code: String(code).trim().toUpperCase(),
      name: String(name).trim(),
      description,
      specification,
      function: funcText,
      capacity,
      rentalTerms,
      imageUrl: imageUrl || "",
      basePrice: Number(basePrice) || 0,
      pricingUnit: pricingUnit || "per_hari",
      dpPercentage: Number(dpPercentage) !== undefined ? Number(dpPercentage) : 30,
      pricingFormulaType: pricingFormulaType || "STANDARD_DAILY",
      productionParameters: Array.isArray(productionParameters) ? productionParameters : [],
      isAvailable: isAvailable !== false,
      comingSoon: req.body.comingSoon !== undefined ? Boolean(req.body.comingSoon) : (isAvailable === false),
      isActive: isActive !== false,
      updatedBy: adminId,
    });

    await GeoDirectAuditLog.create({
      action: "EQUIPMENT_CREATED",
      actor: adminId,
      actorRole: "admin",
      actorName: adminName,
      notes: `Alat ${equipment.code} - ${equipment.name} berhasil dibuat.`,
      metadata: { equipmentId: equipment._id, code: equipment.code },
    });

    return res.status(201).json({
      success: true,
      message: "Alat baru berhasil ditambahkan.",
      data: equipment,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Gagal membuat alat: " + error.message,
    });
  }
};

exports.adminUpdateEquipment = async (req, res) => {
  try {
    const { id } = req.params;
    const { adminId, adminName } = await resolveAdminActor(req.authUser);
    const updateData = { ...req.body, updatedBy: adminId };
    if (updateData.code) {
      updateData.code = String(updateData.code).trim().toUpperCase();
    }

    // Auto-sync isAvailable and comingSoon
    if (updateData.isAvailable === true) {
      if (updateData.comingSoon === undefined || updateData.comingSoon === true) {
        updateData.comingSoon = false;
      }
    } else if (updateData.isAvailable === false) {
      if (updateData.comingSoon === undefined && !updateData.systemStatus) {
        updateData.comingSoon = true;
      }
    }

    if (updateData.comingSoon === true && updateData.isAvailable === undefined) {
      updateData.isAvailable = false;
    }

    let equipment = null;
    if (mongoose.Types.ObjectId.isValid(id)) {
      equipment = await GeoDirectEquipment.findByIdAndUpdate(
        id,
        updateData,
        { new: true, runValidators: true }
      );
    }
    if (!equipment) {
      equipment = await GeoDirectEquipment.findOneAndUpdate(
        { code: String(id).trim().toUpperCase() },
        updateData,
        { new: true, runValidators: true }
      );
    }

    if (!equipment) {
      return res.status(404).json({
        success: false,
        message: "Alat tidak ditemukan.",
      });
    }

    await GeoDirectAuditLog.create({
      action: "EQUIPMENT_UPDATED",
      actor: adminId,
      actorRole: "admin",
      actorName: adminName,
      notes: `Konfigurasi alat ${equipment.code} diperbarui oleh Admin.`,
      metadata: { equipmentId: equipment._id, updates: updateData },
    });

    return res.status(200).json({
      success: true,
      message: "Data alat berhasil diperbarui.",
      data: equipment,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Gagal memperbarui alat: " + error.message,
    });
  }
};

exports.adminDeleteEquipment = async (req, res) => {
  try {
    const { id } = req.params;
    const equipment = await GeoDirectEquipment.findById(id);
    if (!equipment) {
      return res.status(404).json({
        success: false,
        message: "Alat tidak ditemukan.",
      });
    }

    // Check if bookings exist for this equipment
    const activeBookings = await GeoDirectBooking.countDocuments({
      equipment: equipment._id,
      bookingStatus: { $in: ["WAITING_PAYMENT", "PAYMENT_REVIEW", "WAITING_APPROVAL", "APPROVED"] },
    });

    if (activeBookings > 0) {
      // Soft delete / deactivate instead of hard delete
      equipment.isActive = false;
      equipment.isAvailable = false;
      await equipment.save();
      return res.status(200).json({
        success: true,
        message: "Alat memiliki transaksi aktif. Status alat dinonaktifkan.",
        data: equipment,
      });
    }

    await GeoDirectEquipment.findByIdAndDelete(id);
    return res.status(200).json({
      success: true,
      message: "Alat berhasil dihapus.",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Gagal menghapus alat: " + error.message,
    });
  }
};

// ==========================================
// 2. PRICING ENGINE CONTROLLER
// ==========================================

exports.calculateRentalPrice = async (req, res) => {
  try {
    const {
      equipmentId,
      durationDays,
      productionNeeds,
      volumeKg,
      rawMaterialKg,
      occupancyTier,
      occupancyPercent,
    } = req.body;

    let equipment = null;
    if (equipmentId) {
      if (mongoose.Types.ObjectId.isValid(equipmentId)) {
        equipment = await GeoDirectEquipment.findById(equipmentId);
      } else {
        const codeOrType = String(equipmentId).toUpperCase();
        equipment = await GeoDirectEquipment.findOne({
          $or: [
            { code: codeOrType },
            { facilityType: codeOrType },
            ...(codeOrType.includes("DRYHOUSE") || codeOrType === "EQ-01"
              ? [{ code: "EQ-01" }, { facilityType: "DRYHOUSE" }]
              : []),
          ],
        });
      }
    }

    if (!equipment) {
      equipment =
        (await GeoDirectEquipment.findOne({ facilityType: "DRYHOUSE", isActive: true })) ||
        (await GeoDirectEquipment.findOne({ code: "EQ-01" }));
    }

    if (!equipment) {
      return res.status(404).json({
        success: false,
        message: "Fasilitas geothermal tidak ditemukan.",
      });
    }

    let customerDpBalance = 0;
    if (req.authUser?._id) {
      customerDpBalance = await calculateCustomerDpBalance(req.authUser._id);
    }

    const requestedVolume =
      Number(
        volumeKg ||
          rawMaterialKg ||
          productionNeeds?.rawMaterialKg ||
          productionNeeds?.volumeKg
      ) || 500;

    const calculation = calculateRentalCost(equipment, {
      durationDays: Math.max(1, parseInt(durationDays, 10) || 3),
      productionNeeds: {
        ...productionNeeds,
        rawMaterialKg: requestedVolume,
        volumeKg: requestedVolume,
      },
      volumeKg: requestedVolume,
      rawMaterialKg: requestedVolume,
      occupancyTier,
      occupancyPercent,
      customerDpBalance,
    });

    return res.status(200).json({
      success: true,
      data: {
        equipment: {
          id: equipment._id,
          code: equipment.code,
          name: equipment.name,
          basePrice: equipment.basePrice,
          dpPercentage: equipment.dpPercentage,
          pricingUnit: equipment.pricingUnit,
          facilityType: equipment.facilityType || "DRYHOUSE",
        },
        calculation,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Gagal menghitung kalkulasi harga: " + error.message,
    });
  }
};

exports.getDryhouseAvailability = async (req, res) => {
  try {
    const { date, startDate, endDate, month, requestedKg, equipmentId } = req.query;

    // Load equipment configuration from database if exists
    let equipment = null;
    if (equipmentId) {
      if (mongoose.Types.ObjectId.isValid(equipmentId)) {
        equipment = await GeoDirectEquipment.findById(equipmentId).lean();
      }
      if (!equipment) {
        const codeOrType = String(equipmentId).toUpperCase();
        equipment = await GeoDirectEquipment.findOne({
          $or: [
            { code: codeOrType },
            { facilityType: codeOrType },
            ...(codeOrType.includes("DRYHOUSE") || codeOrType === "EQ-01"
              ? [{ code: "EQ-01" }, { facilityType: "DRYHOUSE" }]
              : []),
          ],
        }).lean();
      }
    }
    if (!equipment) {
      equipment = await GeoDirectEquipment.findOne({
        facilityType: "DRYHOUSE",
        isActive: true,
      }).lean();
    }

    const isDryhouse =
      equipment?.facilityType === "DRYHOUSE" ||
      equipment?.pricingFormulaType === "DRYHOUSE_TIERED" ||
      equipment?.code === "EQ-01";

    const TOTAL_CAPACITY_KG = equipment?.maxBatchCapacityKg || (isDryhouse ? 6000 : 1000);
    const TOTAL_UNITS = equipment?.totalUnits || (isDryhouse ? 4 : 1);
    const MIN_VOLUME_KG = isDryhouse ? 100 : 1;
    const systemStatus = equipment?.systemStatus || "OPERATIONAL";
    const maintenanceNote = equipment?.maintenanceNote || "";
    const blackoutDates = Array.isArray(equipment?.blackoutDates) ? equipment.blackoutDates : [];

    // Check system-level operational status
    const isSystemAvailable = systemStatus === "OPERATIONAL" && equipment?.isAvailable !== false;

    // Equipment filter to isolate bookings strictly by tool
    const equipFilter = equipment?._id
      ? {
          $or: [
            { equipment: equipment._id },
            { "equipmentSnapshot.code": equipment.code },
          ],
        }
      : {};

    // Determine target date range
    let startQueryDate, endQueryDate;
    if (startDate && endDate) {
      startQueryDate = new Date(startDate);
      startQueryDate.setHours(0, 0, 0, 0);
      endQueryDate = new Date(endDate);
      endQueryDate.setHours(23, 59, 59, 999);
    } else {
      const targetDate = date ? new Date(date) : new Date();
      startQueryDate = new Date(targetDate);
      startQueryDate.setHours(0, 0, 0, 0);
      endQueryDate = new Date(targetDate);
      endQueryDate.setHours(23, 59, 59, 999);
    }

    // Check blackout dates
    const isDateBlackedOut = blackoutDates.some((bd) => {
      const bDate = new Date(bd);
      return bDate >= startQueryDate && bDate <= endQueryDate;
    });

    // Active overlapping bookings for this specific equipment
    const activeBookings = await GeoDirectBooking.find({
      ...equipFilter,
      bookingStatus: {
        $in: ["WAITING_PAYMENT", "PAYMENT_REVIEW", "WAITING_APPROVAL", "APPROVED"],
      },
      "rentalSchedule.startDate": { $lte: endQueryDate },
      "rentalSchedule.endDate": { $gte: startQueryDate },
    }).lean();

    let bookedCapacityKg = 0;
    for (const b of activeBookings) {
      const vol =
        Number(b.productionNeeds?.rawMaterialKg || b.productionNeeds?.volumeKg) ||
        Number(b.pricingSnapshot?.volumeKg) ||
        0;
      bookedCapacityKg += vol;
    }

    const remainingCapacityKg = Math.max(0, TOTAL_CAPACITY_KG - bookedCapacityKg);
    const occupancyPercent = isDryhouse
      ? Math.min(100, Math.round((bookedCapacityKg / TOTAL_CAPACITY_KG) * 100))
      : Math.min(100, Math.round((activeBookings.length / TOTAL_UNITS) * 100));

    let tierLabel = "0–30%";
    let discountPercent = 50;
    let ratePerKg = 500;

    if (occupancyPercent > 80) {
      tierLabel = "Di atas 80%";
      discountPercent = 0;
      ratePerKg = 1000;
    } else if (occupancyPercent > 60) {
      tierLabel = "Di atas 60% sampai 80%";
      discountPercent = 10;
      ratePerKg = 900;
    } else if (occupancyPercent > 30) {
      tierLabel = "Di atas 30% sampai 60%";
      discountPercent = 30;
      ratePerKg = 700;
    }

    const reqKgNum = Number(requestedKg) || 0;
    const isDateAvailable = isDryhouse
      ? isSystemAvailable && !isDateBlackedOut && remainingCapacityKg >= Math.max(MIN_VOLUME_KG, reqKgNum)
      : isSystemAvailable && !isDateBlackedOut && activeBookings.length < TOTAL_UNITS;
    let unavailableReason = "";

    if (!isSystemAvailable) {
      unavailableReason = maintenanceNote || `Fasilitas sedang ${systemStatus === "MAINTENANCE" ? "dalam Pemeliharaan (Maintenance)" : "Nonaktif Sementara"}.`;
    } else if (isDateBlackedOut) {
      unavailableReason = "Tanggal yang dipilih ditutup untuk operasional/pemeliharaan terjadwal PGE.";
    } else if (isDryhouse && remainingCapacityKg < MIN_VOLUME_KG) {
      unavailableReason = `Kapasitas penuh untuk jadwal tersebut (Sisa: ${remainingCapacityKg} kg). Silakan pilih tanggal lain.`;
    } else if (isDryhouse && reqKgNum > remainingCapacityKg) {
      unavailableReason = `Kapasitas tidak mencukupi. Sisa kuota: ${remainingCapacityKg} kg, sedangkan Anda meminta ${reqKgNum} kg.`;
    } else if (!isDryhouse && activeBookings.length >= TOTAL_UNITS) {
      unavailableReason = `Semua unit fasilitas (${TOTAL_UNITS} unit) telah terisi pada jadwal tersebut. Silakan pilih tanggal lain.`;
    }

    const facilityStatus =
      !isSystemAvailable
        ? "Pemeliharaan"
        : isDateBlackedOut
        ? "Jadwal Tutup"
        : (isDryhouse ? remainingCapacityKg < MIN_VOLUME_KG : activeBookings.length >= TOTAL_UNITS)
        ? "Penuh"
        : bookedCapacityKg > 0 || activeBookings.length > 0
        ? "Tersedia Sebagian"
        : "Tersedia Penuh";

    // If month is requested (e.g. "2026-11"), calculate daily map for calendar
    let dailyMap = undefined;
    if (month) {
      dailyMap = {};
      const [mYear, mMonth] = month.split("-").map(Number);
      const daysInMonth = new Date(mYear, mMonth, 0).getDate();

      const mStart = new Date(mYear, mMonth - 1, 1, 0, 0, 0);
      const mEnd = new Date(mYear, mMonth - 1, daysInMonth, 23, 59, 59);

      const monthBookings = await GeoDirectBooking.find({
        ...equipFilter,
        bookingStatus: {
          $in: ["WAITING_PAYMENT", "PAYMENT_REVIEW", "WAITING_APPROVAL", "APPROVED"],
        },
        "rentalSchedule.startDate": { $lte: mEnd },
        "rentalSchedule.endDate": { $gte: mStart },
      }).lean();

      for (let day = 1; day <= daysInMonth; day++) {
        const dStr = `${mYear}-${String(mMonth).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
        const isBlack = blackoutDates.includes(dStr);
        let dayBooked = 0;
        let dayOverlappingCount = 0;

        for (const mb of monthBookings) {
          const bStartStr = mb.rentalSchedule?.startDate instanceof Date
            ? mb.rentalSchedule.startDate.toISOString().slice(0, 10)
            : String(mb.rentalSchedule?.startDate || "").slice(0, 10);
          const bEndStr = mb.rentalSchedule?.endDate instanceof Date
            ? mb.rentalSchedule.endDate.toISOString().slice(0, 10)
            : String(mb.rentalSchedule?.endDate || "").slice(0, 10);

          if (bStartStr <= dStr && bEndStr >= dStr) {
            dayOverlappingCount++;
            const v =
              Number(mb.productionNeeds?.rawMaterialKg || mb.productionNeeds?.volumeKg) ||
              Number(mb.pricingSnapshot?.volumeKg) ||
              0;
            dayBooked += v;
          }
        }

        const dayRemaining = Math.max(0, TOTAL_CAPACITY_KG - dayBooked);
        const dayOcc = isDryhouse
          ? Math.min(100, Math.round((dayBooked / TOTAL_CAPACITY_KG) * 100))
          : Math.min(100, Math.round((dayOverlappingCount / TOTAL_UNITS) * 100));

        const dayFull = isDryhouse
          ? dayRemaining < MIN_VOLUME_KG || (TOTAL_CAPACITY_KG > 0 && dayRemaining === 0)
          : dayOverlappingCount >= TOTAL_UNITS;

        dailyMap[dStr] = {
          date: dStr,
          bookedKg: dayBooked,
          remainingKg: dayRemaining,
          occupancyPercent: dayOcc,
          isAvailable: isSystemAvailable && !isBlack && !dayFull,
          isFull: dayFull,
          isMaintenance: isBlack || !isSystemAvailable,
          overlappingCount: dayOverlappingCount,
        };
      }
    }

    return res.status(200).json({
      success: true,
      data: {
        totalUnits: TOTAL_UNITS,
        totalMaxCapacityKg: TOTAL_CAPACITY_KG,
        maxCapacityKg: TOTAL_CAPACITY_KG,
        minVolumeKg: MIN_VOLUME_KG,
        bookedCapacityKg,
        currentOccupancyKg: bookedCapacityKg,
        remainingCapacityKg,
        occupancyPercent,
        occupancyTier: tierLabel,
        activeOccupancyTier: {
          occupancyRange: tierLabel,
          discountPercent,
          ratePerKg,
          tierKey:
            occupancyPercent > 80
              ? "80_plus"
              : occupancyPercent > 60
              ? "60_80"
              : occupancyPercent > 30
              ? "30_60"
              : "0_30",
        },
        discountPercent,
        ratePerKg,
        facilityStatus,
        systemStatus,
        isSystemAvailable,
        isDateAvailable,
        unavailableReason,
        blackoutDates,
        targetDate: startQueryDate.toISOString().slice(0, 10),
        startDate: startQueryDate.toISOString().slice(0, 10),
        endDate: endQueryDate.toISOString().slice(0, 10),
        activeBookingsCount: activeBookings.length,
        dailyMap,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Gagal memuat ketersediaan Dryhouse: " + error.message,
    });
  }
};

// ==========================================
// 3. PAYMENT METHODS CONTROLLERS
// ==========================================

exports.getPaymentMethods = async (req, res) => {
  try {
    const settings = await getOrCreatePaymentSettings();
    return res.status(200).json({
      success: true,
      data: settings,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Gagal memuat metode pembayaran: " + error.message,
    });
  }
};

exports.adminUpdatePaymentMethods = async (req, res) => {
  try {
    const {
      qrisEnabled,
      qrisImageUrl,
      qrisMerchantName,
      qrisNmid,
      bankAccounts,
      paymentInstructions,
      paymentDeadlineHours,
    } = req.body;

    let settings = await getOrCreatePaymentSettings();
    if (qrisEnabled !== undefined) settings.qrisEnabled = Boolean(qrisEnabled);
    if (qrisImageUrl !== undefined) settings.qrisImageUrl = qrisImageUrl;
    if (qrisMerchantName !== undefined) settings.qrisMerchantName = qrisMerchantName;
    if (qrisNmid !== undefined) settings.qrisNmid = qrisNmid;
    if (Array.isArray(bankAccounts)) settings.bankAccounts = bankAccounts;
    if (paymentInstructions !== undefined) settings.paymentInstructions = paymentInstructions;
    if (paymentDeadlineHours !== undefined)
      settings.paymentDeadlineHours = Math.max(1, Number(paymentDeadlineHours) || 24);
    const { adminId, adminName } = await resolveAdminActor(req.authUser);
    settings.updatedBy = adminId;

    await settings.save();

    await GeoDirectAuditLog.create({
      action: "PAYMENT_METHOD_CONFIG_UPDATED",
      actor: adminId,
      actorRole: "admin",
      actorName: adminName,
      notes: "Konfigurasi metode pembayaran QRIS & rekening bank diperbarui.",
    });

    return res.status(200).json({
      success: true,
      message: "Metode pembayaran berhasil diperbarui.",
      data: settings,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Gagal memperbarui metode pembayaran: " + error.message,
    });
  }
};

// ==========================================
// 4. BOOKING & DP FLOW CONTROLLERS
// ==========================================

exports.createBooking = async (req, res) => {
  try {
    const customerId = req.authUser?._id;
    if (!customerId) {
      return res.status(401).json({
        success: false,
        message: "Autentikasi diperlukan untuk melakukan booking.",
      });
    }

    const {
      equipmentId,
      customerSnapshot,
      rentalSchedule,
      usagePurpose,
      usageLocation,
      notes,
      productionNeeds,
      applyDpCredit,
    } = req.body;

    if (!equipmentId) {
      return res.status(400).json({
        success: false,
        message: "Alat yang dipilih wajib dicantumkan.",
      });
    }

    if (!usagePurpose || !usageLocation) {
      return res.status(400).json({
        success: false,
        message: "Tujuan dan lokasi penggunaan wajib diisi.",
      });
    }

    if (!rentalSchedule?.startDate || !rentalSchedule?.endDate) {
      return res.status(400).json({
        success: false,
        message: "Tanggal mulai dan selesai sewa wajib diisi.",
      });
    }

    const start = new Date(rentalSchedule.startDate);
    const end = new Date(rentalSchedule.endDate);
    if (isNaN(start.getTime()) || isNaN(end.getTime()) || end < start) {
      return res.status(400).json({
        success: false,
        message: "Rentang tanggal sewa tidak valid.",
      });
    }

    const diffMs = end.getTime() - start.getTime();
    const durationDays = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)) || 1);

    let equipment = null;
    if (mongoose.Types.ObjectId.isValid(equipmentId)) {
      equipment = await GeoDirectEquipment.findById(equipmentId);
    }
    if (!equipment) {
      const codeOrType = String(equipmentId).toUpperCase();
      equipment = await GeoDirectEquipment.findOne({
        $or: [
          { code: codeOrType },
          { facilityType: codeOrType },
          ...(codeOrType.includes("DRYHOUSE") || codeOrType === "EQ-01"
            ? [{ code: "EQ-01" }, { facilityType: "DRYHOUSE" }]
            : []),
        ],
      });
    }

    if (!equipment || !equipment.isActive) {
      return res.status(404).json({
        success: false,
        message: "Fasilitas tidak ditemukan atau sedang tidak aktif.",
      });
    }

    if (equipment.comingSoon) {
      return res.status(400).json({
        success: false,
        message: "Fasilitas ini masih dalam tahap riset & pengembangan (Coming Soon).",
      });
    }

    // Check system availability & maintenance
    if (equipment.systemStatus === "MAINTENANCE" || equipment.systemStatus === "OFFLINE" || equipment.isAvailable === false) {
      return res.status(400).json({
        success: false,
        message: equipment.maintenanceNote || `Fasilitas saat ini sedang ${equipment.systemStatus === "MAINTENANCE" ? "dalam Pemeliharaan (Maintenance)" : "Nonaktif Sementara"}.`,
      });
    }

    // Check blackout dates
    if (Array.isArray(equipment.blackoutDates) && equipment.blackoutDates.length > 0) {
      const isBlackedOut = equipment.blackoutDates.some((bd) => {
        const bDate = new Date(bd);
        return bDate >= start && bDate <= end;
      });
      if (isBlackedOut) {
        return res.status(400).json({
          success: false,
          message: "Jadwal yang dipilih bertepatan dengan tanggal pemeliharaan / penutupan terjadwal PGE.",
        });
      }
    }

    // Capacity & Real Occupancy Validation for Dryhouse
    const isDryhouse =
      equipment.facilityType === "DRYHOUSE" ||
      equipment.pricingFormulaType === "DRYHOUSE_TIERED" ||
      equipment.code === "EQ-01";

    let requestedVolumeKg =
      Number(productionNeeds?.rawMaterialKg || productionNeeds?.volumeKg) || 500;

    let calcOccupancyPercent = 25;
    const maxCapacity = equipment.maxBatchCapacityKg || 6000;

    if (isDryhouse) {
      if (requestedVolumeKg < 100) {
        return res.status(400).json({
          success: false,
          message: "Volume minimal pengeringan di Geothermal Dryhouse adalah 100 kg.",
        });
      }
      if (requestedVolumeKg > maxCapacity) {
        return res.status(400).json({
          success: false,
          message: `Volume melebihi kapasitas maksimum batch Dryhouse (${maxCapacity.toLocaleString("id-ID")} kg).`,
        });
      }

      // Check overlapping bookings to prevent overbooking for Dryhouse
      const overlappingBookings = await GeoDirectBooking.find({
        $or: [
          { equipment: equipment._id },
          { "equipmentSnapshot.code": equipment.code },
        ],
        bookingStatus: {
          $in: ["WAITING_PAYMENT", "PAYMENT_REVIEW", "WAITING_APPROVAL", "APPROVED"],
        },
        "rentalSchedule.startDate": { $lte: end },
        "rentalSchedule.endDate": { $gte: start },
      }).lean();

      let activeBookedKg = 0;
      for (const ob of overlappingBookings) {
        const v =
          Number(
            ob.productionNeeds?.rawMaterialKg ||
              ob.productionNeeds?.volumeKg ||
              ob.pricingSnapshot?.volumeKg
          ) || 0;
        activeBookedKg += v;
      }

      if (activeBookedKg + requestedVolumeKg > maxCapacity) {
        const sisaKg = Math.max(0, maxCapacity - activeBookedKg);
        return res.status(400).json({
          success: false,
          message: `Kapasitas Dryhouse tidak mencukupi untuk jadwal tersebut. Sisa kapasitas: ${sisaKg.toLocaleString("id-ID")} kg. Silakan sesuaikan volume atau pilih tanggal lain agar tidak bentrok.`,
        });
      }

      calcOccupancyPercent = Math.min(100, Math.round((activeBookedKg / maxCapacity) * 100));
    } else {
      // General Equipment (EQ-02 Dehydrator, EQ-03 Dry Tube, etc.)
      const totalAvailableUnits = equipment.totalUnits || 1;
      const overlappingBookings = await GeoDirectBooking.find({
        $or: [
          { equipment: equipment._id },
          { "equipmentSnapshot.code": equipment.code },
        ],
        bookingStatus: {
          $in: ["WAITING_PAYMENT", "PAYMENT_REVIEW", "WAITING_APPROVAL", "APPROVED"],
        },
        "rentalSchedule.startDate": { $lte: end },
        "rentalSchedule.endDate": { $gte: start },
      }).lean();

      if (overlappingBookings.length >= totalAvailableUnits) {
        return res.status(400).json({
          success: false,
          message: `Fasilitas ${equipment.name} sudah dibooking penuh pada tanggal tersebut (${overlappingBookings.length} dari ${totalAvailableUnits} unit terisi). Silakan pilih tanggal sewa lain agar tidak bentrok.`,
        });
      }
    }

    // Resolve Customer DP Balance
    const availableCredit = await calculateCustomerDpBalance(customerId);
    const useCredit = applyDpCredit !== false && availableCredit > 0;

    // Run backend calculation engine with validated system occupancy
    const calculation = calculateRentalCost(equipment, {
      durationDays,
      productionNeeds: {
        ...productionNeeds,
        rawMaterialKg: requestedVolumeKg,
        volumeKg: requestedVolumeKg,
      },
      volumeKg: requestedVolumeKg,
      rawMaterialKg: requestedVolumeKg,
      occupancyPercent: calcOccupancyPercent,
      customerDpBalance: useCredit ? availableCredit : 0,
    });

    // Generate unique Booking Code
    const todayStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const bookingCode = `GDU-${todayStr}-${randomSuffix}`;

    // Resolve Customer Profile snapshot
    const user = await User.findById(customerId).lean();
    const resolvedCustomer = {
      name: customerSnapshot?.name || user?.name || "Customer PGE",
      email: customerSnapshot?.email || user?.email || "",
      phone: customerSnapshot?.phone || user?.phone || user?.phoneNumber || "",
      company: customerSnapshot?.company || user?.company || "",
      address: customerSnapshot?.address || user?.address || "",
    };

    if (!resolvedCustomer.phone) {
      return res.status(400).json({
        success: false,
        message: "Nomor telepon customer wajib dicantumkan.",
      });
    }

    // Determine initial booking and payment status
    let initialBookingStatus = "WAITING_PAYMENT";
    let initialPaymentStatus = "UNPAID";
    let appliedLedgerAmount = 0;

    if (calculation.netDpDue === 0 && calculation.dpCreditApplied > 0) {
      // DP fully covered by verified balance from rejected booking!
      initialBookingStatus = "WAITING_APPROVAL";
      initialPaymentStatus = "VERIFIED";
      appliedLedgerAmount = calculation.dpCreditApplied;
    }

    // Setup Drying Progress Object & Normalize Method
    const coffeeType =
      productionNeeds?.coffeeType || productionNeeds?.productType || "Arabika";

    const rawDryingMethod = String(
      productionNeeds?.dryingMethod || productionNeeds?.dryingMethodName || "GEOTHERMAL_WASH"
    ).trim();

    let dryingMethod = "GEOTHERMAL_WASH";
    let dryingMethodName = "Geothermal Wash";

    const cleanMethodUpper = rawDryingMethod.toUpperCase().replace(/[\s-]+/g, "_");
    if (cleanMethodUpper.includes("HONEY")) {
      dryingMethod = "HONEY_SKIN_CONTACT";
      dryingMethodName = "Honey Skin Contact";
    } else if (cleanMethodUpper.includes("NATURAL")) {
      dryingMethod = "NATURAL_QUICK_DRY";
      dryingMethodName = "Natural Quick Dry";
    } else if (cleanMethodUpper.includes("WASH")) {
      dryingMethod = "GEOTHERMAL_WASH";
      dryingMethodName = "Geothermal Wash";
    } else if (rawDryingMethod) {
      dryingMethod = "OTHER";
      dryingMethodName = rawDryingMethod;
    }

    const dryingProgress = {
      currentStage: "WAITING_CONFIRMATION",
      coffeeType,
      dryingMethod,
      dryingMethodName,
      initialWeightKg: requestedVolumeKg,
      finalWeightKg: null,
      moistureContentPercent: null,
      occupancyTier: calculation.occupancyTierLabel || "0–30%",
      discountPercent:
        calculation.discountPercent !== undefined ? calculation.discountPercent : 50,
      appliedRatePerKg:
        calculation.effectiveRatePerKg || calculation.ratePerKg || 500,
      stageHistory: [
        {
          stage: "WAITING_CONFIRMATION",
          stageLabel: "Menunggu Konfirmasi",
          timestamp: new Date(),
          notes: "Pemesanan berhasil dibuat, menunggu pembayaran & verifikasi DP.",
          updatedBy: resolvedCustomer.name,
        },
      ],
    };

    // Create Booking
    const booking = await GeoDirectBooking.create({
      bookingCode,
      customer: customerId,
      customerSnapshot: resolvedCustomer,
      equipment: equipment._id,
      equipmentSnapshot: {
        code: equipment.code,
        name: equipment.name,
        description: equipment.description,
        imageUrl: equipment.imageUrl,
        basePrice: equipment.basePrice,
        pricingUnit: equipment.pricingUnit,
      },
      rentalSchedule: {
        startDate: start,
        endDate: end,
        durationDays,
      },
      usagePurpose,
      usageLocation,
      notes: notes || "",
      productionNeeds: {
        ...productionNeeds,
        rawMaterialKg: requestedVolumeKg,
        volumeKg: requestedVolumeKg,
        coffeeType,
        dryingMethod,
        dryingMethodName,
      },
      pricingSnapshot: {
        basePrice: calculation.basePrice,
        durationDays: calculation.durationDays,
        subtotalBase: calculation.subtotalBase,
        productionAddonRate: calculation.productionAddonRate || 0,
        productionAddonTotal: calculation.productionAddonTotal || 0,
        totalRentalCost: calculation.totalRentalCost,
        dpPercentage: calculation.dpPercentage,
        requiredDpAmount: calculation.requiredDpAmount,
        dpCreditApplied: calculation.dpCreditApplied,
        netDpDue: calculation.netDpDue,
        remainingBalance: calculation.remainingBalance,
        formulaApplied: calculation.formulaApplied,
        volumeKg: requestedVolumeKg,
        ratePerKg: calculation.ratePerKg || calculation.effectiveRatePerKg,
        occupancyTier: calculation.occupancyTierLabel || "0–30%",
        discountPercent: calculation.discountPercent || 50,
      },
      dryingProgress,
      bookingStatus: initialBookingStatus,
      paymentStatus: initialPaymentStatus,
      paymentProof:
        initialPaymentStatus === "VERIFIED"
          ? {
              fileUrl: "",
              fileName: "DP_CREDIT_LEDGER",
              fileType: "LEDGER_CREDIT",
              uploadedAt: new Date(),
              paymentMethodType: "DP_BALANCE",
            }
          : { paymentMethodType: "NONE" },
    });

    // If DP Credit was applied, deduct from Ledger
    if (appliedLedgerAmount > 0) {
      const remainingCustBalance = availableCredit - appliedLedgerAmount;
      await GeoDirectDpLedger.create({
        customer: customerId,
        transactionType: "DEBIT_APPLIED_TO_BOOKING",
        amount: appliedLedgerAmount,
        targetBooking: booking._id,
        balanceAfter: remainingCustBalance,
        notes: `Penggunaan saldo DP kredit untuk booking ${booking.bookingCode}`,
        performedBy: customerId,
        idempotencyKey: `DEBIT_${booking._id}_${appliedLedgerAmount}`,
      });
    }

    // Audit Log
    await GeoDirectAuditLog.create({
      action: "BOOKING_CREATED",
      bookingId: booking._id,
      bookingCode: booking.bookingCode,
      actor: customerId,
      actorRole: "customer",
      actorName: resolvedCustomer.name,
      newStatus: {
        bookingStatus: booking.bookingStatus,
        paymentStatus: booking.paymentStatus,
      },
      notes: `Booking diajukan oleh customer. Net DP: Rp ${calculation.netDpDue}`,
      metadata: { calculation },
    });

    // Notify Customer
    await sendSystemNotification({
      userId: customerId,
      title: "Booking Geo Direct Use Berhasil Dibuat",
      message: `Booking ${booking.bookingCode} berhasil diajukan. Nominal DP: Rp ${calculation.netDpDue.toLocaleString(
        "id-ID"
      )}.`,
      relatedId: booking._id,
    });

    return res.status(201).json({
      success: true,
      message: "Pengajuan sewa alat berhasil dibuat.",
      data: booking,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Gagal membuat booking: " + error.message,
    });
  }
};

exports.getMyBookings = async (req, res) => {
  try {
    const customerId = req.authUser?._id;
    const bookings = await GeoDirectBooking.find({ customer: customerId })
      .sort({ createdAt: -1 })
      .populate("equipment");

    return res.status(200).json({
      success: true,
      data: bookings,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Gagal memuat riwayat booking: " + error.message,
    });
  }
};

exports.getBookingDetail = async (req, res) => {
  try {
    const { id } = req.params;
    let booking = null;
    if (mongoose.Types.ObjectId.isValid(id)) {
      booking = await GeoDirectBooking.findById(id).populate("equipment");
    } else {
      booking = await GeoDirectBooking.findOne({ bookingCode: id }).populate("equipment");
    }

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Data booking tidak ditemukan.",
      });
    }

    // Authorization: customer can only view their own booking
    if (
      req.authUser &&
      !["admin", "superadmin", "super_admin"].includes(String(req.authUser.role || "").toLowerCase()) &&
      String(booking.customer) !== String(req.authUser._id)
    ) {
      return res.status(403).json({
        success: false,
        message: "Akses ditolak. Anda tidak berhak melihat transaksi ini.",
      });
    }

    return res.status(200).json({
      success: true,
      data: booking,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Gagal memuat detail booking: " + error.message,
    });
  }
};

exports.cancelOrDeleteBooking = async (req, res) => {
  try {
    const customerId = req.authUser?._id;
    const { id } = req.params;

    let booking = null;
    if (mongoose.Types.ObjectId.isValid(id)) {
      booking = await GeoDirectBooking.findById(id);
    } else {
      booking = await GeoDirectBooking.findOne({ bookingCode: id });
    }

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Data pengajuan sewa tidak ditemukan.",
      });
    }

    const isAdmin = ["admin", "superadmin", "super_admin"].includes(
      String(req.authUser?.role || "").toLowerCase()
    );

    if (String(booking.customer) !== String(customerId) && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Akses ditolak. Anda tidak berhak membatalkan pengajuan ini.",
      });
    }

    // Only allow cancelling/deleting if payment has not been verified/approved
    if (booking.paymentStatus === "VERIFIED" || booking.bookingStatus === "APPROVED") {
      return res.status(400).json({
        success: false,
        message: "Pengajuan sewa yang sudah diverifikasi atau disetujui tidak dapat dihapus langsung. Silakan hubungi Admin PGE Kamojang.",
      });
    }

    const bookingCode = booking.bookingCode;
    await GeoDirectBooking.findByIdAndDelete(booking._id);

    try {
      await GeoDirectAuditLog.create({
        action: "CUSTOMER_CANCELLED_BOOKING",
        bookingId: booking._id,
        bookingCode: bookingCode,
        actor: customerId,
        actorRole: isAdmin ? "admin" : "customer",
        previousState: {
          bookingStatus: booking.bookingStatus,
          paymentStatus: booking.paymentStatus,
        },
        newState: {
          bookingStatus: "DELETED",
        },
        notes: `Pengajuan sewa ${bookingCode} dibatalkan & dihapus oleh ${isAdmin ? "Admin" : "Customer"}. Kuota jadwal telah dilepaskan kembali.`,
      });
    } catch {}

    return res.status(200).json({
      success: true,
      message: `Pengajuan sewa ${bookingCode} berhasil dibatalkan dan dihapus. Kuota jadwal telah dilepaskan kembali.`,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Gagal membatalkan pengajuan sewa: " + error.message,
    });
  }
};

exports.uploadPaymentProof = async (req, res) => {
  try {
    const { id } = req.params;
    const customerId = req.authUser?._id;
    const { fileUrl, fileName, fileType, paymentMethodType, transferToBank } = req.body;

    if (!fileUrl) {
      return res.status(400).json({
        success: false,
        message: "Bukti transfer pembayaran wajib diunggah.",
      });
    }

    const booking = await GeoDirectBooking.findById(id);
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Data booking tidak ditemukan.",
      });
    }

    if (String(booking.customer) !== String(customerId) && req.authUser?.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Akses ditolak.",
      });
    }

    if (booking.bookingStatus === "APPROVED") {
      return res.status(400).json({
        success: false,
        message: "Booking sudah disetujui, bukti pembayaran tidak dapat diubah.",
      });
    }

    const prevBookingStatus = booking.bookingStatus;
    const prevPaymentStatus = booking.paymentStatus;

    // Update Payment Proof
    booking.paymentProof = {
      fileUrl,
      fileName: fileName || "bukti_pembayaran.jpg",
      fileType: fileType || "image/jpeg",
      uploadedAt: new Date(),
      paymentMethodType: paymentMethodType || "BANK_TRANSFER",
      transferToBank: transferToBank || "",
    };

    booking.paymentStatus = "WAITING_VERIFICATION";
    booking.bookingStatus = "PAYMENT_REVIEW";
    await booking.save();

    await GeoDirectAuditLog.create({
      action: "PAYMENT_PROOF_UPLOADED",
      bookingId: booking._id,
      bookingCode: booking.bookingCode,
      actor: customerId,
      actorRole: "customer",
      actorName: req.authUser?.name || "Customer",
      previousStatus: { bookingStatus: prevBookingStatus, paymentStatus: prevPaymentStatus },
      newStatus: { bookingStatus: booking.bookingStatus, paymentStatus: booking.paymentStatus },
      notes: "Customer mengunggah bukti pembayaran DP.",
    });

    // Notify Customer
    await sendSystemNotification({
      userId: customerId,
      title: "Bukti Pembayaran DP Terkirim",
      message: `Bukti transfer untuk booking ${booking.bookingCode} berhasil dikirim. Menunggu verifikasi tim Admin PGE.`,
      relatedId: booking._id,
    });

    // Notify All Admins & Emit Realtime Notification
    try {
      const adminUsers = await User.find({ role: "admin" }).select("_id");
      for (const adm of adminUsers) {
        await sendSystemNotification({
          userId: adm._id,
          title: "Bukti Pembayaran DP Masuk ⚡",
          message: `Bukti transfer DP untuk booking ${booking.bookingCode} telah dikirim oleh ${booking.customerSnapshot?.name || "Customer"}. Mohon segera verifikasi.`,
          relatedId: booking._id,
        });
      }
      req.io?.emit("geo_direct:payment_uploaded", {
        bookingId: booking._id,
        bookingCode: booking.bookingCode,
        customerName: booking.customerSnapshot?.name,
      });
      req.io?.emit("new_registration", { type: "geo_direct_payment", bookingCode: booking.bookingCode });
    } catch {}

    return res.status(200).json({
      success: true,
      message: "Bukti pembayaran berhasil diunggah. Menunggu verifikasi Admin.",
      data: booking,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Gagal mengunggah bukti pembayaran: " + error.message,
    });
  }
};

exports.resubmitBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const customerId = req.authUser?._id;
    const {
      rentalSchedule,
      usagePurpose,
      usageLocation,
      notes,
      productionNeeds,
    } = req.body;

    const booking = await GeoDirectBooking.findById(id);
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Data booking tidak ditemukan.",
      });
    }

    if (String(booking.customer) !== String(customerId)) {
      return res.status(403).json({
        success: false,
        message: "Akses ditolak.",
      });
    }

    if (booking.bookingStatus !== "REJECTED") {
      return res.status(400).json({
        success: false,
        message: "Hanya booking dengan status REJECTED yang dapat diajukan ulang.",
      });
    }

    const equipment = await GeoDirectEquipment.findById(booking.equipment);
    if (!equipment) {
      return res.status(404).json({
        success: false,
        message: "Data alat tidak ditemukan.",
      });
    }

    // Save previous snapshot into revision history
    booking.revisionHistory.push({
      revisionIndex: (booking.revisionHistory.length || 0) + 1,
      rejectionReason: booking.approvalDetails?.rejectionReason || "Revisi formulir",
      rejectedAt: booking.approvalDetails?.approvedAt || new Date(),
      rejectedByName: booking.approvalDetails?.approvedByName || "Admin PGE",
      resubmittedAt: new Date(),
      previousSnapshot: {
        rentalSchedule: booking.rentalSchedule,
        usagePurpose: booking.usagePurpose,
        usageLocation: booking.usageLocation,
        productionNeeds: booking.productionNeeds,
        pricingSnapshot: booking.pricingSnapshot,
      },
    });

    // Re-calculate
    let durationDays = booking.rentalSchedule.durationDays;
    if (rentalSchedule?.startDate && rentalSchedule?.endDate) {
      const start = new Date(rentalSchedule.startDate);
      const end = new Date(rentalSchedule.endDate);
      booking.rentalSchedule.startDate = start;
      booking.rentalSchedule.endDate = end;
      durationDays = Math.max(1, Math.ceil((end - start) / (1000 * 60 * 60 * 24)) || 1);
      booking.rentalSchedule.durationDays = durationDays;
    }

    if (usagePurpose) booking.usagePurpose = usagePurpose;
    if (usageLocation) booking.usageLocation = usageLocation;
    if (notes !== undefined) booking.notes = notes;
    if (productionNeeds) booking.productionNeeds = productionNeeds;

    // Check customer available DP balance
    const availableCredit = await calculateCustomerDpBalance(customerId);
    const calculation = calculateRentalCost(equipment, {
      durationDays,
      productionNeeds: booking.productionNeeds,
      customerDpBalance: availableCredit,
    });

    booking.pricingSnapshot = {
      basePrice: calculation.basePrice,
      durationDays: calculation.durationDays,
      subtotalBase: calculation.subtotalBase,
      productionAddonRate: calculation.productionAddonRate,
      productionAddonTotal: calculation.productionAddonTotal,
      totalRentalCost: calculation.totalRentalCost,
      dpPercentage: calculation.dpPercentage,
      requiredDpAmount: calculation.requiredDpAmount,
      dpCreditApplied: calculation.dpCreditApplied,
      netDpDue: calculation.netDpDue,
      remainingBalance: calculation.remainingBalance,
      formulaApplied: calculation.formulaApplied,
    };

    if (calculation.netDpDue === 0 && calculation.dpCreditApplied > 0) {
      booking.bookingStatus = "WAITING_APPROVAL";
      booking.paymentStatus = "VERIFIED";

      // Deduct applied amount from ledger
      const remaining = availableCredit - calculation.dpCreditApplied;
      await GeoDirectDpLedger.create({
        customer: customerId,
        transactionType: "DEBIT_APPLIED_TO_BOOKING",
        amount: calculation.dpCreditApplied,
        targetBooking: booking._id,
        balanceAfter: remaining,
        notes: `Penggunaan saldo DP kredit untuk revisi pengajuan ${booking.bookingCode}`,
        performedBy: customerId,
        idempotencyKey: `RESUBMIT_${booking._id}_${Date.now()}`,
      });
    } else {
      booking.bookingStatus = "WAITING_PAYMENT";
      booking.paymentStatus = "UNPAID";
    }

    await booking.save();

    await GeoDirectAuditLog.create({
      action: "BOOKING_RESUBMITTED",
      bookingId: booking._id,
      bookingCode: booking.bookingCode,
      actor: customerId,
      actorRole: "customer",
      actorName: req.authUser?.name || "Customer",
      newStatus: { bookingStatus: booking.bookingStatus, paymentStatus: booking.paymentStatus },
      notes: "Customer mengajukan perbaikan data booking.",
    });

    return res.status(200).json({
      success: true,
      message: "Pengajuan revisi berhasil dikirim.",
      data: booking,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Gagal mengajukan ulang: " + error.message,
    });
  }
};

// ==========================================
// 5. CUSTOMER DP LEDGER CONTROLLERS
// ==========================================

exports.getCustomerDpBalanceInfo = async (req, res) => {
  try {
    const customerId = req.authUser?._id;
    const balance = await calculateCustomerDpBalance(customerId);
    const ledger = await GeoDirectDpLedger.find({ customer: customerId })
      .sort({ createdAt: -1 })
      .populate("sourceBooking targetBooking");

    return res.status(200).json({
      success: true,
      data: {
        balance,
        history: ledger,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Gagal memuat saldo DP: " + error.message,
    });
  }
};

// ==========================================
// 6. ADMIN DASHBOARD & APPROVAL CONTROLLERS
// ==========================================

exports.adminGetDashboardStats = async (req, res) => {
  try {
    const [
      totalEquipments,
      totalBookings,
      waitingPaymentCount,
      paymentReviewCount,
      waitingApprovalCount,
      approvedCount,
      completedCount,
      rejectedCount,
    ] = await Promise.all([
      GeoDirectEquipment.countDocuments(),
      GeoDirectBooking.countDocuments(),
      GeoDirectBooking.countDocuments({ bookingStatus: "WAITING_PAYMENT" }),
      GeoDirectBooking.countDocuments({ bookingStatus: "PAYMENT_REVIEW" }),
      GeoDirectBooking.countDocuments({ bookingStatus: "WAITING_APPROVAL" }),
      GeoDirectBooking.countDocuments({
        bookingStatus: "APPROVED",
        "dryingProgress.currentStage": { $ne: "COMPLETED" },
      }),
      GeoDirectBooking.countDocuments({
        $or: [{ bookingStatus: "COMPLETED" }, { "dryingProgress.currentStage": "COMPLETED" }],
      }),
      GeoDirectBooking.countDocuments({ bookingStatus: "REJECTED" }),
    ]);

    // Financial calculations: GMV & Verified DP
    const financialAggregation = await GeoDirectBooking.aggregate([
      {
        $group: {
          _id: null,
          totalGmv: { $sum: "$pricingSnapshot.totalRentalCost" },
          totalVerifiedDp: {
            $sum: {
              $cond: [
                { $eq: ["$paymentStatus", "VERIFIED"] },
                "$pricingSnapshot.requiredDpAmount",
                0,
              ],
            },
          },
        },
      },
    ]);

    const stats = {
      totalEquipments,
      totalBookings,
      waitingPaymentCount,
      paymentReviewCount,
      waitingApprovalCount,
      approvedCount,
      completedCount,
      rejectedCount,
      totalGmv: financialAggregation[0]?.totalGmv || 0,
      totalVerifiedDp: financialAggregation[0]?.totalVerifiedDp || 0,
    };

    return res.status(200).json({
      success: true,
      data: stats,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Gagal memuat statistik Geo Direct Use: " + error.message,
    });
  }
};

exports.adminGetAllBookings = async (req, res) => {
  try {
    const { status, paymentStatus, search, equipmentId, page = 1, limit = 20 } = req.query;
    const query = {};

    if (status && status !== "ALL") {
      if (status === "COMPLETED") {
        query.$or = [
          { bookingStatus: "COMPLETED" },
          { "dryingProgress.currentStage": "COMPLETED" },
        ];
      } else if (status === "APPROVED") {
        query.bookingStatus = "APPROVED";
        query["dryingProgress.currentStage"] = { $ne: "COMPLETED" };
      } else {
        query.bookingStatus = status;
      }
    }
    if (paymentStatus && paymentStatus !== "ALL") {
      query.paymentStatus = paymentStatus;
    }
    if (equipmentId) {
      query.equipment = equipmentId;
    }
    if (search) {
      const regex = new RegExp(search.trim(), "i");
      query.$or = [
        { bookingCode: regex },
        { "customerSnapshot.name": regex },
        { "customerSnapshot.company": regex },
        { "customerSnapshot.phone": regex },
      ];
    }

    const skip = (Math.max(1, Number(page)) - 1) * Number(limit);
    const [bookings, totalCount] = await Promise.all([
      GeoDirectBooking.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .populate("equipment"),
      GeoDirectBooking.countDocuments(query),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        bookings,
        totalCount,
        currentPage: Number(page),
        totalPages: Math.ceil(totalCount / Number(limit)) || 1,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Gagal memuat daftar booking: " + error.message,
    });
  }
};

exports.adminVerifyPayment = async (req, res) => {
  try {
    const { id } = req.params;
    const { adminId, adminName } = await resolveAdminActor(req.authUser);

    const booking = await GeoDirectBooking.findById(id);
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Data booking tidak ditemukan.",
      });
    }

    if (!booking.paymentProof?.fileUrl && booking.pricingSnapshot.netDpDue > 0) {
      return res.status(400).json({
        success: false,
        message: "Customer belum mengunggah bukti transfer pembayaran.",
      });
    }

    const prevBookingStatus = booking.bookingStatus;
    const prevPaymentStatus = booking.paymentStatus;

    booking.paymentStatus = "VERIFIED";
    booking.bookingStatus = "WAITING_APPROVAL";
    booking.verificationDetails = {
      verifiedBy: adminId,
      verifiedByName: adminName,
      verifiedAt: new Date(),
      rejectionReason: "",
    };

    if (!booking.dryingProgress) {
      booking.dryingProgress = {};
    }
    booking.dryingProgress.currentStage = "CONFIRMED";
    if (!booking.dryingProgress.stageHistory) {
      booking.dryingProgress.stageHistory = [];
    }
    booking.dryingProgress.stageHistory.push({
      stage: "CONFIRMED",
      stageLabel: "Pesanan Dikonfirmasi",
      timestamp: new Date(),
      notes: "Pembayaran DP berhasil diverifikasi. Pesanan pengeringan dikonfirmasi.",
      updatedBy: adminName,
    });

    await booking.save();

    await GeoDirectAuditLog.create({
      action: "PAYMENT_VERIFIED",
      bookingId: booking._id,
      bookingCode: booking.bookingCode,
      actor: adminId,
      actorRole: "admin",
      actorName: adminName,
      previousStatus: { bookingStatus: prevBookingStatus, paymentStatus: prevPaymentStatus },
      newStatus: { bookingStatus: booking.bookingStatus, paymentStatus: booking.paymentStatus },
      notes: "Pembayaran DP diverifikasi oleh Admin PGE.",
    });

    await sendSystemNotification({
      userId: booking.customer,
      title: "Pembayaran DP Terverifikasi",
      message: `Pembayaran DP untuk booking ${booking.bookingCode} telah diverifikasi. Menunggu persetujuan (approval) sewa.`,
      relatedId: booking._id,
    });

    return res.status(200).json({
      success: true,
      message: "Pembayaran DP berhasil diverifikasi.",
      data: booking,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Gagal memverifikasi pembayaran: " + error.message,
    });
  }
};

exports.adminRejectPayment = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const { adminId, adminName } = await resolveAdminActor(req.authUser);

    if (!reason || !reason.trim()) {
      return res.status(400).json({
        success: false,
        message: "Alasan penolakan bukti pembayaran wajib diisi.",
      });
    }

    const booking = await GeoDirectBooking.findById(id);
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Data booking tidak ditemukan.",
      });
    }

    const prevBookingStatus = booking.bookingStatus;
    const prevPaymentStatus = booking.paymentStatus;

    booking.paymentStatus = "REJECTED";
    booking.bookingStatus = "WAITING_PAYMENT";
    booking.verificationDetails = {
      verifiedBy: adminId,
      verifiedByName: adminName,
      verifiedAt: new Date(),
      rejectionReason: reason.trim(),
    };

    await booking.save();

    await GeoDirectAuditLog.create({
      action: "PAYMENT_REJECTED",
      bookingId: booking._id,
      bookingCode: booking.bookingCode,
      actor: adminId,
      actorRole: "admin",
      actorName: adminName,
      previousStatus: { bookingStatus: prevBookingStatus, paymentStatus: prevPaymentStatus },
      newStatus: { bookingStatus: booking.bookingStatus, paymentStatus: booking.paymentStatus },
      notes: `Bukti transfer ditolak: ${reason.trim()}`,
    });

    await sendSystemNotification({
      userId: booking.customer,
      title: "Bukti Pembayaran Ditolak",
      message: `Bukti transfer untuk booking ${booking.bookingCode} tidak valid. Catatan: ${reason.trim()}`,
      relatedId: booking._id,
    });

    return res.status(200).json({
      success: true,
      message: "Bukti pembayaran ditolak.",
      data: booking,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Gagal menolak pembayaran: " + error.message,
    });
  }
};

exports.adminApproveBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const { notes } = req.body;
    const { adminId, adminName } = await resolveAdminActor(req.authUser);

    const booking = await GeoDirectBooking.findById(id);
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Data booking tidak ditemukan.",
      });
    }

    // Must be verified payment first
    if (booking.paymentStatus !== "VERIFIED") {
      return res.status(400).json({
        success: false,
        message: "Booking tidak dapat disetujui sebelum pembayaran DP diverifikasi.",
      });
    }

    const prevBookingStatus = booking.bookingStatus;

    // Issue Formal Invoice / Nota ID
    const today = new Date();
    const yr = today.getFullYear();
    const mo = String(today.getMonth() + 1).padStart(2, "0");
    const da = String(today.getDate()).padStart(2, "0");
    const invoiceNum = `NOTA-GDU/${yr}${mo}${da}/${booking.bookingCode.slice(-4)}`;

    booking.bookingStatus = "APPROVED";
    booking.approvalDetails = {
      approvedBy: adminId,
      approvedByName: adminName,
      approvedAt: new Date(),
      approvalNotes: notes || "Disetujui oleh Administrator PGE Kamojang.",
      rejectionReason: "",
    };

    booking.invoice = {
      invoiceNumber: invoiceNum,
      status: "ISSUED",
      issuedAt: new Date(),
      pdfUrl: "",
      revisionCount: (booking.invoice?.revisionCount || 0) + 1,
    };

    if (!booking.dryingProgress) {
      booking.dryingProgress = {};
    }
    booking.dryingProgress.currentStage = "WAITING_COFFEE_RECEIPT";
    if (!booking.dryingProgress.stageHistory) {
      booking.dryingProgress.stageHistory = [];
    }
    booking.dryingProgress.stageHistory.push({
      stage: "WAITING_COFFEE_RECEIPT",
      stageLabel: "Menunggu Penerimaan Kopi",
      timestamp: new Date(),
      notes: "Pengajuan sewa disetujui. Menunggu penerimaan bahan baku kopi di fasilitas Dryhouse PGE Kamojang.",
      updatedBy: adminName,
    });

    await booking.save();

    await GeoDirectAuditLog.create({
      action: "BOOKING_APPROVED",
      bookingId: booking._id,
      bookingCode: booking.bookingCode,
      actor: adminId,
      actorRole: "admin",
      actorName: adminName,
      previousStatus: { bookingStatus: prevBookingStatus, paymentStatus: booking.paymentStatus },
      newStatus: { bookingStatus: booking.bookingStatus, paymentStatus: booking.paymentStatus },
      notes: `Pengajuan sewa disetujui. Nota diterbitkan: ${invoiceNum}`,
      metadata: { invoiceNumber: invoiceNum },
    });

    await sendSystemNotification({
      userId: booking.customer,
      title: "Pengajuan Sewa Disetujui! 🍃",
      message: `Penyewaan ${booking.equipmentSnapshot.name} (${booking.bookingCode}) telah disetujui! Nota resmi ${invoiceNum} telah diterbitkan dan siap diunduh.`,
      relatedId: booking._id,
    });

    return res.status(200).json({
      success: true,
      message: "Pengajuan sewa berhasil disetujui dan Nota resmi diterbitkan.",
      data: booking,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Gagal menyetujui booking: " + error.message,
    });
  }
};

exports.adminRejectBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const { adminId, adminName } = await resolveAdminActor(req.authUser);

    if (!reason || !reason.trim()) {
      return res.status(400).json({
        success: false,
        message: "Alasan penolakan / catatan revisi wajib dicantumkan.",
      });
    }

    const booking = await GeoDirectBooking.findById(id);
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Data booking tidak ditemukan.",
      });
    }

    if (booking.bookingStatus === "APPROVED") {
      return res.status(400).json({
        success: false,
        message: "Booking yang sudah disetujui tidak dapat ditolak.",
      });
    }

    const prevBookingStatus = booking.bookingStatus;
    const prevPaymentStatus = booking.paymentStatus;

    booking.bookingStatus = "REJECTED";
    booking.approvalDetails = {
      approvedBy: adminId,
      approvedByName: adminName,
      approvedAt: new Date(),
      approvalNotes: "",
      rejectionReason: reason.trim(),
    };

    // FINANCIAL INTEGRITY (Phase 6):
    // If the customer already paid DP and payment was VERIFIED, credit that verified amount to customer DP Balance Ledger
    let creditedAmount = 0;
    if (prevPaymentStatus === "VERIFIED") {
      const verifiedAmount = booking.pricingSnapshot.requiredDpAmount || 0;
      if (verifiedAmount > 0) {
        // Idempotency check: Ensure we don't credit twice for this booking rejection
        const existingCredit = await GeoDirectDpLedger.findOne({
          sourceBooking: booking._id,
          transactionType: "CREDIT_FROM_REJECTION",
        });

        if (!existingCredit) {
          const currentBal = await calculateCustomerDpBalance(booking.customer);
          const newBal = currentBal + verifiedAmount;

          await GeoDirectDpLedger.create({
            customer: booking.customer,
            transactionType: "CREDIT_FROM_REJECTION",
            amount: verifiedAmount,
            sourceBooking: booking._id,
            balanceAfter: newBal,
            notes: `Saldo DP dari penolakan booking ${booking.bookingCode}. Alasan: ${reason.trim()}`,
            performedBy: adminId,
            idempotencyKey: `CREDIT_REJECT_${booking._id}`,
          });

          creditedAmount = verifiedAmount;
        }
      }
    }

    await booking.save();

    await GeoDirectAuditLog.create({
      action: "BOOKING_REJECTED",
      bookingId: booking._id,
      bookingCode: booking.bookingCode,
      actor: adminId,
      actorRole: "admin",
      actorName: adminName,
      previousStatus: { bookingStatus: prevBookingStatus, paymentStatus: prevPaymentStatus },
      newStatus: { bookingStatus: booking.bookingStatus, paymentStatus: booking.paymentStatus },
      notes: `Pengajuan ditolak dengan alasan: ${reason.trim()}. Kredit DP tersimpan: Rp ${creditedAmount}`,
      metadata: { creditedAmount },
    });

    await sendSystemNotification({
      userId: booking.customer,
      title: "Pengajuan Sewa Memerlukan Revisi",
      message: `Pengajuan ${booking.bookingCode} memerlukan revisi. Catatan Admin: ${reason.trim()}. Saldo DP yang telah dibayar aman dan dapat digunakan untuk pengajuan ulang.`,
      relatedId: booking._id,
    });

    return res.status(200).json({
      success: true,
      message: `Pengajuan sewa ditolak dengan catatan revisi.${
        creditedAmount > 0
          ? ` Saldo DP Rp ${creditedAmount.toLocaleString("id-ID")} tersimpan di deposit kredit customer.`
          : ""
      }`,
      data: booking,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Gagal menolak booking: " + error.message,
    });
  }
};

exports.adminGetDpLedgers = async (req, res) => {
  try {
    const { customerId } = req.query;
    const filter = customerId ? { customer: customerId } : {};
    const ledgers = await GeoDirectDpLedger.find(filter)
      .sort({ createdAt: -1 })
      .populate("customer", "name email phone")
      .populate("sourceBooking targetBooking");

    return res.status(200).json({
      success: true,
      data: ledgers,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Gagal memuat ledger DP: " + error.message,
    });
  }
};

exports.adminGetAuditLogs = async (req, res) => {
  try {
    const { bookingId } = req.query;
    const filter = bookingId ? { bookingId } : {};
    const logs = await GeoDirectAuditLog.find(filter).sort({ createdAt: -1 }).limit(100);
    return res.status(200).json({
      success: true,
      data: logs,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Gagal memuat audit log: " + error.message,
    });
  }
};

// ==========================================
// 4. DRYING PROGRESS & DIGITAL REPORT
// ==========================================

exports.adminUpdateDryingProgress = async (req, res) => {
  try {
    const { id } = req.params;
    const { stage, initialWeightKg, finalWeightKg, moistureContentPercent, notes } = req.body;
    const adminName = req.authUser?.name || "Admin/Operator PGE";

    const booking = await GeoDirectBooking.findById(id);
    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking tidak ditemukan." });
    }

    if (!booking.dryingProgress) {
      booking.dryingProgress = {
        stageHistory: [],
      };
    }

    const stageLabels = {
      WAITING_CONFIRMATION: "Menunggu Konfirmasi",
      CONFIRMED: "Pesanan Dikonfirmasi",
      WAITING_COFFEE_RECEIPT: "Menunggu Penerimaan Kopi",
      DRYING_IN_PROGRESS: "Proses Pengeringan",
      DRYING_COMPLETED: "Pengeringan Selesai",
      READY_FOR_PICKUP: "Siap Diambil",
      COMPLETED: "Selesai",
    };

    if (stage && stageLabels[stage]) {
      booking.dryingProgress.currentStage = stage;
      if (stage === "DRYING_IN_PROGRESS" && !booking.dryingProgress.startedAt) {
        booking.dryingProgress.startedAt = new Date();
      }
      if (stage === "COMPLETED" || stage === "DRYING_COMPLETED") {
        if (!booking.dryingProgress.completedAt) {
          booking.dryingProgress.completedAt = new Date();
        }
        if (stage === "COMPLETED") {
          booking.bookingStatus = "COMPLETED";
          booking.markModified("bookingStatus");
        }
      }
      booking.markModified("dryingProgress");
    }

    if (initialWeightKg !== undefined && initialWeightKg !== null) {
      booking.dryingProgress.initialWeightKg = Number(initialWeightKg);
    }
    if (finalWeightKg !== undefined && finalWeightKg !== null) {
      booking.dryingProgress.finalWeightKg = Number(finalWeightKg);
    }
    if (moistureContentPercent !== undefined && moistureContentPercent !== null) {
      booking.dryingProgress.moistureContentPercent = Number(moistureContentPercent);
    }
    if (notes) {
      booking.dryingProgress.operatorNotes = notes;
    }
    booking.dryingProgress.operatorName = adminName;

    // Append history
    if (!booking.dryingProgress.stageHistory) {
      booking.dryingProgress.stageHistory = [];
    }
    booking.dryingProgress.stageHistory.push({
      stage: stage || booking.dryingProgress.currentStage,
      stageLabel: stageLabels[stage] || stage,
      timestamp: new Date(),
      notes: notes || `Tahapan operasional diperbarui menjadi ${stageLabels[stage] || stage}.`,
      updatedBy: adminName,
    });

    await booking.save();

    await sendSystemNotification({
      userId: booking.customer,
      title: "Update Proses Pengeringan Kopi ♨️",
      message: `Proses pengeringan untuk booking ${booking.bookingCode} kini: ${stageLabels[stage] || stage}.`,
      relatedId: booking._id,
    });

    const populated = await GeoDirectBooking.findById(booking._id).populate("equipment");

    return res.status(200).json({
      success: true,
      message: "Progres pengeringan berhasil diperbarui.",
      data: populated || booking,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Gagal memperbarui progres pengeringan: " + error.message,
    });
  }
};

exports.getDigitalProcessingReport = async (req, res) => {
  try {
    const { id } = req.params;
    const booking = await GeoDirectBooking.findById(id).populate("equipment").lean();
    if (!booking) {
      return res.status(404).json({ success: false, message: "Data booking tidak ditemukan." });
    }

    // Customer or Admin can access
    if (
      req.authUser &&
      !["admin", "superadmin", "super_admin"].includes(String(req.authUser.role || "").toLowerCase()) &&
      String(booking.customer) !== String(req.authUser._id)
    ) {
      return res.status(403).json({ success: false, message: "Akses ditolak." });
    }

    const dp = booking.dryingProgress || {};
    const report = {
      bookingCode: booking.bookingCode,
      bookingId: booking._id,
      customerName: booking.customerSnapshot?.name || "-",
      customerCompany: booking.customerSnapshot?.company || "-",
      customerPhone: booking.customerSnapshot?.phone || "-",
      customerAddress: booking.customerSnapshot?.address || "-",
      coffeeType: dp.coffeeType || booking.productionNeeds?.coffeeType || "Arabika",
      dryingMethod: dp.dryingMethodName || dp.dryingMethod || "Geothermal Wash",
      initialWeightKg:
        dp.initialWeightKg ||
        booking.productionNeeds?.rawMaterialKg ||
        booking.pricingSnapshot?.volumeKg ||
        500,
      finalWeightKg: dp.finalWeightKg !== undefined ? dp.finalWeightKg : null,
      moistureContentPercent:
        dp.moistureContentPercent !== undefined ? dp.moistureContentPercent : null,
      startDate: booking.rentalSchedule?.startDate,
      endDate: booking.rentalSchedule?.endDate,
      durationDays: booking.rentalSchedule?.durationDays || 3,
      currentStage: dp.currentStage || "WAITING_CONFIRMATION",
      isDryingCompleted:
        dp.currentStage === "DRYING_COMPLETED" ||
        dp.currentStage === "READY_FOR_PICKUP" ||
        dp.currentStage === "COMPLETED",
      completionStatus:
        dp.currentStage === "COMPLETED"
          ? "Selesai"
          : dp.currentStage === "READY_FOR_PICKUP"
          ? "Siap Diambil"
          : dp.currentStage === "DRYING_COMPLETED"
          ? "Pengeringan Selesai"
          : "Dalam Proses",
      totalCost: booking.pricingSnapshot?.totalRentalCost || 0,
      verifiedDp:
        booking.paymentStatus === "VERIFIED"
          ? booking.pricingSnapshot?.requiredDpAmount
          : 0,
      remainingBalance: booking.pricingSnapshot?.remainingBalance || 0,
      operatorNotes: dp.operatorNotes || "",
      operatorName: dp.operatorName || "",
      stageHistory: dp.stageHistory || [],
      issuedAt: dp.completedAt || booking.updatedAt || new Date(),
    };

    return res.status(200).json({
      success: true,
      data: report,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Gagal memuat laporan digital: " + error.message,
    });
  }
};

