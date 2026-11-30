/**
 * GeoHeatMeterReading.js
 * Mongoose Schema for Geo-Heat Thermal Meter Readings & Energy Monitoring
 */

const mongoose = require("mongoose");

const geoHeatMeterReadingSchema = new mongoose.Schema(
  {
    requestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "GeoHeatRequest",
      required: true,
    },
    requestNumber: { type: String, required: true },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    customerName: { type: String, required: true },
    meterId: { type: String, required: true },
    period: { type: String, required: true }, // e.g. "2026-11"
    recordedDate: { type: Date, default: Date.now },
    previousReadingKwhth: { type: Number, required: true, default: 0 },
    currentReadingKwhth: { type: Number, required: true },
    consumptionKwhth: { type: Number, required: true }, // current - previous
    tariffPerKwhth: { type: Number, default: 149.56 },
    calculatedEnergyCost: { type: Number, default: 0 },
    proofPhotoUrl: { type: String, default: "" },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    recorderName: { type: String, default: "Operator PGE" },
    verificationStatus: {
      type: String,
      enum: ["VERIFIED", "PENDING_VERIFICATION", "REJECTED"],
      default: "VERIFIED",
    },
    notes: { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("GeoHeatMeterReading", geoHeatMeterReadingSchema);
