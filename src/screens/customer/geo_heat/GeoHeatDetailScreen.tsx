/**
 * GeoHeatDetailScreen.tsx
 * Product Detail Screen for Geo-Heat (PGE Kamojang Thermal Energy)
 * Responsive (Mobile, Tablet, Desktop) & Clean Enterprise UI/UX
 */

import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  ActivityIndicator,
  StatusBar,
  Platform,
  useWindowDimensions,
} from "react-native";
import {
  Flame,
  ArrowLeft,
  Calculator,
  FileText,
  HelpCircle,
  Thermometer,
  ShieldCheck,
  Zap,
  MapPin,
  CheckCircle2,
  Info,
  Layers,
  ChevronRight,
  ExternalLink,
} from "lucide-react-native";
import { Nav } from "../../../types";
import {
  fetchGeoHeatProductDetail,
  GeoHeatProduct,
  DEFAULT_GEO_HEAT_PRODUCTS,
} from "../../../services/geoHeatService";
import { normalizeImageUrl } from "../../../utils/formatters";

interface GeoHeatDetailScreenProps extends Nav {
  routeParams?: {
    productId?: string;
  };
}

export const GeoHeatDetailScreen: React.FC<GeoHeatDetailScreenProps> = ({
  navigate,
  routeParams,
}) => {
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;
  const isDesktop = width >= 1024;

  const productId = routeParams?.productId || "gh-prod-steam-01";
  const [product, setProduct] = useState<GeoHeatProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [heroImageError, setHeroImageError] = useState(false);

  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        setLoading(true);
        const data = await fetchGeoHeatProductDetail(productId);
        if (isMounted) {
          setProduct(data || DEFAULT_GEO_HEAT_PRODUCTS[0]);
        }
      } catch {
        if (isMounted) {
          setProduct(DEFAULT_GEO_HEAT_PRODUCTS[0]);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    })();
    return () => {
      isMounted = false;
    };
  }, [productId]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="small" color="#0D7A53" />
        <Text style={styles.loadingText}>Memuat spesifikasi teknis energi...</Text>
      </View>
    );
  }

  const p = product || DEFAULT_GEO_HEAT_PRODUCTS[0];
  const isSteam = p.energyType === "STEAM";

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
            accessibilityLabel="Kembali ke Katalog Geo-Heat"
          >
            <ArrowLeft size={18} color="#FFFFFF" />
          </TouchableOpacity>
          <View style={styles.headerTitleWrap}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {p.name}
            </Text>
            <Text style={styles.headerSubtitle}>Spesifikasi Energi Panas Bumi</Text>
          </View>
          <View style={{ width: 36 }} />
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingHorizontal: isDesktop ? 32 : isTablet ? 24 : 16,
          },
        ]}
      >
        <View style={[styles.responsiveWrapper, { maxWidth: isDesktop ? 1120 : isTablet ? 780 : "100%" }]}>
          <View style={[styles.contentLayout, isTablet && styles.contentLayoutTablet]}>
            {/* Left Column (or Top on Mobile): Visual & Price Highlight */}
            <View style={[styles.leftCol, isTablet && styles.leftColTablet]}>
              <View style={styles.productVisualCard}>
                <View style={styles.badgeRow}>
                  <View
                    style={[
                      styles.typeBadge,
                      { backgroundColor: isSteam ? "#FEF3C7" : "#DCFCE7" },
                    ]}
                  >
                    <Flame size={12} color={isSteam ? "#B45309" : "#15803D"} />
                    <Text
                      style={[
                        styles.typeBadgeText,
                        { color: isSteam ? "#92400E" : "#15803D" },
                      ]}
                    >
                      {isSteam ? "Geothermal Steam" : "Geothermal Brine"}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.availBadge,
                      { backgroundColor: p.isAvailable ? "#F0FDF4" : "#F8FAFC" },
                    ]}
                  >
                    <CheckCircle2
                      size={11}
                      color={p.isAvailable ? "#166534" : "#64748B"}
                    />
                    <Text
                      style={[
                        styles.availBadgeText,
                        { color: p.isAvailable ? "#166534" : "#64748B" },
                      ]}
                    >
                      {p.isAvailable ? "Pasokan Tersedia" : "Pemeliharaan"}
                    </Text>
                  </View>
                </View>

                <View style={styles.imageWrap}>
                  {p.imageUrl && !heroImageError ? (
                    <Image
                      source={{ uri: normalizeImageUrl(p.imageUrl) }}
                      style={styles.heroProductImage}
                      resizeMode="cover"
                      onError={() => setHeroImageError(true)}
                    />
                  ) : (
                    <Image
                      source={require("../../../../assets/geo-heat.png")}
                      style={styles.logoImage}
                      resizeMode="contain"
                    />
                  )}
                </View>

                <Text style={styles.productTitle}>{p.name}</Text>
                <Text style={styles.productSubtitle}>
                  PGE Center of Excellence Area Kamojang
                </Text>

                {/* Pricing Highlight Box */}
                <View style={styles.pricingHighlight}>
                  <View>
                    <Text style={styles.pricingTitle}>Tarif Acuan Simulasi Energi</Text>
                    <View style={styles.priceRow}>
                      <Text style={styles.priceVal}>
                        Rp {p.tariffPerKwhth.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </Text>
                      <Text style={styles.priceUnit}> / kWhth</Text>
                    </View>
                  </View>
                  <View style={styles.tariffStatusPill}>
                    <Text style={styles.tariffStatusText}>Acuan Diskusi</Text>
                  </View>
                </View>

                {/* Quick Specs Highlight */}
                <View style={styles.quickSpecsRow}>
                  <View style={styles.quickSpecBox}>
                    <Thermometer size={16} color="#D97706" />
                    <Text style={styles.quickSpecLabel}>Temperatur</Text>
                    <Text style={styles.quickSpecVal}>{p.temperatureRange || "100 - 180 °C"}</Text>
                  </View>

                  <View style={styles.quickSpecBox}>
                    <ShieldCheck size={16} color="#0D7A53" />
                    <Text style={styles.quickSpecLabel}>Tekanan</Text>
                    <Text style={styles.quickSpecVal}>{p.pressureRange || "2 - 8 bar"}</Text>
                  </View>

                  <View style={styles.quickSpecBox}>
                    <Zap size={16} color="#2563EB" />
                    <Text style={styles.quickSpecLabel}>Kapasitas</Text>
                    <Text style={styles.quickSpecVal}>
                      {p.totalCapacityKwth
                        ? `${(p.totalCapacityKwth - (p.allocatedCapacityKwth || 0)).toLocaleString()} kWth`
                        : "Sesuai Kajian"}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Location Card */}
              <View style={styles.infoCard}>
                <View style={styles.cardHeaderRow}>
                  <MapPin size={16} color="#0D7A53" />
                  <Text style={styles.cardHeaderTitle}>Titik Suplai & Lokasi Fasilitas</Text>
                </View>
                <Text style={styles.cardBodyText}>
                  {p.location || "PGE Area Kamojang, Kabupaten Bandung / Garut, Jawa Barat"}
                </Text>
              </View>
            </View>

            {/* Right Column (or Bottom on Mobile): Detailed Specs & Terms */}
            <View style={[styles.rightCol, isTablet && styles.rightColTablet]}>
              {/* Technical Specifications Grid */}
              <View style={styles.infoCard}>
                <View style={styles.cardHeaderRow}>
                  <Thermometer size={16} color="#0D7A53" />
                  <Text style={styles.cardHeaderTitle}>Parameter Teknis Operasional</Text>
                </View>

                <View style={styles.specGrid}>
                  <View style={styles.specItem}>
                    <Text style={styles.specLabel}>Rentang Suhu / Temperatur</Text>
                    <Text style={styles.specValue}>{p.temperatureRange || "140 - 180 °C"}</Text>
                  </View>
                  <View style={styles.specItem}>
                    <Text style={styles.specLabel}>Tekanan Kerja (Pressure)</Text>
                    <Text style={styles.specValue}>{p.pressureRange || "4 - 8 bar"}</Text>
                  </View>
                  <View style={styles.specItem}>
                    <Text style={styles.specLabel}>Kapasitas Thermal Tersedia</Text>
                    <Text style={styles.specValue}>
                      {p.totalCapacityKwth
                        ? `${(p.totalCapacityKwth - (p.allocatedCapacityKwth || 0)).toLocaleString()} kWth`
                        : "Sesuai Kajian CoE"}
                    </Text>
                  </View>
                  <View style={styles.specItem}>
                    <Text style={styles.specLabel}>Minimum Pembelian Energi</Text>
                    <Text style={styles.specValue}>
                      {p.minPurchaseKwhth
                        ? `${p.minPurchaseKwhth.toLocaleString()} kWhth`
                        : "Dapat Disesuaikan"}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Supported Utilization Categories */}
              <View style={styles.infoCard}>
                <View style={styles.cardHeaderRow}>
                  <Layers size={16} color="#0D7A53" />
                  <Text style={styles.cardHeaderTitle}>Sektor Pemanfaatan Terbuka</Text>
                </View>
                <View style={styles.chipsWrap}>
                  {(p.supportedCategories || ["Pertanian", "Industri", "Pengeringan", "Greenhouse"]).map(
                    (cat, idx) => (
                      <View key={idx} style={styles.categoryChip}>
                        <Text style={styles.categoryChipText}>{cat}</Text>
                      </View>
                    )
                  )}
                </View>
              </View>

              {/* Detailed Description */}
              <View style={styles.infoCard}>
                <View style={styles.cardHeaderRow}>
                  <Info size={16} color="#0D7A53" />
                  <Text style={styles.cardHeaderTitle}>Deskripsi Pemanfaatan Energi</Text>
                </View>
                <Text style={styles.descriptionLong}>
                  {p.detailedDescription || p.description}
                </Text>
              </View>

              {/* Terms and Conditions */}
              <View style={styles.termsCard}>
                <View style={styles.cardHeaderRow}>
                  <ShieldCheck size={16} color="#0D7A53" />
                  <Text style={styles.termsHeading}>Ketentuan & Prosedur Penyaluran</Text>
                </View>
                <Text style={styles.termsBody}>
                  {p.termsAndConditions ||
                    "1. Pembelian energi panas melalui tahapan asesmen teknis dan penerbitan Heat Purchase Agreement (HPA).\n2. Harga acuan per kWhth merupakan acuan simulasi, belum mencakup infrastruktur interkoneksi pipa atau heat exchanger bila diperlukan.\n3. Aktivasi pasokan dilakukan setelah pengujian K3LL PGE Area Kamojang."}
                </Text>
              </View>

              {/* Action Buttons Container */}
              <View style={styles.actionContainer}>
                <TouchableOpacity
                  style={styles.calcBtn}
                  onPress={() =>
                    navigate("c_geo_heat_calculator", {
                      productId: p._id,
                      energyType: p.energyType,
                    } as any)
                  }
                  activeOpacity={0.8}
                >
                  <Calculator size={16} color="#0D7A53" />
                  <Text style={styles.calcBtnText}>Hitung Biaya</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.buyBtn, !p.isAvailable && styles.buyBtnDisabled]}
                  disabled={!p.isAvailable}
                  onPress={() =>
                    navigate("c_geo_heat_request", {
                      productId: p._id,
                      productCode: p.code,
                      productName: p.name,
                      energyType: p.energyType,
                    } as any)
                  }
                  activeOpacity={0.85}
                >
                  <FileText size={16} color="#FFFFFF" />
                  <Text style={styles.buyBtnText}>
                    {p.isAvailable ? "Ajukan Pembelian Panas" : "Pasokan Tidak Tersedia"}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.consultBtn}
                  onPress={() =>
                    navigate("c_geo_heat_calculator", {
                      productId: p._id,
                      mode: "consultation",
                    } as any)
                  }
                  activeOpacity={0.8}
                  accessibilityLabel="Konsultasi Teknis"
                >
                  <HelpCircle size={16} color="#475569" />
                  <Text style={styles.consultBtnText}>Konsultasi</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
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
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F8FAFC",
    gap: 10,
  },
  loadingText: {
    color: "#64748B",
    fontSize: 13,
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
  },
  contentLayout: {
    flexDirection: "column",
    gap: 16,
  },
  contentLayoutTablet: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 20,
  },
  leftCol: {
    width: "100%",
    gap: 16,
  },
  leftColTablet: {
    width: "44%",
  },
  rightCol: {
    width: "100%",
    gap: 16,
  },
  rightColTablet: {
    width: "53%",
  },

  /* Product Visual Card */
  productVisualCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 12,
  },
  badgeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
  },
  typeBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  typeBadgeText: {
    fontSize: 11,
    fontWeight: "700",
  },
  availBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  availBadgeText: {
    fontSize: 11,
    fontWeight: "600",
  },
  imageWrap: {
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 10,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    maxHeight: 220,
  },
  heroProductImage: {
    width: "100%",
    height: 190,
  },
  logoImage: {
    width: 140,
    height: 130,
    marginVertical: 12,
  },
  productTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#0F172A",
  },
  productSubtitle: {
    fontSize: 12,
    color: "#64748B",
    marginTop: -8,
  },
  pricingHighlight: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    backgroundColor: "#F0FDF4",
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#DCFCE7",
    gap: 8,
  },
  pricingTitle: {
    fontSize: 11,
    color: "#166534",
    fontWeight: "600",
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 3,
    marginTop: 2,
  },
  priceVal: {
    fontSize: 18,
    fontWeight: "800",
    color: "#0D7A53",
  },
  priceUnit: {
    fontSize: 12,
    color: "#166534",
    fontWeight: "600",
  },
  tariffStatusPill: {
    backgroundColor: "#DCFCE7",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  tariffStatusText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#15803D",
  },
  quickSpecsRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 4,
  },
  quickSpecBox: {
    flex: 1,
    backgroundColor: "#F8FAFC",
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    alignItems: "center",
    gap: 2,
  },
  quickSpecLabel: {
    fontSize: 10,
    color: "#64748B",
    marginTop: 2,
  },
  quickSpecVal: {
    fontSize: 11,
    fontWeight: "700",
    color: "#0F172A",
    textAlign: "center",
  },

  /* Info Cards */
  infoCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 12,
  },
  cardHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  cardHeaderTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0F172A",
  },
  cardBodyText: {
    fontSize: 12,
    color: "#475569",
    lineHeight: 18,
  },
  specGrid: {
    gap: 10,
  },
  specItem: {
    backgroundColor: "#F8FAFC",
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: "#F1F5F9",
  },
  specLabel: {
    fontSize: 11,
    color: "#64748B",
    marginBottom: 2,
  },
  specValue: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0F172A",
  },
  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  categoryChip: {
    backgroundColor: "#F0FDF4",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#DCFCE7",
  },
  categoryChipText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#0D7A53",
  },
  descriptionLong: {
    fontSize: 12,
    color: "#475569",
    lineHeight: 19,
  },
  termsCard: {
    backgroundColor: "#F0FDF4",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#DCFCE7",
    gap: 10,
  },
  termsHeading: {
    fontSize: 13,
    fontWeight: "700",
    color: "#166534",
  },
  termsBody: {
    fontSize: 11,
    color: "#166534",
    lineHeight: 17,
  },

  /* Action Buttons */
  actionContainer: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
  },
  calcBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#FFF7ED",
    borderWidth: 1,
    borderColor: "#FED7AA",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
  },
  calcBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#C2410C",
  },
  buyBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#C2410C",
    paddingVertical: 12,
    borderRadius: 12,
  },
  buyBtnDisabled: {
    backgroundColor: "#94A3B8",
  },
  buyBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  consultBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 12,
  },
  consultBtnText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#475569",
  },
});
