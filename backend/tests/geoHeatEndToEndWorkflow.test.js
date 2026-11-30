/**
 * geoHeatEndToEndWorkflow.test.js
 * Comprehensive End-to-End Automated Test Suite for Geo-Heat (PGE Kamojang)
 * Tests Full Flow from Customer to Admin:
 * Catalog -> Request -> Assessment -> Quotation -> Customer Acceptance ->
 * QRIS & Bank Verification -> Proof Upload -> Admin Approval -> Supply Activation -> Meter Reading
 */

const assert = require("assert");
const http = require("http");

const BASE_URL = "http://localhost:5000/api/geo-heat";

function apiRequest(path, method = "GET", body = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(path.startsWith("http") ? path : `${BASE_URL}${path}`);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method: method,
      headers: {
        "Content-Type": "application/json",
      },
    };

    const req = http.request(options, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => {
        try {
          const parsed = JSON.parse(data);
          resolve({ status: res.statusCode, body: parsed });
        } catch {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });

    req.on("error", (err) => reject(err));
    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

let testCount = 0;
let passedCount = 0;

async function runTest(description, testFn) {
  testCount++;
  try {
    await testFn();
    console.log(`  ✅ [PASS] ${description}`);
    passedCount++;
  } catch (err) {
    console.error(`  ❌ [FAIL] ${description}`);
    console.error(`     Error: ${err.message}`);
    process.exitCode = 1;
  }
}

async function runAllTests() {
  console.log("\n================================================================================");
  console.log("🧪 TESTING SUITE: GEO-HEAT END-TO-END WORKFLOW (CUSTOMER -> ADMIN -> SUPPLY)");
  console.log("================================================================================\n");

  let createdRequestId = "";
  let createdRequestNumber = "";
  let productId = "";

  // 1. Catalog & Tariff
  console.log("🔹 1. PUBLIC CATALOG & PRICING VERIFICATION");
  await runTest("Catalog: Fetch products successfully and verify Steam & Brine", async () => {
    const res = await apiRequest("/catalog");
    assert.strictEqual(res.status, 200, "Catalog status must be 200");
    assert.strictEqual(res.body.success, true, "Catalog response success must be true");
    assert.ok(Array.isArray(res.body.data), "Catalog data must be an array");
    assert.ok(res.body.data.length >= 2, "Must contain at least 2 products");

    const steam = res.body.data.find((p) => p.code === "GH-STEAM");
    assert.ok(steam, "Geothermal Steam must exist");
    assert.strictEqual(steam.energyType, "STEAM", "Energy type must be STEAM");
    assert.ok(steam.tariffPerKwhth > 0, "Tariff must be positive");
    productId = steam._id;
  });

  // 2. Calculator
  console.log("\n🔹 2. THERMAL CALCULATOR ENGINE");
  await runTest("Calculator: Calculate estimated cost for 100 kWth, 8 hours/day, 25 days/month", async () => {
    const res = await apiRequest("/calculate", "POST", {
      capacityKwth: 100,
      dailyHours: 8,
      daysPerMonth: 25,
      durationMonths: 1,
      energyType: "STEAM",
    });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(res.body.data.totalEnergyKwhth, 20000, "100 * 8 * 25 * 1 = 20,000 kWhth");
    assert.ok(res.body.data.totalCost > 0, "Total cost must be positive");
    console.log(`     [Calculated Total Cost: Rp ${res.body.data.totalCost.toLocaleString("id-ID")}]`);
  });

  // 3. Customer Submission
  console.log("\n🔹 3. CUSTOMER APPLICATION (PERMOHONAN MASUK)");
  await runTest("Customer Request: Submit purchasing application for 100 kWth", async () => {
    const res = await apiRequest("/requests", "POST", {
      customerName: "Budi Santoso (E2E Test)",
      customerPhone: "081234567890",
      customerEmail: "budi.santoso@test.geoverse.id",
      customerType: "UMKM",
      companyName: "CV Agro Kamojang Lestari",
      businessCategory: "Pengeringan",
      businessAddress: "Jl. Kamojang Asri No. 12, Ibun, Bandung",
      utilizationLocation: "Blok Sumur KMJ-14, Area Kamojang",
      productId: productId,
      productCode: "GH-STEAM",
      productName: "Geothermal Steam",
      energyType: "STEAM",
      isConsultationOnly: false,
      requestedCapacityKwth: 100,
      dailyHours: 8,
      daysPerMonth: 25,
      durationMonths: 1,
      requiredTemperature: "140 - 160 °C",
      requiredPressure: "5 - 7 bar",
      startDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
      utilizationPurpose: "Pengeringan biji kopi dan jamur",
      additionalNotes: "Pipa dekat dengan jalur header PGE",
    });

    assert.strictEqual(res.status, 201, "Creation status must be 201");
    assert.strictEqual(res.body.success, true);
    assert.ok(res.body.data._id, "Created request must have _id");
    assert.ok(res.body.data.requestNumber.startsWith("GH-"), "Request number must start with GH-");
    assert.strictEqual(res.body.data.status, "PENDING_REVIEW");

    createdRequestId = res.body.data._id;
    createdRequestNumber = res.body.data.requestNumber;
    console.log(`     [Created Request: ${createdRequestNumber} (ID: ${createdRequestId})]`);
  });

  // 4. Admin Technical Assessment
  console.log("\n🔹 4. ADMIN TECHNICAL ASSESSMENT");
  await runTest("Admin Assessment: Save technical feasibility assessment (Testing by ID)", async () => {
    const res = await apiRequest(`/admin/requests/${createdRequestId}/technical-assessment`, "POST", {
      feasibilityStatus: "FEASIBLE",
      approvedCapacityKwth: 100,
      pipelineNeeded: true,
      heatExchangerNeeded: false,
      meterNeeded: true,
      technicalNotes: "Titik tapping pipa tersedia 50m dari lokasi usaha pelanggan.",
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(res.body.data.technicalAssessment.assessed, true);
    assert.strictEqual(res.body.data.technicalAssessment.feasibilityStatus, "FEASIBLE");
  });

  // 5. Admin Quotation
  console.log("\n🔹 5. ADMIN OFFICIAL QUOTATION ISSUANCE");
  await runTest("Admin Quotation: Issue formal quotation with tariff & connection fee (Testing by Request Number)", async () => {
    // Testing using Request Number instead of ObjectId to verify resolver flexibility
    const res = await apiRequest(`/admin/requests/${createdRequestNumber}/send-quotation`, "POST", {
      tariffPerKwhth: 149.56,
      connectionFee: 500000,
      installationFee: 250000,
      adminFee: 50000,
      discount: 0,
      tax: 0,
      validDays: 14,
      terms: "Pembayaran melalui QRIS / Bank Mandiri PGE Kamojang.",
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(res.body.data.status, "QUOTATION_SENT");
    assert.strictEqual(res.body.data.quotation.status, "SENT");
    assert.ok(res.body.data.quotation.totalCost > 0, "Total cost must be calculated");
    console.log(`     [Total Quotation Cost: Rp ${res.body.data.quotation.totalCost.toLocaleString("id-ID")}]`);
  });

  // 6. Customer Accepts Quotation
  console.log("\n🔹 6. CUSTOMER RESPONDS & ACCEPTS QUOTATION");
  await runTest("Customer Response: Accept official quotation", async () => {
    const res = await apiRequest(`/requests/${createdRequestId}/respond-quotation`, "POST", {
      action: "ACCEPT",
      notes: "Kami menyetujui seluruh klausul penawaran resmi PGE Kamojang.",
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(res.body.data.status, "APPROVED");
    assert.strictEqual(res.body.data.quotation.status, "ACCEPTED");
    assert.strictEqual(res.body.data.payment.status, "UNPAID");
  });

  // 7. Payment Settings & QRIS Availability
  console.log("\n🔹 7. PAYMENT SETTINGS & QRIS RETRIEVAL");
  await runTest("Payment Settings: Ensure QRIS image and Mandiri account info exist", async () => {
    const res = await apiRequest("/payment-settings");
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(res.body.data.qrisEnabled, true);
    assert.ok(res.body.data.qrisImageUrl, "QRIS Image URL must not be empty");
    assert.strictEqual(res.body.data.bankName, "Bank Mandiri");
    assert.ok(res.body.data.bankAccountNumber, "Bank Account number must exist");
    console.log(`     [QRIS URL: ${res.body.data.qrisImageUrl.slice(0, 60)}...]`);
  });

  // 8. Customer Uploads Payment Proof
  console.log("\n🔹 8. CUSTOMER PAYMENT PROOF SUBMISSION");
  await runTest("Payment Proof: Customer uploads transfer receipt", async () => {
    const fakeReceiptUrl = "https://res.cloudinary.com/hdlw3v3n/image/upload/v1795974246/ranger_uploads/test_receipt.png";
    const res = await apiRequest(`/requests/${createdRequestId}/payment-proof`, "POST", {
      paymentProofUrl: fakeReceiptUrl,
      bankName: "QRIS / Transfer Bank Mandiri PGE",
      senderName: "Budi Santoso",
      senderBank: "Bank Mandiri",
      senderNotes: "Pembayaran lunas sesuai surat penawaran resmi PGE.",
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(res.body.data.payment.status, "PENDING_VERIFICATION");
    assert.strictEqual(res.body.data.payment.paymentProofUrl, fakeReceiptUrl);
  });

  // 9. Admin Verifies Payment
  console.log("\n🔹 9. ADMIN PAYMENT VERIFICATION");
  await runTest("Admin Verify: Approve payment as PAID", async () => {
    const res = await apiRequest(`/admin/requests/${createdRequestId}/verify-payment`, "POST", {
      action: "APPROVE",
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(res.body.data.payment.status, "PAID");
    assert.strictEqual(res.body.data.status, "APPROVED");
    assert.ok(res.body.data.payment.verifiedAt, "Verified date must exist");
  });

  // 10. Admin Activates Supply
  console.log("\n🔹 10. SUPPLY ACTIVATION (PASOKAN AKTIF)");
  await runTest("Supply Activation: Activate physical geothermal heat supply", async () => {
    const res = await apiRequest(`/admin/requests/${createdRequestId}/activate-supply`, "POST", {
      meterId: "MTR-KMJ-E2E-001",
      initialMeterReadingKwhth: 1500,
      supplyNotes: "Katup utama pipa distribusi dibuka dan kalibrasi meter energi selesai.",
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(res.body.data.supply.status, "ACTIVE");
    assert.strictEqual(res.body.data.supply.meterId, "MTR-KMJ-E2E-001");
    assert.strictEqual(res.body.data.supply.initialMeterReadingKwhth, 1500);
  });

  // 11. Admin Records Energy Meter
  console.log("\n🔹 11. ENERGY METER MONITORING");
  await runTest("Meter Reading: Record monthly energy consumption", async () => {
    const res = await apiRequest(`/admin/requests/${createdRequestId}/meter-reading`, "POST", {
      currentReadingKwhth: 19500,
      period: "2026-11",
      notes: "Pengukuran akhir bulan periode November 2026",
    });

    assert.ok(res.status === 200 || res.status === 201, "Status must be 200 or 201");
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(res.body.data.consumptionKwhth, 18000, "19,500 - 1,500 = 18,000 kWhth");
  });

  // 12. Customer Meter Monitoring
  await runTest("Customer Meter Readings: View customer energy consumption history", async () => {
    const res = await apiRequest(`/requests/${createdRequestId}/meter-readings`);
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    assert.ok(Array.isArray(res.body.data));
    assert.ok(res.body.data.length >= 1, "Must contain at least 1 reading record");
    assert.strictEqual(res.body.data[0].meterId, "MTR-KMJ-E2E-001");
  });

  // Automated Cleanup of E2E Test Record to keep DB clean
  try {
    const mongoose = require("mongoose");
    require("dotenv").config({ path: "backend/.env" });
    const GeoHeatRequest = require("../models/GeoHeatRequest");
    const GeoHeatMeterReading = require("../models/GeoHeatMeterReading");
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGODB_URI);
    }
    if (createdRequestId) {
      await GeoHeatRequest.findByIdAndDelete(createdRequestId);
      await GeoHeatMeterReading.deleteMany({ requestId: createdRequestId });
    }
    await mongoose.disconnect();
  } catch (cleanErr) {
    // ignore
  }

  console.log("\n================================================================================");
  console.log(`🏁 TEST RESULTS: ${passedCount} / ${testCount} Passed (${Math.round((passedCount / testCount) * 100)}%)`);
  console.log("================================================================================\n");
}

runAllTests().catch((e) => {
  console.error("Test Suite Fatal Error:", e);
  process.exit(1);
});
