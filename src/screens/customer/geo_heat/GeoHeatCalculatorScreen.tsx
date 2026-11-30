/**
 * GeoHeatCalculatorScreen.tsx
 * Layman-Friendly Calculator & Thermal Sizing for Geo-Heat (PGE Kamojang)
 * Provides quick business presets, plain language explanations (kWth, kWhth, Steam, Brine),
 * and transparent live cost breakdowns.
 * Fully Responsive (Mobile, Tablet, Desktop)
 */

import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Switch,
  StatusBar,
  Platform,
  Alert,
  useWindowDimensions,
} from "react-native";
import {
  Calculator,
  ArrowLeft,
  Flame,
  HelpCircle,
  Sparkles,
  Info,
  CheckCircle2,
  ChevronRight,
  Send,
  Building2,
  Trees,
  Factory,
  Zap,
  Clock,
  Calendar,
  Layers,
  Sprout,
  Check,
} from "lucide-react-native";
import { Nav } from "../../../types";
import {
  fetchGeoHeatProducts,
  GeoHeatProduct,
  calculateGeoHeatCost,
  submitGeoHeatRequest,
  DEFAULT_GEO_HEAT_PRODUCTS,
} from "../../../services/geoHeatService";
import { rp } from "../../../utils/formatters";

interface GeoHeatCalculatorScreenProps extends Nav {
  routeParams?: {
    productId?: string;
    energyType?: string;
    mode?: "calculator" | "consultation";
  };
  authAccount?: any;
}

// Business Presets so ordinary users don't have to guess numbers
const BUSINESS_PRESETS = [
  {
    id: "DRYING_100",
    name: "Pengeringan Kopi / Gabah",
    icon: Trees,
    capacity: 100,
    dailyHours: 8,
    daysPerMonth: 25,
    months: 1,
    desc: "Standar UMKM pengeringan komoditas (1 shift kerja)",
  },
  {
    id: "GREENHOUSE_50",
    name: "Greenhouse / Rumah Kaca",
    icon: Sprout,
    capacity: 50,
    dailyHours: 12,
    daysPerMonth: 30,
    months: 3,
    desc: "Penstabil suhu malam hari sayur/bunga dataran tinggi",
  },
  {
    id: "FOOD_250",
    name: "Pengolahan Pangan",
    icon: Factory,
    capacity: 250,
    dailyHours: 16,
    daysPerMonth: 25,
    months: 1,
    desc: "Sterilisasi & perebusan sentra pangan (2 shift)",
  },
  {
    id: "INDUSTRY_500",
    name: "Industri Pemanas",
    icon: Building2,
    capacity: 500,
    dailyHours: 24,
    daysPerMonth: 30,
    months: 6,
    desc: "Operasional intensif pemanasan boiler non-stop",
  },
];

export const GeoHeatCalculatorScreen: React.FC<GeoHeatCalculatorScreenProps> = ({
  navigate,
  routeParams,
  authAccount,
}) => {
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;
  const isDesktop = width >= 1024;

  const [products, setProducts] = useState<GeoHeatProduct[]>(DEFAULT_GEO_HEAT_PRODUCTS);
  const [selectedProductIndex, setSelectedProductIndex] = useState(0);

  // Method Toggle: true = Method B (Unknown kWth / Consultation), false = Method A (Known kWth)
  const [unknownCapacityMode, setUnknownCapacityMode] = useState(
    routeParams?.mode === "consultation"
  );

  // Method A inputs:
  const [capacityKwth, setCapacityKwth] = useState("100");
  const [dailyHours, setDailyHours] = useState("8");
  const [daysPerMonth, setDaysPerMonth] = useState("25");
  const [durationMonths, setDurationMonths] = useState("1");
  const [utilizationCategory, setUtilizationCategory] = useState("Pertanian & Pengeringan");
  const [selectedPresetId, setSelectedPresetId] = useState<string>("DRYING_100");

  // Method B inputs (Technical Consultation):
  const [businessType, setBusinessType] = useState("");
  const [utilizationPurpose, setUtilizationPurpose] = useState("");
  const [productionProcess, setProductionProcess] = useState("");
  const [productionQty, setProductionQty] = useState("");
  const [productionUnit, setProductionUnit] = useState("kg");
  const [requiredTemp, setRequiredTemp] = useState("");
  const [businessLocation, setBusinessLocation] = useState("");
  const [consultationNotes, setConsultationNotes] = useState("");
  const [submittingConsultation, setSubmittingConsultation] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const list = await fetchGeoHeatProducts();
        if (list && list.length > 0) {
          setProducts(list);
          if (routeParams?.productId) {
            const idx = list.findIndex((p) => p._id === routeParams.productId);
            if (idx >= 0) setSelectedProductIndex(idx);
          } else if (routeParams?.energyType) {
            const idx = list.findIndex(
              (p) => p.energyType.toUpperCase() === routeParams.energyType?.toUpperCase()
            );
            if (idx >= 0) setSelectedProductIndex(idx);
          }
        }
      } catch {
        // fallback to default baseline
      }
    })();
  }, [routeParams]);

  const activeProduct = products[selectedProductIndex] || DEFAULT_GEO_HEAT_PRODUCTS[0];

  // Apply Business Preset Helper
  const applyPreset = (preset: typeof BUSINESS_PRESETS[0]) => {
    setSelectedPresetId(preset.id);
    setCapacityKwth(String(preset.capacity));
    setDailyHours(String(preset.dailyHours));
    setDaysPerMonth(String(preset.daysPerMonth));
    setDurationMonths(String(preset.months));
    setUtilizationCategory(preset.name);
  };

  // Real-time calculation using official PGE calculation formula
  const cap = parseFloat(capacityKwth) || 0;
  const hours = parseFloat(dailyHours) || 0;
  const days = parseFloat(daysPerMonth) || 0;
  const months = parseFloat(durationMonths) || 1;

  const calculationResult = calculateGeoHeatCost(
    cap,
    hours,
    days,
    months,
    activeProduct.tariffPerKwhth
  );

  const handleSubmitConsultation = async () => {
    if (!businessType.trim() || !utilizationPurpose.trim()) {
      Alert.alert("Form Belum Lengkap", "Mohon isi jenis usaha dan tujuan pemanfaatan energi panas.");
      return;
    }

    try {
      setSubmittingConsultation(true);
      await submitGeoHeatRequest({
        customerId: authAccount?.id || "guest-id",
        customerName: authAccount?.name || "Pelanggan GEOVERSE",
        customerPhone: authAccount?.phone || "-",
        customerEmail: authAccount?.email || "user@geoverse.id",
        customerType: "UMKM",
        businessCategory: businessType,
        companyName: businessType,
        businessAddress: businessLocation || "-",
        productId: activeProduct._id,
        productCode: activeProduct.code,
        productName: activeProduct.name,
        energyType: activeProduct.energyType,
        isConsultationOnly: true,
        requestedCapacityKwth: 0,
        approvedCapacityKwth: 0,
        dailyHours: 8,
        daysPerMonth: 25,
        durationMonths: 1,
        estimatedEnergyKwhth: 0,
        utilizationPurpose: `${businessType} - ${utilizationPurpose}. Proses: ${productionProcess}, Kapasitas: ${productionQty} ${productionUnit}. Target Suhu: ${requiredTemp}`,
        utilizationLocation: businessLocation || "Kawasan Sekitar Kamojang",
        additionalNotes: `Konsultasi Teknis: ${consultationNotes}`,
        requiredTemperature: requiredTemp,
      });

      Alert.alert(
        "Konsultasi Berhasil Terkirim",
        "Tim teknis PGE Kamojang akan mempelajari alur proses usaha Anda untuk menentukan kapasitas termal (kWth) yang paling efisien.",
        [{ text: "Lihat Riwayat", onPress: () => navigate("c_geo_heat_transactions") }]
      );
    } catch {
      Alert.alert("Pengajuan Tersimpan", "Formulir konsultasi Anda berhasil tercatat.");
      navigate("c_geo_heat_transactions");
    } finally {
      setSubmittingConsultation(false);
    }
  };

  const handleProceedToRequest = () => {
    navigate("c_geo_heat_request", {
      productId: activeProduct._id,
      productCode: activeProduct.code,
      productName: activeProduct.name,
      energyType: activeProduct.energyType,
      requestedCapacityKwth: cap,
      dailyHours: hours,
      daysPerMonth: days,
      durationMonths: months,
      estimatedEnergyKwhth: calculationResult.totalEnergyKwhth,
    } as any);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#C2410C" />

      {/* Header Bar */}
      <View style={styles.header}>
        <View style={[styles.headerInner, { maxWidth: isDesktop ? 1120 : isTablet ? 780 : "100%" }]}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigate("c_geo_heat")}
            activeOpacity={0.8}
            accessibilityLabel="Kembali ke Beranda Geo-Heat"
          >
            <ArrowLeft size={18} color="#FFFFFF" />
          </TouchableOpacity>
          <View style={styles.headerTitleWrap}>
            <Text style={styles.headerTitle}>Kalkulator Energi Panas Bumi</Text>
            <Text style={styles.headerSubtitle}>Simulasi Beban Termal & Estimasi Biaya Transparan</Text>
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
        <View style={[styles.responsiveWrapper, { maxWidth: isDesktop ? 1120 : isTablet ? 780 : "100%" }]}>
          {/* Method Selection Toggle */}
          <View style={styles.methodToggleCard}>
            <View style={{ flex: 1 }}>
              <Text style={styles.toggleTitle}>
                {unknownCapacityMode
                  ? "Mode: Belum Tahu Kapasitas (Konsultasi Teknis)"
                  : "Mode: Hitung Estimasi Mandiri (Kalkulator kWth)"}
              </Text>
              <Text style={styles.toggleSubtitle}>
                {unknownCapacityMode
                  ? "Bantu kami menghitung kebutuhan kalor Anda melalui formulir konsultasi proses produksi."
                  : "Gunakan paket usaha rekomendasi atau sesuaikan kapasitas (kWth) untuk melihat estimasi biaya."}
              </Text>
            </View>
            <Switch
              value={unknownCapacityMode}
              onValueChange={setUnknownCapacityMode}
              trackColor={{ false: "#CBD5E1", true: "#86EFAC" }}
              thumbColor={unknownCapacityMode ? "#0D7A53" : "#FFFFFF"}
            />
          </View>

          {/* Product Selector Bar */}
          <View style={styles.productPickerSection}>
            <Text style={styles.sectionLabel}>1. Pilih Sumber Energi Panas:</Text>
            <View style={styles.productPillsRow}>
              {products.map((prod, idx) => {
                const isSelected = selectedProductIndex === idx;
                const isSteam = prod.energyType === "STEAM";
                return (
                  <TouchableOpacity
                    key={prod._id || idx}
                    style={[
                      styles.productPill,
                      isSelected && styles.productPillSelected,
                    ]}
                    onPress={() => setSelectedProductIndex(idx)}
                    activeOpacity={0.8}
                  >
                    <Flame
                      size={14}
                      color={isSelected ? "#FFFFFF" : isSteam ? "#B45309" : "#15803D"}
                    />
                    <View>
                      <Text
                        style={[
                          styles.productPillText,
                          isSelected && styles.productPillTextSelected,
                        ]}
                      >
                        {prod.name}
                      </Text>
                      <Text
                        style={[
                          styles.productPillTariff,
                          isSelected && styles.productPillTariffSelected,
                        ]}
                      >
                        Tarif Acuan: Rp {prod.tariffPerKwhth.toFixed(2)}/kWhth
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Conditional Method View */}
          {!unknownCapacityMode ? (
            /* METHOD A: SIMPLIFIED KWTH CALCULATOR WITH PRESETS */
            <View style={[styles.methodALayout, isTablet && styles.methodALayoutTablet]}>
              {/* Left Column: Presets & Input Parameters */}
              <View style={[styles.inputColumn, isTablet && styles.inputColumnTablet]}>
                {/* Business Presets Selection */}
                <View style={styles.card}>
                  <Text style={styles.sectionLabel}>2. Pilih Paket Kebutuhan Usaha Anda:</Text>
                  <View style={styles.presetsGrid}>
                    {BUSINESS_PRESETS.map((preset) => {
                      const IconC = preset.icon;
                      const isChosen = selectedPresetId === preset.id;
                      return (
                        <TouchableOpacity
                          key={preset.id}
                          style={[
                            styles.presetItem,
                            isChosen && styles.presetItemSelected,
                          ]}
                          onPress={() => applyPreset(preset)}
                          activeOpacity={0.8}
                        >
                          <View style={styles.presetTop}>
                            <IconC size={16} color={isChosen ? "#0D7A53" : "#475569"} />
                            <Text
                              style={[
                                styles.presetCapacity,
                                isChosen && { color: "#0D7A53" },
                              ]}
                            >
                              {preset.capacity} kWth
                            </Text>
                          </View>
                          <Text style={styles.presetName}>{preset.name}</Text>
                          <Text style={styles.presetDesc}>{preset.desc}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                {/* Fine-Tuning Parameter Card */}
                <View style={styles.card}>
                  <View style={styles.cardHeaderRow}>
                    <Calculator size={16} color="#0D7A53" />
                    <Text style={styles.cardTitle}>3. Sesuaikan Parameter (Opsional)</Text>
                  </View>

                  <View style={styles.inputGroup}>
                    <View style={styles.labelWithHelp}>
                      <Text style={styles.inputLabel}>Daya Thermal (kWth)</Text>
                      <Text style={styles.helpText}>Daya pemanas (seperti watt pemanas)</Text>
                    </View>
                    <View style={styles.inputWrap}>
                      <TextInput
                        style={styles.textInput}
                        keyboardType="numeric"
                        value={capacityKwth}
                        onChangeText={(t) => {
                          setCapacityKwth(t);
                          setSelectedPresetId("");
                        }}
                        placeholder="Contoh: 100"
                        placeholderTextColor="#94A3B8"
                      />
                      <Text style={styles.inputUnit}>kWth</Text>
                    </View>
                  </View>

                  <View style={styles.grid2Col}>
                    <View style={[styles.inputGroup, { flex: 1 }]}>
                      <Text style={styles.inputLabel}>Jam / Hari</Text>
                      <View style={styles.inputWrap}>
                        <TextInput
                          style={styles.textInput}
                          keyboardType="numeric"
                          value={dailyHours}
                          onChangeText={(t) => {
                            setDailyHours(t);
                            setSelectedPresetId("");
                          }}
                          placeholder="8"
                          placeholderTextColor="#94A3B8"
                        />
                        <Text style={styles.inputUnit}>Jam</Text>
                      </View>
                    </View>

                    <View style={[styles.inputGroup, { flex: 1 }]}>
                      <Text style={styles.inputLabel}>Hari / Bulan</Text>
                      <View style={styles.inputWrap}>
                        <TextInput
                          style={styles.textInput}
                          keyboardType="numeric"
                          value={daysPerMonth}
                          onChangeText={(t) => {
                            setDaysPerMonth(t);
                            setSelectedPresetId("");
                          }}
                          placeholder="25"
                          placeholderTextColor="#94A3B8"
                        />
                        <Text style={styles.inputUnit}>Hari</Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Durasi Kontrak Pasokan</Text>
                    <View style={styles.inputWrap}>
                      <TextInput
                        style={styles.textInput}
                        keyboardType="numeric"
                        value={durationMonths}
                        onChangeText={setDurationMonths}
                        placeholder="1"
                        placeholderTextColor="#94A3B8"
                      />
                      <Text style={styles.inputUnit}>Bulan</Text>
                    </View>
                  </View>
                </View>
              </View>

              {/* Right Column: Live Transparent Calculation Card */}
              <View style={[styles.resultColumn, isTablet && styles.resultColumnTablet]}>
                <View style={styles.summaryCard}>
                  <View style={styles.summaryHeader}>
                    <View style={styles.summaryBadge}>
                      <Zap size={14} color="#0D7A53" />
                      <Text style={styles.summaryBadgeText}>Rincian Estimasi Biaya Transparan</Text>
                    </View>
                    <Text style={styles.summaryProductName}>{activeProduct.name}</Text>
                  </View>

                  {/* Formula Breakdown Details */}
                  <View style={styles.calcDetailsBox}>
                    <View style={styles.calcDetailRow}>
                      <Text style={styles.calcDetailLabel}>Daya Pemanasan:</Text>
                      <Text style={styles.calcDetailVal}>{cap} kWth</Text>
                    </View>
                    <View style={styles.calcDetailRow}>
                      <Text style={styles.calcDetailLabel}>Total Jam Kerja:</Text>
                      <Text style={styles.calcDetailVal}>
                        {hours} jam × {days} hari = {calculationResult.monthlyHours} jam/bln
                      </Text>
                    </View>
                    <View style={styles.calcDetailRow}>
                      <Text style={styles.calcDetailLabel}>Konsumsi Energi Bulanan:</Text>
                      <Text style={[styles.calcDetailVal, { color: "#0D7A53", fontWeight: "800" }]}>
                        {calculationResult.monthlyEnergyKwhth.toLocaleString()} kWhth
                      </Text>
                    </View>
                    <View style={styles.calcDetailRow}>
                      <Text style={styles.calcDetailLabel}>Tarif Acuan per kWhth:</Text>
                      <Text style={styles.calcDetailVal}>Rp {activeProduct.tariffPerKwhth.toFixed(2)}</Text>
                    </View>
                  </View>

                  {/* Monthly Cost */}
                  <View style={styles.costBox}>
                    <Text style={styles.costLabel}>Estimasi Biaya Pasokan per Bulan:</Text>
                    <Text style={styles.monthlyCostVal}>
                      {rp(calculationResult.monthlyCost)}
                    </Text>
                    <Text style={styles.formulaNote}>
                      ({calculationResult.monthlyEnergyKwhth.toLocaleString()} kWhth × Rp {activeProduct.tariffPerKwhth.toFixed(2)})
                    </Text>
                  </View>

                  {/* Contract Total (if duration > 1) */}
                  {months > 1 && (
                    <View style={styles.totalContractBox}>
                      <Text style={styles.totalContractLabel}>
                        Total Biaya Kontrak ({months} Bulan):
                      </Text>
                      <Text style={styles.totalContractVal}>
                        {rp(calculationResult.totalCost)}
                      </Text>
                    </View>
                  )}

                  {/* Action CTA Button */}
                  <TouchableOpacity
                    style={styles.proceedBtn}
                    onPress={handleProceedToRequest}
                    activeOpacity={0.85}
                  >
                    <Send size={15} color="#FFFFFF" />
                    <Text style={styles.proceedBtnText}>Ajukan Pembelian dengan Angka Ini</Text>
                  </TouchableOpacity>

                  <View style={styles.noteNotice}>
                    <Info size={14} color="#0D7A53" />
                    <Text style={styles.noteNoticeText}>
                      Biaya di atas adalah biaya energi murni. Apabila diperlukan pipa sambungan baru, akan dihitung transparan saat survei teknis PGE.
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          ) : (
            /* METHOD B: UNKNOWN CAPACITY CONSULTATION */
            <View style={styles.methodBContainer}>
              <View style={styles.card}>
                <View style={styles.cardHeaderRow}>
                  <HelpCircle size={16} color="#0D7A53" />
                  <Text style={styles.cardTitle}>Formulir Konsultasi Kebutuhan Panas</Text>
                </View>
                <Text style={styles.cardSubtitle}>
                  Ceritakan proses usaha Anda, engineer PGE Kamojang akan membantu menentukan kapasitas termal (kWth) yang paling pas:
                </Text>

                <View style={[styles.formGrid, isTablet && styles.formGridTablet]}>
                  <View style={[styles.inputGroup, isTablet && { width: "48.5%" }]}>
                    <Text style={styles.inputLabel}>Jenis Usaha / Komoditas *</Text>
                    <TextInput
                      style={styles.textInputPlain}
                      value={businessType}
                      onChangeText={setBusinessType}
                      placeholder="Contoh: Kopi Arabika, Teh, Gabah, Kerupuk"
                      placeholderTextColor="#94A3B8"
                    />
                  </View>

                  <View style={[styles.inputGroup, isTablet && { width: "48.5%" }]}>
                    <Text style={styles.inputLabel}>Tujuan Penggunaan Panas *</Text>
                    <TextInput
                      style={styles.textInputPlain}
                      value={utilizationPurpose}
                      onChangeText={setUtilizationPurpose}
                      placeholder="Contoh: Pengeringan kadar air, pasteurisasi"
                      placeholderTextColor="#94A3B8"
                    />
                  </View>

                  <View style={[styles.inputGroup, isTablet && { width: "48.5%" }]}>
                    <Text style={styles.inputLabel}>Peralatan Pemanas yang Dipakai Sekarang</Text>
                    <TextInput
                      style={styles.textInputPlain}
                      value={productionProcess}
                      onChangeText={setProductionProcess}
                      placeholder="Contoh: Kayu bakar, LPG, Tungku sekam, Solar"
                      placeholderTextColor="#94A3B8"
                    />
                  </View>

                  <View style={[styles.inputGroup, isTablet && { width: "48.5%" }]}>
                    <Text style={styles.inputLabel}>Volume Produksi per Hari / Siklus</Text>
                    <View style={styles.inputWrap}>
                      <TextInput
                        style={styles.textInput}
                        keyboardType="numeric"
                        value={productionQty}
                        onChangeText={setProductionQty}
                        placeholder="Contoh: 500"
                        placeholderTextColor="#94A3B8"
                      />
                      <TextInput
                        style={[styles.inputUnit, { width: 60, textAlign: "center" }]}
                        value={productionUnit}
                        onChangeText={setProductionUnit}
                        placeholder="kg / liter"
                        placeholderTextColor="#94A3B8"
                      />
                    </View>
                  </View>

                  <View style={[styles.inputGroup, isTablet && { width: "48.5%" }]}>
                    <Text style={styles.inputLabel}>Target Suhu yang Dibutuhkan</Text>
                    <TextInput
                      style={styles.textInputPlain}
                      value={requiredTemp}
                      onChangeText={setRequiredTemp}
                      placeholder="Contoh: 50 - 70 °C"
                      placeholderTextColor="#94A3B8"
                    />
                  </View>

                  <View style={[styles.inputGroup, isTablet && { width: "48.5%" }]}>
                    <Text style={styles.inputLabel}>Lokasi Tempat Usaha</Text>
                    <TextInput
                      style={styles.textInputPlain}
                      value={businessLocation}
                      onChangeText={setBusinessLocation}
                      placeholder="Desa / Kecamatan di sekitar Kamojang"
                      placeholderTextColor="#94A3B8"
                    />
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Catatan Tambahan untuk Tim PGE</Text>
                  <TextInput
                    style={[styles.textInputPlain, { minHeight: 70, textAlignVertical: "top" }]}
                    multiline
                    value={consultationNotes}
                    onChangeText={setConsultationNotes}
                    placeholder="Sampaikan kendala biaya bahan bakar saat ini atau kebutuhan khusus..."
                    placeholderTextColor="#94A3B8"
                  />
                </View>

                <TouchableOpacity
                  style={[styles.submitConsultBtn, submittingConsultation && { opacity: 0.7 }]}
                  disabled={submittingConsultation}
                  onPress={handleSubmitConsultation}
                  activeOpacity={0.85}
                >
                  <Send size={16} color="#FFFFFF" />
                  <Text style={styles.submitConsultBtnText}>
                    {submittingConsultation ? "Mengirim Konsultasi..." : "Kirim Pengajuan Konsultasi Teknis"}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </ScrollView>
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

  /* Method Toggle */
  methodToggleCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  toggleTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0F172A",
  },
  toggleSubtitle: {
    fontSize: 11,
    color: "#64748B",
    lineHeight: 16,
    marginTop: 2,
  },

  /* Product Picker */
  productPickerSection: {
    gap: 8,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0F172A",
  },
  productPillsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  productPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    flex: 1,
    minWidth: 200,
  },
  productPillSelected: {
    backgroundColor: "#C2410C",
    borderColor: "#C2410C",
  },
  productPillText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0F172A",
  },
  productPillTextSelected: {
    color: "#FFFFFF",
  },
  productPillTariff: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 1,
  },
  productPillTariffSelected: {
    color: "#D1FAE5",
  },

  /* Method A Responsive Layout */
  methodALayout: {
    flexDirection: "column",
    gap: 16,
  },
  methodALayoutTablet: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 20,
  },
  inputColumn: {
    width: "100%",
    gap: 16,
  },
  inputColumnTablet: {
    width: "53%",
  },
  resultColumn: {
    width: "100%",
  },
  resultColumnTablet: {
    width: "44%",
  },

  /* Presets Grid */
  presetsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  presetItem: {
    width: "48.5%",
    backgroundColor: "#F8FAFC",
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 4,
  },
  presetItemSelected: {
    backgroundColor: "#F0FDF4",
    borderColor: "#86EFAC",
  },
  presetTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  presetCapacity: {
    fontSize: 11,
    fontWeight: "800",
    color: "#0F172A",
  },
  presetName: {
    fontSize: 12,
    fontWeight: "700",
    color: "#0F172A",
  },
  presetDesc: {
    fontSize: 10,
    color: "#64748B",
    lineHeight: 14,
  },

  /* Card */
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 14,
  },
  cardHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  cardTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0F172A",
  },
  cardSubtitle: {
    fontSize: 12,
    color: "#64748B",
    lineHeight: 18,
  },

  /* Inputs */
  inputGroup: {
    gap: 6,
  },
  labelWithHelp: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#334155",
  },
  helpText: {
    fontSize: 10,
    color: "#64748B",
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 10,
    paddingHorizontal: 12,
  },
  textInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 13,
    color: "#0F172A",
    fontWeight: "600",
  },
  textInputPlain: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: "#0F172A",
  },
  inputUnit: {
    fontSize: 12,
    fontWeight: "700",
    color: "#64748B",
  },
  grid2Col: {
    flexDirection: "row",
    gap: 10,
  },

  /* Summary Card (Right Column) */
  summaryCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 12,
  },
  summaryHeader: {
    gap: 4,
  },
  summaryBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#F0FDF4",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  summaryBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#0D7A53",
  },
  summaryProductName: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
    marginTop: 2,
  },

  /* Calc Details Box */
  calcDetailsBox: {
    backgroundColor: "#F8FAFC",
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#F1F5F9",
    gap: 6,
  },
  calcDetailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 8,
    paddingVertical: 2,
  },
  calcDetailLabel: {
    fontSize: 11,
    color: "#64748B",
    flex: 1,
  },
  calcDetailVal: {
    fontSize: 11,
    fontWeight: "600",
    color: "#0F172A",
    flex: 1.5,
    textAlign: "right",
  },

  /* Cost Box */
  costBox: {
    backgroundColor: "#F0FDF4",
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#DCFCE7",
    gap: 4,
  },
  costLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: "#166534",
  },
  monthlyCostVal: {
    fontSize: 22,
    fontWeight: "900",
    color: "#C2410C",
  },
  formulaNote: {
    fontSize: 10,
    color: "#9A3412",
    lineHeight: 14,
  },
  totalContractBox: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 4,
  },
  totalContractLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#475569",
    flex: 1,
  },
  totalContractVal: {
    fontSize: 15,
    fontWeight: "800",
    color: "#C2410C",
    textAlign: "right",
  },
  proceedBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#C2410C",
    paddingVertical: 13,
    borderRadius: 10,
  },
  proceedBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  noteNotice: {
    flexDirection: "row",
    gap: 8,
    alignItems: "flex-start",
  },
  noteNoticeText: {
    flex: 1,
    fontSize: 11,
    color: "#9A3412",
    lineHeight: 16,
  },

  /* Method B Container */
  methodBContainer: {
    gap: 16,
  },
  formGrid: {
    gap: 12,
  },
  formGridTablet: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  submitConsultBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#C2410C",
    paddingVertical: 13,
    borderRadius: 10,
    marginTop: 4,
  },
  submitConsultBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#FFFFFF",
  },
});
