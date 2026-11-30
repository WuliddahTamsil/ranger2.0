/**
 * GeoHeatProduct.js
 * Mongoose Schema for Geo-Heat Products (Thermal Energy)
 * Examples: Geothermal Steam, Geothermal Brine, Geothermal Hot Water
 */

const mongoose = require("mongoose");

const geoHeatProductSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    }, // e.g. "GH-STEAM", "GH-BRINE"
    name: {
      type: String,
      required: true,
      trim: true,
    }, // e.g. "Geothermal Steam"
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    energyType: {
      type: String,
      enum: ["STEAM", "BRINE", "HOT_WATER", "OTHER"],
      default: "STEAM",
    },
    description: {
      type: String,
      default: "Energi panas bumi ramah lingkungan PGE Area Kamojang.",
    },
    detailedDescription: {
      type: String,
      default: "",
    },
    tariffPerKwhth: {
      type: Number,
      required: true,
      default: 149.56,
    },
    currency: {
      type: String,
      default: "IDR",
    },
    location: {
      type: String,
      default: "PGE Area Kamojang, Jawa Barat",
    },
    temperatureRange: {
      type: String,
      default: "140 - 180 °C",
    },
    pressureRange: {
      type: String,
      default: "4 - 8 bar",
    },
    totalCapacityKwth: {
      type: Number,
      default: 1000,
    },
    allocatedCapacityKwth: {
      type: Number,
      default: 0,
    },
    minPurchaseKwhth: {
      type: Number,
      default: 1000,
    },
    supportedCategories: [
      {
        type: String,
        trim: true,
      },
    ], // e.g. ["Pertanian", "Greenhouse", "Pengolahan Pangan", "Pengeringan", "Industri"]
    termsAndConditions: {
      type: String,
      default:
        "1. Pembelian energi panas memerlukan verifikasi teknis dan persetujuan resmi PGE.\n2. Tarif acuan simulasi dapat disesuaikan pada penawaran resmi.\n3. Pelanggan wajib menyediakan sarana heat exchanger dan pipa sesuai standar K3 PGE.",
    },
    imageUrl: {
      type: String,
      default: "",
    },
    galleryUrls: [{ type: String }],
    isAvailable: {
      type: Boolean,
      default: true,
    },
    isPublished: {
      type: Boolean,
      default: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("GeoHeatProduct", geoHeatProductSchema);
