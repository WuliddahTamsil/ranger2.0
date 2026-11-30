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
  <title>PANDUAN & PENJELASAN LENGKAP FITUR APLIKASI GEOVERSE</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 10mm 12mm 10mm 12mm;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    body {
      font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif;
      color: #1E293B;
      line-height: 1.34;
      font-size: 8.5pt;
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

    /* Top Header */
    .top-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 2px solid #0D7A53;
      padding-bottom: 4px;
      margin-bottom: 7px;
    }
    .top-left {
      display: flex;
      align-items: center;
      gap: 9px;
      font-size: 8pt;
      color: #475569;
      font-weight: 700;
    }
    .top-left strong {
      color: #0D7A53;
    }
    .top-logo {
      height: 28px;
      width: 28px;
      object-fit: contain;
      border-radius: 5px;
    }
    .top-right {
      font-size: 8pt;
      color: #64748B;
      font-weight: 600;
      text-align: right;
    }

    /* Title Block */
    .title-wrap {
      text-align: center;
      margin-bottom: 7px;
    }
    .doc-main-title {
      font-size: 12.5pt;
      font-weight: 900;
      color: #0F172A;
      margin: 0;
      letter-spacing: -0.2px;
      text-transform: uppercase;
    }
    .doc-sub-title {
      font-size: 9.2pt;
      font-weight: 800;
      color: #0D7A53;
      margin: 1px 0 0 0;
      letter-spacing: 0.3px;
    }

    /* Meta Strip */
    .meta-strip {
      display: flex;
      background: #F8FAFC;
      border: 1px solid #E2E8F0;
      border-radius: 5px;
      padding: 4px 10px;
      margin-bottom: 7px;
      font-size: 8pt;
    }
    .meta-col {
      flex: 1;
    }
    .meta-label {
      color: #64748B;
      font-weight: 600;
      font-size: 7.5pt;
      text-transform: uppercase;
    }
    .meta-val {
      font-weight: 700;
      color: #0F172A;
    }

    /* Pillar Heading */
    .pillar-heading {
      font-size: 9.2pt;
      font-weight: 900;
      color: #FFFFFF;
      background: #0D7A53;
      padding: 3px 8px;
      border-radius: 4px;
      margin: 5px 0 6px 0;
      display: flex;
      align-items: center;
      gap: 6px;
      text-transform: uppercase;
      letter-spacing: 0.3px;
    }

    /* Feature Item Card */
    .feat-card {
      background: #FFFFFF;
      border: 1px solid #CBD5E1;
      border-radius: 6px;
      padding: 6px 14px 6px 12px;
      margin-bottom: 5.5px;
      border-left: 4px solid #0D7A53;
    }
    .feat-card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 3px;
      padding-right: 2px;
    }
    .feat-title {
      font-weight: 900;
      font-size: 8.9pt;
      color: #0F172A;
      display: flex;
      align-items: center;
      gap: 5px;
    }
    .feat-badge {
      font-size: 6.8pt;
      font-weight: 800;
      padding: 1.5px 6px;
      border-radius: 3px;
      text-transform: uppercase;
      letter-spacing: 0.4px;
    }
    .badge-pge { background: #DCFCE7; color: #166534; border: 1px solid #86EFAC; }
    .badge-eco { background: #E0F2FE; color: #075985; border: 1px solid #BAE6FD; }
    .badge-umkm { background: #FFE4E6; color: #9F1239; border: 1px solid #FECDD3; }
    .badge-mob { background: #FEF3C7; color: #92400E; border: 1px solid #FDE68A; }

    .feat-grid {
      display: grid;
      grid-template-columns: 1fr 1.15fr;
      gap: 12px;
      font-size: 7.85pt;
      line-height: 1.34;
      align-items: start;
    }
    .feat-col-left {
      padding-right: 2px;
    }
    .feat-col-right {
      padding-right: 4px;
    }
    .feat-col-title {
      font-weight: 800;
      color: #0D7A53;
      margin-bottom: 1.5px;
      font-size: 7.7pt;
      text-transform: uppercase;
      letter-spacing: 0.2px;
    }
    .feat-desc {
      color: #334155;
      text-align: justify;
      text-justify: inter-word;
      margin: 0;
      word-break: normal;
      hyphens: none;
    }
    .feat-desc strong {
      color: #0F172A;
    }
    .feat-desc em {
      color: #0D7A53;
      font-style: normal;
      font-weight: 700;
    }

    /* Matrix Table */
    .matrix-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 7.3pt;
      margin-top: 4px;
      margin-bottom: 6px;
    }
    .matrix-table th {
      background: #0D7A53;
      color: #FFFFFF;
      font-weight: 800;
      padding: 4px 6px;
      text-align: left;
      border: 1px solid #0D7A53;
      text-transform: uppercase;
    }
    .matrix-table td {
      padding: 3.5px 6px;
      border: 1px solid #E2E8F0;
      color: #334155;
      vertical-align: middle;
    }
    .matrix-table tr:nth-child(even) {
      background: #F8FAFC;
    }

    /* Page Footer */
    .footer-bar {
      margin-top: auto;
      border-top: 1px solid #E2E8F0;
      padding-top: 4px;
      display: flex;
      justify-content: space-between;
      font-size: 7.3pt;
      color: #64748B;
    }
  </style>
</head>
<body>

  <!-- ==================== HALAMAN 1 ==================== -->
  <div class="page">
    <div class="top-bar">
      <div class="top-left">
        ${logoBase64 ? `<img src="${logoBase64}" class="top-logo" alt="Logo GEOVERSE">` : ""}
        <div>UNTUK: <strong>PT PERTAMINA GEOTHERMAL ENERGY TBK (PGE) Kamojang</strong></div>
      </div>
      <div class="top-right">Tanggal: 30 November 2026</div>
    </div>

    <div class="title-wrap">
      <h1 class="doc-main-title">PANDUAN & PENJELASAN LENGKAP FITUR APLIKASI GEOVERSE</h1>
      <div class="doc-sub-title">Dokumentasi Arsitektur, Rincian Modul Layanan, dan Alur Penggunaan Ekosistem Digital Kamojang</div>
    </div>

    <div class="meta-strip">
      <div class="meta-col">
        <div class="meta-label">Untuk:</div>
        <div class="meta-val">PT Pertamina Geothermal Energy Tbk (PGE) Kamojang</div>
      </div>
      <div class="meta-col">
        <div class="meta-label">Dari:</div>
        <div class="meta-val">Tim Developer Aplikasi Geoverse</div>
      </div>
      <div class="meta-col">
        <div class="meta-label">Cakupan Dokumen:</div>
        <div class="meta-val">10 Fitur Utama Ekosistem + Fitur Baru "Geo-Heat"</div>
      </div>
    </div>

    <p style="font-size: 8pt; margin: 0 0 6px 0; text-align: justify; color: #475569;">
      <strong>GEOVERSE Ranger 2.0</strong> adalah super-app terintegrasi yang dikembangkan khusus untuk mengonsolidasikan seluruh potensi kawasan operasional PT Pertamina Geothermal Energy Tbk (Area Kamojang). Aplikasi ini menghubungkan hilirisasi energi bersih panas bumi, pemberdayaan ekonomi sirkular, digitalisasi UMKM lokal, serta mobilitas komunitas ke dalam satu ekosistem digital terpadu.
    </p>

    <!-- PILAR 1: GEOTHERMAL DIRECT ENERGY -->
    <div class="pillar-heading">
      ⚡ PILAR 1: PEMANFAATAN LANGSUNG ENERGI PANAS BUMI (GEOTHERMAL DIRECT USE & HEAT SUPPLY)
    </div>

    <!-- 1. GEO-DIRECT -->
    <div class="feat-card" style="border-left-color: #0D7A53;">
      <div class="feat-card-header">
        <div class="feat-title">🍃 1. Geo-Direct (Pemanfaatan Fasilitas Alat Panas Bumi)</div>
        <span class="feat-badge badge-pge">PGE CoE</span>
      </div>
      <div class="feat-grid">
        <div class="feat-col-left">
          <div class="feat-col-title">Isi & Objek Layanan:</div>
          <p class="feat-desc">
            Penyewaan fasilitas fisik pengeringan hasil bumi berbasis energi panas bumi di Center of Excellence (CoE) PGE Kamojang. Mencakup 3 unit alat utama:
            <strong>1) Geothermal Dry House (EQ-01)</strong>: Greenhouse pengeringan kopi cherry terpadu (Kapasitas batch hingga 6.000 kg, kadar air target presisi 11–12%);
            <strong>2) Geothermal Dehydrator (EQ-02)</strong>: Dehidrasi suhu rendah untuk teh putih dan rempah herbal;
            <strong>3) Geothermal Dry Tube (EQ-03)</strong>: Pengering tabung rotary kontinu.
          </p>
        </div>
        <div class="feat-col-right">
          <div class="feat-col-title">Bagaimana Cara Kerjanya (Alur Transaksi):</div>
          <p class="feat-desc">
            Customer memilih alat, menentukan tanggal sewa (sistem kalender anti-bentrok kuota), dan memasukkan volume komoditas (min. 100 kg). Sistem menghitung estimasi biaya otomatis & kewajiban Down Payment (DP 30%). Customer membayar via Bank Mandiri dan mengunggah bukti transfer. Admin memverifikasi, menerbitkan Nota Sewa resmi, dan memperbarui 7 tahapan proses pengeringan (<em>Konfirmasi &rarr; Penerimaan Kopi &rarr; Pengeringan Aktif &rarr; Selesai</em>) hingga terbit Laporan Pengolahan Digital resmi.
          </p>
        </div>
      </div>
    </div>

    <!-- 2. GEO-HEAT -->
    <div class="feat-card" style="border-left-color: #D97706;">
      <div class="feat-card-header">
        <div class="feat-title">♨️ 2. Geo-Heat (Penjualan Pasokan Energi Panas Bumi / Direct Steam & Brine Offtake)</div>
        <span class="feat-badge" style="background: #FEF3C7; color: #B45309; border: 1px solid #FDE68A;">FITUR INOVASI BARU • B2B HEAT SUPPLY</span>
      </div>
      <div class="feat-grid">
        <div class="feat-col-left">
          <div class="feat-col-title">Isi & Objek Layanan:</div>
          <p class="feat-desc">
            Platform komersialisasi dan pembelian pasokan energi termal langsung (<em>Direct Heat Supply</em>) dari pipa distribusi sumur produksi PGE Kamojang ke fasilitas mitra industri / pabrik olahan. Menyediakan 2 sumber panas:
            <strong>1) Steam (Uap Panas Bumi)</strong> untuk proses bertekanan/suhu tinggi;
            <strong>2) Brine (Fluida Panas Bumi)</strong> untuk pemanasan tidak langsung (greenhouse, budidaya jamur, agrikultur).
            Dilengkapi <em>Energy Calculator</em> dual-metode (Metode A kWth untuk industri, dan Metode B Aplikasi untuk UMKM/masyarakat awam).
          </p>
        </div>
        <div class="feat-col-right">
          <div class="feat-col-title">Bagaimana Cara Kerjanya (Alur Transaksi):</div>
          <p class="feat-desc">
            Pelanggan menginput parameter kebutuhan energi (debit/kapasitas, jam pemakaian/hari, hari/bulan). Aplikasi menghitung estimasi konsumsi energi (kWh<sub>th</sub>) dan estimasi biaya (formula <strong>E = P<sub>th</sub> &times; t</strong> dan <strong>Revenue = E &times; Tarif</strong>). Pelanggan mengajukan <em>Heat Supply Request</em> &rarr; Tim PGE mengevaluasi kelayakan sumur dan jalur pipa (Technical Assessment) &rarr; Terbit Penawaran Resmi (Quotation) & Kontrak &rarr; Panas disalurkan dan diukur akurat via flowmeter di titik serah (formula <strong>Q = m &times; &Delta;h</strong>) &rarr; Penagihan resmi berbasis energi aktual.
          </p>
        </div>
      </div>
    </div>

    <!-- PILAR 2: EKONOMI SIRKULAR & GREEN ENVIRONMENT -->
    <div class="pillar-heading">
      ♻️ PILAR 2: EKONOMI SIRKULAR & GREEN ENVIRONMENT (BANK SAMPAH & REWARD LOYALITAS)
    </div>

    <!-- 3. GEO-RECYCLE -->
    <div class="feat-card" style="border-left-color: #059669;">
      <div class="feat-card-header">
        <div class="feat-title">📦 3. Geo-Recycle (Bank Sampah Digital Terintegrasi)</div>
        <span class="feat-badge badge-eco">CSR LINGKUNGAN • ZERO WASTE KAMOJANG</span>
      </div>
      <div class="feat-grid">
        <div class="feat-col-left">
          <div class="feat-col-title">Isi & Objek Layanan:</div>
          <p class="feat-desc">
            Layanan pengelolaan sampah anorganik terpilah berbasis digital untuk warga, UMKM, dan karyawan PGE. Menerima berbagai jenis sampah bernilai ekonomis: botol plastik (PET/HDPE), kardus/kertas, kaleng logam, dan minyak jelantah.
          </p>
        </div>
        <div class="feat-col-right">
          <div class="feat-col-title">Bagaimana Cara Kerjanya (Alur Transaksi):</div>
          <p class="feat-desc">
            Pengguna memilih opsi setor langsung ke unit drop-point atau meminta penjemputan oleh kurir kurasi. Petugas menimbang sampah secara digital dan memasukkan berat ke sistem. Berat sampah otomatis dikalikan tarif pasar resmi dan langsung dikonversi menjadi saldo <strong>GEOVERSE Point</strong> di akun pengguna secara real-time.
          </p>
        </div>
      </div>
    </div>

    <!-- 4. GEO-POINT -->
    <div class="feat-card" style="border-left-color: #CA8A04;">
      <div class="feat-card-header">
        <div class="feat-title">⭐ 4. Geo-Point (Loyalty Wallet Dompet Lingkungan)</div>
        <span class="feat-badge" style="background: #FEF9C3; color: #854D0E; border: 1px solid #FEF08A;">GREEN LOYALTY WALLET • CURRENCY SYSTEM</span>
      </div>
      <div class="feat-grid">
        <div class="feat-col-left">
          <div class="feat-col-title">Isi & Objek Layanan:</div>
          <p class="feat-desc">
            Dompet poin digital loyalitas lingkungan yang mencatat perolehan insentif dari aksi hijau pengguna (setor sampah di Geo-Recycle, pemanfaatan fasilitas Geo-Direct, dan reward transaksi di platform).
          </p>
        </div>
        <div class="feat-col-right">
          <div class="feat-col-title">Bagaimana Cara Kerjanya (Alur Transaksi):</div>
          <p class="feat-desc">
            Poin yang terkumpul memiliki nilai konversi riil (1 Poin = Rp 1). Saldo poin dapat dibelanjakan untuk memotong tagihan di seluruh layanan GEOVERSE (diskon ojek Geo-Ride, belanja di Geo-Mart, makan di Geo-Catering), maupun ditukar dengan voucher potongan transaksi resmi.
          </p>
        </div>
      </div>
    </div>

    <div class="footer-bar">
      <span>Panduan Lengkap Fitur Ekosistem GEOVERSE Kamojang • Tim Developer Aplikasi Geoverse</span>
      <span>Halaman 1 dari 3</span>
    </div>
  </div>

  <!-- ==================== HALAMAN 2 ==================== -->
  <div class="page">
    <div class="top-bar">
      <div class="top-left">
        ${logoBase64 ? `<img src="${logoBase64}" class="top-logo" alt="Logo GEOVERSE">` : ""}
        <div>UNTUK: <strong>PT PERTAMINA GEOTHERMAL ENERGY TBK (PGE) Kamojang</strong></div>
      </div>
      <div class="top-right">Tanggal: 30 November 2026</div>
    </div>

    <!-- PILAR 3: PEMBERDAYAAN EKONOMI, KULINER & KEBUTUHAN HARIAN -->
    <div class="pillar-heading">
      🏪 PILAR 3: PEMBERDAYAAN UMKM, KULINER LOKAL & KEBUTUHAN HARIAN MASYARAKAT
    </div>

    <!-- 5. GEO-MART -->
    <div class="feat-card" style="border-left-color: #E11D48;">
      <div class="feat-card-header">
        <div class="feat-title">🛍️ 5. Geo-Mart (Marketplace Produk UMKM Lokal Binaan)</div>
        <span class="feat-badge badge-umkm">UMKM KAMOJANG • LOCAL COMMERCE</span>
      </div>
      <div class="feat-grid">
        <div class="feat-col-left">
          <div class="feat-col-title">Isi & Objek Layanan:</div>
          <p class="feat-desc">
            Etalase marketplace digital yang menampung produk-produk unggulan karya mitra binaan PGE Kamojang: kopi bubuk specialty Kamojang (Arabika & Robusta), kerajinan daur ulang kreatif, cinderamata geotermal, camilan tradisional, dan busana lokal.
          </p>
        </div>
        <div class="feat-col-right">
          <div class="feat-col-title">Bagaimana Cara Kerjanya (Alur Transaksi):</div>
          <p class="feat-desc">
            Pengguna menjelajahi katalog produk, memasukkan barang ke keranjang terpadu, dan melakukan checkout mandiri. Pesanan diteruskan ke mitra UMKM untuk dikemas, lalu diantar langsung oleh kurir lokal GEOVERSE sampai ke tangan pembeli dengan opsi pembayaran digital/tunai.
          </p>
        </div>
      </div>
    </div>

    <!-- 6. GEO-CATERING -->
    <div class="feat-card" style="border-left-color: #EA580C;">
      <div class="feat-card-header">
        <div class="feat-title">🍱 6. Geo-Catering (Kuliner, Nasi Box & Prasmanan Dapur Warga)</div>
        <span class="feat-badge" style="background: #FFEDD5; color: #9A3412; border: 1px solid #FED7AA;">KULINER BINAAN • DISKON S.D. 75%</span>
      </div>
      <div class="feat-grid">
        <div class="feat-col-left">
          <div class="feat-col-title">Isi & Objek Layanan:</div>
          <p class="feat-desc">
            Pusat pemesanan hidangan kuliner harian, aneka sarapan, jajanan pasar, paket nasi box rapat kerja PGE, hingga paket prasmanan hajatan yang diproduksi langsung oleh kelompok ibu-ibu dapur warga di sekitar kawasan Kamojang.
          </p>
        </div>
        <div class="feat-col-right">
          <div class="feat-col-title">Bagaimana Cara Kerjanya (Alur Transaksi):</div>
          <p class="feat-desc">
            Pelanggan memesan menu per porsi atau paket kelompok. Dapur mitra menerima notifikasi order instan, memasak hidangan secara higienis, dan mengirimkannya tepat waktu menggunakan armada pengantaran Geo-Send khusus makanan dengan proteksi termal.
          </p>
        </div>
      </div>
    </div>

    <!-- 7. GEO-SHOP -->
    <div class="feat-card" style="border-left-color: #DB2777;">
      <div class="feat-card-header">
        <div class="feat-title">🛒 7. Geo-Shop (Belanja Kebutuhan Harian & Sembako Express)</div>
        <span class="feat-badge" style="background: #FDF2F8; color: #9D174D; border: 1px solid #FBCFE8;">30 MIN DELIVERED • GROCERY KILAT</span>
      </div>
      <div class="feat-grid">
        <div class="feat-col-left">
          <div class="feat-col-title">Isi & Objek Layanan:</div>
          <p class="feat-desc">
            Layanan belanja cepat untuk kebutuhan pokok rumah tangga mendesak: sayur-mayur segar hasil tani pegunungan, telur, beras, bumbu dapur, bahan pokok, perlengkapan mandi, dan produk apotek resmi terdekat.
          </p>
        </div>
        <div class="feat-col-right">
          <div class="feat-col-title">Bagaimana Cara Kerjanya (Alur Transaksi):</div>
          <p class="feat-desc">
            Pelanggan memilih kebutuhan dari toko kelontong mitra terdekat di sekitar titik penjemputan. Kurir express belanja langsung membelanjakan pesanan dan mengantarkannya tiba di rumah pelanggan dalam estimasi waktu di bawah 30 menit.
          </p>
        </div>
      </div>
    </div>

    <!-- 8. GEO-HOMESTAY -->
    <div class="feat-card" style="border-left-color: #9333EA;">
      <div class="feat-card-header">
        <div class="feat-title">🏡 8. Geo-Homestay (Reservasi Kos & Penginapan Warga Kamojang)</div>
        <span class="feat-badge" style="background: #F3E8FF; color: #6B21A8; border: 1px solid #E9D5FF;">HOSPITALITY LOKAL • NYAMAN & ASRI</span>
      </div>
      <div class="feat-grid">
        <div class="feat-col-left">
          <div class="feat-col-title">Isi & Objek Layanan:</div>
          <p class="feat-desc">
            Platform direktori dan reservasi sewa tempat tinggal sementara (kos bulanan, kamar sewa harian, villa keluarga, dan homestay tradisional pegunungan) bagi pekerja kontraktor PGE, mahasiswa peneliti geotermal, dan wisatawan wisata kawah.
          </p>
        </div>
        <div class="feat-col-right">
          <div class="feat-col-title">Bagaimana Cara Kerjanya (Alur Transaksi):</div>
          <p class="feat-desc">
            Pencari hunian dapat melihat foto kamar asli, fasilitas (air panas, Wi-Fi, dapur), lokasi GPS presisi, dan ketersediaan kamar. Pengguna dapat memesan langsung secara transparan, chat dengan pemilik hunian, dan membayar deposit sewa via sistem terverifikasi.
          </p>
        </div>
      </div>
    </div>

    <!-- PILAR 4: MOBILITAS & LOGISTIK KAWASAN (HEADLINE) -->
    <div class="pillar-heading">
      🛵 PILAR 4: MOBILITAS, PENGIRIMAN LOGISTIK & PERAWATAN LOKAL
    </div>

    <!-- 9. GEO-RIDE -->
    <div class="feat-card" style="border-left-color: #16A34A;">
      <div class="feat-card-header">
        <div class="feat-title">🏍️ 9. Geo-Ride (Transportasi Ojek Motor Lokal Ramah & Terjangkau)</div>
        <span class="feat-badge badge-mob">TARIF HEMAT MULAI 1RB • DRIVER TERLATIH</span>
      </div>
      <div class="feat-grid">
        <div class="feat-col-left">
          <div class="feat-col-title">Isi & Objek Layanan:</div>
          <p class="feat-desc">
            Layanan transportasi ojek roda dua berbasis aplikasi yang menghubungkan warga desa binaan, pekerja area PLTP Kamojang, dan pelancong dengan pengemudi lokal terlatih yang menguasai medan perbukitan.
          </p>
        </div>
        <div class="feat-col-right">
          <div class="feat-col-title">Bagaimana Cara Kerjanya (Alur Transaksi):</div>
          <p class="feat-desc">
            Penumpang menentukan titik jemput dan titik tujuan di peta. Sistem mencocokkan driver terdekat secara otomatis, menampilkan estimasi tarif pasti di muka (tanpa markup liar), navigasi rute aman, dan fitur live chat terintegrasi.
          </p>
        </div>
      </div>
    </div>

    <div class="footer-bar">
      <span>Panduan Lengkap Fitur Ekosistem GEOVERSE Kamojang • Tim Developer Aplikasi Geoverse</span>
      <span>Halaman 2 dari 3</span>
    </div>
  </div>

  <!-- ==================== HALAMAN 3 ==================== -->
  <div class="page">
    <div class="top-bar">
      <div class="top-left">
        ${logoBase64 ? `<img src="${logoBase64}" class="top-logo" alt="Logo GEOVERSE">` : ""}
        <div>UNTUK: <strong>PT PERTAMINA GEOTHERMAL ENERGY TBK (PGE) Kamojang</strong></div>
      </div>
      <div class="top-right">Tanggal: 30 November 2026</div>
    </div>

    <!-- 10. GEO-SEND -->
    <div class="feat-card" style="border-left-color: #0284C7;">
      <div class="feat-card-header">
        <div class="feat-title">📦 10. Geo-Send (Kurir Logistik & Pengiriman Paket Kilat Door-to-Door)</div>
        <span class="feat-badge badge-mob">TARIF MULAI 5RB • ON-DEMAND COURIER</span>
      </div>
      <div class="feat-grid">
        <div class="feat-col-left">
          <div class="feat-col-title">Isi & Objek Layanan:</div>
          <p class="feat-desc">
            Layanan ekspedisi dan kurir kilat on-demand dalam area Kamojang, Ibun, Paseh, hingga Garut Kota untuk pengiriman dokumen kerja, paket belanja UMKM, suku cadang, dan bahan baku pertanian antar-lokasi.
          </p>
        </div>
        <div class="feat-col-right">
          <div class="feat-col-title">Bagaimana Cara Kerjanya (Alur Transaksi):</div>
          <p class="feat-desc">
            Pengirim memasukkan rincian paket, berat, kontak penerima, dan lokasi serah terima. Kurir terdekat menjemput barang di titik asal dan langsung mengantarkannya tanpa transit ke alamat tujuan dengan bukti tanda terima digital (foto serah terima).
          </p>
        </div>
      </div>
    </div>

    <!-- 11. GEO-LAUNDRY -->
    <div class="feat-card" style="border-left-color: #0284C7;">
      <div class="feat-card-header">
        <div class="feat-title">🧺 11. Geo-Laundry (Layanan Cuci Pakaian Mitra Terpercaya & Antar-Jemput)</div>
        <span class="feat-badge" style="background: #E0F2FE; color: #0369A1; border: 1px solid #BAE6FD;">HIGIENIS & BERSIH • KILOAN & SATUAN</span>
      </div>
      <div class="feat-grid">
        <div class="feat-col-left">
          <div class="feat-col-title">Isi & Objek Layanan:</div>
          <p class="feat-desc">
            Solusi perawatan pakaian bersih sehari-hari untuk pekerja operasional PGE (pakaian kerja wearpack, seragam) dan masyarakat umum yang bekerja sama dengan jaringan pengusaha laundry lokal sekitar Kamojang.
          </p>
        </div>
        <div class="feat-col-right">
          <div class="feat-col-title">Bagaimana Cara Kerjanya (Alur Transaksi):</div>
          <p class="feat-desc">
            Pelanggan memilih jenis paket cuci (reguler kiloan, cuci setrika, express, selimut/sepatu). Mitra laundry menjemput cucian kotor ke lokasi, menimbang secara jujur di aplikasi, mencuci hingga wangi, dan mengantarkannya kembali rapi terbungkus.
          </p>
        </div>
      </div>
    </div>

    <!-- MATRIKS INTEGRASI & NILAI MANFAAT BAGI PGE -->
    <div class="pillar-heading" style="background: #1E3A8A; margin-top: 4px;">
      📊 MATRIKS LENGKAP INTEGRASI FITUR PADA EKOSISTEM GEOVERSE
    </div>

    <table class="matrix-table">
      <thead>
        <tr>
          <th style="width: 18%;">Nama Fitur</th>
          <th style="width: 25%;">Objek Utama Layanan</th>
          <th style="width: 27%;">Target Pengguna</th>
          <th style="width: 30%;">Nilai Manfaat Strategis bagi PGE</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>1. Geo-Direct</strong></td>
          <td>Sewa alat CoE (Dryhouse, Dehydrator, Dry Tube)</td>
          <td>Petani kopi, kelompok tani binaan, industri agro</td>
          <td>Hilirisasi paten resmi CoE PGE & retribusi PAD energi hijau.</td>
        </tr>
        <tr>
          <td><strong>2. Geo-Heat</strong></td>
          <td>Jual-beli pasokan uap (Steam) & fluida (Brine)</td>
          <td>Pabrik teh, pengolahan pangan, industri termal</td>
          <td>Monetisasi uap non-listrik (<em>beyond electricity</em>) & revenue stream baru.</td>
        </tr>
        <tr>
          <td><strong>3. Geo-Recycle</strong></td>
          <td>Setor sampah anorganik & jelantah terpilah</td>
          <td>Masyarakat desa Kamojang, pekerja kantor PGE</td>
          <td>Indikator pencapaian target ESG, PROPER Emas, dan Zero Waste kawasan.</td>
        </tr>
        <tr>
          <td><strong>4. Geo-Point</strong></td>
          <td>Dompet poin loyalitas aksi hijau (Rp 1/poin)</td>
          <td>Seluruh pengguna aplikasi GEOVERSE</td>
          <td>Retensi keterikatan komunitas pada program keberlanjutan PGE.</td>
        </tr>
        <tr>
          <td><strong>5. Geo-Mart</strong></td>
          <td>Marketplace belanja produk khas UMKM</td>
          <td>Konsumen lokal, wisatawan, pegawai Pertamina</td>
          <td>Pemberdayaan ekonomi rakyat dan perluasan pasar UMKM CSR PGE.</td>
        </tr>
        <tr>
          <td><strong>6. Geo-Catering</strong></td>
          <td>Pemesanan kuliner & katering dapur warga</td>
          <td>Pekerja PGE, rapat kantor, tamu korporasi</td>
          <td>Peningkatan pendapatan mandiri bagi ibu-ibu kelompok kuliner lokal.</td>
        </tr>
        <tr>
          <td><strong>7. Geo-Shop</strong></td>
          <td>Belanja sembako & kebutuhan harian express 30m</td>
          <td>Keluarga warga lokal & perumahan karyawan</td>
          <td>Efisiensi pemenuhan logistik harian warga kawasan terpencil.</td>
        </tr>
        <tr>
          <td><strong>8. Geo-Homestay</strong></td>
          <td>Sewa kos bulanan & homestay wisata alam</td>
          <td>Pekerja kontraktor PGE, mahasiswa, pelancong</td>
          <td>Optimalisasi aset rumah warga menjadi destinasi ekowisata geothermal.</td>
        </tr>
        <tr>
          <td><strong>9. Geo-Ride</strong></td>
          <td>Ojek motor penumpang on-demand (Rp 1RB)</td>
          <td>Warga pedesaan, anak sekolah, staf lapangan</td>
          <td>Penyediaan lapangan kerja pengemudi lokal & mobilitas terjangkau.</td>
        </tr>
        <tr>
          <td><strong>10. Geo-Send</strong></td>
          <td>Kurir logistik barang kilat door-to-door</td>
          <td>Pedagang UMKM, kantor PGE, perorangan</td>
          <td>Arteri distribusi barang cepat penunjang perputaran ekonomi lokal.</td>
        </tr>
        <tr>
          <td><strong>11. Geo-Laundry</strong></td>
          <td>Layanan cuci pakaian kiloan/express antar-jemput</td>
          <td>Pekerja shift PGE, keluarga sibuk, anak kos</td>
          <td>Standarisasi mutu dan perluasan omset usaha jasa cuci lokal.</td>
        </tr>
      </tbody>
    </table>

    <p style="font-size: 7.8pt; color: #334155; margin-top: 4px; text-align: justify; line-height: 1.3;">
      <strong>Kesimpulan:</strong> Kesebelas fitur dalam aplikasi GEOVERSE terjalin saling melengkapi secara organik. Data transaksi, poin loyalitas, verifikasi pembayaran perbankan, dan audit log dikelola secara terpusat pada dasbor <strong>Super Admin PGE</strong>, menjamin akuntabilitas, transparansi, serta dampak sosial-ekonomi terukur bagi seluruh pemangku kepentingan di Area Kamojang.
    </p>

    <div class="footer-bar">
      <span>Panduan Lengkap Fitur Ekosistem GEOVERSE Kamojang • Tim Developer Aplikasi Geoverse</span>
      <span>Halaman 3 dari 3 (Selesai)</span>
    </div>
  </div>

</body>
</html>
`;

const htmlPath = path.join(__dirname, "panduan_fitur_geoverse.html");
const pdfRootPath = path.join(__dirname, "..", "PENJELASAN_LENGKAP_FITUR_APLIKASI_GEOVERSE.pdf");
const pdfDocsPath = path.join(__dirname, "..", "docs", "PENJELASAN_LENGKAP_FITUR_APLIKASI_GEOVERSE.pdf");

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
    const artifactPath = path.join(artifactDir, "PENJELASAN_LENGKAP_FITUR_APLIKASI_GEOVERSE.pdf");
    fs.copyFileSync(pdfRootPath, artifactPath);
    console.log("Copied to artifact dir:", artifactPath);
  }
} catch (err) {
  console.error("Failed to generate PDF with Chrome:", err.message);
  process.exit(1);
}
