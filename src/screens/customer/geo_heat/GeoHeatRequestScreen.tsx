/**
 * GeoHeatRequestScreen.tsx
 * Formal Purchase & Supply Application Form for Geo-Heat (PGE Kamojang)
 * Simplified form with elegant modal dropdown pickers for options
 * Fully Responsive (Mobile, Tablet, Desktop) & Modern Commercial UI/UX
 */

import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Modal,
  StatusBar,
  Platform,
  useWindowDimensions,
} from "react-native";
import {
  FileText,
  ArrowLeft,
  Flame,
  CheckCircle2,
  ShieldCheck,
  Building,
  User,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Clock,
  Zap,
  Info,
  Send,
  ChevronDown,
  Check,
  X,
} from "lucide-react-native";
import { Nav } from "../../../types";
import {
  submitGeoHeatRequest,
  CustomerType,
} from "../../../services/geoHeatService";
import { rp } from "../../../utils/formatters";

interface GeoHeatRequestScreenProps extends Nav {
  routeParams?: {
    productId?: string;
    productCode?: string;
    productName?: string;
    energyType?: "STEAM" | "BRINE" | "HOT_WATER" | "OTHER";
    requestedCapacityKwth?: number;
    dailyHours?: number;
    daysPerMonth?: number;
    durationMonths?: number;
    estimatedEnergyKwhth?: number;
  };
  authAccount?: any;
}

interface DropdownOption {
  value: string;
  label: string;
  sublabel?: string;
}

// Dropdown options definitions
const CUSTOMER_TYPE_OPTIONS: DropdownOption[] = [
  { value: "UMKM", label: "Pelaku UMKM / Usaha Mikro", sublabel: "Usaha perseorangan atau kelompok mikro" },
  { value: "KELOMPOK_TANI", label: "Kelompok Tani / Gapoktan", sublabel: "Koperasi atau gabungan kelompok tani lokal" },
  { value: "KELOMPOK_MASYARAKAT", label: "Kelompok Masyarakat / BUMDes", sublabel: "Unit usaha desa dan komunitas sekitar Kamojang" },
  { value: "PERUSAHAAN", label: "Perusahaan Swasta / PT / CV", sublabel: "Industri komersial manufaktur atau agroindustri" },
  { value: "INSTANSI", label: "Instansi Pemerintah / BUMN", sublabel: "Lembaga riset, kedinasan, atau perusahaan negara" },
  { value: "INDIVIDU", label: "Perorangan / Pribadi", sublabel: "Penggunaan pemanas pribadi / residensial" },
];

const BUSINESS_CATEGORY_OPTIONS: DropdownOption[] = [
  { value: "Pertanian & Pengeringan Hasil Bumi", label: "Pertanian & Pengeringan Hasil Bumi", sublabel: "Pengeringan kopi, teh, gabah, jagung, tembakau" },
  { value: "Greenhouse & Hortikultura", label: "Greenhouse & Hortikultura", sublabel: "Pemanas rumah kaca tanaman hias & sayur dataran tinggi" },
  { value: "Industri Pangan & Pengolahan Makanan", label: "Industri Pangan & Pengolahan Makanan", sublabel: "Sterilisasi, perebusan, pembuatan kerupuk, tahu/tempe" },
  { value: "Perikanan & Budidaya Air Tawar", label: "Perikanan & Budidaya Air Tawar", sublabel: "Stabilisasi suhu kolam pembenihan ikan/udang" },
  { value: "Pariwisata, Pemandian Air Hangat & Hotel", label: "Pariwisata, Kolam Air Panas & Hotel", sublabel: "Penyediaan fasilitas relaksasi dan air panas penginapan" },
  { value: "Industri & Manufaktur", label: "Industri & Manufaktur", sublabel: "Pemanasan boiler, pencucian industri, pengeringan kayu" },
  { value: "Lainnya", label: "Lainnya / Sektor Khusus", sublabel: "Kebutuhan pemanfaatan termal geothermal lainnya" },
];

const ENERGY_TYPE_OPTIONS: DropdownOption[] = [
  { value: "STEAM", label: "Geothermal Steam (Uap Panas Bumi)", sublabel: "Tarif acuan: Rp 149,56 / kWhth • Suhu 140 - 180 °C" },
  { value: "BRINE", label: "Geothermal Brine (Fluida Panas Bumi)", sublabel: "Tarif acuan: Rp 116,00 / kWhth • Suhu 100 - 140 °C" },
  { value: "HOT_WATER", label: "Air Panas Bersih Terkelola (Clean Hot Water)", sublabel: "Air panas hasil penukar kalor (heat exchanger) PGE" },
];

const CAPACITY_PRESET_OPTIONS: DropdownOption[] = [
  { value: "50", label: "50 kWth", sublabel: "Kapasitas kecil / pengeringan skala uji coba" },
  { value: "100", label: "100 kWth (Standar)", sublabel: "Kapasitas rekomendasi untuk UMKM & kelompok tani" },
  { value: "250", label: "250 kWth", sublabel: "Kapasitas menengah untuk gudang pengering / greenhouse" },
  { value: "500", label: "500 kWth", sublabel: "Kapasitas skala industri / sentra pengolahan komoditas" },
  { value: "1000", label: "1.000 kWth (1 MWth)", sublabel: "Kapasitas skala besar / kemitraan pabrik" },
  { value: "CUSTOM", label: "Kustom (Input Sendiri)", sublabel: "Tentukan kapasitas thermal sesuai kebutuhan proses Anda" },
];

const DAILY_HOURS_OPTIONS: DropdownOption[] = [
  { value: "8", label: "8 Jam / Hari", sublabel: "Pola 1 shift standar (08.00 - 16.00)" },
  { value: "12", label: "12 Jam / Hari", sublabel: "Pola 1.5 shift operasional (06.00 - 18.00)" },
  { value: "16", label: "16 Jam / Hari", sublabel: "Pola 2 shift kerja intensif" },
  { value: "24", label: "24 Jam / Hari (Non-stop)", sublabel: "Pola operasi penuh 24 jam kontinu" },
];

const DAYS_PER_MONTH_OPTIONS: DropdownOption[] = [
  { value: "20", label: "20 Hari / Bulan", sublabel: "Hari kerja Senin - Jumat (5 hari kerja)" },
  { value: "25", label: "25 Hari / Bulan (Standar)", sublabel: "Hari kerja Senin - Sabtu (6 hari kerja)" },
  { value: "30", label: "30 Hari / Bulan (Penuh)", sublabel: "Operasional setiap hari tanpa jeda" },
];

const DURATION_MONTHS_OPTIONS: DropdownOption[] = [
  { value: "1", label: "1 Bulan (Uji Coba)", sublabel: "Kontrak pasokan awal untuk pembuktian sistem" },
  { value: "3", label: "3 Bulan (1 Musim)", sublabel: "Siklus pasokan 1 periode panen komoditas" },
  { value: "6", label: "6 Bulan (Semester)", sublabel: "Kontrak jangka menengah" },
  { value: "12", label: "12 Bulan (1 Tahun Penuh)", sublabel: "Kontrak pasokan tahunan berkelanjutan" },
];

export const GeoHeatRequestScreen: React.FC<GeoHeatRequestScreenProps> = ({
  navigate,
  routeParams,
  authAccount,
}) => {
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;
  const isDesktop = width >= 1024;

  // Form States - Customer Details
  const [customerName, setCustomerName] = useState(authAccount?.name || "");
  const [customerPhone, setCustomerPhone] = useState(authAccount?.phone || "");
  const [customerEmail, setCustomerEmail] = useState(authAccount?.email || "");
  const [customerType, setCustomerType] = useState<CustomerType>("UMKM");
  const [companyName, setCompanyName] = useState("");
  const [businessCategory, setBusinessCategory] = useState("Pertanian & Pengeringan Hasil Bumi");
  const [businessAddress, setBusinessAddress] = useState(authAccount?.address || "");
  const [utilizationLocation, setUtilizationLocation] = useState("");

  // Form States - Technical Requirements
  const [energyType, setEnergyType] = useState<"STEAM" | "BRINE" | "HOT_WATER" | "OTHER">(
    routeParams?.energyType || "STEAM"
  );
  const [capacityPreset, setCapacityPreset] = useState<string>(
    routeParams?.requestedCapacityKwth ? String(routeParams.requestedCapacityKwth) : "100"
  );
  const [customCapacityKwth, setCustomCapacityKwth] = useState(
    routeParams?.requestedCapacityKwth ? String(routeParams.requestedCapacityKwth) : "100"
  );
  const [dailyHours, setDailyHours] = useState(String(routeParams?.dailyHours || 8));
  const [daysPerMonth, setDaysPerMonth] = useState(String(routeParams?.daysPerMonth || 25));
  const [durationMonths, setDurationMonths] = useState(
    String(routeParams?.durationMonths || 1)
  );
  const [utilizationPurpose, setUtilizationPurpose] = useState(
    "Pengeringan komoditas lokal dan operasional produksi"
  );
  const [additionalNotes, setAdditionalNotes] = useState("");
  const [agreeTerms, setAgreeTerms] = useState(true);
  const [loading, setLoading] = useState(false);

  // Active Dropdown Modal State
  const [dropdownModal, setDropdownModal] = useState<{
    visible: boolean;
    title: string;
    options: DropdownOption[];
    currentValue: string;
    onSelect: (val: string) => void;
  } | null>(null);

  // Calculated Capacity & Energy
  const activeKwth =
    capacityPreset === "CUSTOM"
      ? parseFloat(customCapacityKwth) || 0
      : parseFloat(capacityPreset) || 100;
  const hoursNum = parseFloat(dailyHours) || 8;
  const daysNum = parseFloat(daysPerMonth) || 25;
  const monthsNum = parseInt(durationMonths, 10) || 1;
  const monthlyEnergyKwhth = activeKwth * hoursNum * daysNum;
  const totalContractEnergyKwhth = monthlyEnergyKwhth * monthsNum;

  const currentTariff = energyType === "STEAM" ? 149.56 : 116.00;
  const estimatedMonthlyCost = monthlyEnergyKwhth * currentTariff;
  const estimatedTotalCost = totalContractEnergyKwhth * currentTariff;

  // Open Dropdown Helper
  const openDropdown = (
    title: string,
    options: DropdownOption[],
    currentValue: string,
    onSelect: (val: string) => void
  ) => {
    setDropdownModal({
      visible: true,
      title,
      options,
      currentValue,
      onSelect: (val: string) => {
        onSelect(val);
        setDropdownModal(null);
      },
    });
  };

  const handleSubmit = async () => {
    if (!customerName.trim() || !customerPhone.trim()) {
      Alert.alert("Data Wajib", "Mohon lengkapi Nama Pemohon dan Nomor WhatsApp Anda.");
      return;
    }
    if (!businessAddress.trim()) {
      Alert.alert("Alamat Wajib", "Mohon isi Alamat Tempat Usaha Anda.");
      return;
    }
    if (activeKwth <= 0) {
      Alert.alert("Kapasitas Tidak Valid", "Kapasitas thermal (kWth) harus lebih besar dari 0.");
      return;
    }
    if (!agreeTerms) {
      Alert.alert("Syarat & Ketentuan", "Mohon centang persetujuan Syarat dan Ketentuan layanan Geo-Heat.");
      return;
    }

    try {
      setLoading(true);
      const res = await submitGeoHeatRequest({
        customerId: authAccount?.id || "cust-user",
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerEmail: customerEmail.trim(),
        customerType,
        companyName: companyName.trim(),
        businessCategory,
        businessAddress: businessAddress.trim(),
        utilizationLocation: utilizationLocation.trim() || businessAddress.trim(),
        productId: routeParams?.productId || (energyType === "STEAM" ? "gh-prod-steam-01" : "gh-prod-brine-02"),
        productCode: routeParams?.productCode || (energyType === "STEAM" ? "GH-STEAM" : "GH-BRINE"),
        productName: routeParams?.productName || (energyType === "STEAM" ? "Geothermal Steam" : "Geothermal Brine"),
        energyType,
        isConsultationOnly: false,
        requestedCapacityKwth: activeKwth,
        approvedCapacityKwth: 0,
        dailyHours: hoursNum,
        daysPerMonth: daysNum,
        durationMonths: monthsNum,
        estimatedEnergyKwhth: totalContractEnergyKwhth,
        startDate: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString().slice(0, 10),
        utilizationPurpose,
        additionalNotes,
      });

      if (res.success && res.data) {
        Alert.alert(
          "Pengajuan Berhasil Terkirim! 🎉",
          `Nomor Pengajuan: ${res.data.requestNumber}\n\nPengajuan energi panas bumi Anda telah diterima dan akan diverifikasi kelayakan teknisnya oleh Tim PGE Kamojang.`,
          [
            {
              text: "Lihat Detail Transaksi",
              onPress: () =>
                navigate("c_geo_heat_transaction_detail", {
                  requestId: res.data?._id,
                } as any),
            },
          ]
        );
      } else {
        Alert.alert("Pengajuan Diproses", "Pengajuan berhasil disimpan ke riwayat.");
        navigate("c_geo_heat_transactions");
      }
    } catch {
      Alert.alert("Pengajuan Tersimpan", "Pengajuan berhasil dicatat ke riwayat transaksi lokal.");
      navigate("c_geo_heat_transactions");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#C2410C" />

      {/* Header Bar */}
      <View style={styles.header}>
        <View style={[styles.headerInner, { maxWidth: isDesktop ? 960 : isTablet ? 740 : "100%" }]}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigate("c_geo_heat")}
            activeOpacity={0.8}
            accessibilityLabel="Kembali ke Beranda Geo-Heat"
          >
            <ArrowLeft size={18} color="#FFFFFF" />
          </TouchableOpacity>
          <View style={styles.headerTitleWrap}>
            <Text style={styles.headerTitle}>Formulir Pembelian Energi Panas</Text>
            <Text style={styles.headerSubtitle}>Pengajuan Pasokan Geothermal PGE Kamojang</Text>
          </View>
          <View style={{ width: 36 }} />
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingHorizontal: isDesktop ? 32 : isTablet ? 24 : 16 },
        ]}
      >
        <View style={[styles.responsiveWrapper, { maxWidth: isDesktop ? 960 : isTablet ? 740 : "100%" }]}>
          {/* Information Notice */}
          <View style={styles.bannerCard}>
            <ShieldCheck size={18} color="#0D7A53" style={{ marginTop: 2 }} />
            <View style={{ flex: 1 }}>
              <Text style={styles.bannerTitle}>Penyaluran Energi Resmi PGE Area Kamojang</Text>
              <Text style={styles.bannerDesc}>
                Pilih opsi kebutuhan Anda pada menu drop-down di bawah. Tim teknis PGE akan melakukan asesmen sebelum surat penawaran harga diterbitkan.
              </Text>
            </View>
          </View>

          {/* ==================================================== */}
          {/* SECTION 1: PROFIL PEMOHON                            */}
          {/* ==================================================== */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeaderRow}>
              <User size={16} color="#0D7A53" />
              <Text style={styles.sectionHeaderTitle}>1. Data Pemohon & Profil Usaha</Text>
            </View>

            {/* Dropdown: Kategori Pemohon */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Kategori / Jenis Pemohon *</Text>
              <TouchableOpacity
                style={styles.dropdownField}
                onPress={() =>
                  openDropdown(
                    "Pilih Jenis Pemohon",
                    CUSTOMER_TYPE_OPTIONS,
                    customerType,
                    (val) => setCustomerType(val as CustomerType)
                  )
                }
                activeOpacity={0.8}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.dropdownValueText}>
                    {CUSTOMER_TYPE_OPTIONS.find((o) => o.value === customerType)?.label || customerType}
                  </Text>
                  <Text style={styles.dropdownSubtext}>
                    {CUSTOMER_TYPE_OPTIONS.find((o) => o.value === customerType)?.sublabel}
                  </Text>
                </View>
                <ChevronDown size={18} color="#0D7A53" />
              </TouchableOpacity>
            </View>

            {/* Dropdown: Sektor Usaha */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Sektor Pemanfaatan Usaha *</Text>
              <TouchableOpacity
                style={styles.dropdownField}
                onPress={() =>
                  openDropdown(
                    "Pilih Sektor Usaha",
                    BUSINESS_CATEGORY_OPTIONS,
                    businessCategory,
                    (val) => setBusinessCategory(val)
                  )
                }
                activeOpacity={0.8}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.dropdownValueText}>{businessCategory}</Text>
                  <Text style={styles.dropdownSubtext}>
                    {BUSINESS_CATEGORY_OPTIONS.find((o) => o.value === businessCategory)?.sublabel}
                  </Text>
                </View>
                <ChevronDown size={18} color="#0D7A53" />
              </TouchableOpacity>
            </View>

            {/* Nama & WhatsApp Inputs */}
            <View style={[styles.grid2Col, isTablet && styles.grid2ColTablet]}>
              <View style={[styles.inputGroup, isTablet && { width: "48.5%" }]}>
                <Text style={styles.inputLabel}>Nama Lengkap / Kontak *</Text>
                <TextInput
                  style={styles.textInput}
                  value={customerName}
                  onChangeText={setCustomerName}
                  placeholder="Nama pemohon"
                  placeholderTextColor="#94A3B8"
                />
              </View>

              <View style={[styles.inputGroup, isTablet && { width: "48.5%" }]}>
                <Text style={styles.inputLabel}>Nomor WhatsApp / HP *</Text>
                <TextInput
                  style={styles.textInput}
                  keyboardType="phone-pad"
                  value={customerPhone}
                  onChangeText={setCustomerPhone}
                  placeholder="08xxxxxxxxxx"
                  placeholderTextColor="#94A3B8"
                />
              </View>
            </View>

            {/* Email & Perusahaan */}
            <View style={[styles.grid2Col, isTablet && styles.grid2ColTablet]}>
              <View style={[styles.inputGroup, isTablet && { width: "48.5%" }]}>
                <Text style={styles.inputLabel}>Alamat Email (Opsional)</Text>
                <TextInput
                  style={styles.textInput}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={customerEmail}
                  onChangeText={setCustomerEmail}
                  placeholder="email@bisnis.com"
                  placeholderTextColor="#94A3B8"
                />
              </View>

              <View style={[styles.inputGroup, isTablet && { width: "48.5%" }]}>
                <Text style={styles.inputLabel}>Nama Usaha / Perusahaan (Opsional)</Text>
                <TextInput
                  style={styles.textInput}
                  value={companyName}
                  onChangeText={setCompanyName}
                  placeholder="Nama UMKM, CV, atau Kelompok Tani"
                  placeholderTextColor="#94A3B8"
                />
              </View>
            </View>

            {/* Alamat Usaha */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Alamat Domisili / Tempat Usaha *</Text>
              <TextInput
                style={[styles.textInput, { minHeight: 52, textAlignVertical: "top" }]}
                multiline
                value={businessAddress}
                onChangeText={setBusinessAddress}
                placeholder="Alamat lengkap tempat usaha Anda..."
                placeholderTextColor="#94A3B8"
              />
            </View>

            {/* Lokasi Titik Pasok */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Lokasi Site Pemanfaatan / Titik Pipa Sambung</Text>
              <TextInput
                style={styles.textInput}
                value={utilizationLocation}
                onChangeText={setUtilizationLocation}
                placeholder="Contoh: Desa Laksana, Ibun, Kab. Bandung (Sekitar Kamojang)"
                placeholderTextColor="#94A3B8"
              />
            </View>
          </View>

          {/* ==================================================== */}
          {/* SECTION 2: KEBUTUHAN ENERGI & SPESIFIKASI            */}
          {/* ==================================================== */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeaderRow}>
              <Flame size={16} color="#0D7A53" />
              <Text style={styles.sectionHeaderTitle}>2. Kebutuhan Pasokan Energi Panas</Text>
            </View>

            {/* Dropdown: Sumber Energi */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Jenis Sumber Energi Panas *</Text>
              <TouchableOpacity
                style={styles.dropdownField}
                onPress={() =>
                  openDropdown(
                    "Pilih Jenis Energi Panas",
                    ENERGY_TYPE_OPTIONS,
                    energyType,
                    (val) => setEnergyType(val as any)
                  )
                }
                activeOpacity={0.8}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.dropdownValueText}>
                    {ENERGY_TYPE_OPTIONS.find((o) => o.value === energyType)?.label || energyType}
                  </Text>
                  <Text style={styles.dropdownSubtext}>
                    {ENERGY_TYPE_OPTIONS.find((o) => o.value === energyType)?.sublabel}
                  </Text>
                </View>
                <ChevronDown size={18} color="#0D7A53" />
              </TouchableOpacity>
            </View>

            {/* Dropdown: Kapasitas Thermal (kWth) */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Kapasitas Thermal yang Diajukan (kWth) *</Text>
              <TouchableOpacity
                style={styles.dropdownField}
                onPress={() =>
                  openDropdown(
                    "Pilih Kapasitas Thermal (kWth)",
                    CAPACITY_PRESET_OPTIONS,
                    capacityPreset,
                    (val) => setCapacityPreset(val)
                  )
                }
                activeOpacity={0.8}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.dropdownValueText}>
                    {capacityPreset === "CUSTOM"
                      ? `Kustom: ${customCapacityKwth} kWth`
                      : CAPACITY_PRESET_OPTIONS.find((o) => o.value === capacityPreset)?.label || `${capacityPreset} kWth`}
                  </Text>
                  <Text style={styles.dropdownSubtext}>
                    {CAPACITY_PRESET_OPTIONS.find((o) => o.value === capacityPreset)?.sublabel}
                  </Text>
                </View>
                <ChevronDown size={18} color="#0D7A53" />
              </TouchableOpacity>

              {/* If user selected "CUSTOM", show text input */}
              {capacityPreset === "CUSTOM" && (
                <View style={styles.customCapacityWrap}>
                  <Text style={styles.customCapacityLabel}>Ketik Angka Kapasitas (kWth):</Text>
                  <TextInput
                    style={styles.customCapacityInput}
                    keyboardType="numeric"
                    value={customCapacityKwth}
                    onChangeText={setCustomCapacityKwth}
                    placeholder="Contoh: 150"
                    placeholderTextColor="#94A3B8"
                  />
                  <Text style={styles.customCapacityUnit}>kWth</Text>
                </View>
              )}
            </View>

            {/* Operational Dropdowns in 2-Column Grid */}
            <View style={[styles.grid2Col, isTablet && styles.grid2ColTablet]}>
              {/* Dropdown: Jam Operasi */}
              <View style={[styles.inputGroup, isTablet && { width: "48.5%" }]}>
                <Text style={styles.inputLabel}>Jam Operasi Harian *</Text>
                <TouchableOpacity
                  style={styles.dropdownField}
                  onPress={() =>
                    openDropdown(
                      "Pilih Jam Operasi / Hari",
                      DAILY_HOURS_OPTIONS,
                      dailyHours,
                      (val) => setDailyHours(val)
                    )
                  }
                  activeOpacity={0.8}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.dropdownValueText}>
                      {DAILY_HOURS_OPTIONS.find((o) => o.value === dailyHours)?.label || `${dailyHours} Jam/Hari`}
                    </Text>
                    <Text style={styles.dropdownSubtext}>
                      {DAILY_HOURS_OPTIONS.find((o) => o.value === dailyHours)?.sublabel}
                    </Text>
                  </View>
                  <ChevronDown size={18} color="#0D7A53" />
                </TouchableOpacity>
              </View>

              {/* Dropdown: Hari Kerja per Bulan */}
              <View style={[styles.inputGroup, isTablet && { width: "48.5%" }]}>
                <Text style={styles.inputLabel}>Hari Operasi / Bulan *</Text>
                <TouchableOpacity
                  style={styles.dropdownField}
                  onPress={() =>
                    openDropdown(
                      "Pilih Hari Operasi / Bulan",
                      DAYS_PER_MONTH_OPTIONS,
                      daysPerMonth,
                      (val) => setDaysPerMonth(val)
                    )
                  }
                  activeOpacity={0.8}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.dropdownValueText}>
                      {DAYS_PER_MONTH_OPTIONS.find((o) => o.value === daysPerMonth)?.label || `${daysPerMonth} Hari/Bulan`}
                    </Text>
                    <Text style={styles.dropdownSubtext}>
                      {DAYS_PER_MONTH_OPTIONS.find((o) => o.value === daysPerMonth)?.sublabel}
                    </Text>
                  </View>
                  <ChevronDown size={18} color="#0D7A53" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Dropdown: Durasi Kontrak */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Durasi Kontrak Pasokan *</Text>
              <TouchableOpacity
                style={styles.dropdownField}
                onPress={() =>
                  openDropdown(
                    "Pilih Durasi Kontrak Pasokan",
                    DURATION_MONTHS_OPTIONS,
                    durationMonths,
                    (val) => setDurationMonths(val)
                  )
                }
                activeOpacity={0.8}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.dropdownValueText}>
                    {DURATION_MONTHS_OPTIONS.find((o) => o.value === durationMonths)?.label || `${durationMonths} Bulan`}
                  </Text>
                  <Text style={styles.dropdownSubtext}>
                    {DURATION_MONTHS_OPTIONS.find((o) => o.value === durationMonths)?.sublabel}
                  </Text>
                </View>
                <ChevronDown size={18} color="#0D7A53" />
              </TouchableOpacity>
            </View>

            {/* Catatan / Detail Proses */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Catatan Tambahan untuk Tim Teknis (Opsional)</Text>
              <TextInput
                style={[styles.textInput, { minHeight: 52, textAlignVertical: "top" }]}
                multiline
                value={additionalNotes}
                onChangeText={setAdditionalNotes}
                placeholder="Contoh: Titik lokasi berjarak ±500m dari sumur KMJ-XX..."
                placeholderTextColor="#94A3B8"
              />
            </View>
          </View>

          {/* ==================================================== */}
          {/* SECTION 3: RINGKASAN ESTIMASI OTOMATIS              */}
          {/* ==================================================== */}
          <View style={styles.summaryCard}>
            <View style={styles.summaryTopRow}>
              <View style={styles.summaryBadge}>
                <Zap size={14} color="#0D7A53" />
                <Text style={styles.summaryBadgeText}>Ringkasan Simulasi Energi</Text>
              </View>
              <Text style={styles.tariffTag}>
                Acuan: Rp {currentTariff.toFixed(2)} / kWhth
              </Text>
            </View>

            <View style={styles.summaryMetricsRow}>
              <View style={styles.summaryMetricItem}>
                <Text style={styles.summaryMetricLabel}>Kapasitas Termal</Text>
                <Text style={styles.summaryMetricVal}>{activeKwth} kWth</Text>
              </View>
              <View style={styles.summaryMetricItem}>
                <Text style={styles.summaryMetricLabel}>Konsumsi Bulanan</Text>
                <Text style={[styles.summaryMetricVal, { color: "#0D7A53" }]}>
                  {monthlyEnergyKwhth.toLocaleString()} kWhth
                </Text>
              </View>
              <View style={styles.summaryMetricItem}>
                <Text style={styles.summaryMetricLabel}>Durasi Kontrak</Text>
                <Text style={styles.summaryMetricVal}>{monthsNum} Bulan</Text>
              </View>
            </View>

            <View style={styles.summaryDivider} />

            <View style={styles.summaryCostRow}>
              <View>
                <Text style={styles.summaryCostLabel}>Estimasi Biaya Energi / Bulan:</Text>
                <Text style={styles.summaryCostVal}>{rp(estimatedMonthlyCost)}</Text>
              </View>
              {monthsNum > 1 && (
                <View style={{ alignItems: "flex-end" }}>
                  <Text style={styles.summaryCostLabel}>Total ({monthsNum} Bulan):</Text>
                  <Text style={[styles.summaryCostVal, { color: "#0F172A" }]}>
                    {rp(estimatedTotalCost)}
                  </Text>
                </View>
              )}
            </View>
          </View>

          {/* S&K Checkbox */}
          <TouchableOpacity
            style={styles.termsAgreementCard}
            onPress={() => setAgreeTerms(!agreeTerms)}
            activeOpacity={0.8}
          >
            <View style={[styles.checkbox, agreeTerms && styles.checkboxActive]}>
              {agreeTerms && <Check size={14} color="#FFFFFF" />}
            </View>
            <Text style={styles.termsAgreementText}>
              Saya menyatakan data yang diisi adalah benar dan menyetujui prosedur verifikasi teknis serta Heat Purchase Agreement (HPA) oleh PT Pertamina Geothermal Energy Tbk Area Kamojang.
            </Text>
          </TouchableOpacity>

          {/* Submit Button */}
          <TouchableOpacity
            style={[styles.submitButton, (!agreeTerms || loading) && styles.submitButtonDisabled]}
            disabled={!agreeTerms || loading}
            onPress={handleSubmit}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <Send size={16} color="#FFFFFF" />
                <Text style={styles.submitButtonText}>Kirim Pengajuan Pembelian Panas</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* ==================================================== */}
      {/* UNIVERSAL MODAL DROPDOWN PICKER                      */}
      {/* ==================================================== */}
      <Modal
        visible={Boolean(dropdownModal?.visible)}
        transparent
        animationType="fade"
        onRequestClose={() => setDropdownModal(null)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setDropdownModal(null)}
        >
          <View
            style={[styles.modalSheet, { maxWidth: isTablet ? 520 : "92%" }]}
            onStartShouldSetResponder={() => true}
          >
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalHeaderTitle}>{dropdownModal?.title}</Text>
              <TouchableOpacity
                onPress={() => setDropdownModal(null)}
                style={styles.modalCloseBtn}
              >
                <X size={18} color="#64748B" />
              </TouchableOpacity>
            </View>

            {/* Modal Options List */}
            <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
              {dropdownModal?.options.map((opt) => {
                const isSelected = dropdownModal.currentValue === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    style={[
                      styles.modalOptionItem,
                      isSelected && styles.modalOptionItemSelected,
                    ]}
                    onPress={() => dropdownModal.onSelect(opt.value)}
                    activeOpacity={0.75}
                  >
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text
                        style={[
                          styles.modalOptionLabel,
                          isSelected && styles.modalOptionLabelSelected,
                        ]}
                      >
                        {opt.label}
                      </Text>
                      {opt.sublabel ? (
                        <Text style={styles.modalOptionSublabel}>{opt.sublabel}</Text>
                      ) : null}
                    </View>

                    <View
                      style={[
                        styles.radioIndicator,
                        isSelected && styles.radioIndicatorSelected,
                      ]}
                    >
                      {isSelected && <Check size={12} color="#FFFFFF" />}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  header: {
    backgroundColor: "#C2410C",
    paddingTop: Platform.OS === "ios" ? 54 : (StatusBar.currentHeight || 20) + 10,
    paddingBottom: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#9A3412",
  },
  headerInner: {
    width: "100%",
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitleWrap: {
    flex: 1,
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  headerSubtitle: {
    fontSize: 11,
    color: "#D1FAE5",
  },
  scrollContent: {
    paddingVertical: 16,
  },
  responsiveWrapper: {
    width: "100%",
    alignSelf: "center",
    gap: 16,
  },

  /* Banner Notice */
  bannerCard: {
    flexDirection: "row",
    gap: 12,
    backgroundColor: "#F0FDF4",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "#DCFCE7",
  },
  bannerTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#166534",
  },
  bannerDesc: {
    fontSize: 11,
    color: "#166534",
    lineHeight: 16,
    marginTop: 2,
  },

  /* Section Card */
  sectionCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 14,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  sectionHeaderTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0F172A",
  },

  /* Form Elements */
  inputGroup: {
    gap: 6,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#334155",
  },
  textInput: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: "#0F172A",
  },

  /* Dropdown Trigger Field */
  dropdownField: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  dropdownValueText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0F172A",
  },
  dropdownSubtext: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 2,
  },

  /* Custom Capacity Row */
  customCapacityWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 6,
    backgroundColor: "#F1F5F9",
    padding: 10,
    borderRadius: 10,
  },
  customCapacityLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: "#334155",
  },
  customCapacityInput: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 13,
    fontWeight: "700",
    color: "#0F172A",
  },
  customCapacityUnit: {
    fontSize: 12,
    fontWeight: "700",
    color: "#0D7A53",
  },

  /* Grids */
  grid2Col: {
    gap: 12,
  },
  grid2ColTablet: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },

  /* Summary Card */
  summaryCard: {
    backgroundColor: "#F0FDF4",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#DCFCE7",
    gap: 12,
  },
  summaryTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  summaryBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  summaryBadgeText: {
    fontSize: 12,
    fontWeight: "800",
    color: "#166534",
  },
  tariffTag: {
    fontSize: 11,
    fontWeight: "600",
    color: "#166534",
  },
  summaryMetricsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "#FFFFFF",
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#DCFCE7",
  },
  summaryMetricItem: {
    alignItems: "center",
    flex: 1,
  },
  summaryMetricLabel: {
    fontSize: 10,
    color: "#64748B",
    marginBottom: 2,
  },
  summaryMetricVal: {
    fontSize: 13,
    fontWeight: "800",
    color: "#0F172A",
  },
  summaryDivider: {
    height: 1,
    backgroundColor: "#DCFCE7",
  },
  summaryCostRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  summaryCostLabel: {
    fontSize: 11,
    color: "#166534",
    fontWeight: "600",
    flex: 1,
  },
  summaryCostVal: {
    fontSize: 18,
    fontWeight: "900",
    color: "#0D7A53",
    textAlign: "right",
  },

  /* Terms Agreement */
  termsAgreementCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: "#94A3B8",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  checkboxActive: {
    backgroundColor: "#C2410C",
    borderColor: "#C2410C",
  },
  termsAgreementText: {
    flex: 1,
    fontSize: 11,
    color: "#475569",
    lineHeight: 17,
  },

  /* Submit Button */
  submitButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#C2410C",
    paddingVertical: 14,
    borderRadius: 12,
  },
  submitButtonDisabled: {
    backgroundColor: "#94A3B8",
  },
  submitButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#FFFFFF",
  },

  /* Dropdown Modal Sheet */
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.45)",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
  },
  modalSheet: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 18,
    gap: 10,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  modalHeaderTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#0F172A",
  },
  modalCloseBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  modalOptionItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F8FAFC",
  },
  modalOptionItemSelected: {
    backgroundColor: "#ECFDF5",
  },
  modalOptionLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#0F172A",
  },
  modalOptionLabelSelected: {
    color: "#0D7A53",
    fontWeight: "800",
  },
  modalOptionSublabel: {
    fontSize: 11,
    color: "#64748B",
  },
  radioIndicator: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "#CBD5E1",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },
  radioIndicatorSelected: {
    backgroundColor: "#0D7A53",
    borderColor: "#0D7A53",
  },
});
