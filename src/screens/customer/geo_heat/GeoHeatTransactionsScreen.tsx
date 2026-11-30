/**
 * GeoHeatTransactionsScreen.tsx
 * Customer Transactions List for Geo-Heat (PGE Kamojang Thermal Energy)
 * Responsive (Mobile, Tablet, Desktop) & Enterprise Clean UI/UX
 */

import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  StatusBar,
  Platform,
  useWindowDimensions,
} from "react-native";
import {
  ArrowLeft,
  Flame,
  Clock,
  CheckCircle2,
  AlertCircle,
  FileText,
  ChevronRight,
  ShieldCheck,
  Zap,
  Tag,
  CreditCard,
  Plus,
} from "lucide-react-native";
import { Nav } from "../../../types";
import {
  fetchMyGeoHeatRequests,
  GeoHeatRequestItem,
} from "../../../services/geoHeatService";
import { rp } from "../../../utils/formatters";

interface GeoHeatTransactionsScreenProps extends Nav {
  authAccount?: any;
}

const FILTER_TABS: Array<{ id: string; label: string }> = [
  { id: "ALL", label: "Semua" },
  { id: "PENDING_REVIEW", label: "Menunggu Review" },
  { id: "QUOTATION_SENT", label: "Penawaran Masuk" },
  { id: "APPROVED", label: "Disetujui" },
  { id: "ACTIVE", label: "Pasokan Aktif" },
  { id: "REJECTED", label: "Ditolak" },
];

export const GeoHeatTransactionsScreen: React.FC<GeoHeatTransactionsScreenProps> = ({
  navigate,
  authAccount,
}) => {
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;
  const isDesktop = width >= 1024;

  const [requests, setRequests] = useState<GeoHeatRequestItem[]>([]);
  const [activeFilter, setActiveFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadRequests = useCallback(async () => {
    try {
      setLoading(true);
      const data = await fetchMyGeoHeatRequests(activeFilter);
      const sorted = [...(data || [])].sort(
        (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
      );
      setRequests(sorted);
    } catch {
      // ignore
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeFilter]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const onRefresh = () => {
    setRefreshing(true);
    loadRequests();
  };

  const getStatusBadge = (item: GeoHeatRequestItem) => {
    if (item.supply?.status === "ACTIVE") {
      return {
        bg: "#DCFCE7",
        text: "#15803D",
        label: "Pasokan Panas Aktif",
        icon: Zap,
      };
    }
    if (item.status === "QUOTATION_SENT") {
      return {
        bg: "#EFF6FF",
        text: "#1D4ED8",
        label: "Penawaran Tersedia",
        icon: Tag,
      };
    }
    if (item.status === "APPROVED") {
      if (item.payment?.status === "REJECTED") {
        return {
          bg: "#FEE2E2",
          text: "#DC2626",
          label: "Pembayaran Ditolak (Perlu Perbaikan)",
          icon: AlertCircle,
        };
      }
      if (item.payment?.status === "PENDING_VERIFICATION") {
        return {
          bg: "#FEF3C7",
          text: "#B45309",
          label: "Verifikasi Pembayaran",
          icon: Clock,
        };
      }
      if (item.payment?.status === "PAID") {
        return {
          bg: "#DCFCE7",
          text: "#15803D",
          label: "Lunas • Menunggu Suplai",
          icon: CheckCircle2,
        };
      }
      return {
        bg: "#FEF3C7",
        text: "#B45309",
        label: "Menunggu Pembayaran",
        icon: CreditCard,
      };
    }
    if (item.status === "TECHNICAL_ASSESSMENT") {
      return {
        bg: "#F1F5F9",
        text: "#334155",
        label: "Kajian Teknis PGE",
        icon: ShieldCheck,
      };
    }
    if (item.status === "REJECTED") {
      return {
        bg: "#FEE2E2",
        text: "#B91C1C",
        label: "Ditolak",
        icon: AlertCircle,
      };
    }
    return {
      bg: "#F8FAFC",
      text: "#475569",
      label: "Menunggu Verifikasi",
      icon: Clock,
    };
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#C2410C" />

      {/* Header Bar */}
      <View style={styles.header}>
        <View style={[styles.headerInner, { maxWidth: isDesktop ? 1080 : isTablet ? 760 : "100%" }]}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigate("c_geo_heat")}
            activeOpacity={0.8}
            accessibilityLabel="Kembali ke Geo-Heat"
          >
            <ArrowLeft size={18} color="#FFFFFF" />
          </TouchableOpacity>
          <View style={styles.headerTitleWrap}>
            <Text style={styles.headerTitle}>Transaksi & Permohonan</Text>
            <Text style={styles.headerSubtitle}>Status Pengajuan Pasokan Panas Bumi</Text>
          </View>
          <TouchableOpacity
            style={styles.newBtn}
            onPress={() => navigate("c_geo_heat_request")}
            activeOpacity={0.8}
          >
            <Plus size={16} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Filter Tabs Bar */}
      <View style={styles.filterBar}>
        <View style={[styles.filterInner, { maxWidth: isDesktop ? 1080 : isTablet ? 760 : "100%" }]}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterScroll}
          >
            {FILTER_TABS.map((tab) => {
              const isSelected = activeFilter === tab.id;
              return (
                <TouchableOpacity
                  key={tab.id}
                  style={[
                    styles.filterTab,
                    isSelected && styles.filterTabSelected,
                  ]}
                  onPress={() => setActiveFilter(tab.id)}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.filterTabText,
                      isSelected && styles.filterTabTextSelected,
                    ]}
                  >
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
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
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#C2410C"]}
            tintColor="#C2410C"
          />
        }
      >
        <View style={[styles.responsiveWrapper, { maxWidth: isDesktop ? 1080 : isTablet ? 760 : "100%" }]}>
          {loading ? (
            <View style={styles.centerLoading}>
              <ActivityIndicator size="small" color="#C2410C" />
              <Text style={styles.loadingText}>Memuat riwayat transaksi...</Text>
            </View>
          ) : requests.length === 0 ? (
            <View style={styles.emptyCard}>
              <FileText size={32} color="#94A3B8" />
              <Text style={styles.emptyTitle}>Belum Ada Pengajuan</Text>
              <Text style={styles.emptySubtitle}>
                Anda belum memiliki permohonan pasokan energi panas bumi untuk kategori filter ini.
              </Text>
              <TouchableOpacity
                style={styles.newRequestBtn}
                onPress={() => navigate("c_geo_heat_calculator")}
                activeOpacity={0.85}
              >
                <Plus size={15} color="#FFFFFF" />
                <Text style={styles.newRequestBtnText}>Buat Simulasi & Pengajuan Baru</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={[styles.requestsList, isTablet && styles.requestsListGrid]}>
              {requests.map((item) => {
                const badge = getStatusBadge(item);
                const BadgeIcon = badge.icon;
                const isSteam = item.energyType === "STEAM";

                const displayCost = item.quotation?.totalCost
                  ? `Rp ${item.quotation.totalCost.toLocaleString("id-ID")}`
                  : item.estimatedEnergyKwhth
                  ? `Rp ${Math.round(item.estimatedEnergyKwhth * (item.energyType === "STEAM" ? 149.56 : 116.00)).toLocaleString("id-ID")}`
                  : "Menunggu Kajian";

                return (
                  <TouchableOpacity
                    key={item._id}
                    style={[
                      styles.requestCard,
                      isTablet && { width: "48.8%" },
                    ]}
                    onPress={() =>
                      navigate("c_geo_heat_transaction_detail", {
                        requestId: item._id,
                      } as any)
                    }
                    activeOpacity={0.85}
                  >
                    {/* Top Row: Request Number & Status Badge */}
                    <View style={styles.cardTopRow}>
                      <Text style={styles.requestNumber}>
                        {item.requestNumber || "GH-REQ"}
                      </Text>
                      <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
                        <BadgeIcon size={11} color={badge.text} />
                        <Text style={[styles.statusBadgeText, { color: badge.text }]}>
                          {badge.label}
                        </Text>
                      </View>
                    </View>

                    {/* Middle Info */}
                    <View style={styles.cardMidRow}>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={styles.productNameText}>{item.productName}</Text>
                        <Text style={styles.purposeText} numberOfLines={1}>
                          {item.utilizationPurpose || "Pemanfaatan Energi Panas"}
                        </Text>
                      </View>
                    </View>

                    {/* Technical Parameter Chips */}
                    <View style={styles.paramChipsRow}>
                      <View style={styles.paramChip}>
                        <Flame size={12} color={isSteam ? "#B45309" : "#15803D"} />
                        <Text style={styles.paramChipText}>
                          {item.requestedCapacityKwth || 0} kWth
                        </Text>
                      </View>

                      <View style={styles.paramChip}>
                        <Clock size={12} color="#475569" />
                        <Text style={styles.paramChipText}>
                          {item.dailyHours || 8}h/hr • {item.daysPerMonth || 25}d
                        </Text>
                      </View>

                      <View style={styles.paramChip}>
                        <Tag size={12} color="#0D7A53" />
                        <Text style={styles.paramChipText}>
                          {item.durationMonths || 1} Bulan
                        </Text>
                      </View>
                    </View>

                    {/* Card Footer: Cost & Chevron */}
                    <View style={styles.cardFooter}>
                      <View>
                        <Text style={styles.costLabel}>Estimasi Nilai Kontrak</Text>
                        <Text style={styles.costVal}>{displayCost}</Text>
                      </View>

                      <View style={styles.viewDetailBtn}>
                        <Text style={styles.viewDetailText}>Rincian</Text>
                        <ChevronRight size={14} color="#0D7A53" />
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })}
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
  newBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    alignItems: "center",
    justifyContent: "center",
  },

  /* Filter Bar */
  filterBar: {
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
    paddingVertical: 10,
  },
  filterInner: {
    width: "100%",
    alignSelf: "center",
  },
  filterScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  filterTab: {
    backgroundColor: "#F1F5F9",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  filterTabSelected: {
    backgroundColor: "#C2410C",
  },
  filterTabText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#475569",
  },
  filterTabTextSelected: {
    color: "#FFFFFF",
    fontWeight: "700",
  },

  /* Content */
  scrollContent: {
    paddingVertical: 16,
  },
  responsiveWrapper: {
    width: "100%",
    alignSelf: "center",
  },
  centerLoading: {
    padding: 30,
    alignItems: "center",
    gap: 8,
  },
  loadingText: {
    color: "#64748B",
    fontSize: 12,
  },
  emptyCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 28,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 8,
    marginTop: 10,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#0F172A",
  },
  emptySubtitle: {
    fontSize: 12,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 18,
    maxWidth: 320,
  },
  newRequestBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#0D7A53",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    marginTop: 8,
  },
  newRequestBtnText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },

  /* Request Card */
  requestsList: {
    gap: 12,
  },
  requestsListGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  requestCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 10,
  },
  cardTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  requestNumber: {
    fontSize: 12,
    fontWeight: "800",
    color: "#0F172A",
    letterSpacing: 0.3,
    flex: 1,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    flexShrink: 0,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: "700",
  },
  cardMidRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  productNameText: {
    fontSize: 15,
    fontWeight: "800",
    color: "#0F172A",
  },
  purposeText: {
    fontSize: 12,
    color: "#64748B",
  },
  paramChipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  paramChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  paramChipText: {
    fontSize: 11,
    color: "#334155",
    fontWeight: "600",
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  costLabel: {
    fontSize: 10,
    color: "#64748B",
  },
  costVal: {
    fontSize: 14,
    fontWeight: "800",
    color: "#0D7A53",
  },
  viewDetailBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    backgroundColor: "#F0FDF4",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  viewDetailText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#0D7A53",
  },
});
