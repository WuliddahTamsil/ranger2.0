const mongoose = require("mongoose");
require("dotenv").config({ path: __dirname + "/../.env" });

const uri = process.env.MONGODB_URI || "mongodb+srv://rangerapp2026_db_user:mAwAiUoRmtpZosrh@cluster0.u8gwtvq.mongodb.net/ranger_db?retryWrites=true&w=majority&appName=Cluster0";

async function syncDatabase() {
  console.log("Connecting to MongoDB Atlas...");
  await mongoose.connect(uri);
  console.log("✅ Connected to MongoDB Atlas");

  const db = mongoose.connection.db;

  // 1. SYNC GEO-HEAT PRODUCTS
  console.log("\n--- 1. SYNCING GEO-HEAT PRODUCTS ---");
  const steamImg = "https://res.cloudinary.com/hdlw3v3n/image/upload/v1795974457/ranger_uploads/ranger_1795974470487_DSC08144_Original.jpg";
  const brineImg = "https://res.cloudinary.com/hdlw3v3n/image/upload/v1795974477/ranger_uploads/ranger_1795974490188_DSC08147_Original.jpg";

  await db.collection("geoheatproducts").updateOne(
    { energyType: "STEAM" },
    {
      $set: {
        code: "GH-STEAM",
        name: "Geothermal Steam",
        slug: "geothermal-steam",
        energyType: "STEAM",
        description: "Energi panas bumi yang disediakan melalui pemanfaatan uap geothermal bertekanan stabil.",
        detailedDescription: "Uap panas bumi langsung dari sumur produksi PGE Kamojang dengan temperatur tinggi dan tekanan stabil. Sangat cocok untuk industri pengolahan pangan, pengeringan komoditas skala besar, dan pemanasan industri ramah lingkungan.",
        tariffPerKwhth: 149.56,
        currency: "IDR",
        location: "PGE Area Kamojang, Kabupaten Bandung / Garut",
        temperatureRange: "140 - 180 °C",
        pressureRange: "4 - 8 bar",
        totalCapacityKwth: 1000,
        allocatedCapacityKwth: 0,
        minPurchaseKwhth: 1000,
        supportedCategories: ["Pertanian", "Greenhouse", "Pengolahan Pangan", "Pengeringan", "Industri", "Pariwisata"],
        termsAndConditions: "1. Tarif acuan simulasi Rp 149,56/kWhth (menunggu persetujuan resmi komersial PGE).\n2. Memerlukan verifikasi teknis jarak pipa dan heat exchanger.\n3. Wajib mematuhi SOP Keselamatan Kerja & Lingkungan PGE.",
        imageUrl: steamImg,
        isAvailable: true,
        isPublished: true,
        isActive: true,
        sortOrder: 1,
        updatedAt: new Date(),
      },
    },
    { upsert: true }
  );

  await db.collection("geoheatproducts").updateOne(
    { energyType: "BRINE" },
    {
      $set: {
        code: "GH-BRINE",
        name: "Geothermal Brine",
        slug: "geothermal-brine",
        energyType: "BRINE",
        description: "Energi panas yang diperoleh melalui pemanfaatan fluida geothermal berkalor stabil.",
        detailedDescription: "Fluida panas bumi hasil separasi dengan kandungan kalor stabil pada rentang suhu 80 - 120 °C. Sangat optimal untuk greenhouse, budidaya perikanan air hangat, penghangat kandang ternak, pengeringan bertahap, dan perhotelan/wisata air panas.",
        tariffPerKwhth: 116.0,
        currency: "IDR",
        location: "PGE Area Kamojang, Kabupaten Bandung / Garut",
        temperatureRange: "80 - 120 °C",
        pressureRange: "2 - 4 bar",
        totalCapacityKwth: 1500,
        allocatedCapacityKwth: 0,
        minPurchaseKwhth: 500,
        supportedCategories: ["Greenhouse", "Perikanan", "Peternakan", "Pertanian", "Pariwisata & Perhotelan", "Pemanasan Air"],
        termsAndConditions: "1. Tarif acuan simulasi Rp 116,00/kWhth (menunggu persetujuan resmi komersial PGE).\n2. Memerlukan instalasi heat exchanger tertutup agar fluida tidak kontak langsung dengan produk.\n3. Verifikasi teknis kapasitas dilakukan oleh tim teknis PGE.",
        imageUrl: brineImg,
        isAvailable: true,
        isPublished: true,
        isActive: true,
        sortOrder: 2,
        updatedAt: new Date(),
      },
    },
    { upsert: true }
  );

  const ghProds = await db.collection("geoheatproducts").find({}).toArray();
  console.log("Geo-Heat Products in DB:");
  ghProds.forEach((p) => console.log(` - ${p.name} (${p.energyType}) -> ${p.imageUrl} [Active: ${p.isActive}]`));

  // 2. SYNC GEO-DIRECT EQUIPMENTS
  console.log("\n--- 2. SYNCING GEO-DIRECT EQUIPMENTS ---");
  await db.collection("geodirectequipments").deleteMany({
    $or: [{ code: "EQ-04" }, { name: "Equipment 04" }],
  });

  await db.collection("geodirectequipments").updateOne(
    { code: "EQ-01" },
    {
      $set: {
        code: "EQ-01",
        name: "Geothermal Dry House",
        facilityType: "DRYHOUSE",
        comingSoon: false,
        isAvailable: true,
        isActive: true,
        description: "Layanan pemanfaatan fasilitas pengeringan berbasis geothermal yang memungkinkan petani, koperasi, dan pelaku UMKM mengakses teknologi pengeringan secara praktis, terukur, dan efisien melalui pemesanan digital.",
        specification: "Kapasitas 4 unit dryhouse, suhu terkontrol 40-50°C, pemantauan kadar air digital presisi.",
        function: "Pengeringan hasil panen komoditas kopi cherry, biji kakao, dan komoditas perkebunan.",
        capacity: "4 Unit • Maksimal 6.000 kg / batch (Min. 100 kg)",
        rentalTerms: "1. Pemesanan melalui sistem GEOVERSE.\n2. Verifikasi DP 30%.\n3. Mematuhi SOP penerimaan bahan baku.",
        basePrice: 1000,
        pricingUnit: "per_kg",
        dpPercentage: 30,
        pricingFormulaType: "DRYHOUSE_TIERED",
        imageUrl: "/uploads/geo_direct/dryhouse_main.jpg",
        galleryImages: [
          "/uploads/geo_direct/dryhouse_main.jpg",
          "/uploads/geo_direct/dryhouse_meja_pengering.jpg",
          "/uploads/geo_direct/dryhouse_operator.jpg",
          "/uploads/geo_direct/dryhouse_pipa_geothermal.jpg",
          "/uploads/geo_direct/dryhouse_paten_info.jpg",
        ],
        updatedAt: new Date(),
      },
    },
    { upsert: true }
  );

  await db.collection("geodirectequipments").updateOne(
    { code: "EQ-02" },
    {
      $set: {
        code: "EQ-02",
        name: "Geothermal Dehydrator",
        facilityType: "DEHYDRATOR",
        comingSoon: true,
        isAvailable: false,
        isActive: true,
        description: "Fasilitas dehidrasi suhu rendah berbasis panas bumi untuk buah, sayuran, dan komoditas hortikultura bernilai tinggi.",
        specification: "Sistem tray berputar, kontrol kelembaban otomatis, sirkulasi termal tertutup.",
        function: "Dehidrasi buah kering, keripik sehat, dan bahan baku herbal herbal.",
        capacity: "Tahap Pengembangan & Validasi Riset",
        rentalTerms: "Layanan masih dalam tahap riset.",
        basePrice: 0,
        pricingUnit: "per_batch",
        dpPercentage: 30,
        pricingFormulaType: "STANDARD_DAILY",
        imageUrl: "/uploads/geo_direct/dryhouse_meja_pengering.jpg",
        updatedAt: new Date(),
      },
    },
    { upsert: true }
  );

  await db.collection("geodirectequipments").updateOne(
    { code: "EQ-03" },
    {
      $set: {
        code: "EQ-03",
        name: "Geothermal Dry Tube",
        facilityType: "DRY_TUBE",
        comingSoon: true,
        isAvailable: false,
        isActive: true,
        description: "Teknologi pengeringan tubular aliran kontinu untuk biji-bijian, rempah, dan komoditas curah dengan efisiensi termal tinggi.",
        specification: "Tabung penghantar panas bumi spiral terisolasi dengan sirkulasi udara bertekanan.",
        function: "Pengeringan rempah, jagung, dan biji-bijian curah.",
        capacity: "Tahap Pengembangan & Validasi Riset",
        rentalTerms: "Layanan masih dalam tahap riset.",
        basePrice: 0,
        pricingUnit: "per_batch",
        dpPercentage: 30,
        pricingFormulaType: "STANDARD_DAILY",
        imageUrl: "/uploads/geo_direct/dryhouse_pipa_geothermal.jpg",
        updatedAt: new Date(),
      },
    },
    { upsert: true }
  );

  const gdEquips = await db.collection("geodirectequipments").find({}).toArray();
  console.log("Geo-Direct Equipments in DB:");
  gdEquips.forEach((e) => console.log(` - ${e.code}: ${e.name} -> ${e.imageUrl} [Active: ${e.isActive}]`));

  // 3. SYNC PAYMENT CONFIGS
  console.log("\n--- 3. SYNCING PAYMENT CONFIGS ---");
  await db.collection("geoheatpaymentconfigs").updateOne(
    { configKey: "default" },
    {
      $set: {
        configKey: "default",
        qrisImageUrl: "https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=00020101021226580014ID.LINKAJA.WWW0118936009180000000000021500000000000000000303UMI51440014ID.CO.QRIS.WWW0215ID10200000000005204581253033605802ID5919PGE+KAMOJANG+OFFICIAL6014KAB.+BANDUNG61054039262070703A016304561E",
        qrisRawData: "00020101021226580014ID.LINKAJA.WWW0118936009180000000000021500000000000000000303UMI51440014ID.CO.QRIS.WWW0215ID10200000000005204581253033605802ID5919PGE+KAMOJANG+OFFICIAL6014KAB.+BANDUNG61054039262070703A016304561E",
        bankName: "Bank Mandiri",
        bankAccountNumber: "130-00-1928374-1",
        bankAccountHolder: "PT Pertamina Geothermal Energy Tbk",
        bankBranch: "KCP Bandung Kamojang",
        adminFee: 0,
        instructions: "1. Scan QRIS atau transfer ke rekening resmi Bank Mandiri PGE Kamojang sesuai total tagihan.\n2. Pastikan nominal transfer sesuai dengan rincian biaya penawaran resmi.\n3. Simpan struk/bukti transfer yang jelas dan unggah melalui form konfirmasi pembayaran.",
        isActive: true,
        updatedAt: new Date(),
      },
    },
    { upsert: true }
  );

  await mongoose.disconnect();
  console.log("✅ All Atlas database collections synchronized successfully!");
}

syncDatabase().catch((err) => {
  console.error("Sync error:", err);
  process.exit(1);
});
