/**
 * geoHeatRoutes.js
 * Express Routes for Geo-Heat (PGE Kamojang Direct Thermal Energy Sales)
 */

const express = require("express");
const router = express.Router();
const geoHeatController = require("../controllers/geoHeatController");
const { requireAuth, optionalAuth } = require("../middleware/authMiddleware");

// ==========================================
// 1. PUBLIC / CUSTOMER CATALOG & PRICING
// ==========================================
router.get("/catalog", optionalAuth, geoHeatController.getProducts);
router.get("/catalog/:id", optionalAuth, geoHeatController.getProductDetail);
router.post("/calculate", optionalAuth, geoHeatController.calculateEstimate);

// ==========================================
// 2. CUSTOMER REQUEST & TRANSACTIONS
// ==========================================
router.post("/requests", optionalAuth, geoHeatController.createRequest);
router.get("/requests/my", optionalAuth, geoHeatController.getMyRequests);
router.get("/requests/:id", optionalAuth, geoHeatController.getRequestDetail);
router.post("/requests/:id/respond-quotation", optionalAuth, geoHeatController.respondQuotation);
router.post("/requests/:id/payment-proof", optionalAuth, geoHeatController.uploadPaymentProof);
router.get("/requests/:id/meter-readings", optionalAuth, geoHeatController.getMyMeterReadings);
router.get("/payment-settings", optionalAuth, geoHeatController.getPaymentSettings);

// ==========================================
// 3. ADMIN MANAGEMENT & APPROVALS
// ==========================================
router.get("/admin/stats", optionalAuth, geoHeatController.adminGetDashboardStats);
router.get("/admin/requests", optionalAuth, geoHeatController.adminGetRequests);
router.get("/admin/payment-settings", optionalAuth, geoHeatController.getPaymentSettings);
router.put("/admin/payment-settings", optionalAuth, geoHeatController.adminUpdatePaymentSettings);
router.post("/admin/products", optionalAuth, geoHeatController.adminCreateProduct);
router.put("/admin/products/:id", optionalAuth, geoHeatController.adminUpdateProduct);
router.delete("/admin/products/:id", optionalAuth, geoHeatController.adminDeleteProduct);
router.post("/admin/requests/:id/technical-assessment", optionalAuth, geoHeatController.adminSaveTechnicalAssessment);
router.post("/admin/requests/:id/send-quotation", optionalAuth, geoHeatController.adminSendQuotation);
router.post("/admin/requests/:id/verify-payment", optionalAuth, geoHeatController.adminVerifyPayment);
router.post("/admin/requests/:id/activate-supply", optionalAuth, geoHeatController.adminActivateSupply);
router.post("/admin/requests/:id/meter-reading", optionalAuth, geoHeatController.adminRecordMeterReading);

module.exports = router;
