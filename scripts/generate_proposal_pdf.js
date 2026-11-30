const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const logoPath = path.join(__dirname, "..", "assets", "logo.png");
let logoBase64 = "";
if (fs.existsSync(logoPath)) {
  logoBase64 = `data:image/png;base64,${fs.readFileSync(logoPath).toString("base64")}`;
}

const htmlContent = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <title>DOKUMEN PENAWARAN & PENGEMBANGAN FITUR BARU - INTEGRASI FITUR GEO-HEAT</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 10mm 15mm 10mm 15mm;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    body {
      font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif;
      color: #1E293B;
      line-height: 1.35;
      font-size: 8.8pt;
      background: #FFFFFF;
      margin: 0;
      padding: 0;
    }
    .page {
      page-break-after: always;
      position: relative;
      height: 275mm;
      max-height: 275mm;
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }
    .page:last-child {
      page-break-after: avoid;
    }

    /* Simple Header */
    .simple-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 2px solid #0D7A53;
      padding-bottom: 5px;
      margin-bottom: 8px;
    }
    .header-left {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 8.5pt;
      color: #475569;
      font-weight: 700;
    }
    .header-left strong {
      color: #0D7A53;
    }
    .header-logo {
      height: 32px;
      width: 32px;
      object-fit: contain;
      border-radius: 6px;
    }
    .header-right {
      font-size: 8.5pt;
      color: #64748B;
      font-weight: 600;
      text-align: right;
    }

    /* Main Title */
    .title-banner {
      text-align: center;
      margin-bottom: 8px;
    }
    .main-title {
      font-size: 12.5pt;
      font-weight: 900;
      color: #0F172A;
      margin: 0 0 2px 0;
      letter-spacing: -0.2px;
      text-transform: uppercase;
    }
    .sub-title {
      font-size: 10.5pt;
      font-weight: 800;
      color: #0D7A53;
      margin: 0;
      letter-spacing: 0.5px;
    }

    /* Identity Strip */
    .identity-strip {
      display: flex;
      background: #F8FAFC;
      border: 1px solid #E2E8F0;
      border-radius: 6px;
      padding: 5px 12px;
      margin-bottom: 8px;
      font-size: 8.5pt;
    }
    .identity-col {
      flex: 1;
    }
    .identity-label {
      color: #64748B;
      font-weight: 600;
      font-size: 8pt;
      text-transform: uppercase;
    }
    .identity-val {
      font-weight: 700;
      color: #0F172A;
    }

    /* Section Headings */
    .sec-h {
      font-size: 9.2pt;
      font-weight: 800;
      color: #0D7A53;
      border-left: 3px solid #0D7A53;
      padding-left: 6px;
      margin: 7px 0 4px 0;
      text-transform: uppercase;
      letter-spacing: 0.2px;
    }
    p {
      margin: 0 0 5px 0;
      text-align: justify;
      color: #334155;
    }

    /* Grids & Cards */
    .grid-2 {
      display: flex;
      gap: 8px;
      margin-bottom: 6px;
    }
    .card-box {
      flex: 1;
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 6px;
      padding: 6px 9px;
    }
    .card-box-header {
      font-weight: 800;
      font-size: 8.5pt;
      margin-bottom: 2px;
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .card-box p {
      font-size: 7.8pt;
      color: #475569;
      margin: 0;
      line-height: 1.3;
    }

    /* 7 Modules Grid */
    .modules-wrap {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 5px;
      margin-bottom: 6px;
    }
    .mod-item {
      background: #F8FAFC;
      border: 1px solid #E2E8F0;
      border-radius: 5px;
      padding: 5px 7px;
    }
    .mod-title {
      font-weight: 800;
      color: #0D7A53;
      font-size: 8pt;
      margin-bottom: 1px;
    }
    .mod-desc {
      font-size: 7.2pt;
      color: #475569;
      line-height: 1.25;
      margin: 0;
    }

    /* Workflow List */
    .wf-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 6px;
      font-size: 7.9pt;
    }
    .wf-table td {
      padding: 3.5px 6px;
      border-bottom: 1px solid #F1F5F9;
      vertical-align: middle;
    }
    .wf-badge {
      background: #0D7A53;
      color: #FFFFFF;
      font-weight: 800;
      border-radius: 4px;
      padding: 1.5px 5.5px;
      font-size: 7.5pt;
      display: inline-block;
      text-align: center;
    }

    /* Formula & Calculation Box */
    .formula-box {
      background: #F1F5F9;
      border-left: 3px solid #0D7A53;
      padding: 5px 10px;
      border-radius: 0 5px 5px 0;
      font-family: Consolas, 'Courier New', monospace;
      font-size: 7.6pt;
      margin-bottom: 6px;
      color: #0F172A;
      line-height: 1.35;
    }

    /* Pricing & Commercial Highlight Box */
    .pricing-card {
      background: #ECFDF5;
      border: 1.5px solid #059669;
      border-radius: 6px;
      padding: 8px 12px;
      margin-top: 3px;
      margin-bottom: 6px;
    }
    .pricing-title {
      font-size: 8.8pt;
      font-weight: 800;
      color: #065F46;
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 3px;
    }
    .pricing-amount {
      font-size: 13pt;
      font-weight: 900;
      color: #0D7A53;
    }

    /* Bank Account Box */
    .bank-strip {
      background: #EFF6FF;
      border: 1px solid #93C5FD;
      border-radius: 6px;
      padding: 7px 12px;
      margin-bottom: 6px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .bank-name {
      font-weight: 800;
      color: #1E40AF;
      font-size: 9.5pt;
    }
    .bank-account-num {
      font-size: 12pt;
      font-weight: 900;
      color: #0F172A;
      letter-spacing: 0.8px;
    }
    .bank-holder {
      font-weight: 700;
      color: #0D7A53;
      font-size: 8.5pt;
    }

    /* Footer Note */
    .footer-note {
      font-size: 7.5pt;
      color: #64748B;
      font-style: italic;
      text-align: center;
      margin-top: auto;
      padding-top: 4px;
      border-top: 1px solid #E2E8F0;
    }
  </style>
</head>
<body>

  <!-- ==================== LEMBAR 1 ==================== -->
  <div class="page">
    <!-- Header Simpel: Tanggal & Untuk PGE Kamojang + Logo -->
    <div class="simple-header">
      <div class="header-left">
        ${logoBase64 ? `<img src="${logoBase64}" class="header-logo" alt="Logo GEOVERSE">` : ""}
        <div>
          UNTUK: <strong>PT PERTAMINA GEOTHERMAL ENERGY TBK (PGE) Kamojang</strong>
        </div>
      </div>
      <div class="header-right">
        Tanggal: 30 November 2026
      </div>
    </div>

    <!-- Judul Dokumen -->
    <div class="title-banner">
      <h1 class="main-title">DOKUMEN PENAWARAN & PENGEMBANGAN FITUR BARU</h1>
      <div class="sub-title">INTEGRASI FITUR "GEO-HEAT"</div>
    </div>

    <!-- Identitas Pengirim & Penerima -->
    <div class="identity-strip">
      <div class="identity-col">
        <div class="identity-label">Untuk:</div>
        <div class="identity-val">PT Pertamina Geothermal Energy Tbk (PGE) Kamojang</div>
      </div>
      <div class="identity-col">
        <div class="identity-label">Dari:</div>
        <div class="identity-val">Tim Developer Aplikasi Geoverse</div>
      </div>
    </div>

    <!-- 1. Ringkasan & Definisi Fitur GEO-HEAT -->
    <div class="sec-h">1. Pengenalan & Definisi Fitur GEO-HEAT</div>
    <p>
      <strong>GEO-HEAT</strong> adalah fitur inovasi terbaru pada aplikasi GEOVERSE yang memfasilitasi pelanggan industri, pabrik pengolahan, dan UMKM klaster untuk <strong>membeli atau mengajukan pasokan energi panas bumi langsung (Direct Heat Supply)</strong> dari jaringan PGE Kamojang. Berfungsi sebagai <em>Heat Supply & Energy Calculator</em>, fitur ini memungkinkan calon pengguna menghitung estimasi kebutuhan energi termal secara mandiri sekaligus mengirimkan permohonan pasokan resmi ke tim PGE.
    </p>

    <!-- Sumber Panas: Steam vs Brine -->
    <div class="grid-2">
      <div class="card-box" style="border-left: 3px solid #0D7A53; background: #F0FDF4;">
        <div class="card-box-header" style="color: #166534;">♨️ 1. Sumber Panas: Steam (Uap Panas Bumi)</div>
        <p>
          Pemanfaatan energi panas laten uap kering/basah geotermal untuk kebutuhan proses bertekanan dan bertemperatur tinggi (pengeringan industri, sterilisasi, pasteurisasi, dan pembangkit termal terdesentralisasi).
        </p>
      </div>
      <div class="card-box" style="border-left: 3px solid #0284C7; background: #F0F9FF;">
        <div class="card-box-header" style="color: #0369A1;">💧 2. Sumber Panas: Brine (Fluida Panas Bumi)</div>
        <p>
          Pemanfaatan panas sensibel air fluida geotermal bersuhu sedang-tinggi untuk aplikasi pemanasan tidak langsung (<em>greenhouse heating</em>, dehidrasi produk agrikultura, budidaya jamur, dan pemandian termal/rekreasi).
        </p>
      </div>
    </div>

    <!-- 2. Arsitektur 7 Modul yang Dikembangkan -->
    <div class="sec-h">2. Modul Fitur GEO-HEAT yang Dikembangkan</div>
    <div class="modules-wrap">
      <div class="mod-item">
        <div class="mod-title">1. Heat Catalog</div>
        <div class="mod-desc">Informasi jenis sumber panas (Steam/Brine), spesifikasi temperatur, tekanan, dan potensi aplikasi.</div>
      </div>
      <div class="mod-item">
        <div class="mod-title">2. Heat Calculator</div>
        <div class="mod-desc">Kalkulator otomatis konsumsi energi (kWhth) dan estimasi biaya pemanfaatan panas bumi.</div>
      </div>
      <div class="mod-item">
        <div class="mod-title">3. Supply Request</div>
        <div class="mod-desc">Formulir digital pengajuan kebutuhan pasokan panas bumi ke tim operasional PGE.</div>
      </div>
      <div class="mod-item">
        <div class="mod-title">4. Tech Assessment</div>
        <div class="mod-desc">Panel verifikasi PGE untuk mengevaluasi kelayakan sumur, jalur pipa, dan kapasitas debit.</div>
      </div>
      <div class="mod-item">
        <div class="mod-title">5. Commercial Quote</div>
        <div class="mod-desc">Penerbitan penawaran harga resmi (quotation) dan persetujuan skema kerja sama/kontrak.</div>
      </div>
      <div class="mod-item">
        <div class="mod-title">6. Heat Monitoring</div>
        <div class="mod-desc">Dashboard pemantauan laju alir, temperatur, dan energi panas yang disalurkan secara transparan.</div>
      </div>
      <div class="mod-item" style="grid-column: span 2;">
        <div class="mod-title">7. Billing & Payment Integration</div>
        <div class="mod-desc">Sistem penagihan otomatis berdasarkan konsumsi energi aktual yang terintegrasi dengan invoice digital, bukti transfer bank, dan ledger deposit.</div>
      </div>
    </div>

    <!-- 3. Dua Metode Perhitungan (Kebutuhan Industri vs UMKM/Masyarakat) -->
    <div class="sec-h">3. Dua Metode Perhitungan Kebutuhan Energi</div>
    <p>
      Aplikasi GEOVERSE dirancang fleksibel agar tidak membebani calon pelanggan yang awam dengan istilah teknis termal:
    </p>
    <div class="grid-2">
      <div class="card-box">
        <div class="card-box-header" style="color: #0D7A53;">Metode A: Berdasarkan Kebutuhan Thermal (kWth)</div>
        <p>
          <strong>Target:</strong> Pelanggan industri/teknisi yang telah mengetahui kebutuhan daya panasnya.<br>
          <strong>Input:</strong> Kapasitas thermal (kWth), jam operasional/hari, hari operasional/bulan, dan jenis sumber panas.<br>
          <strong>Output:</strong> Estimasi energi total bulanan (kWhth) dan estimasi biaya pemakaian secara instan.
        </p>
      </div>
      <div class="card-box">
        <div class="card-box-header" style="color: #2563EB;">Metode B: Berdasarkan Kebutuhan Aplikasi (Konsultasi)</div>
        <p>
          <strong>Target:</strong> Petani, UMKM, atau pengusaha lokal yang belum mengetahui angka kWth.<br>
          <strong>Input:</strong> Jenis usaha (greenhouse, pengering kopi, dll), kapasitas produksi (kg/ton), suhu target, dan durasi proses.<br>
          <strong>Output:</strong> Sistem meneruskan data ke tim teknis PGE untuk dihitung kebutuhan kWth dan diterbitkan rekomendasi suplai.
        </p>
      </div>
    </div>

    <div class="footer-note">
      Dokumen Penawaran & Pengembangan Fitur Baru "Geo-Heat" • Tim Developer Aplikasi Geoverse • Lembar 1 dari 2
    </div>
  </div>

  <!-- ==================== LEMBAR 2 ==================== -->
  <div class="page">
    <div class="simple-header">
      <div class="header-left">
        ${logoBase64 ? `<img src="${logoBase64}" class="header-logo" alt="Logo GEOVERSE">` : ""}
        <div>
          UNTUK: <strong>PT PERTAMINA GEOTHERMAL ENERGY TBK (PGE) Kamojang</strong>
        </div>
      </div>
      <div class="header-right">
        Tanggal: 30 November 2026
      </div>
    </div>

    <!-- 4. Alur Kerja (Workflow) Transaksi GEO-HEAT -->
    <div class="sec-h">4. Alur Transaksi & Penggunaan Fitur GEO-HEAT (6 Tahapan)</div>
    <table class="wf-table">
      <tr>
        <td style="width: 25px;"><span class="wf-badge">1</span></td>
        <td style="width: 140px;"><strong>Input Kebutuhan</strong></td>
        <td>Pelanggan memilih sumber panas (Steam/Brine) dan memasukkan parameter kebutuhan (Metode A kWth atau Metode B Aplikasi).</td>
      </tr>
      <tr>
        <td><span class="wf-badge">2</span></td>
        <td><strong>Kalkulasi Estimasi</strong></td>
        <td>Aplikasi melakukan kalkulasi otomatis kebutuhan energi (kWhth) dan estimasi biaya pemanfaatan panas bumi.</td>
      </tr>
      <tr>
        <td><span class="wf-badge">3</span></td>
        <td><strong>Submit Permohonan</strong></td>
        <td>Pelanggan mengirimkan formulir permohonan pasokan panas (<em>heat supply request</em>) secara digital.</td>
      </tr>
      <tr>
        <td><span class="wf-badge">4</span></td>
        <td><strong>Verifikasi PGE</strong></td>
        <td>Tim teknis dan komersial PGE mengevaluasi ketersediaan debit sumur, titik serah (<em>delivery point</em>), dan kelayakan jalur pipa.</td>
      </tr>
      <tr>
        <td><span class="wf-badge">5</span></td>
        <td><strong>Penawaran & Kontrak</strong></td>
        <td>PGE menerbitkan penawaran harga resmi (quotation). Setelah disepakati pelanggan, kontrak digital diterbitkan.</td>
      </tr>
      <tr>
        <td><span class="wf-badge">6</span></td>
        <td><strong>Suplai & Penagihan</strong></td>
        <td>Uap/panas disalurkan, konsumsi dimonitor via flowmeter di titik serah, dan penagihan dilakukan berdasarkan energi aktual.</td>
      </tr>
    </table>

    <!-- 5. Formulasi & Metodologi Perhitungan Energi Aktual -->
    <div class="sec-h">5. Formula Perhitungan & Pengukuran Aktual di Titik Serah</div>
    <div class="formula-box">
      <strong>Formula Estimasi Energi:</strong> E = Pth &times; t &nbsp;|&nbsp; <strong>Estimasi Revenue:</strong> Revenue = E &times; Tarif (Rp/kWhth)<br>
      <strong>Pengukuran Aktual Steam:</strong> Q = m &times; (h_supply - h_reference) &nbsp;|&nbsp; <strong>Brine:</strong> Q = m &times; Cp &times; &Delta;T (Konversi kJ ke kWh: /3.600)
    </div>

    <!-- 6. Simulasi Penjualan Panas Bumi PGE (Contoh Kasus) -->
    <div class="sec-h">6. Contoh Simulasi Penjualan Panas Bumi (Pabrik Pangan / Pengolahan)</div>
    <p style="font-size: 7.8pt; margin-bottom: 3px;">
      Simulasi industri pengolahan dengan asumsi: Steam 100 kWth, 8 jam/hari, 25 hari/bulan, tarif acuan Rp149,56/kWhth:
    </p>
    <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 5px; padding: 5px 10px; font-size: 7.8pt; display: flex; justify-content: space-between; margin-bottom: 6px;">
      <div><strong>Konsumsi Harian:</strong> 100 &times; 8 = 800 kWhth</div>
      <div><strong>Konsumsi Bulanan:</strong> 800 &times; 25 = 20.000 kWhth</div>
      <div><strong>Estimasi Revenue PGE:</strong> <span style="color: #0D7A53; font-weight: 800;">Rp2.991.200 / bulan</span> (Rp35.894.400 / tahun)</div>
    </div>

    <!-- 7. Pengajuan Biaya Pengembangan Fitur (Rp 450.000 - Open Diskusi) -->
    <div class="sec-h">7. Pengajuan Nilai Penawaran Pengembangan Fitur GEO-HEAT</div>
    <div class="pricing-card">
      <div class="pricing-title">
        <span>BIAYA PENGEMBANGAN & INTEGRASI MODUL FITUR GEO-HEAT</span>
        <span style="font-size: 7.5pt; background: #D1FAE5; color: #065F46; padding: 2px 6px; border-radius: 4px; font-weight: 700;">PROPOSAL PENGEMBANGAN</span>
      </div>
      <div style="display: flex; justify-content: space-between; align-items: baseline; margin: 3px 0;">
        <div class="pricing-amount">Rp 450.000,-</div>
        <div style="font-size: 8.5pt; font-weight: 700; color: #065F46;">(Empat Ratus Lima Puluh Ribu Rupiah)</div>
      </div>
      <p style="font-size: 7.8pt; color: #065F46; margin: 2px 0 0 0; line-height: 1.25;">
        * Nilai penawaran di atas diajukan untuk perancangan antarmuka, kalkulator dual-metode, formulir request, dan integrasi modul backend GEO-HEAT pada aplikasi GEOVERSE. <strong>Nilai ini bersifat terbuka untuk ruang diskusi (open discussion)</strong> bersama manajemen PGE menyesuaikan kesepakatan final.
      </p>
    </div>

    <!-- Rekening Resmi Pembayaran -->
    <div class="sec-h">8. Rekening Resmi Pembayaran & Administrasi</div>
    <div class="bank-strip">
      <div>
        <div class="bank-name">BANK MANDIRI</div>
        <div class="bank-holder">Atas Nama: AISYAH PUTRI HARMELI</div>
      </div>
      <div style="text-align: right;">
        <div style="font-size: 7.5pt; color: #64748B; font-weight: 600;">NOMOR REKENING RESMI:</div>
        <div class="bank-account-num">1330027292689</div>
      </div>
    </div>

    <p style="font-size: 7.8pt; margin-top: 4px; text-align: justify;">
      Demikian dokumen penawaran pengembangan fitur baru <strong>GEO-HEAT</strong> ini kami ajukan sebagai bagian dari komitmen berkelanjutan Tim Developer Aplikasi Geoverse dalam mendukung ekosistem pemanfaatan energi panas bumi PT Pertamina Geothermal Energy Tbk. Kami siap berdiskusi lebih lanjut untuk tahap implementasi berikutnya.
    </p>

    <div class="footer-note">
      Dokumen Penawaran & Pengembangan Fitur Baru "Geo-Heat" • Tim Developer Aplikasi Geoverse • Lembar 2 dari 2 (Selesai)
    </div>
  </div>

</body>
</html>
`;

const htmlPath = path.join(__dirname, "penawaran_geo_heat_revisi.html");
const pdfRootPath = path.join(__dirname, "..", "DOKUMEN_PENAWARAN_FITUR_BARU_GEO_HEAT_PGE.pdf");
const pdfDocsPath = path.join(__dirname, "..", "docs", "DOKUMEN_PENAWARAN_FITUR_BARU_GEO_HEAT_PGE.pdf");

fs.writeFileSync(htmlPath, htmlContent, "utf8");
console.log("HTML generated at:", htmlPath);

const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const command = `"${chromePath}" --headless=new --disable-gpu --run-all-compositor-stages-before-draw --print-to-pdf="${pdfRootPath}" --no-pdf-header-footer "${htmlPath}"`;

try {
  execSync(command, { stdio: "inherit" });
  console.log("PDF generated successfully at:", pdfRootPath);

  // Copy to docs/ and artifact dir if accessible
  fs.copyFileSync(pdfRootPath, pdfDocsPath);
  console.log("Copied to docs folder:", pdfDocsPath);

  const artifactDir = "C:\\Users\\ASUS\\.gemini\\antigravity\\brain\\f06fc11b-fadd-4a89-9aa5-932effe4ddfd";
  if (fs.existsSync(artifactDir)) {
    const artifactPath = path.join(artifactDir, "DOKUMEN_PENAWARAN_FITUR_BARU_GEO_HEAT_PGE.pdf");
    fs.copyFileSync(pdfRootPath, artifactPath);
    console.log("Copied to artifact dir:", artifactPath);
  }
} catch (err) {
  console.error("Failed to generate PDF with Chrome:", err.message);
  process.exit(1);
}
