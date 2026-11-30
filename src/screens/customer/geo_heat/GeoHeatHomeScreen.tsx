/**
 * GeoHeatHomeScreen.tsx
 * Customer Catalog & Discovery Screen for PGE Geo-Heat
 * Direct Geothermal Thermal Energy Sales Platform
 * Ultra-Modern Bento Architecture, Clean, User-Friendly & Professional UI
 * Mature Burnt Geothermal Orange Palette (#C2410C / #9A3412 / #FFF7ED)
 */

import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  StatusBar,
  Modal,
  Platform,
  useWindowDimensions,
} from "react-native";
import {
  Flame,
  ArrowLeft,
  Calculator,
  FileText,
  Clock,
  ChevronRight,
  ShieldCheck,
  Thermometer,
  Zap,
  Layers,
  HelpCircle,
  Activity,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Building2,
  Factory,
  Fish,
  Trees,
  Sprout,
  Info,
  BookOpen,
  X,
  Sparkles,
  ArrowUpRight,
  Gauge,
} from "lucide-react-native";
import { Nav } from "../../../types";
import {
  fetchGeoHeatProducts,
  GeoHeatProduct,
  DEFAULT_GEO_HEAT_PRODUCTS,
} from "../../../services/geoHeatService";
import { normalizeImageUrl } from "../../../utils/formatters";

interface GeoHeatHomeScreenProps extends Nav {
  authAccount?: any;
}

const UTILIZATION_CATEGORIES = [
  { id: "ALL", label: "Semua", icon: Layers },
  { id: "Pertanian", label: "Pertanian & Pengeringan", icon: Trees },
  { id: "Greenhouse", label: "Smart Greenhouse", icon: Sprout },
  { id: "Industri", label: "Industri Manufaktur", icon: Factory },
  { id: "Perikanan", label: "Budidaya Ikan", icon: Fish },
  { id: "Pariwisata", label: "Pariwisata & Hotel", icon: Building2 },
];

export const GeoHeatHomeScreen: React.FC<GeoHeatHomeScreenProps> = ({
  navigate,
  authAccount,
}) => {
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;
  const isDesktop = width >= 1024;

  const [products, setProducts] = useState<GeoHeatProduct[]>(DEFAULT_GEO_HEAT_PRODUCTS);
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [guideModalOpen, setGuideModalOpen] = useState(false);

  const loadCatalog = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchGeoHeatProducts();
      if (data && data.length > 0) {
        setProducts(data);
      } else {
        setProducts(DEFAULT_GEO_HEAT_PRODUCTS);
      }
    } catch (err: any) {
      console.warn("Error loading Geo-Heat catalog:", err);
      setError("Gagal memuat katalog produk terbaru. Menggunakan data acuan lokal.");
      setProducts(DEFAULT_GEO_HEAT_PRODUCTS);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const onRefresh = () => {
    setRefreshing(true);
    loadCatalog();
  };

  const filteredProducts = products.filter((p) => {
    if (selectedCategory === "ALL") return true;
    return (
      Array.isArray(p.supportedCategories) &&
      p.supportedCategories.some((c) =>
        c.toLowerCase().includes(selectedCategory.toLowerCase())
      )
    );
  });

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#C2410C" />

      {/* TOP APP BAR - Mature Burnt Orange, Left-Aligned Branding, Zero Overlap */}
      <View style={styles.header}>
        <View
          style={[
            styles.headerInner,
            { maxWidth: isDesktop ? 1120 : isTablet ? 780 : "100%" },
          ]}
        >
          <View style={styles.headerTop}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigate("c_home")}
              activeOpacity={0.8}
              accessibilityLabel="Kembali ke Beranda"
            >
              <ArrowLeft size={18} color="#FFFFFF" />
            </TouchableOpacity>

            <View style={styles.headerBrandCol}>
              <View style={styles.headerBadges}>
                <View style={styles.pgeBadge}>
                  <Text style={styles.pgeBadgeText}>PGE Kamojang</Text>
                </View>
                <View style={styles.energyBadge}>
                  <Flame size={10} color="#FFEDD5" />
                  <Text style={styles.energyBadgeText}>Energi Termal</Text>
                </View>
              </View>
              <View style={styles.titleWithIcon}>
                <Flame size={18} color="#FFEDD5" />
                <Text style={styles.headerBrandTitle}>Geo-Heat</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.historyBtn}
              onPress={() => navigate("c_geo_heat_transactions")}
              activeOpacity={0.8}
            >
              <Clock size={13} color="#FFFFFF" />
              <Text style={styles.historyBtnText}>Transaksi</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingHorizontal: isDesktop ? 32 : isTablet ? 24 : 16 },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#C2410C"]}
            tintColor="#C2410C"
          />
        }
      >
        <View
          style={[
            styles.responsiveWrapper,
            { maxWidth: isDesktop ? 1120 : isTablet ? 780 : "100%" },
          ]}
        >
          {/* 1. ULTRA-MODERN HERO SHOWCASE CARD (Side-by-side Visual + Stats) */}
          <View style={styles.heroShowcaseCard}>
            {/* Top Bar inside Hero */}
            <View style={styles.heroTopBar}>
              <View style={styles.heroDirectTag}>
                <Flame size={12} color="#C2410C" />
                <Text style={styles.heroDirectTagText}>Pasokan Langsung Sumur</Text>
              </View>

              <TouchableOpacity
                style={styles.heroGuideBtn}
                onPress={() => setGuideModalOpen(true)}
                activeOpacity={0.8}
              >
                <BookOpen size={11} color="#9A3412" />
                <Text style={styles.heroGuideBtnText}>Panduan & Istilah</Text>
                <ChevronRight size={12} color="#9A3412" />
              </TouchableOpacity>
            </View>

            {/* Split Content: Text Left (58%) & 3D Illustration Right (42%) */}
            <View style={styles.heroMainSplit}>
              <View style={styles.heroLeftCol}>
                <Text style={styles.heroTitleMain}>
                  Energi Panas Bumi{" "}
                  <Text style={{ color: "#C2410C" }}>Bersih & Stabil</Text>
                </Text>

                <Text style={styles.heroTagline} numberOfLines={3}>
                  Suplai termal kontinu dari PGE Kamojang untuk pengeringan, greenhouse, industri, & usaha Anda tanpa emisi karbon.
                </Text>

                <TouchableOpacity
                  style={styles.heroQuickActionBtn}
                  onPress={() => navigate("c_geo_heat_calculator")}
                  activeOpacity={0.85}
                >
                  <Calculator size={13} color="#FFFFFF" />
                  <Text style={styles.heroQuickActionText}>Simulasi Hitung Biaya</Text>
                  <ArrowUpRight size={13} color="#FFFFFF" />
                </TouchableOpacity>
              </View>

              {/* 3D Geothermal Visual Container */}
              <View style={styles.heroVisualWrap}>
                <View style={styles.heroGlowCircle} />
                <Image
                  source={require("../../../../assets/geo-heat.png")}
                  style={styles.heroMachineImg}
                  resizeMode="contain"
                />
                <View style={styles.heroCoEPill}>
                  <Sparkles size={9} color="#9A3412" />
                  <Text style={styles.heroCoEPillText}>PGE CoE</Text>
                </View>
              </View>
            </View>

            {/* 3-Pillar Key Metrics Ticker at bottom of Hero */}
            <View style={styles.heroMetricTicker}>
              <View style={styles.tickerPillar}>
                <Text style={styles.tickerValue}>180°C</Text>
                <Text style={styles.tickerLabel}>Suhu Maks</Text>
              </View>

              <View style={styles.tickerDivider} />

              <View style={styles.tickerPillar}>
                <Text style={styles.tickerValue}>24/7</Text>
                <Text style={styles.tickerLabel}>Pasokan Kontinu</Text>
              </View>

              <View style={styles.tickerDivider} />

              <View style={styles.tickerPillar}>
                <Text style={styles.tickerValue}>0%</Text>
                <Text style={styles.tickerLabel}>Emisi Karbon</Text>
              </View>
            </View>
          </View>

          {/* 2. BENTO ACTION HUB: 2 Primary Interactive Cards */}
          <View style={styles.bentoActionGrid}>
            <TouchableOpacity
              style={styles.bentoCardPrimary}
              onPress={() => navigate("c_geo_heat_calculator")}
              activeOpacity={0.85}
            >
              <View style={styles.bentoCardTop}>
                <View style={[styles.bentoIconBox, { backgroundColor: "#FFF7ED" }]}>
                  <Calculator size={18} color="#C2410C" />
                </View>
                <View style={styles.bentoArrowCircle}>
                  <ArrowUpRight size={14} color="#C2410C" />
                </View>
              </View>
              <Text style={styles.bentoTitle}>Kalkulator Biaya</Text>
              <Text style={styles.bentoDesc}>
                Simulasi beban kWth, estimasi kWhth & rincian biaya bulanan
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.bentoCardSecondary}
              onPress={() => navigate("c_geo_heat_request")}
              activeOpacity={0.85}
            >
              <View style={styles.bentoCardTop}>
                <View style={[styles.bentoIconBox, { backgroundColor: "#EFF6FF" }]}>
                  <FileText size={18} color="#2563EB" />
                </View>
                <View style={[styles.bentoArrowCircle, { backgroundColor: "#EFF6FF" }]}>
                  <ArrowUpRight size={14} color="#2563EB" />
                </View>
              </View>
              <Text style={styles.bentoTitle}>Ajukan Pasokan</Text>
              <Text style={styles.bentoDesc}>
                Formulir resmi permohonan penyambungan pipa & kontrak energi
              </Text>
            </TouchableOpacity>
          </View>

          {/* 3. QUICK SERVICES ROW: Technical Consultation & Transactions */}
          <View style={styles.quickServicesRow}>
            <TouchableOpacity
              style={styles.quickServiceItem}
              onPress={() =>
                navigate("c_geo_heat_calculator", { mode: "consultation" } as any)
              }
              activeOpacity={0.8}
            >
              <View style={[styles.quickMiniIcon, { backgroundColor: "#FEF3C7" }]}>
                <HelpCircle size={15} color="#D97706" />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.quickServiceTitle}>Konsultasi Teknis Tim PGE</Text>
                <Text style={styles.quickServiceSub}>Survei kapasitas & titik sambung pipa</Text>
              </View>
              <ChevronRight size={14} color="#94A3B8" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickServiceItem}
              onPress={() => navigate("c_geo_heat_transactions")}
              activeOpacity={0.8}
            >
              <View style={[styles.quickMiniIcon, { backgroundColor: "#ECFDF5" }]}>
                <Activity size={15} color="#0D7A53" />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.quickServiceTitle}>Status Transaksi & Meteran</Text>
                <Text style={styles.quickServiceSub}>Pantau pengajuan & penyaluran energi</Text>
              </View>
              <ChevronRight size={14} color="#94A3B8" />
            </TouchableOpacity>
          </View>

          {/* 4. SEKTOR PEMANFAATAN FILTER */}
          <View style={styles.sectionWrap}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Sektor Pemanfaatan</Text>
              <Text style={styles.sectionSub}>Pilih kebutuhan industri dan usaha Anda</Text>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoryScroll}
            >
              {UTILIZATION_CATEGORIES.map((cat) => {
                const IconComp = cat.icon;
                const isSelected = selectedCategory === cat.id;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    style={[
                      styles.categoryChip,
                      isSelected && styles.categoryChipActive,
                    ]}
                    onPress={() => setSelectedCategory(cat.id)}
                    activeOpacity={0.8}
                  >
                    <IconComp
                      size={13}
                      color={isSelected ? "#FFFFFF" : "#64748B"}
                    />
                    <Text
                      style={[
                        styles.categoryChipText,
                        isSelected && styles.categoryChipTextActive,
                      ]}
                    >
                      {cat.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* 5. PRODUCT CATALOG SECTION */}
          <View style={styles.sectionWrap}>
            <View style={styles.sectionHeaderRow}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.sectionTitle}>Pilihan Produk Panas Bumi</Text>
                <Text style={styles.sectionSub}>
                  Sumber energi resmi terverifikasi PT Pertamina Geothermal Energy Tbk
                </Text>
              </View>
              <TouchableOpacity
                onPress={onRefresh}
                style={styles.refreshBtn}
                activeOpacity={0.7}
                accessibilityLabel="Muat Ulang Katalog"
              >
                <RefreshCw size={14} color="#C2410C" />
              </TouchableOpacity>
            </View>

            {loading ? (
              <View style={styles.loadingWrap}>
                <ActivityIndicator size="small" color="#C2410C" />
                <Text style={styles.loadingText}>Memuat katalog energi panas bumi...</Text>
              </View>
            ) : error && products.length === 0 ? (
              <View style={styles.errorBox}>
                <AlertCircle size={22} color="#DC2626" />
                <Text style={styles.errorTitle}>Gagal Memuat Katalog</Text>
                <Text style={styles.errorMsg}>{error}</Text>
                <TouchableOpacity style={styles.retryBtn} onPress={loadCatalog}>
                  <Text style={styles.retryBtnText}>Coba Lagi</Text>
                </TouchableOpacity>
              </View>
            ) : filteredProducts.length === 0 ? (
              <View style={styles.emptyBox}>
                <Flame size={26} color="#94A3B8" />
                <Text style={styles.emptyTitle}>Produk Tidak Ditemukan</Text>
                <Text style={styles.emptyMsg}>
                  Tidak ada produk untuk kategori "{selectedCategory}".
                </Text>
                <TouchableOpacity
                  style={styles.retryBtn}
                  onPress={() => setSelectedCategory("ALL")}
                >
                  <Text style={styles.retryBtnText}>Lihat Semua Produk</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={[styles.productList, isTablet && styles.productListTablet]}>
                {filteredProducts.map((product) => {
                  const isSteam = product.energyType === "STEAM";
                  return (
                    <View
                      key={product._id}
                      style={[
                        styles.productCard,
                        isTablet && { width: "48.8%" },
                      ]}
                    >
                      {/* Product Photo Banner */}
                      <View style={styles.productCardImageWrap}>
                        {product.imageUrl && !imageErrors[product._id] ? (
                          <Image
                            source={{ uri: normalizeImageUrl(product.imageUrl) }}
                            style={styles.productCardImage}
                            resizeMode="cover"
                            onError={() => setImageErrors((prev) => ({ ...prev, [product._id]: true }))}
                          />
                        ) : (
                          <View style={styles.productCardPlaceholderWrap}>
                            <Image
                              source={require("../../../../assets/geo-heat.png")}
                              style={styles.productCardFallbackImage}
                              resizeMode="contain"
                            />
                          </View>
                        )}

                        {/* Top Badges Overlaid on Photo */}
                        <View style={styles.productCardHeaderOverlay}>
                          <View
                            style={[
                              styles.energyBadgePill,
                              {
                                backgroundColor: isSteam ? "rgba(255, 247, 237, 0.95)" : "rgba(239, 246, 255, 0.95)",
                                borderColor: isSteam ? "#FED7AA" : "#BFDBFE",
                              },
                            ]}
                          >
                            <Flame
                              size={11}
                              color={isSteam ? "#C2410C" : "#2563EB"}
                            />
                            <Text
                              style={[
                                styles.energyBadgePillText,
                                { color: isSteam ? "#9A3412" : "#1D4ED8" },
                              ]}
                            >
                              {product.energyType === "STEAM"
                                ? "Uap Panas (Steam)"
                                : "Fluida Panas (Brine)"}
                            </Text>
                          </View>

                          <View
                            style={[
                              styles.availabilityPill,
                              {
                                backgroundColor: product.isAvailable
                                  ? "rgba(240, 253, 244, 0.95)"
                                  : "rgba(248, 250, 252, 0.95)",
                              },
                            ]}
                          >
                            <CheckCircle2
                              size={10}
                              color={product.isAvailable ? "#166534" : "#64748B"}
                            />
                            <Text
                              style={[
                                styles.availabilityPillText,
                                {
                                  color: product.isAvailable
                                    ? "#166534"
                                    : "#64748B",
                                },
                              ]}
                            >
                              {product.isAvailable ? "Tersedia" : "Pemeliharaan"}
                            </Text>
                          </View>
                        </View>
                      </View>

                      {/* Title & Desc */}
                      <Text style={styles.productTitle}>{product.name}</Text>
                      <Text style={styles.productDesc} numberOfLines={2}>
                        {product.description}
                      </Text>

                      {/* Tech Spec Chips */}
                      <View style={styles.specsRow}>
                        <View style={styles.specChip}>
                          <Thermometer size={12} color="#C2410C" />
                          <Text style={styles.specChipText}>
                            {product.temperatureRange || "100 - 180 °C"}
                          </Text>
                        </View>
                        <View style={styles.specChip}>
                          <ShieldCheck size={12} color="#0D7A53" />
                          <Text style={styles.specChipText}>
                            {product.pressureRange || "2 - 8 bar"}
                          </Text>
                        </View>
                        <View style={styles.specChip}>
                          <Zap size={12} color="#2563EB" />
                          <Text style={styles.specChipText}>
                            {product.totalCapacityKwth
                              ? `${product.totalCapacityKwth.toLocaleString()} kWth`
                              : "Kapasitas CoE"}
                          </Text>
                        </View>
                      </View>

                      {/* Footer: Price & Actions */}
                      <View style={styles.productFooter}>
                        <View style={styles.priceContainer}>
                          <Text style={styles.priceMeta}>Tarif Acuan Simulasi:</Text>
                          <View style={styles.priceRow}>
                            <Text style={styles.priceNum}>
                              Rp {product.tariffPerKwhth.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </Text>
                            <Text style={styles.priceUnit}> / kWhth</Text>
                          </View>
                        </View>

                        <View style={styles.productActionGroup}>
                          <TouchableOpacity
                            style={styles.btnCalcProduct}
                            onPress={() =>
                              navigate("c_geo_heat_calculator", {
                                productId: product._id,
                                energyType: product.energyType,
                              } as any)
                            }
                            activeOpacity={0.8}
                          >
                            <Calculator size={13} color="#C2410C" />
                            <Text style={styles.btnCalcProductText}>Hitung</Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            style={styles.btnDetailProduct}
                            onPress={() =>
                              navigate("c_geo_heat_detail", {
                                productId: product._id,
                              } as any)
                            }
                            activeOpacity={0.85}
                          >
                            <Text style={styles.btnDetailProductText}>Rincian</Text>
                            <ChevronRight size={13} color="#FFFFFF" />
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>

          {/* 6. 3-STEP STREAMLINED FLOW */}
          <View style={styles.streamlinedFlowCard}>
            <View style={styles.flowCardHead}>
              <Gauge size={15} color="#C2410C" />
              <Text style={styles.flowCardHeadTitle}>
                3 Tahapan Mudah Aliran Panas Bumi
              </Text>
            </View>
            <View style={[styles.flowList, isTablet && styles.flowListTablet]}>
              <View style={styles.flowCardItem}>
                <View style={styles.flowBadgeNum}>
                  <Text style={styles.flowBadgeNumText}>1</Text>
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.flowStepHead}>Pilih Produk</Text>
                  <Text style={styles.flowStepBody}>
                    Pilih Uap (Steam) atau Fluida (Brine) sesuai proses usaha.
                  </Text>
                </View>
              </View>

              <View style={styles.flowCardItem}>
                <View style={styles.flowBadgeNum}>
                  <Text style={styles.flowBadgeNumText}>2</Text>
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.flowStepHead}>Simulasi Biaya</Text>
                  <Text style={styles.flowStepBody}>
                    Hitung estimasi kWth & tarif dengan kalkulator interaktif.
                  </Text>
                </View>
              </View>

              <View style={styles.flowCardItem}>
                <View style={styles.flowBadgeNum}>
                  <Text style={styles.flowBadgeNumText}>3</Text>
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.flowStepHead}>Survei & Dialirkan</Text>
                  <Text style={styles.flowStepBody}>
                    Tim teknik PGE survei titik sambung & salurkan pipa panas.
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* 7. NOTICE FOOTER */}
          <View style={styles.noticeFooter}>
            <Info size={15} color="#C2410C" style={{ marginTop: 2 }} />
            <Text style={styles.noticeFooterText}>
              Penyediaan energi panas bumi Geo-Heat merupakan program pemanfaatan langsung energi bersih oleh PGE Center of Excellence Area Kamojang. Penetapan tarif resmi diterbitkan melalui surat penawaran harga dan Heat Purchase Agreement (HPA).
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Guide & Terminology Modal */}
      <Modal
        visible={guideModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setGuideModalOpen(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setGuideModalOpen(false)}
        >
          <View
            style={[styles.guideModalBox, { maxWidth: isTablet ? 540 : "92%" }]}
            onStartShouldSetResponder={() => true}
          >
            <View style={styles.guideModalHeader}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <View style={styles.guideIconWrap}>
                  <BookOpen size={16} color="#C2410C" />
                </View>
                <Text style={styles.guideModalTitle}>Panduan Istilah Panas Bumi</Text>
              </View>
              <TouchableOpacity
                onPress={() => setGuideModalOpen(false)}
                style={styles.modalCloseBtn}
              >
                <X size={18} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 420 }} showsVerticalScrollIndicator={false}>
              <View style={styles.guideItemsList}>
                <View style={styles.guideItem}>
                  <View style={styles.guideTermRow}>
                    <Flame size={14} color="#C2410C" />
                    <Text style={styles.guideItemTerm}>Uap Panas Bumi (Geothermal Steam)</Text>
                  </View>
                  <Text style={styles.guideItemDesc}>
                    Uap air alami bertekanan dan bersuhu tinggi (140 - 180 °C) yang keluar langsung dari sumur panas bumi. Sangat efektif untuk proses pengeringan intensif (gabah, kopi, teh), perebusan makanan, dan mesin termal.
                  </Text>
                </View>

                <View style={styles.guideItem}>
                  <View style={styles.guideTermRow}>
                    <Flame size={14} color="#2563EB" />
                    <Text style={[styles.guideItemTerm, { color: "#1D4ED8" }]}>
                      Fluida Panas Bumi (Geothermal Brine)
                    </Text>
                  </View>
                  <Text style={styles.guideItemDesc}>
                    Cairan air panas kaya mineral bersuhu 100 - 140 °C hasil pemisahan uap. Menjadi sumber kalor ekonomis dan berkelanjutan untuk rumah kaca (greenhouse), pemanas air penginapan, dan perikanan air hangat.
                  </Text>
                </View>

                <View style={styles.guideItem}>
                  <View style={styles.guideTermRow}>
                    <Gauge size={14} color="#D97706" />
                    <Text style={[styles.guideItemTerm, { color: "#B45309" }]}>
                      Daya Termal (kWth - Kilowatt Thermal)
                    </Text>
                  </View>
                  <Text style={styles.guideItemDesc}>
                    Satuan kapasitas daya pemanasan yang dibutuhkan sistem Anda. Analoginya seperti besaran watt pada kompor pemanas, misalnya 100 kWth untuk ruang pengeringan standar UMKM.
                  </Text>
                </View>

                <View style={styles.guideItem}>
                  <View style={styles.guideTermRow}>
                    <Zap size={14} color="#0D7A53" />
                    <Text style={[styles.guideItemTerm, { color: "#0D7A53" }]}>
                      Konsumsi Energi (kWhth)
                    </Text>
                  </View>
                  <Text style={styles.guideItemDesc}>
                    Total energi kalor yang diserap selama waktu operasional (Kapasitas kWth × Jam pemakaian). kWhth inilah yang dikalikan tarif per kWhth untuk menentukan tagihan energi bulanan Anda.
                  </Text>
                </View>
              </View>
            </ScrollView>

            <TouchableOpacity
              style={styles.closeGuideBtn}
              onPress={() => setGuideModalOpen(false)}
              activeOpacity={0.85}
            >
              <Text style={styles.closeGuideBtnText}>Saya Mengerti</Text>
            </TouchableOpacity>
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
    paddingTop: Platform.OS === "ios" ? 52 : (StatusBar.currentHeight || 20) + 8,
    paddingBottom: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#9A3412",
  },
  headerInner: {
    width: "100%",
    alignSelf: "center",
  },
  headerTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  headerBrandCol: {
    flex: 1,
    alignItems: "flex-start",
    justifyContent: "center",
    minWidth: 0,
  },
  headerBadges: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 5,
    marginBottom: 2,
  },
  pgeBadge: {
    backgroundColor: "rgba(255, 255, 255, 0.22)",
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 5,
  },
  pgeBadgeText: {
    color: "#FFFFFF",
    fontSize: 9.5,
    fontWeight: "800",
    letterSpacing: 0.2,
  },
  energyBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2.5,
    backgroundColor: "rgba(0, 0, 0, 0.18)",
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 5,
  },
  energyBadgeText: {
    color: "#FFEDD5",
    fontSize: 9.5,
    fontWeight: "600",
  },
  titleWithIcon: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  headerBrandTitle: {
    fontSize: 18,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: -0.3,
  },
  historyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.3)",
    flexShrink: 0,
  },
  historyBtnText: {
    color: "#FFFFFF",
    fontSize: 11.5,
    fontWeight: "700",
  },
  scrollContent: {
    paddingVertical: 14,
  },
  responsiveWrapper: {
    width: "100%",
    alignSelf: "center",
    gap: 14,
  },

  /* 1. ULTRA-MODERN HERO SHOWCASE CARD */
  heroShowcaseCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: "#FED7AA",
    gap: 12,
    shadowColor: "#9A3412",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 3,
  },
  heroTopBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
  },
  heroDirectTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#FFF7ED",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#FFEDD5",
  },
  heroDirectTagText: {
    fontSize: 10.5,
    fontWeight: "800",
    color: "#C2410C",
  },
  heroGuideBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "#FFF7ED",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#FED7AA",
  },
  heroGuideBtnText: {
    fontSize: 10.5,
    fontWeight: "700",
    color: "#9A3412",
  },

  /* Split row: Text on left (58%) & Visual on right (42%) */
  heroMainSplit: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  heroLeftCol: {
    flex: 1.4,
    minWidth: 0,
    gap: 6,
  },
  heroTitleMain: {
    fontSize: 17,
    fontWeight: "900",
    color: "#0F172A",
    lineHeight: 22,
    letterSpacing: -0.3,
  },
  heroTagline: {
    fontSize: 11.5,
    color: "#475569",
    lineHeight: 16,
  },
  heroQuickActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#C2410C",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    alignSelf: "flex-start",
    marginTop: 4,
    shadowColor: "#9A3412",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
    elevation: 2,
  },
  heroQuickActionText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
  },

  /* 3D Visual container */
  heroVisualWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    height: 115,
  },
  heroGlowCircle: {
    position: "absolute",
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: "#FFEDD5",
    opacity: 0.6,
  },
  heroMachineImg: {
    width: 105,
    height: 100,
  },
  heroCoEPill: {
    position: "absolute",
    bottom: -2,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#FED7AA",
    elevation: 1,
  },
  heroCoEPillText: {
    fontSize: 8.5,
    fontWeight: "800",
    color: "#9A3412",
  },

  /* 3-Pillar Key Metrics Ticker */
  heroMetricTicker: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#F8FAFC",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#F1F5F9",
  },
  tickerPillar: {
    flex: 1,
    alignItems: "center",
  },
  tickerValue: {
    fontSize: 13,
    fontWeight: "900",
    color: "#0F172A",
  },
  tickerLabel: {
    fontSize: 9.5,
    color: "#64748B",
    fontWeight: "600",
    marginTop: 1,
  },
  tickerDivider: {
    width: 1,
    height: 18,
    backgroundColor: "#E2E8F0",
  },

  /* 2. BENTO ACTION GRID (Simulasi Biaya & Ajukan Pasokan) */
  bentoActionGrid: {
    flexDirection: "row",
    gap: 10,
  },
  bentoCardPrimary: {
    flex: 1,
    minWidth: 0,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 13,
    borderWidth: 1,
    borderColor: "#FED7AA",
    gap: 4,
    shadowColor: "#9A3412",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 2,
  },
  bentoCardSecondary: {
    flex: 1,
    minWidth: 0,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 13,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  bentoCardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  bentoIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  bentoArrowCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#FFF7ED",
    alignItems: "center",
    justifyContent: "center",
  },
  bentoTitle: {
    fontSize: 12.5,
    fontWeight: "800",
    color: "#0F172A",
  },
  bentoDesc: {
    fontSize: 10.5,
    color: "#64748B",
    lineHeight: 14,
  },

  /* 3. QUICK SERVICES ROW */
  quickServicesRow: {
    gap: 8,
  },
  quickServiceItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#FFFFFF",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  quickMiniIcon: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  quickServiceTitle: {
    fontSize: 11.5,
    fontWeight: "700",
    color: "#0F172A",
  },
  quickServiceSub: {
    fontSize: 10,
    color: "#64748B",
    marginTop: 1,
  },

  /* 4. SEKTOR PEMANFAATAN FILTER */
  sectionWrap: {
    gap: 8,
  },
  sectionHeader: {
    gap: 1,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    gap: 8,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#0F172A",
    letterSpacing: -0.2,
  },
  sectionSub: {
    fontSize: 11,
    color: "#64748B",
  },
  categoryScroll: {
    gap: 7,
    paddingVertical: 2,
  },
  categoryChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  categoryChipActive: {
    backgroundColor: "#C2410C",
    borderColor: "#C2410C",
  },
  categoryChipText: {
    fontSize: 11.5,
    fontWeight: "600",
    color: "#475569",
  },
  categoryChipTextActive: {
    color: "#FFFFFF",
    fontWeight: "800",
  },

  /* 5. PRODUCT CATALOG */
  refreshBtn: {
    width: 28,
    height: 28,
    borderRadius: 7,
    backgroundColor: "#FFF7ED",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#FED7AA",
    flexShrink: 0,
  },
  productList: {
    gap: 10,
  },
  productListTablet: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  productCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 8,
    overflow: "hidden",
  },
  productCardImageWrap: {
    height: 135,
    borderRadius: 10,
    overflow: "hidden",
    backgroundColor: "#F8FAFC",
    position: "relative",
  },
  productCardImage: {
    width: "100%",
    height: "100%",
  },
  productCardPlaceholderWrap: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFF7ED",
  },
  productCardFallbackImage: {
    width: 60,
    height: 60,
  },
  productCardHeaderOverlay: {
    position: "absolute",
    top: 8,
    left: 8,
    right: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  productCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  energyBadgePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
  },
  energyBadgePillText: {
    fontSize: 10.5,
    fontWeight: "800",
  },
  availabilityPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
  },
  availabilityPillText: {
    fontSize: 10.5,
    fontWeight: "600",
  },
  productTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#0F172A",
  },
  productDesc: {
    fontSize: 11.5,
    color: "#475569",
    lineHeight: 16,
  },
  specsRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    backgroundColor: "#F8FAFC",
    borderRadius: 8,
    padding: 7,
    borderWidth: 1,
    borderColor: "#F1F5F9",
  },
  specChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3.5,
  },
  specChipText: {
    fontSize: 10.5,
    color: "#334155",
    fontWeight: "600",
  },
  productFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  priceContainer: {
    flexShrink: 1,
    minWidth: 110,
  },
  priceMeta: {
    fontSize: 9.5,
    color: "#64748B",
    fontWeight: "600",
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 2,
    flexWrap: "wrap",
  },
  priceNum: {
    fontSize: 14.5,
    fontWeight: "900",
    color: "#C2410C",
  },
  priceUnit: {
    fontSize: 10.5,
    color: "#64748B",
    fontWeight: "600",
  },
  productActionGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    flexShrink: 0,
  },
  btnCalcProduct: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "#FFF7ED",
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: "#FED7AA",
  },
  btnCalcProductText: {
    color: "#C2410C",
    fontSize: 10.5,
    fontWeight: "800",
  },
  btnDetailProduct: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "#C2410C",
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 7,
  },
  btnDetailProductText: {
    color: "#FFFFFF",
    fontSize: 10.5,
    fontWeight: "800",
  },

  /* 6. 3-STEP STREAMLINED FLOW */
  streamlinedFlowCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 10,
  },
  flowCardHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  flowCardHeadTitle: {
    fontSize: 12.5,
    fontWeight: "800",
    color: "#0F172A",
  },
  flowList: {
    gap: 8,
  },
  flowListTablet: {
    flexDirection: "row",
    gap: 10,
  },
  flowCardItem: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    gap: 8,
    backgroundColor: "#FFF7ED",
    padding: 9,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#FFEDD5",
    alignItems: "flex-start",
  },
  flowBadgeNum: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#C2410C",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
    flexShrink: 0,
  },
  flowBadgeNumText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "800",
  },
  flowStepHead: {
    fontSize: 11.5,
    fontWeight: "800",
    color: "#0F172A",
  },
  flowStepBody: {
    fontSize: 10,
    color: "#64748B",
    lineHeight: 13.5,
    marginTop: 1,
  },

  /* 7. NOTICE FOOTER */
  noticeFooter: {
    flexDirection: "row",
    gap: 8,
    backgroundColor: "#FFF7ED",
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#FED7AA",
    alignItems: "flex-start",
  },
  noticeFooterText: {
    flex: 1,
    fontSize: 10.5,
    color: "#9A3412",
    lineHeight: 15,
  },

  /* Loading & Error States */
  loadingWrap: {
    padding: 20,
    alignItems: "center",
    gap: 6,
  },
  loadingText: {
    color: "#64748B",
    fontSize: 11.5,
  },
  errorBox: {
    backgroundColor: "#FEF2F2",
    borderRadius: 10,
    padding: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#FECACA",
    gap: 5,
  },
  errorTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#DC2626",
  },
  errorMsg: {
    fontSize: 11.5,
    color: "#7F1D1D",
    textAlign: "center",
  },
  emptyBox: {
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    padding: 18,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 5,
  },
  emptyTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1E293B",
  },
  emptyMsg: {
    fontSize: 11.5,
    color: "#64748B",
    textAlign: "center",
  },
  retryBtn: {
    backgroundColor: "#C2410C",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    marginTop: 2,
  },
  retryBtnText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },

  /* Guide Modal */
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
  },
  guideModalBox: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 18,
    gap: 10,
  },
  guideModalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  guideIconWrap: {
    width: 26,
    height: 26,
    borderRadius: 7,
    backgroundColor: "#FFF7ED",
    alignItems: "center",
    justifyContent: "center",
  },
  guideModalTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#0F172A",
  },
  modalCloseBtn: {
    width: 26,
    height: 26,
    borderRadius: 7,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  guideItemsList: {
    gap: 10,
    paddingVertical: 4,
  },
  guideItem: {
    backgroundColor: "#FFF7ED",
    padding: 11,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#FFEDD5",
    gap: 3,
  },
  guideTermRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  guideItemTerm: {
    fontSize: 12,
    fontWeight: "800",
    color: "#C2410C",
  },
  guideItemDesc: {
    fontSize: 11,
    color: "#475569",
    lineHeight: 16,
  },
  closeGuideBtn: {
    backgroundColor: "#C2410C",
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 4,
  },
  closeGuideBtnText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },
});
