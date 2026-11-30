/**
 * GeoHeatPaymentConfig.js
 * Mongoose Schema for Geo-Heat Payment Configuration (QRIS & Bank Transfer Settings)
 * Managed manually by Admin PGE Kamojang to receive customer payments.
 */

const mongoose = require("mongoose");

const geoHeatPaymentConfigSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: "DEFAULT_SETTINGS",
      unique: true,
    },
    qrisEnabled: {
      type: Boolean,
      default: true,
    },
    qrisImageUrl: {
      type: String,
      default:
        "https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=00020101021226670016ID.CO.GEOVERSE.WWW011893600998000001000102150000000000000005204581253033605802ID5920PGE_KAMOJANG_GEOHEAT6005GARUT61054415162070703A016304",
    },
    qrisMerchantName: {
      type: String,
      default: "PGE Area Kamojang - Geo-Heat",
    },
    qrisNmid: {
      type: String,
      default: "ID1020088231019",
    },
    bankName: {
      type: String,
      default: "Bank Mandiri",
    },
    bankAccountNumber: {
      type: String,
      default: "130-00-1928374-1",
    },
    bankAccountHolder: {
      type: String,
      default: "PT Pertamina Geothermal Energy Tbk",
    },
    paymentInstructions: {
      type: String,
      default:
        "1. Scan QRIS atau transfer ke rekening resmi Bank Mandiri PGE Kamojang sesuai total tagihan.\n2. Pastikan nominal transfer sesuai dengan rincian biaya.\n3. Simpan struk/bukti transfer yang jelas dan unggah melalui form konfirmasi pembayaran.",
    },
    paymentDeadlineHours: {
      type: Number,
      default: 48,
    },
    updatedBy: {
      type: String,
      default: "Admin Commercial PGE",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("GeoHeatPaymentConfig", geoHeatPaymentConfigSchema);
