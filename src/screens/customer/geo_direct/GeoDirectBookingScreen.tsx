/**
 * GeoDirectBookingScreen.tsx
 * Dynamic Form & Live Pricing Engine for Geo Direct Use
 */

import React, { useState, useEffect, useMemo } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  ActivityIndicator,
  Alert,
  StatusBar,
  Platform,
  Switch,
  Modal,
  Image,
} from "react-native";
import {
  ArrowLeft,
  Calendar,
  Building,
  User,
  Phone,
  Mail,
  MapPin,
  Flame,
  Clock,
  Coins,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  FileText,
  ChevronRight,
  ChevronLeft,
  Info,
  X,
  Calculator,
  Sparkles,
  Droplets,
  Edit3,
} from "lucide-react-native";
import { Nav } from "../../../types";
import {
  fetchEquipmentDetail,
  calculateRentalPrice,
  createBooking,
  fetchCustomerDpBalance,
  fetchDryhouseAvailability,
  GeoDirectEquipment,
  GeoDirectPricingCalculation,
  GeoDirectDryhouseAvailability,
} from "../../../services/geoDirectService";
import { rp } from "../../../utils/formatters";
import { getEquipmentMainPhoto } from "./geoDirectAssets";

interface GeoDirectBookingScreenProps extends Nav {
  authAccount?: any;
  routeParams?: {
    equipmentId?: string;
    initialVolumeKg?: number;
    initialDryingMethod?: string;
    initialCoffeeType?: string;
  };
}

export const GeoDirectBookingScreen: React.FC<GeoDirectBookingScreenProps> = ({
  navigate,
  authAccount,
  routeParams,
}) => {
  const equipmentId = routeParams?.equipmentId;

  // Equipment & State
  const [equipment, setEquipment] = useState<GeoDirectEquipment | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Dryhouse Specific States
  const [coffeeType, setCoffeeType] = useState(routeParams?.initialCoffeeType || "Arabika Kamojang");
  const [dryingMethod, setDryingMethod] = useState(routeParams?.initialDryingMethod || "Geothermal Wash");

  // Customer Profile Form
  const [custName, setCustName] = useState(authAccount?.name || "");
  const [custPhone, setCustPhone] = useState(authAccount?.phone || authAccount?.phoneNumber || "");
  const [custEmail, setCustEmail] = useState(authAccount?.email || "");
  const [custCompany, setCustCompany] = useState(authAccount?.company || "");
  const [custAddress, setCustAddress] = useState(authAccount?.address || "");

  // Rental Info
  const [startDateStr, setStartDateStr] = useState(() => {
    const d = new Date();
    return d.toISOString().slice(0, 10);
  });

  // Interactive Material 3 Calendar Date Picker State
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [calYear, setCalYear] = useState(() => new Date().getFullYear());
  const [calMonth, setCalMonth] = useState(() => new Date().getMonth());
  const [selectedDay, setSelectedDay] = useState(() => new Date().getDate());

  const monthNamesInd = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];

  const totalDaysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const firstDayOfMonth = new Date(calYear, calMonth, 1).getDay();

  const handlePrevMonth = () => {
    if (calMonth === 0) {
      setCalMonth(11);
      setCalYear((prev) => prev - 1);
    } else {
      setCalMonth((prev) => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (calMonth === 11) {
      setCalMonth(0);
      setCalYear((prev) => prev + 1);
    } else {
      setCalMonth((prev) => prev + 1);
    }
  };

  const handleConfirmDate = (day: number, month: number, year: number) => {
    const mm = String(month + 1).padStart(2, "0");
    const dd = String(day).padStart(2, "0");
    setStartDateStr(`${year}-${mm}-${dd}`);
    setIsDatePickerOpen(false);
  };
  const [durationDays, setDurationDays] = useState("3");
  const [usagePurpose, setUsagePurpose] = useState("");
  const [usageLocation, setUsageLocation] = useState("PGE Kamojang Center of Excellence");
  const [notes, setNotes] = useState("");

  // Dynamic Production Parameters
  const isDryhouse = equipment?.facilityType === "DRYHOUSE" || equipment?.code === "EQ-01";
  const [productType, setProductType] = useState("Kopi Arabika");
  const [rawMaterialKg, setRawMaterialKg] = useState(() =>
    routeParams?.initialVolumeKg ? String(routeParams.initialVolumeKg) : "100"
  );

  useEffect(() => {
    if (routeParams?.initialVolumeKg) {
      setRawMaterialKg(String(routeParams.initialVolumeKg));
    }
  }, [routeParams?.initialVolumeKg]);

  useEffect(() => {
    if (routeParams?.initialDryingMethod) {
      setDryingMethod(routeParams.initialDryingMethod);
    }
  }, [routeParams?.initialDryingMethod]);
  const [processDetails, setProcessDetails] = useState("");
  const [customParamAnswers, setCustomParamAnswers] = useState<Record<string, any>>({});

  // DP Credit Balance
  const [customerDpBalance, setCustomerDpBalance] = useState(0);
  const [applyDpCredit, setApplyDpCredit] = useState(true);

  // Pricing Calculation State
  const [pricingCalc, setPricingCalc] = useState<GeoDirectPricingCalculation | null>(null);
  const [calcLoading, setCalcLoading] = useState(false);

  // Real-time Availability & Quota State
  const [availability, setAvailability] = useState<GeoDirectDryhouseAvailability | null>(null);
  const [availLoading, setAvailLoading] = useState(false);
  const [monthAvailMap, setMonthAvailMap] = useState<Record<string, any>>({});

  // Multi-step booking state:
  // Step 1: Hitung Volume & Biaya (Kalkulator Geser - Prioritas Utama)
  // Step 2: Formulir Identitas Customer & Jadwal Sewa
  const [bookingStep, setBookingStep] = useState<1 | 2>(1);
  const scrollViewRef = React.useRef<ScrollView>(null);
  const [sliderWidth, setSliderWidth] = useState(300);

  const volumeKg = useMemo(() => {
    const val = parseFloat(rawMaterialKg);
    return isNaN(val) ? 100 : val;
  }, [rawMaterialKg]);

  const maxCapacityLimit = useMemo(() => {
    return equipment?.maxBatchCapacityKg || availability?.maxCapacityKg || 6000;
  }, [equipment, availability]);

  const totalFacilityUnits = useMemo(() => {
    return equipment?.totalUnits || availability?.totalUnits || 4;
  }, [equipment, availability]);

  const sliderFillPercent = useMemo(() => {
    if (!rawMaterialKg.trim()) return 0;
    const min = isDryhouse ? 100 : 10;
    const max = isDryhouse ? maxCapacityLimit : 10000;
    const clamped = Math.min(Math.max(volumeKg, min), max);
    return ((clamped - min) / (max - min)) * 100;
  }, [volumeKg, rawMaterialKg, isDryhouse, maxCapacityLimit]);

  const updateVolumeFromRatio = (ratio: number) => {
    const min = isDryhouse ? 100 : 10;
    const max = isDryhouse ? maxCapacityLimit : 10000;
    const clampedRatio = Math.min(Math.max(ratio, 0), 1);
    const rawVal = min + clampedRatio * (max - min);
    const stepped = Math.round(rawVal / 50) * 50;
    setRawMaterialKg(String(stepped));
  };

  const handleQuickVolumeSelect = (val: number) => {
    setRawMaterialKg(String(val));
  };

  const handleNextToStep2 = () => {
    if (!rawMaterialKg.trim()) {
      Alert.alert(
        "Volume Belum Diisi",
        "Silakan masukkan volume kopi cherry terlebih dahulu (minimal 100 kg)."
      );
      return;
    }
    const kg = parseFloat(rawMaterialKg);
    if (isNaN(kg) || kg < 1) {
      Alert.alert("Volume Tidak Valid", "Silakan masukkan volume kopi cherry yang valid.");
      return;
    }
    if (isDryhouse) {
      if (kg < 100) {
        Alert.alert(
          "Volume Di Bawah Batas Minimal",
          "Minimal volume pengeringan fasilitas Geothermal Dry House adalah 100 kg kopi cherry."
        );
        return;
      }
      if (kg > maxCapacityLimit) {
        Alert.alert(
          "Volume Melebihi Kapasitas Maksimal",
          `Kapasitas total fasilitas Dry House adalah maksimal ${maxCapacityLimit.toLocaleString("id-ID")} kg kopi cherry per batch.`
        );
        return;
      }
    }
    setBookingStep(2);
    setTimeout(() => {
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
    }, 50);
  };

  const handleBackToStep1 = () => {
    setBookingStep(1);
    setTimeout(() => {
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
    }, 50);
  };

  // Calculate End Date
  const endDateStr = useMemo(() => {
    try {
      const start = new Date(startDateStr);
      const days = Math.max(1, parseInt(durationDays, 10) || 1);
      const end = new Date(start.getTime() + days * 24 * 60 * 60 * 1000);
      return end.toISOString().slice(0, 10);
    } catch {
      return startDateStr;
    }
  }, [startDateStr, durationDays]);

  const effectiveDpDue = useMemo(() => {
    if (!pricingCalc) return 0;
    if (!applyDpCredit || customerDpBalance <= 0) return pricingCalc.requiredDpAmount;
    const credit = Math.min(customerDpBalance, pricingCalc.requiredDpAmount);
    return Math.max(0, pricingCalc.requiredDpAmount - credit);
  }, [pricingCalc, applyDpCredit, customerDpBalance]);

  // Load Equipment & DP Balance
  useEffect(() => {
    if (!equipmentId) return;
    (async () => {
      try {
        setLoading(true);
        const [equipData, balData] = await Promise.all([
          fetchEquipmentDetail(equipmentId),
          authAccount ? fetchCustomerDpBalance().catch(() => ({ balance: 0, history: [] })) : Promise.resolve({ balance: 0, history: [] }),
        ]);
        setEquipment(equipData);
        setCustomerDpBalance(balData.balance || 0);

        // Pre-fill parameters if select options exist
        if (equipData.productionParameters && equipData.productionParameters.length > 0) {
          const firstSelect = equipData.productionParameters.find((p) => p.paramType === "select");
          if (firstSelect?.options && firstSelect.options.length > 0) {
            setProductType(firstSelect.options[0]);
          }
        }
      } catch (err) {
        console.warn("Failed to load booking form data:", err);
      } finally {
        setLoading(false);
      }
    })();
  }, [equipmentId, authAccount]);

  // Trigger Live Pricing Calculation
  useEffect(() => {
    if (!equipment) return;
    const dur = Math.max(1, parseInt(durationDays, 10) || 1);
    const kg = Math.max(1, parseFloat(rawMaterialKg) || 1);

    const timer = setTimeout(async () => {
      try {
        setCalcLoading(true);
        const res = await calculateRentalPrice({
          equipmentId: equipment._id,
          durationDays: dur,
          productionNeeds: {
            productType,
            rawMaterialKg: kg,
            rawMaterialTons: kg,
            ...customParamAnswers,
          },
        });
        setPricingCalc(res.calculation);
      } catch (err) {
        console.warn("Failed to calculate price:", err);
      } finally {
        setCalcLoading(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [equipment, durationDays, rawMaterialKg, productType, customParamAnswers]);

  // 1. Live availability check for selected date range & volume
  useEffect(() => {
    if (!isDryhouse) return;
    const kg = parseFloat(rawMaterialKg) || 0;

    const timer = setTimeout(async () => {
      try {
        setAvailLoading(true);
        const res = await fetchDryhouseAvailability({
          equipmentId: equipment?._id || equipment?.code,
          startDate: startDateStr,
          endDate: endDateStr,
          requestedKg: kg,
        });
        setAvailability(res);
      } catch (err) {
        console.warn("Failed to fetch availability:", err);
      } finally {
        setAvailLoading(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [equipment?._id, equipment?.code, isDryhouse, startDateStr, endDateStr, rawMaterialKg]);

  // 2. Fetch monthly calendar availability map when calendar picker is opened or month changes
  useEffect(() => {
    if (!isDatePickerOpen) return;
    const monthStr = `${calYear}-${String(calMonth + 1).padStart(2, "0")}`;
    (async () => {
      try {
        const res = await fetchDryhouseAvailability({
          equipmentId: equipment?._id || equipment?.code,
          month: monthStr,
        });
        if (res?.dailyMap) {
          setMonthAvailMap(res.dailyMap);
        }
      } catch (err) {
        console.warn("Failed to fetch monthly availability:", err);
      }
    })();
  }, [equipment?._id, equipment?.code, isDatePickerOpen, calYear, calMonth]);

  const handleSubmit = async () => {
    if (availability && availability.isDateAvailable === false) {
      Alert.alert(
        "Kapasitas Tidak Mencukupi / Jadwal Penuh",
        availability.unavailableReason ||
          `Sisa kapasitas untuk jadwal tersebut adalah ${availability.remainingCapacityKg.toLocaleString("id-ID")} kg. Silakan sesuaikan volume atau pilih tanggal lain.`
      );
      return;
    }

    if (!custName.trim() || !custPhone.trim()) {
      Alert.alert("Identitas Belum Lengkap", "Nama dan Nomor Telepon pemohon wajib diisi.");
      return;
    }

    if (!usagePurpose.trim() || !usageLocation.trim()) {
      Alert.alert("Informasi Belum Lengkap", "Tujuan dan lokasi penggunaan alat wajib diisi.");
      return;
    }

    const kg = parseFloat(rawMaterialKg);
    if (isNaN(kg) || kg < 1) {
      Alert.alert("Kapasitas Tidak Valid", "Kapasitas bahan baku tidak valid.");
      return;
    }

    if (isDryhouse) {
      if (kg < 100) {
        Alert.alert(
          "Volume Di Bawah Batas Minimal",
          "Minimal volume pengeringan fasilitas Geothermal Dryhouse adalah 100 kg kopi cherry."
        );
        return;
      }
      if (kg > maxCapacityLimit) {
        Alert.alert(
          "Volume Melebihi Kapasitas Maksimal",
          `Kapasitas total fasilitas Dryhouse adalah maksimal ${maxCapacityLimit.toLocaleString("id-ID")} kg kopi cherry per batch.`
        );
        return;
      }
    } else {
      const durDays = Math.max(1, parseInt(durationDays, 10) || 1);
      const maxCapacityKg = durDays * 10000;
      if (kg > maxCapacityKg) {
        Alert.alert(
          "Kapasitas Melebihi Batas Maksimal",
          `Alat ini memiliki batas maksimal kapasitas pengolahan 10 Ton (10.000 kg) per hari.\n\nUntuk durasi sewa ${durDays} hari, kapasitas maksimal adalah ${maxCapacityKg / 1000} Ton (${maxCapacityKg.toLocaleString()} kg).\n\nSilakan kurangi jumlah bahan baku atau tambah durasi hari sewa.`
        );
        return;
      }
    }

    if (!equipment) return;

    try {
      setSubmitting(true);
      const booking = await createBooking({
        equipmentId: equipment._id,
        customerSnapshot: {
          name: custName.trim(),
          phone: custPhone.trim(),
          email: custEmail.trim(),
          company: custCompany.trim(),
          address: custAddress.trim(),
        },
        rentalSchedule: {
          startDate: new Date(startDateStr).toISOString(),
          endDate: new Date(endDateStr).toISOString(),
        },
        usagePurpose:
          usagePurpose.trim() ||
          (isDryhouse
            ? `Pengeringan Kopi ${coffeeType} - Metode ${dryingMethod}`
            : "Pengolahan Hasil Pertanian CoE"),
        usageLocation: usageLocation.trim(),
        notes: notes.trim(),
        productionNeeds: {
          productType: isDryhouse ? coffeeType : productType,
          rawMaterialKg: kg,
          rawMaterialTons: kg / 1000,
          dryingMethod: isDryhouse ? dryingMethod : undefined,
          dryingMethodName: isDryhouse ? dryingMethod : undefined,
          processRequirements: isDryhouse
            ? `Metode: ${dryingMethod} • Jenis Kopi: ${coffeeType}`
            : processDetails.trim(),
          customParameters: {
            ...(isDryhouse ? { coffeeType, dryingMethod } : {}),
            ...customParamAnswers,
          },
        },
        applyDpCredit,
      });

      Alert.alert(
        "Booking Berhasil!",
        `Pengajuan sewa dengan kode ${booking.bookingCode} berhasil dibuat. Silakan selesaikan pembayaran DP.`,
        [
          {
            text: "Lanjut ke Pembayaran",
            onPress: () => navigate("c_geo_direct_payment", { bookingId: booking._id }),
          },
        ]
      );
    } catch (err: any) {
      Alert.alert("Gagal Mengajukan Booking", err.message || "Terjadi kesalahan saat memproses booking.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#0D7A53" />
        <Text style={styles.loadingText}>Menyiapkan formulir sewa...</Text>
      </View>
    );
  }

  if (!equipment) {
    return (
      <View style={styles.centerContainer}>
        <AlertCircle size={40} color="#DC2626" />
        <Text style={styles.notFoundText}>Alat tidak ditemukan</Text>
        <TouchableOpacity style={styles.backBtnSolid} onPress={() => navigate("c_geo_direct")}>
          <Text style={styles.backBtnSolidText}>Kembali ke Katalog</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity
          onPress={() => {
            if (bookingStep === 2) {
              handleBackToStep1();
            } else {
              navigate("c_geo_direct_detail", { equipmentId: equipment._id });
            }
          }}
          style={styles.backBtn}
          activeOpacity={0.75}
        >
          <ArrowLeft size={20} color="#0F172A" />
        </TouchableOpacity>
        <View style={styles.topBarTitleBox}>
          <Text style={styles.topBarTitle}>Formulir Sewa Alat</Text>
          <Text style={styles.topBarSubtitle}>
            {equipment.name} ({equipment.code}) • {bookingStep === 1 ? "Hitung Volume" : "Data Diri"}
          </Text>
        </View>
      </View>

      <ScrollView ref={scrollViewRef} style={styles.scrollContent} contentContainerStyle={styles.scrollInner}>
        {/* Step Indicator */}
        <View style={styles.stepIndicator}>
          <TouchableOpacity
            style={bookingStep === 1 ? styles.stepItemActive : styles.stepItemDone}
            onPress={() => setBookingStep(1)}
            activeOpacity={0.7}
          >
            <View style={bookingStep === 1 ? styles.stepNumberActive : styles.stepNumberDone}>
              {bookingStep === 2 ? (
                <CheckCircle2 size={13} color="#FFFFFF" />
              ) : (
                <Text style={styles.stepNumberTextActive}>1</Text>
              )}
            </View>
            <Text style={bookingStep === 1 ? styles.stepLabelActive : styles.stepLabelDone} numberOfLines={1}>
              Hitung Volume
            </Text>
          </TouchableOpacity>

          <View style={[styles.stepDivider, bookingStep === 2 && styles.stepDividerDone]} />

          <TouchableOpacity
            style={bookingStep === 2 ? styles.stepItemActive : styles.stepItemInactive}
            onPress={() => {
              if (bookingStep === 1) {
                handleNextToStep2();
              }
            }}
            activeOpacity={0.7}
          >
            <View style={bookingStep === 2 ? styles.stepNumberActive : styles.stepNumberInactive}>
              <Text style={bookingStep === 2 ? styles.stepNumberTextActive : styles.stepNumberTextInactive}>2</Text>
            </View>
            <Text style={bookingStep === 2 ? styles.stepLabelActive : styles.stepLabelInactive} numberOfLines={1}>
              Data Diri
            </Text>
          </TouchableOpacity>

          <View style={styles.stepDivider} />

          <View style={styles.stepItemInactive}>
            <View style={styles.stepNumberInactive}>
              <Text style={styles.stepNumberTextInactive}>3</Text>
            </View>
            <Text style={styles.stepLabelInactive} numberOfLines={1}>
              Bayar DP
            </Text>
          </View>
        </View>

        {/* ========================================================
            STEP 1: HITUNG VOLUME & BIAYA (KALKULATOR GESER NOMOR 1)
        ========================================================= */}
        {bookingStep === 1 && (
          <>
            {/* Fasilitas Badge Card */}
            <View style={styles.facilityHighlightCard}>
              <View style={styles.facilityHighlightLeft}>
                {isDryhouse ? (
                  <Image
                    source={getEquipmentMainPhoto(equipment.code, equipment.facilityType)}
                    style={styles.facilityHighlightThumb}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={styles.facilityIconCircle}>
                    <Flame size={20} color="#0D7A53" />
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={styles.facilityHighlightCode}>{equipment.code} • FASILITAS AKTIF</Text>
                  <Text style={styles.facilityHighlightTitle}>{equipment.name}</Text>
                  <Text style={styles.facilityHighlightSub}>
                    Kapasitas batch hingga {maxCapacityLimit.toLocaleString("id-ID")} kg • {totalFacilityUnits} Unit Fasilitas
                  </Text>
                </View>
              </View>
            </View>

            {/* KALKULATOR GESER UTAMA (NOMOR 1) */}
            <View style={styles.cardSection}>
              <View style={styles.calculatorSectionHeader}>
                <View style={styles.priorityPill}>
                  <Sparkles size={11} color="#B45309" />
                  <Text style={styles.priorityPillText}>LANGKAH UTAMA #1 • KALKULATOR GESER</Text>
                </View>
                <Text style={styles.calculatorMainTitle}>
                  {isDryhouse ? "Hitung Volume Kopi Cherry" : "Hitung Kapasitas Komoditas"}
                </Text>
                <Text style={styles.calculatorMainSubtitle}>
                  {isDryhouse
                    ? "Tentukan berapa kilogram kopi cherry yang ingin dikeringkan dengan slider geser interaktif atau ketik manual."
                    : "Tentukan kapasitas bahan baku komoditas yang akan diolah."}
                </Text>
              </View>

              {/* Prominent Volume Display & Synchronized Manual Input */}
              <View style={styles.volumeDisplayHeaderRow}>
                <Text style={styles.volumeDisplaySmall}>Volume Kopi Cherry</Text>
                <View style={styles.volumeDisplayBadge}>
                  <Text style={styles.volumeDisplayBadgeText}>
                    {rawMaterialKg ? `${volumeKg.toLocaleString("id-ID")} kg` : "— kg"}
                  </Text>
                </View>
              </View>

              <View style={styles.volumeInputWrapper}>
                <Text style={styles.volumeInputPrefix}>Input Manual:</Text>
                <TextInput
                  style={styles.volumeInputField}
                  value={rawMaterialKg}
                  onChangeText={(txt) => setRawMaterialKg(txt.replace(/[^0-9]/g, ""))}
                  keyboardType="numeric"
                  placeholder=""
                  placeholderTextColor="#94A3B8"
                  selectTextOnFocus
                />
                <Text style={styles.volumeInputSuffix}>kg Cherry</Text>
              </View>

              {/* Inline warning alert if volume is 0 or < 100 kg */}
              {isDryhouse && rawMaterialKg !== "" && parseInt(rawMaterialKg, 10) < 100 && (
                <View style={styles.errorInlineBox}>
                  <AlertCircle size={14} color="#DC2626" />
                  <Text style={styles.errorInlineText}>
                    Minimal volume pemesanan fasilitas Dry House adalah 100 kg kopi cherry.
                  </Text>
                </View>
              )}

              {/* SLIDER GESER INTERAKTIF */}
              <View
                style={styles.sliderTrackContainer}
                onLayout={(e) => setSliderWidth(e.nativeEvent.layout.width)}
              >
                {Platform.OS === "web" ? (
                  <input
                    type="range"
                    min={isDryhouse ? "100" : "10"}
                    max={isDryhouse ? String(maxCapacityLimit) : "10000"}
                    step="50"
                    value={!rawMaterialKg.trim() ? (isDryhouse ? 100 : 10) : volumeKg}
                    onChange={(e) => {
                      setRawMaterialKg(e.target.value);
                    }}
                    style={{
                      width: "100%",
                      height: 8,
                      borderRadius: 4,
                      appearance: "none",
                      WebkitAppearance: "none",
                      background: !rawMaterialKg.trim()
                        ? "#CBD5E1"
                        : `linear-gradient(to right, #0D7A53 0%, #0D7A53 ${sliderFillPercent}%, #CBD5E1 ${sliderFillPercent}%, #CBD5E1 100%)`,
                      outline: "none",
                      cursor: "pointer",
                      accentColor: "#0D7A53",
                    } as any}
                  />
                ) : (
                  <TouchableOpacity
                    style={styles.sliderBaseTrack}
                    activeOpacity={1}
                    onPress={(e) => {
                      const touchX = e.nativeEvent.locationX;
                      const ratio = touchX / Math.max(1, sliderWidth);
                      updateVolumeFromRatio(ratio);
                    }}
                  >
                    <View style={[styles.sliderFillBar, { width: `${sliderFillPercent}%` }]} />
                    <View
                      style={[
                        styles.sliderThumb,
                        { left: Math.max(0, (sliderWidth * sliderFillPercent) / 100 - 10) },
                      ]}
                    />
                  </TouchableOpacity>
                )}

                <View style={styles.sliderScaleRow}>
                  <Text style={styles.scaleText}>Minimal: {isDryhouse ? "100 kg" : "10 kg"}</Text>
                  <Text style={styles.scaleText}>
                    Maksimal: {isDryhouse ? `${maxCapacityLimit.toLocaleString("id-ID")} kg` : "10.000 kg"}
                  </Text>
                </View>
              </View>

              {/* Quick Select Buttons */}
              <View style={styles.quickChipsGrid}>
                {[100, 250, 500, 1000, 2500, maxCapacityLimit]
                  .filter((v, i, a) => a.indexOf(v) === i && v <= maxCapacityLimit)
                  .map((stepVal) => {
                    const isSelected = rawMaterialKg !== "" && volumeKg === stepVal;
                    return (
                      <TouchableOpacity
                        key={stepVal}
                        style={[styles.quickChip, isSelected && styles.quickChipActive]}
                        onPress={() => handleQuickVolumeSelect(stepVal)}
                        activeOpacity={0.75}
                      >
                        <Text style={[styles.quickChipText, isSelected && styles.quickChipTextActive]}>
                          {stepVal >= 1000 ? `${stepVal / 1000} Ton` : `${stepVal} kg`}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
              </View>
            </View>

            {/* Varietas Kopi & Pilihan Metode Pengeringan */}
            {isDryhouse ? (
              <View style={styles.cardSection}>
                <View style={styles.sectionHeader}>
                  <Flame size={16} color="#0D7A53" />
                  <Text style={styles.sectionTitle}>Varietas & Metode Pengeringan</Text>
                </View>

                {/* Jenis Kopi */}
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Jenis Kopi / Varietas *</Text>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
                    {["Arabika Kamojang", "Robusta Garut", "Liberika", "Excelsa"].map((opt) => (
                      <TouchableOpacity
                        key={opt}
                        style={{
                          paddingHorizontal: 12,
                          paddingVertical: 6,
                          borderRadius: 8,
                          backgroundColor: coffeeType === opt ? "#0D7A53" : "#F1F5F9",
                        }}
                        onPress={() => setCoffeeType(opt)}
                        activeOpacity={0.75}
                      >
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: "600",
                            color: coffeeType === opt ? "#FFFFFF" : "#475569",
                          }}
                        >
                          {opt}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <TextInput
                    style={styles.inputField}
                    value={coffeeType}
                    onChangeText={setCoffeeType}
                    placeholder="Ketik jenis kopi kustom jika lainnya"
                    placeholderTextColor="#94A3B8"
                  />
                </View>

                {/* Metode Pengeringan */}
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Metode Pengeringan Panas Bumi *</Text>
                  <View style={{ gap: 8, marginTop: 4 }}>
                    {[
                      {
                        id: "Geothermal Wash",
                        title: "Geothermal Wash",
                        badge: "Clean & Bright",
                        desc: "Aliran udara hangat geotermal terkontrol untuk profil cup clean & acidity seimbang.",
                      },
                      {
                        id: "Honey Skin Contact",
                        title: "Honey Skin Contact",
                        badge: "High Sweetness",
                        desc: "Optimalisasi retensi mucilage dengan sirkulasi panas terkontrol tanpa over-fermentasi.",
                      },
                      {
                        id: "Natural Quick Dry",
                        title: "Natural Quick Dry",
                        badge: "Fruity & Exotic",
                        desc: "Pengeringan seragam cherry utuh terlindung cuaca untuk profil rasa buah kaya.",
                      },
                    ].map((m) => {
                      const isMActive = dryingMethod === m.id;
                      return (
                        <TouchableOpacity
                          key={m.id}
                          style={{
                            padding: 12,
                            borderRadius: 10,
                            borderWidth: 1.5,
                            borderColor: isMActive ? "#0D7A53" : "#E2E8F0",
                            backgroundColor: isMActive ? "#F0FDF4" : "#F8FAFC",
                          }}
                          onPress={() => setDryingMethod(m.id)}
                          activeOpacity={0.8}
                        >
                          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                            <Text style={{ fontSize: 13, fontWeight: "700", color: "#0F172A" }}>{m.title}</Text>
                            <Text
                              style={{
                                fontSize: 10,
                                fontWeight: "700",
                                color: "#0D7A53",
                                backgroundColor: "#DCFCE7",
                                paddingHorizontal: 8,
                                paddingVertical: 3,
                                borderRadius: 6,
                              }}
                            >
                              {m.badge}
                            </Text>
                          </View>
                          <Text style={{ fontSize: 11, color: "#64748B", marginTop: 4, lineHeight: 16 }}>{m.desc}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              </View>
            ) : (
              <View style={styles.cardSection}>
                <View style={styles.sectionHeader}>
                  <Flame size={16} color="#0D7A53" />
                  <Text style={styles.sectionTitle}>Spesifikasi Komoditas</Text>
                </View>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Jenis Produk / Bahan Baku</Text>
                  <TextInput
                    style={styles.inputField}
                    value={productType}
                    onChangeText={setProductType}
                    placeholder="Contoh: Teh, Kopi, Jamur, Atsiri"
                    placeholderTextColor="#94A3B8"
                  />
                </View>
              </View>
            )}

            {/* ESTIMASI BIAYA HASIL KALKULASI */}
            <View style={styles.pricingSummaryCard}>
              <View style={styles.pricingSummaryHeader}>
                <Text style={styles.pricingSummaryTitle}>HASIL KALKULASI BIAYA & DP</Text>
                {calcLoading && <ActivityIndicator size="small" color="#0D7A53" />}
              </View>

              {pricingCalc ? (
                <View style={styles.pricingRows}>
                  <View style={styles.calcRow}>
                    <Text style={styles.calcLabel}>Volume Kopi Cherry</Text>
                    <Text style={styles.calcVal}>
                      {!rawMaterialKg.trim() ? "—" : `${volumeKg.toLocaleString("id-ID")} kg`}
                    </Text>
                  </View>
                  <View style={styles.calcRow}>
                    <Text style={styles.calcLabel}>Tarif Terjadwal ({pricingCalc.occupancyTierLabel || "Okupansi Rendah"})</Text>
                    <Text style={styles.calcVal}>
                      {pricingCalc.ratePerKg ? rp(pricingCalc.ratePerKg) : rp(500)}/kg
                    </Text>
                  </View>
                  {pricingCalc.discountPercent !== undefined && pricingCalc.discountPercent > 0 && (
                    <View style={styles.calcRow}>
                      <Text style={[styles.calcLabel, { color: "#16A34A" }]}>Diskon Okupansi Terjadwal</Text>
                      <Text style={[styles.calcVal, { color: "#16A34A" }]}>{pricingCalc.discountPercent}%</Text>
                    </View>
                  )}

                  <View style={[styles.calcRow, styles.calcRowTotal]}>
                    <Text style={styles.calcLabelTotal}>Total Estimasi Biaya Sewa</Text>
                    <Text style={styles.calcValTotal}>
                      {!rawMaterialKg.trim() ? "—" : rp(pricingCalc.totalRentalCost)}
                    </Text>
                  </View>

                  <View style={styles.dividerDashed} />

                  <View style={[styles.calcRow, styles.calcRowHighlight]}>
                    <View>
                      <Text style={styles.calcLabelHighlight}>Down Payment (DP 30%)</Text>
                      <Text style={{ fontSize: 10, color: "#065F46" }}>Dibayar untuk konfirmasi jadwal batch</Text>
                    </View>
                    <Text style={styles.calcValHighlight}>
                      {!rawMaterialKg.trim() ? "—" : rp(pricingCalc.requiredDpAmount)}
                    </Text>
                  </View>
                </View>
              ) : (
                <ActivityIndicator size="small" color="#0D7A53" />
              )}
            </View>

            {/* CTA Button: Lanjut ke Formulir Data Diri */}
            <TouchableOpacity
              style={styles.btnPrimaryNext}
              onPress={handleNextToStep2}
              activeOpacity={0.85}
            >
              <View style={{ flex: 1, alignItems: "flex-start" }}>
                <Text style={styles.btnPrimarySubtext}>Langkah Selanjutnya (Nomor 2)</Text>
                <Text style={styles.btnPrimaryNextText}>Lanjut Isi Formulir Data Diri</Text>
              </View>
              <ChevronRight size={22} color="#FFFFFF" />
            </TouchableOpacity>
          </>
        )}

        {/* ========================================================
            STEP 2: FORMULIR DATA DIRI & JADWAL SEWA
        ========================================================= */}
        {bookingStep === 2 && (
          <>
            {/* Banner Ringkasan Volume Terpilih */}
            <View style={styles.stepSummaryBanner}>
              <View style={{ flex: 1 }}>
                <View style={styles.stepSummaryTagRow}>
                  <CheckCircle2 size={13} color="#0D7A53" />
                  <Text style={styles.stepSummaryTag}>VOLUME & SPESIFIKASI TERPILIH</Text>
                </View>
                <Text style={styles.stepSummaryTitle}>
                  {volumeKg.toLocaleString("id-ID")} kg Kopi Cherry • {dryingMethod}
                </Text>
                <Text style={styles.stepSummarySub}>
                  Varietas: {coffeeType} • Total Sewa: {pricingCalc ? rp(pricingCalc.totalRentalCost) : "-"}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.btnEditVolume}
                onPress={handleBackToStep1}
                activeOpacity={0.8}
              >
                <Edit3 size={13} color="#0D7A53" />
                <Text style={styles.btnEditVolumeText}>Ubah</Text>
              </TouchableOpacity>
            </View>

            {/* SECTION A: Identitas Pemohon */}
            <View style={styles.cardSection}>
              <View style={styles.sectionHeader}>
                <User size={16} color="#0D7A53" />
                <Text style={styles.sectionTitle}>A. Identitas Customer</Text>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Nama Lengkap *</Text>
                <TextInput
                  style={styles.inputField}
                  value={custName}
                  onChangeText={setCustName}
                  placeholder="Masukkan nama pemohon"
                  placeholderTextColor="#94A3B8"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Nomor Telepon / WhatsApp *</Text>
                <TextInput
                  style={styles.inputField}
                  value={custPhone}
                  onChangeText={setCustPhone}
                  placeholder="Contoh: 081234567890"
                  placeholderTextColor="#94A3B8"
                  keyboardType="phone-pad"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Email</Text>
                <TextInput
                  style={styles.inputField}
                  value={custEmail}
                  onChangeText={setCustEmail}
                  placeholder="Contoh: customer@email.com"
                  placeholderTextColor="#94A3B8"
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Instansi / Perusahaan</Text>
                <TextInput
                  style={styles.inputField}
                  value={custCompany}
                  onChangeText={setCustCompany}
                  placeholder="Nama instansi atau UMKM Anda"
                  placeholderTextColor="#94A3B8"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Alamat Lengkap</Text>
                <TextInput
                  style={[styles.inputField, styles.textArea]}
                  value={custAddress}
                  onChangeText={setCustAddress}
                  placeholder="Alamat domisili atau operasional"
                  placeholderTextColor="#94A3B8"
                  multiline
                  numberOfLines={2}
                />
              </View>
            </View>

            {/* SECTION B: Informasi Penyewaan */}
            <View style={styles.cardSection}>
              <View style={styles.sectionHeader}>
                <Calendar size={16} color="#0D7A53" />
                <Text style={styles.sectionTitle}>B. Rincian Jadwal & Penggunaan</Text>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Tanggal Mulai Sewa *</Text>
                <TouchableOpacity
                  style={styles.datePickerInputBtn}
                  onPress={() => {
                    try {
                      const curr = new Date(startDateStr);
                      if (!isNaN(curr.getTime())) {
                        setCalYear(curr.getFullYear());
                        setCalMonth(curr.getMonth());
                        setSelectedDay(curr.getDate());
                      }
                    } catch {}
                    setIsDatePickerOpen(true);
                  }}
                  activeOpacity={0.8}
                >
                  <View style={styles.datePickerInputLeft}>
                    <View style={styles.datePickerIconCircle}>
                      <Calendar size={18} color="#0D7A53" />
                    </View>
                    <View>
                      <Text style={styles.datePickerInputText}>
                        {startDateStr
                          ? (() => {
                              const d = new Date(startDateStr + "T00:00:00");
                              return `${d.getDate()} ${monthNamesInd[d.getMonth()]} ${d.getFullYear()}`;
                            })()
                          : "Pilih Tanggal Mulai"}
                      </Text>
                      <Text style={styles.datePickerInputSubtext}>{startDateStr}</Text>
                    </View>
                  </View>
                  <View style={styles.datePickerBadge}>
                    <Text style={styles.datePickerBadgeText}>Pilih di Kalender</Text>
                  </View>
                </TouchableOpacity>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Durasi Sewa (Hari) *</Text>
                <TextInput
                  style={styles.inputField}
                  value={durationDays}
                  onChangeText={setDurationDays}
                  placeholder="Contoh: 3"
                  placeholderTextColor="#94A3B8"
                  keyboardType="numeric"
                />
                <Text style={styles.inputHelper}>
                  Tanggal selesai otomatis: <Text style={{ fontWeight: "700" }}>{endDateStr}</Text> ({durationDays || 0} Hari)
                </Text>
              </View>

              {/* LIVE AVAILABILITY & QUOTA STATUS BANNER */}
              {isDryhouse && (
                <View
                  style={[
                    styles.availCard,
                    availability?.isDateAvailable === false
                      ? styles.availCardError
                      : styles.availCardSuccess,
                  ]}
                >
                  {availLoading ? (
                    <View style={styles.availLoadingRow}>
                      <ActivityIndicator size="small" color="#0D7A53" />
                      <Text style={styles.availLoadingText}>Memeriksa kuota & kesediaan slot...</Text>
                    </View>
                  ) : availability?.isDateAvailable === false ? (
                    <View>
                      <View style={styles.availHeaderRow}>
                        <AlertCircle size={16} color="#DC2626" />
                        <Text style={styles.availTitleError}>Kapasitas Tidak Cukup / Jadwal Penuh</Text>
                        <View style={styles.badgeFull}>
                          <Text style={styles.badgeFullText}>Penuh / Ditutup</Text>
                        </View>
                      </View>
                      <Text style={styles.availDescError}>
                        {availability.unavailableReason ||
                          `Sisa kuota hanya ${availability.remainingCapacityKg.toLocaleString("id-ID")} kg. Kurangi volume atau pilih tanggal lain.`}
                      </Text>
                      <Text style={styles.availSubText}>
                        Sisa Kuota: {availability.remainingCapacityKg.toLocaleString("id-ID")} kg • Kebutuhan Anda: {volumeKg.toLocaleString("id-ID")} kg
                      </Text>
                    </View>
                  ) : (
                    <View>
                      <View style={styles.availHeaderRow}>
                        <CheckCircle2 size={16} color="#0D7A53" />
                        <Text style={styles.availTitleSuccess}>Jadwal & Kuota Tersedia</Text>
                        <View style={styles.badgeAvailable}>
                          <Text style={styles.badgeAvailableText}>Slot Aman</Text>
                        </View>
                      </View>
                      <Text style={styles.availDescSuccess}>
                        Sisa kuota batch: <Text style={{ fontWeight: "700" }}>{(availability?.remainingCapacityKg ?? 6000).toLocaleString("id-ID")} kg</Text> (Terisi: {(availability?.bookedCapacityKg ?? availability?.currentOccupancyKg ?? 0).toLocaleString("id-ID")} kg • Okupansi {availability?.occupancyPercent ?? 0}%)
                      </Text>
                    </View>
                  )}
                </View>
              )}

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Tujuan Penggunaan Alat *</Text>
                <TextInput
                  style={styles.inputField}
                  value={usagePurpose}
                  onChangeText={setUsagePurpose}
                  placeholder="Contoh: Pengeringan kopi cherry hasil panen Kamojang"
                  placeholderTextColor="#94A3B8"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Lokasi Operasional / Penggunaan *</Text>
                <TextInput
                  style={styles.inputField}
                  value={usageLocation}
                  onChangeText={setUsageLocation}
                  placeholder="Contoh: PGE Center of Excellence Kamojang"
                  placeholderTextColor="#94A3B8"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Catatan Tambahan (Opsional)</Text>
                <TextInput
                  style={[styles.inputField, styles.textArea]}
                  value={notes}
                  onChangeText={setNotes}
                  placeholder="Catatan teknis khusus jika ada"
                  placeholderTextColor="#94A3B8"
                  multiline
                  numberOfLines={2}
                />
              </View>
            </View>

            {/* SECTION C: DP Credit Application */}
            {customerDpBalance > 0 && (
              <View style={styles.dpCreditCard}>
                <View style={styles.dpCreditHeader}>
                  <View style={styles.dpCreditIcon}>
                    <Coins size={18} color="#D97706" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.dpCreditTitle}>Deposit Saldo DP Tersedia</Text>
                    <Text style={styles.dpCreditVal}>{rp(customerDpBalance)}</Text>
                  </View>
                  <Switch
                    value={applyDpCredit}
                    onValueChange={setApplyDpCredit}
                    trackColor={{ false: "#CBD5E1", true: "#86EFAC" }}
                    thumbColor={applyDpCredit ? "#0D7A53" : "#F1F5F9"}
                  />
                </View>
                <Text style={styles.dpCreditDesc}>
                  Saldo dari pengajuan sewa Anda sebelumnya yang ditolak otomatis disimpan sebagai kredit dan dapat langsung
                  dipotongkan ke nominal DP pengajuan ini.
                </Text>
              </View>
            )}

            {/* SECTION D: Dynamic Pricing Breakdown Card */}
            <View style={styles.pricingSummaryCard}>
              <View style={styles.pricingSummaryHeader}>
                <Text style={styles.pricingSummaryTitle}>RINCIAN FINAL BIAYA SEWA & DP</Text>
                {calcLoading && <ActivityIndicator size="small" color="#0D7A53" />}
              </View>

              {pricingCalc ? (
                <View style={styles.pricingRows}>
                  {isDryhouse ? (
                    <>
                      <View style={styles.calcRow}>
                        <Text style={styles.calcLabel}>Volume Kopi Cherry</Text>
                        <Text style={styles.calcVal}>{volumeKg.toLocaleString("id-ID")} kg</Text>
                      </View>
                      <View style={styles.calcRow}>
                        <Text style={styles.calcLabel}>Tarif Terjadwal ({pricingCalc.occupancyTierLabel || "0–30% Okupansi"})</Text>
                        <Text style={styles.calcVal}>
                          {pricingCalc.ratePerKg ? rp(pricingCalc.ratePerKg) : rp(500)}/kg
                        </Text>
                      </View>
                      {pricingCalc.discountPercent !== undefined && pricingCalc.discountPercent > 0 && (
                        <View style={styles.calcRow}>
                          <Text style={[styles.calcLabel, { color: "#16A34A" }]}>Diskon Okupansi Terjadwal</Text>
                          <Text style={[styles.calcVal, { color: "#16A34A" }]}>{pricingCalc.discountPercent}%</Text>
                        </View>
                      )}
                    </>
                  ) : (
                    <>
                      <View style={styles.calcRow}>
                        <Text style={styles.calcLabel}>Biaya Sewa Pokok ({durationDays} Hari)</Text>
                        <Text style={styles.calcVal}>
                          {pricingCalc.basePrice > 0 ? rp(pricingCalc.subtotalBase) : "Menunggu Konfigurasi PGE"}
                        </Text>
                      </View>

                      {pricingCalc.productionAddonTotal > 0 && (
                        <View style={styles.calcRow}>
                          <Text style={styles.calcLabel}>Tambahan Kapasitas Produksi</Text>
                          <Text style={styles.calcVal}>{rp(pricingCalc.productionAddonTotal)}</Text>
                        </View>
                      )}
                    </>
                  )}

                  <View style={[styles.calcRow, styles.calcRowTotal]}>
                    <Text style={styles.calcLabelTotal}>Total Biaya Sewa</Text>
                    <Text style={styles.calcValTotal}>
                      {pricingCalc.totalRentalCost > 0 ? rp(pricingCalc.totalRentalCost) : "Sesuai PGE"}
                    </Text>
                  </View>

                  <View style={styles.dividerDashed} />

                  <View style={styles.calcRow}>
                    <Text style={styles.calcLabel}>Down Payment ({pricingCalc.dpPercentage}%)</Text>
                    <Text style={styles.calcVal}>{rp(pricingCalc.requiredDpAmount)}</Text>
                  </View>

                  {applyDpCredit && customerDpBalance > 0 && (
                    <View style={styles.calcRow}>
                      <Text style={[styles.calcLabel, { color: "#16A34A" }]}>Potongan Saldo DP Kredit</Text>
                      <Text style={[styles.calcVal, { color: "#16A34A" }]}>
                        - {rp(Math.min(customerDpBalance, pricingCalc.requiredDpAmount))}
                      </Text>
                    </View>
                  )}

                  <View style={[styles.calcRow, styles.calcRowHighlight]}>
                    <Text style={styles.calcLabelHighlight}>Nominal DP yang Harus Dibayar</Text>
                    <Text style={styles.calcValHighlight}>{rp(effectiveDpDue)}</Text>
                  </View>

                  <View style={styles.calcRow}>
                    <Text style={styles.calcLabelSmall}>Sisa Pelunasan (saat serah terima)</Text>
                    <Text style={styles.calcValSmall}>{rp(pricingCalc.remainingBalance)}</Text>
                  </View>
                </View>
              ) : (
                <Text style={styles.calcPlaceholder}>Memuat perhitungan harga...</Text>
              )}
            </View>

            {/* Step 2 Action Buttons */}
            <View style={styles.step2ActionRow}>
              <TouchableOpacity
                style={styles.btnBackToCalc}
                onPress={handleBackToStep1}
                activeOpacity={0.8}
              >
                <ChevronLeft size={16} color="#0D7A53" />
                <Text style={styles.btnBackToCalcText}>Kalkulator</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.btnSubmitFinal, submitting && styles.btnDisabled]}
                onPress={handleSubmit}
                disabled={submitting}
                activeOpacity={0.85}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Text style={styles.btnSubmitFinalText} numberOfLines={1}>
                      Konfirmasi & Bayar DP
                    </Text>
                    <ChevronRight size={16} color="#FFFFFF" />
                  </>
                )}
              </TouchableOpacity>
            </View>
          </>
        )}
      </ScrollView>

      {/* Interactive Material 3 Calendar Picker Modal */}
      <Modal visible={isDatePickerOpen} transparent animationType="fade" onRequestClose={() => setIsDatePickerOpen(false)}>
        <TouchableOpacity
          style={styles.m3DatePickerOverlay}
          activeOpacity={1}
          onPress={() => setIsDatePickerOpen(false)}
        >
          <View style={styles.m3CalendarCard} onStartShouldSetResponder={() => true}>
            <View style={styles.m3HeaderSection}>
              <Text style={styles.m3SelectLabel}>PILIH TANGGAL MULAI SEWA</Text>
              <Text style={styles.m3SelectedDateText}>
                {selectedDay} {monthNamesInd[calMonth]} {calYear}
              </Text>
            </View>

            <View style={styles.m3CalendarBody}>
              <View style={styles.m3MonthNavRow}>
                <Text style={styles.m3MonthTitleText}>
                  {monthNamesInd[calMonth]} {calYear}
                </Text>
                <View style={{ flexDirection: "row", gap: 10 }}>
                  <TouchableOpacity onPress={handlePrevMonth} style={styles.navMonthBtn}>
                    <ChevronLeft size={20} color="#0D7A53" />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={handleNextMonth} style={styles.navMonthBtn}>
                    <ChevronRight size={20} color="#0D7A53" />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Day Headers (Min, Sen, Sel, Rab, Kam, Jum, Sab) */}
              <View style={styles.dayHeadersRow}>
                {["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"].map((d) => (
                  <Text key={d} style={styles.dayHeaderCell}>{d}</Text>
                ))}
              </View>

              {/* Day Grid with Live Availability Indicators */}
              <View style={styles.m3DaysGrid}>
                {/* Empty cells before first day */}
                {Array.from({ length: firstDayOfMonth }, (_, i) => (
                  <View key={`empty-${i}`} style={styles.m3DayCellEmpty} />
                ))}
                {/* Days in Month */}
                {Array.from({ length: totalDaysInMonth }, (_, i) => i + 1).map((dayNum) => {
                  const dStr = `${calYear}-${String(calMonth + 1).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
                  const dayAvail = monthAvailMap[dStr];
                  const isDayFull = dayAvail && (dayAvail.isFull || (dayAvail.remainingKg !== undefined && dayAvail.remainingKg < 100));
                  const isDayMaint = dayAvail && dayAvail.isMaintenance;
                  const isDayPartiallyBooked = dayAvail && !isDayFull && !isDayMaint && (dayAvail.bookedKg > 0 || dayAvail.occupancyPercent > 0);

                  return (
                    <TouchableOpacity
                      key={dayNum}
                      style={[
                        styles.m3DayCell,
                        selectedDay === dayNum && styles.m3DayCellSelected,
                        isDayFull && styles.m3DayCellFull,
                        isDayMaint && styles.m3DayCellMaint,
                      ]}
                      onPress={() => setSelectedDay(dayNum)}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.m3DayNumText,
                          selectedDay === dayNum && styles.m3DayNumTextSelected,
                          isDayFull && styles.m3DayNumTextFull,
                          isDayMaint && styles.m3DayNumTextMaint,
                        ]}
                      >
                        {dayNum}
                      </Text>
                      {dayAvail && (
                        <View
                          style={[
                            styles.dayStatusDot,
                            isDayMaint
                              ? { backgroundColor: "#F59E0B" }
                              : isDayFull
                              ? { backgroundColor: "#DC2626" }
                              : isDayPartiallyBooked
                              ? { backgroundColor: "#EAB308" }
                              : { backgroundColor: "#16A34A" },
                          ]}
                        />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Selected Day Availability Preview Banner */}
              {(() => {
                const selectedDStr = `${calYear}-${String(calMonth + 1).padStart(2, "0")}-${String(selectedDay).padStart(2, "0")}`;
                const selAvail = monthAvailMap[selectedDStr];
                const isSelMaint = selAvail?.isMaintenance;
                const isSelFull = selAvail && (selAvail.isFull || (selAvail.remainingKg !== undefined && selAvail.remainingKg < 100));
                const isSelPartial = selAvail && !isSelFull && !isSelMaint && (selAvail.bookedKg > 0 || selAvail.occupancyPercent > 0);

                let bannerText = "🟢 Kuota Tersedia";
                let bannerColor = "#0D7A53";
                let bannerBg = "#ECFDF5";
                let bannerBorder = "#A7F3D0";

                if (isSelMaint) {
                  bannerText = "⚠️ Tanggal ini dalam masa pemeliharaan PGE";
                  bannerColor = "#B45309";
                  bannerBg = "#FEF3C7";
                  bannerBorder = "#FDE68A";
                } else if (isSelFull) {
                  bannerText = "🔴 Kuota Penuh (0 kg sisa kapasitas)";
                  bannerColor = "#DC2626";
                  bannerBg = "#FEE2E2";
                  bannerBorder = "#FECACA";
                } else if (isSelPartial) {
                  bannerText = isDryhouse
                    ? `🟡 Sisa Kuota: ${selAvail.remainingKg?.toLocaleString("id-ID") || 0} kg (Terisi ${selAvail.bookedKg?.toLocaleString("id-ID") || 0} kg)`
                    : "🟡 Terisi Sebagian (Unit terbatas)";
                  bannerColor = "#A16207";
                  bannerBg = "#FEF9C3";
                  bannerBorder = "#FDE047";
                } else if (selAvail) {
                  bannerText = isDryhouse
                    ? `🟢 Sisa Kuota: ${(selAvail.remainingKg || 6000).toLocaleString("id-ID")} kg (Belum terisi)`
                    : "🟢 Kuota Tersedia Penuh";
                  bannerColor = "#0D7A53";
                  bannerBg = "#ECFDF5";
                  bannerBorder = "#A7F3D0";
                }

                return (
                  <View style={[styles.calendarDayStatusBanner, { backgroundColor: bannerBg, borderColor: bannerBorder }]}>
                    <Text style={[styles.calendarDayStatusText, { color: bannerColor }]}>
                      {bannerText}
                    </Text>
                  </View>
                );
              })()}

              {/* Legend Row */}
              <View style={styles.calendarLegendRow}>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: "#16A34A" }]} />
                  <Text style={styles.legendText}>Tersedia</Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: "#EAB308" }]} />
                  <Text style={styles.legendText}>Terisi Sebagian</Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: "#DC2626" }]} />
                  <Text style={styles.legendText}>Penuh (0 kg)</Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: "#F59E0B" }]} />
                  <Text style={styles.legendText}>Libur/Maint</Text>
                </View>
              </View>
            </View>

            <View style={styles.m3ActionsRow}>
              <TouchableOpacity onPress={() => setIsDatePickerOpen(false)} style={styles.m3CancelBtn}>
                <Text style={styles.m3CancelText}>Batal</Text>
              </TouchableOpacity>
              {(() => {
                const selectedDStr = `${calYear}-${String(calMonth + 1).padStart(2, "0")}-${String(selectedDay).padStart(2, "0")}`;
                const selAvail = monthAvailMap[selectedDStr];
                const isSelMaint = selAvail?.isMaintenance;
                const isSelFull = selAvail && (selAvail.isFull || (selAvail.remainingKg !== undefined && selAvail.remainingKg < 100));
                const isDisabled = isSelMaint || isSelFull;

                return (
                  <TouchableOpacity
                    style={[
                      styles.m3ActionBtnPrimary,
                      isDisabled && { backgroundColor: "#94A3B8" },
                    ]}
                    disabled={isDisabled}
                    onPress={() => {
                      if (isDisabled) {
                        Alert.alert(
                          "Jadwal Tidak Tersedia",
                          isSelMaint
                            ? "Tanggal yang dipilih dalam masa pemeliharaan PGE."
                            : "Kapasitas pada tanggal tersebut sudah penuh (0 kg). Silakan pilih tanggal lain yang bertanda hijau atau kuning."
                        );
                        return;
                      }
                      handleConfirmDate(selectedDay, calMonth, calYear);
                    }}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.m3OkText}>
                      {isSelFull ? "Jadwal Penuh" : isSelMaint ? "Pemeliharaan" : "Pilih Tanggal"}
                    </Text>
                  </TouchableOpacity>
                );
              })()}
            </View>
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
  centerContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: "#64748B",
  },
  notFoundText: {
    marginTop: 12,
    fontSize: 16,
    fontWeight: "700",
    color: "#0F172A",
  },
  backBtnSolid: {
    marginTop: 16,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: "#0D7A53",
    borderRadius: 8,
  },
  backBtnSolidText: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: Platform.OS === "ios" ? 52 : 14,
    paddingBottom: 14,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  backBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: "#F1F5F9",
  },
  topBarTitleBox: {
    flex: 1,
    marginLeft: 12,
  },
  topBarTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#0F172A",
  },
  topBarSubtitle: {
    fontSize: 11,
    color: "#64748B",
  },
  scrollContent: {
    flex: 1,
  },
  scrollInner: {
    padding: 16,
    paddingBottom: 60,
  },
  stepIndicator: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  stepItemActive: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    flexShrink: 0,
  },
  stepItemDone: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    flexShrink: 0,
  },
  stepItemInactive: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    flexShrink: 0,
  },
  stepDivider: {
    flex: 1,
    height: 1.5,
    backgroundColor: "#E2E8F0",
    marginHorizontal: 6,
  },
  stepDividerDone: {
    backgroundColor: "#0D7A53",
    height: 2,
  },
  stepNumberActive: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#0D7A53",
    alignItems: "center",
    justifyContent: "center",
  },
  stepNumberDone: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#0D7A53",
    alignItems: "center",
    justifyContent: "center",
  },
  stepNumberTextActive: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
    textAlign: "center",
    lineHeight: 22,
  },
  stepLabelActive: {
    fontSize: 11,
    fontWeight: "700",
    color: "#0D7A53",
  },
  stepLabelDone: {
    fontSize: 11,
    fontWeight: "700",
    color: "#0D7A53",
  },
  stepNumberInactive: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#E2E8F0",
    alignItems: "center",
    justifyContent: "center",
  },
  stepNumberTextInactive: {
    color: "#64748B",
    fontSize: 11,
    fontWeight: "700",
    textAlign: "center",
    lineHeight: 22,
  },
  stepLabelInactive: {
    fontSize: 11,
    color: "#64748B",
    fontWeight: "600",
  },
  cardSection: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
    paddingBottom: 8,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0F172A",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  inputGroup: {
    marginBottom: 12,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#334155",
    marginBottom: 6,
  },
  inputField: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: "#0F172A",
  },
  textArea: {
    height: 60,
    textAlignVertical: "top",
  },
  inputHelper: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 4,
  },
  dpCreditCard: {
    backgroundColor: "#FFFBEB",
    borderWidth: 1,
    borderColor: "#FDE68A",
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
  },
  dpCreditHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 6,
  },
  dpCreditIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#FEF3C7",
    alignItems: "center",
    justifyContent: "center",
  },
  dpCreditTitle: {
    fontSize: 11,
    fontWeight: "600",
    color: "#92400E",
  },
  dpCreditVal: {
    fontSize: 15,
    fontWeight: "800",
    color: "#B45309",
  },
  dpCreditDesc: {
    fontSize: 11,
    color: "#92400E",
    lineHeight: 16,
  },
  pricingSummaryCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#CBD5E1",
  },
  pricingSummaryHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
    paddingBottom: 8,
  },
  pricingSummaryTitle: {
    fontSize: 12,
    fontWeight: "800",
    color: "#0D7A53",
    letterSpacing: 0.5,
  },
  pricingRows: {
    gap: 8,
  },
  calcRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  calcRowTotal: {
    marginTop: 4,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  calcLabel: {
    fontSize: 12,
    color: "#64748B",
  },
  calcVal: {
    fontSize: 12,
    fontWeight: "600",
    color: "#0F172A",
  },
  calcLabelTotal: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0F172A",
  },
  calcValTotal: {
    fontSize: 14,
    fontWeight: "800",
    color: "#0F172A",
  },
  dividerDashed: {
    height: 1,
    borderStyle: "dashed",
    borderWidth: 0.5,
    borderColor: "#CBD5E1",
    marginVertical: 4,
  },
  calcRowHighlight: {
    backgroundColor: "#F0FDF4",
    padding: 10,
    borderRadius: 8,
    marginVertical: 4,
  },
  calcLabelHighlight: {
    fontSize: 12,
    fontWeight: "700",
    color: "#0D7A53",
  },
  calcValHighlight: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0D7A53",
  },
  calcLabelSmall: {
    fontSize: 11,
    color: "#94A3B8",
  },
  calcValSmall: {
    fontSize: 11,
    fontWeight: "600",
    color: "#64748B",
  },
  calcPlaceholder: {
    fontSize: 12,
    color: "#64748B",
    textAlign: "center",
    paddingVertical: 12,
  },
  btnSubmit: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#0D7A53",
    paddingVertical: 14,
    borderRadius: 12,
    shadowColor: "#0D7A53",
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  btnSubmitText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  btnDisabled: {
    backgroundColor: "#94A3B8",
  },
  facilityHighlightCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  facilityHighlightLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  facilityIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#ECFDF5",
    alignItems: "center",
    justifyContent: "center",
  },
  facilityHighlightThumb: {
    width: 54,
    height: 54,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  facilityHighlightCode: {
    fontSize: 10,
    fontWeight: "800",
    color: "#0D7A53",
    letterSpacing: 0.5,
  },
  facilityHighlightTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
    marginTop: 2,
  },
  facilityHighlightSub: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 2,
  },
  calculatorSectionHeader: {
    marginBottom: 16,
  },
  priorityPill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#FEF3C7",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 6,
  },
  priorityPillText: {
    fontSize: 9,
    fontWeight: "800",
    color: "#B45309",
    letterSpacing: 0.5,
  },
  calculatorMainTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
  },
  calculatorMainSubtitle: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
    lineHeight: 17,
  },
  volumeDisplayHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  volumeDisplaySmall: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1E293B",
  },
  volumeDisplayBadge: {
    backgroundColor: "#ECFDF5",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 6,
  },
  volumeDisplayBadgeText: {
    fontSize: 14,
    fontWeight: "800",
    color: "#0D7A53",
  },
  volumeInputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    marginBottom: 12,
  },
  errorInlineBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FECACA",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginTop: -4,
    marginBottom: 12,
  },
  errorInlineText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#DC2626",
    flex: 1,
    lineHeight: 15,
  },
  volumeInputPrefix: {
    fontSize: 12,
    color: "#64748B",
    marginRight: 8,
  },
  volumeInputField: {
    flex: 1,
    fontSize: 14,
    fontWeight: "700",
    color: "#0F172A",
    paddingVertical: 2,
  },
  volumeInputSuffix: {
    fontSize: 12,
    color: "#64748B",
    fontWeight: "600",
  },
  sliderTrackContainer: {
    marginBottom: 14,
  },
  sliderBaseTrack: {
    height: 36,
    justifyContent: "center",
    position: "relative",
  },
  sliderFillBar: {
    height: 8,
    borderRadius: 4,
    backgroundColor: "#0D7A53",
  },
  sliderThumb: {
    position: "absolute",
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    borderWidth: 3,
    borderColor: "#0D7A53",
    top: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  sliderScaleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
    marginBottom: 4,
  },
  scaleText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#475569",
  },
  quickChipsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  quickChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  quickChipActive: {
    backgroundColor: "#0D7A53",
    borderColor: "#0D7A53",
  },
  quickChipText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#475569",
  },
  quickChipTextActive: {
    color: "#FFFFFF",
  },
  btnPrimaryNext: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#0D7A53",
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 12,
    shadowColor: "#0D7A53",
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  btnPrimarySubtext: {
    fontSize: 10,
    fontWeight: "700",
    color: "rgba(255, 255, 255, 0.8)",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  btnPrimaryNextText: {
    fontSize: 15,
    fontWeight: "800",
    color: "#FFFFFF",
    marginTop: 2,
  },
  stepSummaryBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#ECFDF5",
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#A7F3D0",
  },
  stepSummaryTagRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginBottom: 2,
  },
  stepSummaryTag: {
    fontSize: 9,
    fontWeight: "800",
    color: "#0D7A53",
    letterSpacing: 0.5,
  },
  stepSummaryTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#065F46",
  },
  stepSummarySub: {
    fontSize: 11,
    color: "#047857",
    marginTop: 2,
  },
  btnEditVolume: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#A7F3D0",
  },
  btnEditVolumeText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#0D7A53",
  },
  step2ActionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 8,
    marginBottom: 24,
  },
  btnBackToCalc: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 16,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    borderWidth: 1.5,
    borderColor: "#CBD5E1",
  },
  btnBackToCalcText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0D7A53",
  },
  btnSubmitFinal: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#0D7A53",
    paddingHorizontal: 16,
    height: 48,
    borderRadius: 12,
    shadowColor: "#0D7A53",
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  btnSubmitFinalText: {
    fontSize: 13.5,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  datePickerInputBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  datePickerInputLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  datePickerIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#ECFDF5",
    alignItems: "center",
    justifyContent: "center",
  },
  datePickerInputText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0F172A",
  },
  datePickerInputSubtext: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 1,
  },
  datePickerBadge: {
    backgroundColor: "#ECFDF5",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#A7F3D0",
  },
  datePickerBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#0D7A53",
  },
  m3DatePickerOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.6)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  m3CalendarCard: {
    width: "100%",
    maxWidth: 340,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
  },
  m3HeaderSection: {
    backgroundColor: "#0D7A53",
    paddingHorizontal: 20,
    paddingVertical: 18,
  },
  m3SelectLabel: {
    fontSize: 10,
    fontWeight: "800",
    color: "rgba(255, 255, 255, 0.8)",
    letterSpacing: 0.8,
  },
  m3SelectedDateText: {
    fontSize: 20,
    fontWeight: "800",
    color: "#FFFFFF",
    marginTop: 4,
  },
  m3CalendarBody: {
    padding: 16,
  },
  m3MonthNavRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  m3MonthTitleText: {
    fontSize: 14,
    fontWeight: "800",
    color: "#0F172A",
  },
  navMonthBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#ECFDF5",
    alignItems: "center",
    justifyContent: "center",
  },
  dayHeadersRow: {
    flexDirection: "row",
    marginBottom: 8,
  },
  dayHeaderCell: {
    width: "14.28%",
    textAlign: "center",
    fontSize: 11,
    fontWeight: "700",
    color: "#64748B",
  },
  m3DaysGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  m3DayCellEmpty: {
    width: "14.28%",
    height: 38,
  },
  m3DayCell: {
    width: "14.28%",
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 19,
    marginVertical: 1,
  },
  m3DayCellSelected: {
    backgroundColor: "#0D7A53",
  },
  m3DayNumText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#1E293B",
  },
  m3DayNumTextSelected: {
    color: "#FFFFFF",
    fontWeight: "800",
  },
  m3ActionsRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  m3CancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  m3CancelText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#64748B",
  },
  m3ActionBtnPrimary: {
    backgroundColor: "#0D7A53",
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 8,
  },
  m3OkText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  availCard: {
    marginTop: 12,
    marginBottom: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  availCardSuccess: {
    backgroundColor: "#F0FDF4",
    borderColor: "#86EFAC",
  },
  availCardError: {
    backgroundColor: "#FEF2F2",
    borderColor: "#FECACA",
  },
  availLoadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 4,
  },
  availLoadingText: {
    fontSize: 12,
    color: "#64748B",
  },
  availHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 4,
  },
  availTitleSuccess: {
    fontSize: 13,
    fontWeight: "700",
    color: "#166534",
    flex: 1,
  },
  availTitleError: {
    fontSize: 13,
    fontWeight: "700",
    color: "#991B1B",
    flex: 1,
  },
  badgeAvailable: {
    backgroundColor: "#DCFCE7",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeAvailableText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#15803D",
  },
  badgeFull: {
    backgroundColor: "#FEE2E2",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeFullText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#B91C1C",
  },
  availDescSuccess: {
    fontSize: 12,
    color: "#14532D",
    lineHeight: 18,
  },
  availDescError: {
    fontSize: 12,
    color: "#7F1D1D",
    lineHeight: 18,
  },
  availSubText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#991B1B",
    marginTop: 4,
  },
  m3DayCellFull: {
    backgroundColor: "#FEE2E2",
  },
  m3DayCellMaint: {
    backgroundColor: "#FEF3C7",
  },
  m3DayNumTextFull: {
    color: "#DC2626",
    fontWeight: "700",
  },
  m3DayNumTextMaint: {
    color: "#D97706",
    fontWeight: "700",
  },
  dayStatusDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    marginTop: 2,
  },
  calendarDayStatusBanner: {
    marginTop: 10,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    alignItems: "center",
  },
  calendarDayStatusText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#334155",
  },
  calendarLegendRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginTop: 8,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  legendDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  legendText: {
    fontSize: 10,
    color: "#64748B",
  },
});

