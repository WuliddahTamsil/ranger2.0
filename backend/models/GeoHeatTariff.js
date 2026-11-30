/**
 * GeoHeatTariff.js
 * Mongoose Schema for Geo-Heat Tariffs and Historical Rates
 */

const mongoose = require("mongoose");

const geoHeatTariffSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "GeoHeatProduct",
      required: true,
    },
    tariffName: {
      type: String,
      required: true,
      default: "Tarif Standar Acuan",
    },
    energyType: {
      type: String,
      enum: ["STEAM", "BRINE", "HOT_WATER", "OTHER"],
      required: true,
    },
    pricePerKwhth: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      default: "IDR",
    },
    effectiveFrom: {
      type: Date,
      default: Date.now,
    },
    effectiveUntil: {
      type: Date,
    },
    customerCategory: {
      type: String,
      default: "ALL", // ALL, UMKM, INDUSTRI
    },
    status: {
      type: String,
      enum: ["ACTIVE", "EXPIRED", "PLANNED"],
      default: "ACTIVE",
    },
    approvalNotes: {
      type: String,
      default: "",
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("GeoHeatTariff", geoHeatTariffSchema);
