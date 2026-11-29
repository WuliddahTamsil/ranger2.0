const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const htmlContent = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <title>Dokumen Penawaran Formal - GEOVERSE & PGE Kamojang</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 12mm 15mm 15mm 15mm;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    body {
      font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif;
      color: #1E293B;
      line-height: 1.5;
      font-size: 11pt;
      background: #FFFFFF;
      margin: 0;
      padding: 0;
    }
    .page {
      page-break-after: always;
      position: relative;
      min-height: 270mm;
      padding-bottom: 20mm;
    }
    .page:last-child {
      page-break-after: avoid;
    }

    /* Header & Kop */
    .header-table {
      width: 100%;
      border-bottom: 3px double #0D7A53;
      padding-bottom: 12px;
      margin-bottom: 18px;
    }
    .logo-text-pge {
      font-size: 18pt;
      font-weight: 900;
      color: #0D7A53;
      letter-spacing: -0.5px;
      text-transform: uppercase;
    }
    .logo-sub {
      font-size: 8.5pt;
      color: #475569;
      font-weight: 600;
      margin-top: 2px;
    }
    .doc-meta-right {
      text-align: right;
      font-size: 8.5pt;
      color: #64748B;
    }
    .doc-badge {
      display: inline-block;
      background: #ECFDF5;
      color: #065F46;
      border: 1px solid #A7F3D0;
      padding: 3px 8px;
      border-radius: 4px;
      font-weight: 700;
      font-size: 8pt;
      margin-bottom: 4px;
    }

    /* Titles */
    h1.doc-title {
      font-size: 16pt;
      font-weight: 800;
      color: #0F172A;
      margin: 0 0 6px 0;
      line-height: 1.3;
      text-align: center;
    }
    .doc-subtitle {
      text-align: center;
      font-size: 10pt;
      color: #0D7A53;
      font-weight: 700;
      margin-bottom: 20px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    /* Recipient & Meta Box */
    .meta-card {
      background: #F8FAFC;
      border: 1px solid #E2E8F0;
      border-radius: 8px;
      padding: 12px 16px;
      margin-bottom: 18px;
      font-size: 9.5pt;
    }
    .meta-grid {
      display: table;
      width: 100%;
    }
    .meta-row {
      display: table-row;
    }
    .meta-cell-label {
      display: table-cell;
      width: 18%;
      color: #64748B;
      font-weight: 600;
      padding: 2px 0;
    }
    .meta-cell-colon {
      display: table-cell;
      width: 2%;
      color: #64748B;
    }
    .meta-cell-val {
      display: table-cell;
      width: 80%;
      color: #0F172A;
      font-weight: 600;
    }

    /* Section Styles */
    .section-title {
      font-size: 12pt;
      font-weight: 800;
      color: #0D7A53;
      border-left: 4px solid #0D7A53;
      padding-left: 8px;
      margin: 18px 0 10px 0;
      text-transform: uppercase;
      letter-spacing: 0.3px;
    }
    p {
      margin: 0 0 10px 0;
      text-align: justify;
      font-size: 10pt;
      color: #334155;
    }

    /* Cards & Grids */
    .feature-card {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 8px;
      padding: 12px 14px;
      margin-bottom: 12px;
      border-left: 4px solid #0D7A53;
      box-shadow: 0 1px 3px rgba(0,0,0,0.02);
    }
    .feature-card-title {
      font-weight: 800;
      font-size: 10.5pt;
      color: #0F172A;
      margin-bottom: 4px;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .feature-desc {
      font-size: 9.5pt;
      color: #475569;
      margin: 0;
      line-height: 1.45;
    }

    /* Tables */
    table.content-table {
      width: 100%;
      border-collapse: collapse;
      margin: 12px 0 18px 0;
      font-size: 9pt;
    }
    table.content-table th {
      background: #0D7A53;
      color: #FFFFFF;
      font-weight: 700;
      text-align: left;
      padding: 8px 10px;
      border: 1px solid #0D7A53;
    }
    table.content-table td {
      padding: 8px 10px;
      border: 1px solid #E2E8F0;
      color: #334155;
      vertical-align: top;
    }
    table.content-table tr:nth-child(even) {
      background: #F8FAFC;
    }

    /* Highlights / Callouts */
    .bank-box {
      background: #EFF6FF;
      border: 1.5px solid #93C5FD;
      border-radius: 8px;
      padding: 14px 18px;
      margin: 16px 0;
    }
    .bank-box-title {
      font-weight: 800;
      font-size: 10.5pt;
      color: #1E40AF;
      margin-bottom: 8px;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .bank-detail-grid {
      display: table;
      width: 100%;
      font-size: 10pt;
    }
    .bank-detail-row {
      display: table-row;
    }
    .bank-cell-label {
      display: table-cell;
      width: 32%;
      font-weight: 600;
      color: #475569;
      padding: 3px 0;
    }
    .bank-cell-colon {
      display: table-cell;
      width: 3%;
      color: #475569;
    }
    .bank-cell-val {
      display: table-cell;
      width: 65%;
      font-weight: 800;
      color: #0F172A;
    }

    /* Comparison Box */
    .compare-container {
      display: table;
      width: 100%;
      margin: 12px 0;
      table-layout: fixed;
    }
    .compare-col {
      display: table-cell;
      width: 50%;
      padding: 10px 12px;
      vertical-align: top;
      border-radius: 8px;
    }
    .compare-left {
      background: #F0FDF4;
      border: 1px solid #BBF7D0;
      padding-right: 10px;
    }
    .compare-right {
      background: #FFFBEB;
      border: 1px solid #FDE68A;
      margin-left: 10px;
    }

    /* Workflow Steps (1 to 6) */
    .workflow-list {
      margin: 10px 0;
      padding: 0;
      list-style: none;
    }
    .workflow-step {
      display: flex;
      align-items: flex-start;
      margin-bottom: 8px;
      font-size: 9.5pt;
    }
    .step-num {
      background: #0D7A53;
      color: #FFFFFF;
      font-weight: 800;
      font-size: 8pt;
      width: 20px;
      height: 20px;
      border-radius: 50%;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      margin-right: 10px;
      flex-shrink: 0;
      margin-top: 2px;
    }
    .step-content {
      flex: 1;
    }
    .step-title {
      font-weight: 700;
      color: #0F172A;
    }

    /* Signatures */
    .sign-table {
      width: 100%;
      margin-top: 30px;
      border: none;
    }
    .sign-table td {
      border: none;
      vertical-align: top;
      width: 50%;
      text-align: center;
      font-size: 9.5pt;
    }
    .sign-space {
      height: 65px;
    }
    .sign-name {
      font-weight: 800;
      color: #0F172A;
      text-decoration: underline;
    }
    .sign-title {
      color: #64748B;
      font-size: 8.5pt;
      margin-top: 2px;
    }

    /* Footer */
    .footer {
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      font-size: 8pt;
      color: #94A3B8;
      border-top: 1px solid #E2E8F0;
      padding-top: 6px;
      display: flex;
      justify-content: space-between;
    }
  </style>
</head>
<body>

  <!-- ==================== HALAMAN 1 ==================== -->
  <div class="page">
    <table class="header-table">
      <tr>
        <td style="width: 65%;">
          <div class="logo-text-pge">PERTAMINA GEOTHERMAL ENERGY</div>
          <div class="logo-sub">Area Kamojang • Center of Excellence (CoE) Geothermal Direct Use</div>
          <div class="logo-sub">Platform Integrasi GEOVERSE Ranger 2.0</div>
        </td>
        <td class="doc-meta-right" style="width: 35%;">
          <div class="doc-badge">DOKUMEN PROPOSAL RESMI</div>
          <div>No: <strong>014/PGE-GEO/PROP-HEAT/XI/2026</strong></div>
          <div>Tanggal: 30 November 2026</div>
          <div>Sifat: Sangat Penting & Formal</div>
        </td>
      </tr>
    </table>

    <h1 class="doc-title">PROPOSAL PENAWARAN & PENGEMBANGAN FITUR BARU</h1>
    <div class="doc-subtitle">Integrasi Fitur "Geo-Heat" (Direct Steam Offtake) & Optimalisasi "Geo-Direct Use" pada Ekosistem GEOVERSE Kamojang</div>

    <div class="meta-card">
      <div class="meta-grid">
        <div class="meta-row">
          <div class="meta-cell-label">Kepada Yth.</div>
          <div class="meta-cell-colon">:</div>
          <div class="meta-cell-val">Manajemen & Tim Operasional PT Pertamina Geothermal Energy Tbk (Area Kamojang)</div>
        </div>
        <div class="meta-row">
          <div class="meta-cell-label">Dari</div>
          <div class="meta-cell-colon">:</div>
          <div class="meta-cell-val">Tim Pengembang Inovasi Platform GEOVERSE (CoE Kamojang)</div>
        </div>
        <div class="meta-row">
          <div class="meta-cell-label">Perihal</div>
          <div class="meta-cell-colon">:</div>
          <div class="meta-cell-val">Penawaran Fitur Baru "Geo-Heat" (Komersialisasi & Penjualan Uap Panas Bumi) & Laporan Kapabilitas "Geo-Direct Use"</div>
        </div>
        <div class="meta-row">
          <div class="meta-cell-label">Status Sistem</div>
          <div class="meta-cell-colon">:</div>
          <div class="meta-cell-val">Production Ready (Geo-Direct Use v2.0) & Ready-to-Integrate (Geo-Heat Core Module)</div>
        </div>
      </div>
    </div>

    <div class="section-title">1. Ringkasan Eksekutif (Executive Summary)</div>
    <p>
      Seiring komitmen PT Pertamina Geothermal Energy Tbk (PGE) dalam mengoptimalkan pemanfaatan energi bersih non-listrik (<em>beyond electricity</em>) di Area Kamojang, platform <strong>GEOVERSE</strong> telah sukses mengimplementasikan fitur <strong>Geo-Direct Use</strong> untuk penyewaan fasilitas pengeringan kopi dan hasil bumi berpaten resmi PGE (Paten No. IDS000008612).
    </p>
    <p>
      Menjawab tingginya kebutuhan mitra korporasi, industri pengolahan agrikultur, pabrik hilirisasi, dan UMKM klaster Kamojang yang membutuhkan pasokan energi termal langsung, bersama ini kami mengajukan penawaran formal untuk perilisan fitur baru bertajuk <strong>"Geo-Heat"</strong>. Fitur ini dirancang khusus untuk memfasilitasi transaksi komersial <strong>jual-beli dan alokasi pasokan uap panas bumi (Direct Steam Offtake)</strong> secara digital, terukur, aman, dan transparan.
    </p>

    <div class="section-title">2. Portofolio Fasilitas Eksisting "Geo-Direct Use"</div>
    <p>
      Fitur <strong>Geo-Direct Use</strong> saat ini telah beroperasi penuh dan siap melayani customer dengan 3 unit fasilitas unggulan Center of Excellence (CoE) PGE Kamojang:
    </p>

    <div class="feature-card">
      <div class="feature-card-title">🍃 1. Geothermal Dry House (EQ-01) — Fasilitas Utama CoE</div>
      <p class="feature-desc">
        Greenhouse pengeringan kopi cherry terpadu dengan aliran udara hangat panas bumi stabil. Memiliki kapasitas terpasang hingga <strong>6.000 kg/batch</strong> dengan volume minimal sewa 100 kg. Dilengkapi sistem pemantauan 7 tahapan pengeringan (<em>Menunggu Konfirmasi $\rightarrow$ Dikonfirmasi $\rightarrow$ Penerimaan Kopi $\rightarrow$ Pengeringan Aktif $\rightarrow$ Pengeringan Selesai $\rightarrow$ Siap Diambil $\rightarrow$ Selesai</em>), jaminan penurunan kadar air teratur hingga target 11–12%, dan penerbitan <strong>Laporan Pengolahan Digital</strong> resmi.
      </p>
    </div>

    <div class="feature-card" style="border-left-color: #2563EB;">
      <div class="feature-card-title">💨 2. Geothermal Dehydrator (EQ-02) — Presisi Dehidrasi Suhu Rendah</div>
      <p class="feature-desc">
        Fasilitas dehidrasi presisi bersuhu rendah-menengah untuk pengeringan komoditas hortikultura bernilai ekonomi tinggi seperti teh putih, rempah herbal, dan buah-buahan lokal dengan mempertahankan senyawa bioaktif dan aroma alami.
      </p>
    </div>

    <div class="feature-card" style="border-left-color: #D97706;">
      <div class="feature-card-title">⚙️ 3. Geothermal Dry Tube (EQ-03) — Rotary Tumbler Pengering Cepat</div>
      <p class="feature-desc">
        Teknologi pengering tabung putar kontinu berbasis penukar panas (<em>heat exchanger</em>) geotermal untuk pengeringan seragam skala cepat dan volume terukur.
      </p>
    </div>

    <div class="footer">
      <span>Proposal Penawaran Geo-Heat & Geo-Direct Use • Dokumen Rahasia Perusahaan</span>
      <span>Halaman 1 dari 3</span>
    </div>
  </div>

  <!-- ==================== HALAMAN 2 ==================== -->
  <div class="page">
    <table class="header-table">
      <tr>
        <td style="width: 65%;">
          <div class="logo-text-pge" style="font-size: 14pt;">PERTAMINA GEOTHERMAL ENERGY</div>
          <div class="logo-sub">Proposal Integrasi Fitur Baru "Geo-Heat" (Direct Steam Offtake)</div>
        </td>
        <td class="doc-meta-right" style="width: 35%;">
          <div>Ref: <strong>014/PGE-GEO/PROP-HEAT/XI/2026</strong></div>
          <div>Tanggal: 30 November 2026</div>
        </td>
      </tr>
    </table>

    <div class="section-title">3. Inovasi Fitur Baru: "Geo-Heat" (Komersialisasi Uap Panas Bumi)</div>
    <p>
      Berbeda dengan <strong>Geo-Direct Use</strong> yang berfokus pada penyewaan fasilitas/alat fisik pengeringan (<em>equipment rental</em>), fitur <strong>Geo-Heat</strong> merupakan gerbang komersialisasi energi termal langsung, di mana mitra dapat melakukan <strong>kontrak pembelian kuota uap (Steam Offtake)</strong> langsung dari pipa distribusi PGE Kamojang.
    </p>

    <div class="compare-container">
      <div class="compare-col compare-left">
        <div style="font-weight: 800; color: #166534; font-size: 10pt; margin-bottom: 6px;">
          🌱 FITUR EKSISTING: GEO-DIRECT USE
        </div>
        <div style="font-size: 8.5pt; color: #374151; line-height: 1.45;">
          • <strong>Objek Transaksi:</strong> Sewa fasilitas alat CoE (Dryhouse, Dehydrator, Dry Tube).<br>
          • <strong>Satuan Tagihan:</strong> Berat komoditas (Rp/kg) & durasi sewa (hari).<br>
          • <strong>Operasional:</strong> Kopi/komoditas dibawa ke area CoE Kamojang.<br>
          • <strong>Target Mitra:</strong> Petani kopi, UMKM olahan pangan, kelompok tani binaan.
        </div>
      </div>
      <div style="compare-col compare-right" style="display: table-cell; width: 50%; padding: 10px 12px; background: #FFFBEB; border: 1px solid #FDE68A; border-radius: 8px;">
        <div style="font-weight: 800; color: #B45309; font-size: 10pt; margin-bottom: 6px;">
          ♨️ FITUR BARU DITAWARKAN: GEO-HEAT
        </div>
        <div style="font-size: 8.5pt; color: #374151; line-height: 1.45;">
          • <strong>Objek Transaksi:</strong> Pasokan uap panas bumi (Direct Steam Offtake).<br>
          • <strong>Satuan Tagihan:</strong> Ton Uap / Jam (Ton Steam/hr) atau Satuan Energi (MMBtu).<br>
          • <strong>Operasional:</strong> Dialirkan via jaringan pipa distribusi uap ke titik mitra.<br>
          • <strong>Target Mitra:</strong> Pabrik teh, pengolahan kopi industri, industri pakan, wood drying.
        </div>
      </div>
    </div>

    <div class="section-title">4. Alur Kerja (Workflow) Sistem Digital Geo-Heat</div>
    <p>
      Mengadopsi keandalan arsitektur alur kerja Geo-Direct Use yang terbukti aman, alur pemesanan uap <strong>Geo-Heat</strong> dirancang melalui 6 tahapan komersial & teknis:
    </p>

    <div class="workflow-list">
      <div class="workflow-step">
        <div class="step-num">1</div>
        <div class="step-content">
          <span class="step-title">Pengajuan Kuota Pasokan Uap (Steam Request):</span>
          Mitra mengajukan volume debit (Ton/Jam), suhu (°C), tekanan kerja (Bar), lokasi titik sambungan (<em>tie-in point</em>), dan durasi masa kontrak pemakaian.
        </div>
      </div>
      <div class="workflow-step">
        <div class="step-num">2</div>
        <div class="step-content">
          <span class="step-title">Verifikasi Teknis & Keselamatan HSE PGE:</span>
          Admin teknis PGE Kamojang memvalidasi ketersediaan debit sumur produksi, kelayakan pipa penyalur, dan kepatuhan standar K3LL (HSE Pertamina).
        </div>
      </div>
      <div class="workflow-step">
        <div class="step-num">3</div>
        <div class="step-content">
          <span class="step-title">Pembayaran Down Payment (DP 30%):</span>
          Sistem menerbitkan invoice komitmen pasokan uap awal (DP 30%). Mitra mengunggah bukti transfer bank untuk diverifikasi admin secara real-time.
        </div>
      </div>
      <div class="workflow-step">
        <div class="step-num">4</div>
        <div class="step-content">
          <span class="step-title">Penerbitan Surat Izin Penyaluran Uap (SIPU):</span>
          Setelah DP diverifikasi, sistem menerbitkan Surat Perjanjian Pengambilan Uap dan Nota Resmi bernomor unik bertanda tangan digital.
        </div>
      </div>
      <div class="workflow-step">
        <div class="step-num">5</div>
        <div class="step-content">
          <span class="step-title">Monitoring Penyaluran Real-Time (IoT Flowmeter):</span>
          Sensor IoT membaca debit, temperatur, dan entalpi aliran uap secara transparan di aplikasi customer & dashboard Super Admin PGE.
        </div>
      </div>
      <div class="workflow-step">
        <div class="step-num">6</div>
        <div class="step-content">
          <span class="step-title">Rekonsiliasi & Sertifikat Pengurangan Emisi Karbon:</span>
          Sistem menghitung total energi termal terpakai dan secara otomatis menerbitkan <em>Digital Carbon Offset Certificate</em> atas pemanfaatan energi terbarukan.
        </div>
      </div>
    </div>

    <div class="section-title">5. Struktur Rincian Penawaran & Biaya Layanan</div>
    <table class="content-table">
      <thead>
        <tr>
          <th>Komponen Penawaran</th>
          <th>Spesifikasi & Layanan</th>
          <th>Ketentuan Finansial</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>Integrasi Modul Geo-Heat</strong></td>
          <td>Penyatuan modul jual-beli uap ke basis kode GEOVERSE (Katalog, Formulir Kuota, Kalkulator MMBtu, Kontrak Digital).</td>
          <td>Paket Kemitraan Strategis CoE Kamojang 2026</td>
        </tr>
        <tr>
          <td><strong>Simulasi Kuota Steam Pilot</strong></td>
          <td>Alokasi pasokan uap direct offtake untuk batch uji coba industri binaan (Rentang 1–5 Ton Steam/Jam).</td>
          <td>Skema Tarif Khusus Kemitraan PGE</td>
        </tr>
        <tr>
          <td><strong>Down Payment (DP) Resmi</strong></td>
          <td>Komitmen awal sewa alat CoE / pemesanan kuota uap sebelum jadwal operasional dikunci di sistem kalender.</td>
          <td><strong>30% dari Nilai Kontrak Pemesanan</strong> (Saldo aman tercatat di ledger sistem)</td>
        </tr>
      </tbody>
    </table>

    <div class="footer">
      <span>Proposal Penawaran Geo-Heat & Geo-Direct Use • Dokumen Rahasia Perusahaan</span>
      <span>Halaman 2 dari 3</span>
    </div>
  </div>

  <!-- ==================== HALAMAN 3 ==================== -->
  <div class="page">
    <table class="header-table">
      <tr>
        <td style="width: 65%;">
          <div class="logo-text-pge" style="font-size: 14pt;">PERTAMINA GEOTHERMAL ENERGY</div>
          <div class="logo-sub">Instruksi Pembayaran Resmi & Pengesahan Kemitraan</div>
        </td>
        <td class="doc-meta-right" style="width: 35%;">
          <div>Ref: <strong>014/PGE-GEO/PROP-HEAT/XI/2026</strong></div>
          <div>Tanggal: 30 November 2026</div>
        </td>
      </tr>
    </table>

    <div class="section-title">6. Rekening Pembayaran Resmi Transaksi & Down Payment</div>
    <p>
      Untuk seluruh transaksi pemesanan fasilitas <strong>Geo-Direct Use</strong>, komitmen deposit Down Payment (DP), maupun pengikatan kontrak pilot <strong>Geo-Heat</strong>, pembayaran resmi wajib disalurkan melalui rekening yang telah terdaftar dan tervalidasi pada sistem GEOVERSE:
    </p>

    <!-- BOX REKENING MANDIRI RESMI SESUAI REQUEST USER -->
    <div class="bank-box">
      <div class="bank-box-title">
        <span style="font-size: 14pt;">💳</span> REKENING RESMI TRANSAKSI & PEMBAYARAN DP (ESCROW / LEDGER)
      </div>
      <div class="bank-detail-grid">
        <div class="bank-detail-row">
          <div class="bank-cell-label">Nama Bank</div>
          <div class="bank-cell-colon">:</div>
          <div class="bank-cell-val">BANK MANDIRI</div>
        </div>
        <div class="bank-detail-row">
          <div class="bank-cell-label">Nama Pemilik Rekening</div>
          <div class="bank-cell-colon">:</div>
          <div class="bank-cell-val" style="color: #0D7A53; font-size: 11pt;">AISYAH PUTRI HARMELI</div>
        </div>
        <div class="bank-detail-row">
          <div class="bank-cell-label">Nomor Rekening</div>
          <div class="bank-cell-colon">:</div>
          <div class="bank-cell-val" style="font-size: 13pt; letter-spacing: 1px; color: #1E3A8A;">
            1330027292689
          </div>
        </div>
        <div class="bank-detail-row">
          <div class="bank-cell-label">Metode Verifikasi</div>
          <div class="bank-cell-colon">:</div>
          <div class="bank-cell-val" style="font-weight: 500; font-size: 9pt; color: #475569;">
            Unggah Bukti Transfer $\rightarrow$ Validasi Instant Back-Office Super Admin PGE $\rightarrow$ Terbit Nota Otomatis
          </div>
        </div>
      </div>
    </div>

    <div class="section-title">7. Kebijakan Keamanan Finansial & Saldo Deposit Ledger</div>
    <p>
      Sesuai dengan regulasi PGE Center of Excellence Area Kamojang, dana Down Payment yang disetorkan dijamin melalui sistem <strong>Smart DP Ledger GEOVERSE</strong>:
    </p>
    <ul style="font-size: 9.5pt; color: #334155; margin: 4px 0 14px 20px; line-height: 1.5;">
      <li><strong>Keamanan Terjamin:</strong> Bukti transfer disimpan terenkripsi dengan proteksi CORS dan preview instan.</li>
      <li><strong>Anti-Hangus (DP Rollover):</strong> Apabila jadwal perlu direvisi atau disesuaikan akibat faktor teknis pemeliharaan fasilitas, saldo DP tersimpan aman di <em>Deposit DP Customer Ledger</em> dan otomatis memotong tagihan saat pengajuan ulang.</li>
      <li><strong>Nota Resmi Digital:</strong> Setiap pembayaran lunas DP otomatis menerbitkan dokumen Nota Resmi PGE berkode unik (contoh: <code>INV/GDU-202611-xxxx</code>) yang sah sebagai bukti transaksi korporasi.</li>
    </ul>

    <div class="section-title">8. Penutup & Lembar Pengesahan Penawaran</div>
    <p>
      Demikian dokumen penawaran resmi ini kami sampaikan. Kami meyakini bahwa kehadiran fitur <strong>Geo-Heat</strong> yang terintegrasi berdampingan dengan <strong>Geo-Direct Use</strong> akan mempercepat utilisasi energi bersih panas bumi PGE Kamojang secara maksimal serta menghadirkan model bisnis direct use terbaik di Indonesia.
    </p>

    <table class="sign-table">
      <tr>
        <td>
          <div>Diajukan Oleh:</div>
          <div style="font-weight: 700; color: #0D7A53;">TIM PENGEMBANG INOVASI GEOVERSE</div>
          <div class="sign-space"></div>
          <div class="sign-name">AISYAH PUTRI HARMELI</div>
          <div class="sign-title">Project Lead & Financial Administrator GEOVERSE</div>
        </td>
        <td>
          <div>Diterima & Disetujui Oleh:</div>
          <div style="font-weight: 700; color: #0D7A53;">PT PERTAMINA GEOTHERMAL ENERGY TBK</div>
          <div class="sign-space"></div>
          <div class="sign-name">MANAJEMEN PGE AREA KAMOJANG</div>
          <div class="sign-title">Center of Excellence (CoE) Geothermal Direct Use</div>
        </td>
      </tr>
    </table>

    <div class="footer">
      <span>Proposal Penawaran Geo-Heat & Geo-Direct Use • Dokumen Rahasia Perusahaan</span>
      <span>Halaman 3 dari 3</span>
    </div>
  </div>

</body>
</html>
`;

const htmlPath = path.join(__dirname, "proposal_geo_heat.html");
const pdfDir = path.join(__dirname, "docs");
if (!fs.existsSync(pdfDir)) {
  fs.mkdirSync(pdfDir, { recursive: true });
}
const pdfPath = path.join(pdfDir, "PROPOSAL_PENAWARAN_GEO_HEAT_DAN_GEO_DIRECT_USE_PGE_KAMOJANG.pdf");

fs.writeFileSync(htmlPath, htmlContent, "utf8");
console.log("HTML proposal generated at:", htmlPath);

const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const command = `"${chromePath}" --headless=new --disable-gpu --run-all-compositor-stages-before-draw --print-to-pdf="${pdfPath}" --no-pdf-header-footer "${htmlPath}"`;

try {
  execSync(command, { stdio: "inherit" });
  console.log("PDF generated successfully at:", pdfPath);
} catch (err) {
  console.error("Failed to generate PDF with Chrome:", err.message);
  process.exit(1);
}
