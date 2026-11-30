import { SafeAreaView as ResponsiveSafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Platform,
  Switch,
  Image,
  Modal,
} from "react-native";
import {
  ArrowLeft,
  MapPin,
  Navigation,
  Bike,
  Car,
  Clock,
  Home,
  Briefcase,
  Bookmark,
  Banknote,
  Wallet,
  QrCode,
  Building2,
  Crosshair,
  ShieldCheck,
  AlertCircle,
  ChevronRight,
  ArrowRight,
  Sparkles,
  X,
  CreditCard,
} from "lucide-react-native";
import * as Location from "expo-location";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Nav, OrderItem } from "../../types";
import { AuthAccount } from "../auth/authTypes";
import { useRecycle } from "../../context/RecycleContext";
import { addCustomerOrder } from "./customerOrderStore";
import { getBottomSpace } from "../../utils/responsive";
import { SafeAreaBottomBar } from "../../components/SafeAreaBottomBar";
import {
  createRideBooking,
  estimateRideFareBreakdown,
  FareEstimateResult,
  RideLocation,
  RideOrderData,
  fetchActiveCustomerRide,
  cancelRide,
} from "../../services/rideService";
import { fetchDrivingRoute, RideRoute } from "../../services/routeService";
import { CustomerLocationPicker, CustomerLocationValue } from "../../components/CustomerLocationPicker";
import { getCurrentUserCoordinates } from "../../utils/geocoding";
import { NativeMapComponent } from "../../components/NativeMapComponent";
import { rp } from "../../utils/formatters";
import { DigitalPaymentModal } from "../../components/DigitalPaymentModal";
import { PaymentMethodType } from "../../services/paymentService";
import { validateKamojangRadius, validateServiceCoverage, MAX_SERVICE_RADIUS_KM } from "../../services/pricingPolicy";

const DEFAULT_COORDS = {
  pickup: {
    address: "Sekolah Vokasi IPB (Kampus SV), Jl. Kumbang No.14, Babakan, Kota Bogor",
    placeName: "Sekolah Vokasi IPB (Kampus SV)",
    latitude: -6.5888,
    longitude: 106.8068,
  },
  home: {
    address: "Jalan Sancang No.12, Babakan, Kota Bogor",
    placeName: "Rumah",
    latitude: -6.5925,
    longitude: 106.8075,
  },
  office: {
    address: "Mall Botani Square, Jl. Raya Pajajaran No.40, Tegallega, Kota Bogor",
    placeName: "Mall Botani Square",
    latitude: -6.6008,
    longitude: 106.8062,
  },
  saved: {
    address: "Kebun Raya Bogor, Jl. Ir. H. Juanda No.13, Kota Bogor",
    placeName: "Kebun Raya Bogor",
    latitude: -6.5976,
    longitude: 106.7995,
  },
};
const KAMOJANG_DEFAULT_COORDS = DEFAULT_COORDS;

interface CustomerRideScreenProps extends Nav {
  authAccount?: AuthAccount | null;
}

export const CustomerRideScreen: React.FC<CustomerRideScreenProps> = ({
  navigate,
  authAccount,
}) => {
  const insets = useSafeAreaInsets();
  // Pickup state initialized dynamically from cached user location or default location
  const [pickup, setPickup] = useState<RideLocation>(() => {
    if (Platform.OS === "web" && typeof window !== "undefined" && window.localStorage) {
      try {
        const saved = window.localStorage.getItem("GEOVERSE_USER_LOCATION");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed && typeof parsed.latitude === "number" && typeof parsed.longitude === "number") {
            const covCheck = validateServiceCoverage(parsed);
            if (covCheck.valid) {
              return {
                address: parsed.address || "Lokasi Saya",
                placeName: "Lokasi Saya",
                latitude: parsed.latitude,
                longitude: parsed.longitude,
              };
            }
          }
        }
      } catch {}
    }
    return {
      address: authAccount?.address || DEFAULT_COORDS.pickup.address,
      placeName: authAccount?.address ? "Lokasi Saya" : DEFAULT_COORDS.pickup.placeName,
      latitude: DEFAULT_COORDS.pickup.latitude,
      longitude: DEFAULT_COORDS.pickup.longitude,
    };
  });

  // Destination state
  const [destination, setDestination] = useState<RideLocation>({
    address: "",
    placeName: "",
    latitude: null,
    longitude: null,
  });

  // Vehicle selection (Motor is available, Car is coming soon)
  const [selectedVehicle, setSelectedVehicle] = useState<"MOTOR" | "CAR">("MOTOR");

  // Driver notes
  const [customerNote, setCustomerNote] = useState("");

  // Payment method state
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<PaymentMethodType | null>("CASH");
  const [methodPickerModalVisible, setMethodPickerModalVisible] = useState(false);
  const [tempDraftMethod, setTempDraftMethod] = useState<PaymentMethodType>("CASH");
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);
  const [createdOrderForPayment, setCreatedOrderForPayment] = useState<RideOrderData | null>(null);
  // Location Picker Modal state
  const [pickerTarget, setPickerTarget] = useState<"pickup" | "destination" | null>(null);
  const [locationPickerVisible, setLocationPickerVisible] = useState(false);

  // Loading states
  const [isLocating, setIsLocating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);
  const [activeRideOrder, setActiveRideOrder] = useState<RideOrderData | null>(null);

  // Backend Fare Breakdown State
  const [fareBreakdown, setFareBreakdown] = useState<FareEstimateResult | null>(null);
  const [isCalculatingFare, setIsCalculatingFare] = useState(false);
  const [fareError, setFareError] = useState("");

  // Road route state
  const [rideRoute, setRideRoute] = useState<RideRoute | null>(null);
  const [isCalculatingRoute, setIsCalculatingRoute] = useState(false);
  const [routeError, setRouteError] = useState("");
  const routeRequestRef = useRef(0);

  // Restore draft choices if guest just logged in or returned to ride screen
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const savedDraft = await AsyncStorage.getItem("GEOVERSE_RIDE_DRAFT_V1");
        if (savedDraft && mounted) {
          const parsed = JSON.parse(savedDraft);
          if (parsed.pickup?.address) setPickup(parsed.pickup);
          if (parsed.destination?.address) setDestination(parsed.destination);
          if (parsed.selectedVehicle) setSelectedVehicle(parsed.selectedVehicle);
          if (parsed.customerNote) setCustomerNote(parsed.customerNote);
          if (parsed.selectedPaymentMethod) setSelectedPaymentMethod(parsed.selectedPaymentMethod);
        }
      } catch {}
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Persist draft choices whenever user modifies ride selection
  useEffect(() => {
    try {
      const draft = {
        pickup,
        destination,
        selectedVehicle,
        customerNote,
        selectedPaymentMethod,
      };
      void AsyncStorage.setItem("GEOVERSE_RIDE_DRAFT_V1", JSON.stringify(draft));
    } catch {}
  }, [pickup, destination, selectedVehicle, customerNote, selectedPaymentMethod]);

  // Calculate an actual road route whenever both selected coordinates change.
  useEffect(() => {
    const hasCoordinates = (location: RideLocation) =>
      typeof location.latitude === "number" &&
      Number.isFinite(location.latitude) &&
      typeof location.longitude === "number" &&
      Number.isFinite(location.longitude);
    const hasAddresses = Boolean(pickup.address.trim() && destination.address.trim());
    const pickupPoint = hasCoordinates(pickup)
      ? { latitude: pickup.latitude as number, longitude: pickup.longitude as number }
      : null;
    const destinationPoint = hasCoordinates(destination)
      ? { latitude: destination.latitude as number, longitude: destination.longitude as number }
      : null;
    const requestId = routeRequestRef.current + 1;
    routeRequestRef.current = requestId;

    setRideRoute(null);
    setFareError("");
    setRouteError(
      hasAddresses && (!pickupPoint || !destinationPoint)
        ? "Pilih titik pickup dan tujuan dari peta agar rute dapat dihitung."
        : ""
    );

    if (!pickupPoint || !destinationPoint || !hasAddresses) {
      setIsCalculatingRoute(false);
      return;
    }
    if (
      pickupPoint.latitude === destinationPoint.latitude &&
      pickupPoint.longitude === destinationPoint.longitude
    ) {
      setIsCalculatingRoute(false);
      setRouteError("Pickup dan destination tidak boleh berada di titik yang sama.");
      return;
    }

    let active = true;
    setIsCalculatingRoute(true);

    const timer = setTimeout(async () => {
      try {
        const route = await fetchDrivingRoute(pickupPoint, destinationPoint);
        if (active && routeRequestRef.current === requestId) {
          setRideRoute(route);
          setRouteError("");
        }
      } catch (error) {
        console.warn("Driving route error:", error);
        if (active && routeRequestRef.current === requestId) {
          setRideRoute(null);
          setRouteError(
            error instanceof Error ? error.message : "Rute jalan tidak tersedia. Periksa koneksi atau pilih titik lain."
          );
        }
      } finally {
        if (active && routeRequestRef.current === requestId) setIsCalculatingRoute(false);
      }
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [pickup.address, pickup.latitude, pickup.longitude, destination.address, destination.latitude, destination.longitude]);

  // Request the backend fare using the road distance and duration.
  useEffect(() => {
    if (!rideRoute || !pickup.address.trim() || !destination.address.trim()) {
      setFareBreakdown(null);
      setFareError("");
      setIsCalculatingFare(false);
      return;
    }

    let active = true;
    setIsCalculatingFare(true);
    setFareBreakdown(null);
    setFareError("");

    const timer = setTimeout(async () => {
      try {
        const res = await estimateRideFareBreakdown({
          pickup: {
            latitude: pickup.latitude,
            longitude: pickup.longitude,
            address: pickup.address,
          },
          destination: {
            latitude: destination.latitude,
            longitude: destination.longitude,
            address: destination.address,
          },
          routeDistanceKm: rideRoute.distanceKm,
          routeDurationMinutes: rideRoute.durationMinutes,
          vehicleType: selectedVehicle === "CAR" ? "MOBIL" : "MOTOR",
        });

        if (!active) return;
        if (res.success && res.data) {
          setFareBreakdown(res.data);
        } else {
          setFareError(res.message || "Estimasi tarif tidak tersedia.");
        }
      } catch (error) {
        console.warn("Backend fare estimate error:", error);
        if (active) {
          setFareError("Estimasi tarif gagal dihitung. Periksa koneksi lalu coba lagi.");
        }
      } finally {
        if (active) setIsCalculatingFare(false);
      }
    }, 350);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [
    rideRoute,
    pickup.address,
    pickup.latitude,
    pickup.longitude,
    destination.address,
    destination.latitude,
    destination.longitude,
    selectedVehicle,
  ]);

  // Check if there is already an active ride order; if yes, offer to resume
  useEffect(() => {
    if (!authAccount?.id) return;
    let active = true;
    void fetchActiveCustomerRide(authAccount.id).then((res) => {
      if (!active) return;
      if (res.success && res.data) {
        setActiveRideOrder(res.data);
        Alert.alert(
          "Perjalanan Sedang Berjalan",
          `Anda memiliki perjalanan aktif (${res.data.status}). Buka pelacakan sekarang?`,
          [
            { text: "Tetap di sini", style: "cancel" },
            { text: "Buka Pelacakan", onPress: () => navigate("c_ride_tracking") },
          ]
        );
      } else {
        setActiveRideOrder(null);
      }
    });
    return () => {
      active = false;
    };
  }, [authAccount?.id]);

  // Auto-detect GPS location on screen mount (seluruh Indonesia)
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const userLoc = await getCurrentUserCoordinates();
        if (!active || !userLoc) return;
        const covCheck = validateServiceCoverage(userLoc);
        if (covCheck.valid) {
          setPickup({
            address: userLoc.address,
            placeName: userLoc.placeName || "Lokasi Saya",
            latitude: userLoc.latitude,
            longitude: userLoc.longitude,
          });
        }
      } catch (err) {
        console.warn("Auto-detect GPS error on mount:", err);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Request current GPS location for pickup
  const handleUseCurrentLocation = async () => {
    setIsLocating(true);
    try {
      const userLoc = await getCurrentUserCoordinates();
      if (!userLoc) {
        Alert.alert(
          "Izin Lokasi Diperlukan",
          "Aktifkan izin GPS pada perangkat atau browser Anda untuk mendeteksi posisi penjemputan secara otomatis."
        );
        return;
      }

      setPickup({
        address: userLoc.address,
        placeName: userLoc.placeName || "Lokasi Terdeteksi",
        latitude: userLoc.latitude,
        longitude: userLoc.longitude,
      });
    } catch (err) {
      console.error("Location error:", err);
      Alert.alert("Lokasi Gagal Dibaca", "Tidak dapat membaca GPS saat ini. Silakan tentukan manual.");
    } finally {
      setIsLocating(false);
    }
  };

  // Open Location Picker for pickup or destination
  const openLocationPicker = (target: "pickup" | "destination") => {
    setPickerTarget(target);
    setLocationPickerVisible(true);
  };

  const handleLocationConfirmed = (val: CustomerLocationValue) => {
    const loc: RideLocation = {
      address: val.detectedAddress || `${val.latitude.toFixed(4)}, ${val.longitude.toFixed(4)}`,
      placeName: val.placeName || (pickerTarget === "pickup" ? "Lokasi Jemput" : "Tujuan Perjalanan"),
      latitude: val.latitude,
      longitude: val.longitude,
    };

    if (pickerTarget === "pickup") {
      setPickup(loc);
    } else {
      setDestination(loc);
    }
    setLocationPickerVisible(false);
    setPickerTarget(null);
  };

  // Quick Location buttons with valid coordinates
  const handleSelectQuickLocation = (type: "home" | "office" | "saved") => {
    if (type === "home") {
      setDestination({
        address: authAccount?.address || KAMOJANG_DEFAULT_COORDS.home.address,
        placeName: "Rumah",
        latitude: KAMOJANG_DEFAULT_COORDS.home.latitude,
        longitude: KAMOJANG_DEFAULT_COORDS.home.longitude,
      });
    } else if (type === "office") {
      setDestination({
        address: KAMOJANG_DEFAULT_COORDS.office.address,
        placeName: KAMOJANG_DEFAULT_COORDS.office.placeName,
        latitude: KAMOJANG_DEFAULT_COORDS.office.latitude,
        longitude: KAMOJANG_DEFAULT_COORDS.office.longitude,
      });
    } else {
      setDestination({
        address: KAMOJANG_DEFAULT_COORDS.saved.address,
        placeName: KAMOJANG_DEFAULT_COORDS.saved.placeName,
        latitude: KAMOJANG_DEFAULT_COORDS.saved.latitude,
        longitude: KAMOJANG_DEFAULT_COORDS.saved.longitude,
      });
    }
  };

  // Route metrics come only from the road-routing response.
  const calculatedDistance = useMemo(() => rideRoute?.distanceKm || 0, [rideRoute]);
  const estimatedDuration = useMemo(() => rideRoute?.durationMinutes || 0, [rideRoute]);

  const { wallet } = useRecycle();
  const isGuest = !authAccount || !authAccount.token || (authAccount as any).isGuest;
  const userPoints = isGuest ? 0 : (wallet?.balancePoint || 0);
  const [usePoints, setUsePoints] = useState(false);

  const rawEstimatedFare = useMemo(() => fareBreakdown?.estimatedFare || 0, [fareBreakdown?.estimatedFare]);
  // 100 Point = Rp 1
  const pointsNeededToCoverFare = Math.ceil(rawEstimatedFare * 100);
  const maxPointsUsable = Math.min(userPoints, pointsNeededToCoverFare);
  const pointDiscount = usePoints ? Math.floor(maxPointsUsable * 0.01) : 0;
  const pointsToDebit = usePoints ? maxPointsUsable : 0;
  const finalPayableFare = Math.max(0, rawEstimatedFare - pointDiscount);
  const estimatedFare = finalPayableFare;

  const hasPickupCoordinates =
    typeof pickup.latitude === "number" &&
    Number.isFinite(pickup.latitude) &&
    typeof pickup.longitude === "number" &&
    Number.isFinite(pickup.longitude);
  const hasDestinationCoordinates =
    typeof destination.latitude === "number" &&
    Number.isFinite(destination.latitude) &&
    typeof destination.longitude === "number" &&
    Number.isFinite(destination.longitude);

  const sameAddress =
    pickup.address.trim().toLowerCase() === destination.address.trim().toLowerCase();
  const sameCoordinates =
    hasPickupCoordinates &&
    hasDestinationCoordinates &&
    pickup.latitude === destination.latitude &&
    pickup.longitude === destination.longitude;

  const canOrder = Boolean(
    !activeRideOrder &&
      pickup.address.trim() &&
      destination.address.trim() &&
      !sameAddress &&
      !sameCoordinates &&
      hasPickupCoordinates &&
      hasDestinationCoordinates &&
      rideRoute &&
      !isCalculatingRoute &&
      !routeError &&
      fareBreakdown &&
      !isCalculatingFare &&
      !fareError &&
      selectedVehicle === "MOTOR" &&
      !isSubmitting
  );

  const rideMarkers = useMemo(() => {
    const markers: Array<{
      id: string;
      coordinate: { latitude: number; longitude: number };
      title: string;
      pinColor: string;
      type: "pickup" | "dropoff";
    }> = [];

    if (hasPickupCoordinates) {
      markers.push({
        id: "pickup",
        coordinate: { latitude: pickup.latitude as number, longitude: pickup.longitude as number },
        title: "Lokasi Penjemputan",
        pinColor: "#16A34A",
        type: "pickup",
      });
    }
    if (hasDestinationCoordinates) {
      markers.push({
        id: "destination",
        coordinate: { latitude: destination.latitude as number, longitude: destination.longitude as number },
        title: "Tujuan Perjalanan",
        pinColor: "#DC2626",
        type: "dropoff",
      });
    }
    return markers;
  }, [
    hasPickupCoordinates,
    pickup.latitude,
    pickup.longitude,
    hasDestinationCoordinates,
    destination.latitude,
    destination.longitude,
  ]);
  const pickerLocation = pickerTarget === "destination" ? destination : pickup;
  const pickerInitialLocation =
    typeof pickerLocation.latitude === "number" && typeof pickerLocation.longitude === "number"
      ? {
          latitude: pickerLocation.latitude,
          longitude: pickerLocation.longitude,
          detectedAddress: pickerLocation.address,
          placeName: pickerLocation.placeName,
        }
      : undefined;

  // Submit Order
  const handleOrderRide = async () => {
    if (isSubmittingRef.current || isSubmitting) return;

    if (!authAccount?.id) {
      Alert.alert(
        "Masuk ke Akun Diperlukan",
        "Silakan masuk ke akun GEOVERSE Anda untuk memesan perjalanan Geo-Ride dan terhubung dengan driver.",
        [
          { text: "Batal", style: "cancel" },
          {
            text: "Masuk Sekarang",
            onPress: () =>
              navigate("login", {
                targetScreen: "c_ride",
                reason: "Masuk ke akun GEOVERSE untuk memesan layanan perjalanan Geo-Ride.",
              }),
          },
        ]
      );
      return;
    }

    if (activeRideOrder) {
      Alert.alert(
        "Perjalanan Aktif Ditemukan",
        "Anda masih memiliki perjalanan aktif yang sedang berlangsung. Selesaikan atau batalkan perjalanan sebelumnya terlebih dahulu.",
        [{ text: "Buka Pelacakan", onPress: () => navigate("c_ride_tracking") }]
      );
      return;
    }

    if (!pickup.address.trim()) {
      Alert.alert("Lokasi Penjemputan Kosong", "Silakan tentukan lokasi penjemputan.");
      return;
    }
    if (!destination.address.trim()) {
      Alert.alert("Lokasi Tujuan Belum Dipilih", "Silakan tentukan lokasi tujuan perjalanan Anda.", [
        { text: "Pilih Tujuan Sekarang", onPress: () => openLocationPicker("destination") },
        { text: "Batal", style: "cancel" },
      ]);
      return;
    }
    if (selectedVehicle === "CAR") {
      Alert.alert("Kanyaah Car Belum Tersedia", "Layanan Kanyaah Car sedang dalam proses pengembangan.");
      return;
    }
    if (!hasPickupCoordinates || !hasDestinationCoordinates) {
      Alert.alert("Titik Lokasi Belum Lengkap", "Pilih pickup dan tujuan melalui peta agar koordinatnya valid.");
      return;
    }
    if (sameCoordinates) {
      Alert.alert("Lokasi Tidak Valid", "Pickup dan destination tidak boleh berada di titik yang sama.");
      return;
    }
    if (isCalculatingRoute) {
      Alert.alert("Rute Sedang Dihitung", "Tunggu sampai rute jalan selesai dihitung.");
      return;
    }
    if (!rideRoute || routeError) {
      Alert.alert("Rute Tidak Tersedia", routeError || "Rute jalan belum berhasil ditemukan.");
      return;
    }
    if (!fareBreakdown || isCalculatingFare || fareError) {
      Alert.alert("Tarif Belum Tersedia", fareError || "Tunggu sampai estimasi tarif selesai dihitung.");
      return;
    }
    if (sameAddress) {
      Alert.alert("Alamat Tidak Valid", "Lokasi penjemputan dan tujuan tidak boleh sama.");
      return;
    }
    if (!selectedPaymentMethod && finalPayableFare > 0) {
      Alert.alert(
        "Metode Pembayaran Belum Dipilih",
        "Silakan pilih metode pembayaran terlebih dahulu sebelum melanjutkan pemesanan dan pembayaran.",
        [
          {
            text: "Pilih Metode Pembayaran",
            onPress: () => {
              setTempDraftMethod("CASH");
              setMethodPickerModalVisible(true);
            },
          },
          { text: "Batal", style: "cancel" },
        ]
      );
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    try {
      const idempotencyKey = `ride_${authAccount?.id || "guest"}_${Date.now()}`;
      const res = await createRideBooking({
        customerId: authAccount?.id,
        customerName: authAccount?.name,
        customerPhone: authAccount?.phone,
        pickup,
        destination,
        customerNote: customerNote.trim(),
        vehicleType: "MOTOR",
        paymentMethod: finalPayableFare === 0 ? "GEOVERSE_POINT" : (selectedPaymentMethod || "CASH"),
        pointsUsed: pointsToDebit,
        pointDiscount,
        estimatedDistance: calculatedDistance,
        estimatedDuration,
        routeDistanceKm: rideRoute.distanceKm,
        routeDurationMinutes: rideRoute.durationMinutes,
        estimatedFare: rawEstimatedFare,
        idempotencyKey,
      });

      if (!res.success || !res.data) {
        Alert.alert("Gagal Membuat Pesanan", res.message || "Silakan periksa koneksi lalu coba lagi.");
        return;
      }

      // Success -> Save targeted ID and go to tracking (or payment modal first if digital)
      if (res.data._id) {
        await AsyncStorage.setItem("selected_ride_tracking_id", String(res.data._id));
      }

      // Save to customer order store immediately so it appears in "Pesanan" (tab 3)
      const rideOrderItem: OrderItem = {
        id: String(res.data._id),
        orderCode: res.data.orderCode || `#RNG-RIDE-${String(res.data._id).slice(-8).toUpperCase()}`,
        type: "Kanyaah Ride",
        iconName: "Bike",
        color: "#16A34A",
        item: "Kanyaah Ride",
        detail: `${res.data.pickup?.address || pickup.address} → ${res.data.destination?.address || destination.address}`,
        status: "Mencari Driver",
        statusColor: "orange",
        date: "Baru Saja",
        createdAt: res.data.createdAt || new Date().toISOString(),
        total: res.data.totalAmount || res.data.estimatedFare || finalPayableFare,
        paymentMethod: res.data.paymentMethod || selectedPaymentMethod || "CASH",
        paymentStatus: res.data.paymentStatus || (finalPayableFare === 0 ? "Lunas" : "Menunggu Pembayaran"),
        pickup: (res.data.pickup || pickup) ? {
          address: (res.data.pickup || pickup).address,
          latitude: (res.data.pickup || pickup).latitude ?? undefined,
          longitude: (res.data.pickup || pickup).longitude ?? undefined,
          placeName: (res.data.pickup || pickup).placeName,
        } : undefined,
        destination: (res.data.destination || destination) ? {
          address: (res.data.destination || destination).address,
          latitude: (res.data.destination || destination).latitude ?? undefined,
          longitude: (res.data.destination || destination).longitude ?? undefined,
          placeName: (res.data.destination || destination).placeName,
        } : undefined,
        rawOrder: res.data,
      };
      addCustomerOrder(rideOrderItem);

      // Clear saved draft once order is created successfully
      void AsyncStorage.removeItem("GEOVERSE_RIDE_DRAFT_V1");

      if (selectedPaymentMethod === "CASH" || finalPayableFare === 0) {
        navigate("c_ride_tracking");
      } else {
        setCreatedOrderForPayment(res.data);
        setPaymentModalVisible(true);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Gagal menghubungkan ke server.";
      Alert.alert("Terjadi Kesalahan", message);
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <ResponsiveSafeAreaView style={styles.container}>
      {/* Top Header */}
      <View style={styles.topHeader}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigate("c_home")}
          activeOpacity={0.7}
        >
          <ArrowLeft size={20} color="#0F172A" />
        </TouchableOpacity>
        <View style={styles.headerTitles}>
          <Text style={styles.headerTitle}>Geo-Ride</Text>
          <Text style={styles.headerSub}>Mau pergi ke mana?</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Banner Supporting Text */}
        <View style={styles.bannerBox}>
          <View style={[styles.bannerIconBox, { backgroundColor: "transparent" }]}>
            <Image
              source={require("../../../assets/kanyaah-ride.png")}
              style={{ width: 44, height: 44, borderRadius: 12 }}
              resizeMode="contain"
            />
          </View>
          <View style={styles.bannerTextWrap}>
            <Text style={styles.bannerTitle}>Geo-Ride</Text>
            <Text style={styles.bannerSub}>Perjalanan nyaman bersama GEOVERSE.</Text>
          </View>
        </View>

        {/* Active Trip Alert Banner */}
        {Boolean(activeRideOrder) && (
          <View
            style={{
              backgroundColor: "#EFF6FF",
              borderColor: "#3B82F6",
              borderWidth: 1,
              borderRadius: 14,
              padding: 14,
              marginBottom: 16,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <View style={{ flex: 1, marginRight: 10 }}>
                <Text style={{ fontSize: 13, fontWeight: "700", color: "#1D4ED8" }}>
                  Perjalanan Aktif Sedang Berlangsung
                </Text>
                <Text style={{ fontSize: 11, color: "#2563EB", marginTop: 2 }}>
                  Status: {activeRideOrder?.status}. Selesaikan atau batalkan untuk memesan baru.
                </Text>
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                {activeRideOrder && ["SEARCHING_DRIVER", "DRIVER_ASSIGNED", "DRIVER_ON_THE_WAY", "DRIVER_ARRIVED"].includes(activeRideOrder.status) && (
                  <TouchableOpacity
                    style={[
                      {
                        backgroundColor: "#FEE2E2",
                        paddingHorizontal: 10,
                        paddingVertical: 7,
                        borderRadius: 8,
                        borderWidth: 1,
                        borderColor: "#FCA5A5",
                      },
                      Platform.OS === "web" && ({ cursor: "pointer" } as any),
                    ]}
                    onPress={async () => {
                      if (!activeRideOrder) return;
                      
                      const orderTargetId = activeRideOrder._id || (activeRideOrder as any).orderCode;
                      await cancelRide(orderTargetId, "Dibatalkan oleh pelanggan");
                      setActiveRideOrder(null);
                      await AsyncStorage.removeItem("selected_ride_tracking_id").catch(() => {});
                      Alert.alert("Pesanan Dibatalkan", "Pesanan sebelumnya telah dibatalkan. Anda dapat memesan kembali sekarang.");
                    }}
                    activeOpacity={0.8}
                  >
                    <Text style={{ fontSize: 11, fontWeight: "700", color: "#DC2626" }}>Batalkan</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  style={{
                    backgroundColor: "#2563EB",
                    paddingHorizontal: 12,
                    paddingVertical: 7,
                    borderRadius: 8,
                  }}
                  onPress={async () => {
                    if (activeRideOrder?._id) {
                      await AsyncStorage.setItem("selected_ride_tracking_id", String(activeRideOrder._id));
                    }
                    navigate("c_ride_tracking");
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={{ fontSize: 11, fontWeight: "700", color: "#FFFFFF" }}>Lacak</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}

        {/* Location Card */}
        <View style={styles.card}>
          <Text style={styles.cardSectionLabel}>RUTE PERJALANAN</Text>

          {/* Pickup Field */}
          <View style={styles.locationInputRow}>
            <View style={styles.pinIndicatorCol}>
              <View style={[styles.dotCircle, { backgroundColor: "#1B7A4E" }]} />
              <View style={styles.dottedLine} />
              <View style={[styles.dotCircle, { backgroundColor: "#EA580C" }]} />
            </View>

            <View style={styles.inputsCol}>
              {/* Pickup */}
              <View style={styles.inputGroup}>
                <View style={styles.inputHeaderRow}>
                  <Text style={styles.fieldLabel}>Lokasi Penjemputan</Text>
                  <TouchableOpacity
                    style={styles.detectLocationBtn}
                    onPress={handleUseCurrentLocation}
                    disabled={isLocating}
                  >
                    {isLocating ? (
                      <ActivityIndicator size="small" color="#1B7A4E" />
                    ) : (
                      <>
                        <Crosshair size={13} color="#1B7A4E" />
                        <Text style={styles.detectLocationText}>Lokasi saya saat ini</Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
                <TouchableOpacity
                  style={styles.inputBox}
                  onPress={() => openLocationPicker("pickup")}
                  activeOpacity={0.8}
                >
                  <MapPin size={16} color="#1B7A4E" />
                  <View style={{ flex: 1, justifyContent: "center" }}>
                    {pickup.placeName && pickup.placeName !== "Lokasi Jemput" && pickup.placeName !== pickup.address ? (
                      <Text style={{ fontSize: 12.5, fontWeight: "700", color: "#0F172A" }} numberOfLines={1}>
                        {pickup.placeName}
                      </Text>
                    ) : null}
                    <Text
                      style={[
                        styles.textInput,
                        !pickup.address && { color: "#94A3B8" },
                        pickup.placeName && pickup.placeName !== "Lokasi Jemput" && pickup.placeName !== pickup.address && { fontSize: 11, color: "#64748B", fontWeight: "400" },
                      ]}
                      numberOfLines={1}
                    >
                      {pickup.address || "Tentukan lokasi penjemputan"}
                    </Text>
                  </View>
                  <View style={styles.mapPinActionBtn}>
                    <Text style={styles.mapPinActionText}>Ubah</Text>
                  </View>
                </TouchableOpacity>
              </View>

              {/* Destination */}
              <View style={styles.inputGroup}>
                <Text style={styles.fieldLabel}>Mau pergi ke mana?</Text>
                <TouchableOpacity
                  style={[styles.inputBox, !destination.address && styles.inputBoxHighlight]}
                  onPress={() => openLocationPicker("destination")}
                  activeOpacity={0.8}
                >
                  <Navigation size={16} color="#EA580C" />
                  <View style={{ flex: 1, justifyContent: "center" }}>
                    {destination.placeName && destination.placeName !== "Tujuan Perjalanan" && destination.placeName !== destination.address ? (
                      <Text style={{ fontSize: 12.5, fontWeight: "700", color: "#0F172A" }} numberOfLines={1}>
                        {destination.placeName}
                      </Text>
                    ) : null}
                    <Text
                      style={[
                        styles.textInput,
                        !destination.address && { color: "#94A3B8" },
                        destination.placeName && destination.placeName !== "Tujuan Perjalanan" && destination.placeName !== destination.address && { fontSize: 11, color: "#64748B", fontWeight: "400" },
                      ]}
                      numberOfLines={1}
                    >
                      {destination.address || "Pilih lokasi tujuan di peta / cari alamat..."}
                    </Text>
                  </View>
                  <View style={styles.mapPinActionBtn}>
                    <Text style={styles.mapPinActionText}>Peta</Text>
                  </View>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* Quick Locations */}
          <View style={styles.quickLocationsSection}>
            <Text style={styles.quickLocationTitle}>Lokasi Cepat</Text>
            <View style={styles.quickLocationsRow}>
              <TouchableOpacity
                style={styles.quickLocationBtn}
                onPress={() => handleSelectQuickLocation("home")}
                activeOpacity={0.7}
              >
                <Home size={15} color="#1B7A4E" />
                <Text style={styles.quickLocationLabel}>Rumah</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.quickLocationBtn}
                onPress={() => handleSelectQuickLocation("office")}
                activeOpacity={0.7}
              >
                <Briefcase size={15} color="#0284C7" />
                <Text style={styles.quickLocationLabel}>Kantor</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.quickLocationBtn}
                onPress={() => handleSelectQuickLocation("saved")}
                activeOpacity={0.7}
              >
                <Bookmark size={15} color="#9333EA" />
                <Text style={styles.quickLocationLabel}>Tersimpan</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Map Preview with selected markers and the routed road geometry */}
        <View style={styles.mapPreviewWrapper}>
          <NativeMapComponent
            region={
              hasPickupCoordinates
                ? {
                    latitude: pickup.latitude as number,
                    longitude: pickup.longitude as number,
                    latitudeDelta: 0.02,
                    longitudeDelta: 0.02,
                  }
                : undefined
            }
            markers={rideMarkers}
            routeCoordinates={rideRoute?.coordinates}
            routeColor="#16A34A"
            fitToRoute={Boolean(rideRoute)}
            showRouteLine={Boolean(rideRoute)}
            style={styles.mapPreviewFrame}
          />
          <View style={styles.mapBadge}>
            {isCalculatingRoute ? (
              <View style={styles.mapBadgeRow}>
                <ActivityIndicator size="small" color="#FFFFFF" />
                <Text style={styles.mapBadgeText}>Menghitung rute...</Text>
              </View>
            ) : (
              <Text style={styles.mapBadgeText}>
                {rideRoute ? `${calculatedDistance.toFixed(1)} km · ${estimatedDuration} mnt` : "Pilih tujuan di peta"}
              </Text>
            )}
          </View>
        </View>
        {Boolean(routeError) && (
          <View style={styles.routeStatusError}>
            <AlertCircle size={16} color="#B91C1C" />
            <Text style={styles.routeStatusText}>{routeError}</Text>
          </View>
        )}
        {Boolean(fareError) && (
          <View style={styles.routeStatusError}>
            <AlertCircle size={16} color="#B91C1C" />
            <Text style={styles.routeStatusText}>{fareError}</Text>
          </View>
        )}

        {/* Section: Pilih Kendaraan */}
        <View style={styles.card}>
          <Text style={styles.cardSectionLabel}>PILIH KENDARAAN</Text>

          {/* Vehicle 1: Kanyaah Motor (AVAILABLE) */}
          <TouchableOpacity
            style={[
              styles.vehicleOptionCard,
              selectedVehicle === "MOTOR" && styles.vehicleOptionCardActive,
            ]}
            onPress={() => setSelectedVehicle("MOTOR")}
            activeOpacity={0.8}
          >
            <View style={[styles.vehicleIconBg, { backgroundColor: "#E8F5EE" }]}>
              <Image
                source={require("../../../assets/kanyaah-ride.png")}
                style={{ width: 38, height: 38, borderRadius: 10 }}
                resizeMode="contain"
              />
            </View>

            <View style={styles.vehicleInfoCol}>
              <View style={styles.vehicleTitleRow}>
                <Text style={styles.vehicleTitle}>Kanyaah Motor</Text>
                <View style={styles.availableBadge}>
                  <Text style={styles.availableBadgeText}>AVAILABLE</Text>
                </View>
              </View>
              <Text style={styles.vehicleDesc}>Cepat & praktis</Text>
              <View style={styles.vehicleMetricsRow}>
                <Clock size={12} color="#64748B" />
                <Text style={styles.vehicleMetricText}>
                  Tiba ~3-5 mnt · Perjalanan {estimatedDuration > 0 ? `${estimatedDuration} mnt` : "Pilih rute"}
                </Text>
              </View>
            </View>

            <View style={styles.vehiclePriceCol}>
              {estimatedFare > 0 ? (
                <Text style={styles.vehiclePriceText}>{rp(estimatedFare)}</Text>
              ) : (
                <Text style={styles.vehiclePricePlaceholder}>Rp 9.500</Text>
              )}
            </View>
          </TouchableOpacity>
        </View>

        {/* Section: Catatan Untuk Driver */}
        <View style={styles.card}>
          <Text style={styles.cardSectionLabel}>CATATAN UNTUK DRIVER (OPSIONAL)</Text>
          <View style={styles.noteInputBox}>
            <TextInput
              style={styles.noteTextInput}
              placeholder="Contoh: tunggu di depan gerbang / warna jaket hitam"
              placeholderTextColor="#94A3B8"
              value={customerNote}
              onChangeText={setCustomerNote}
              maxLength={150}
            />
            <Text style={styles.charCount}>{customerNote.length}/150</Text>
          </View>
        </View>

        {/* Section: Tukar GEOVERSE Point */}
        <View style={styles.card}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flex: 1, marginRight: 8 }}>
              <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: "#FEF3C7", alignItems: "center", justifyContent: "center" }}>
                <Sparkles size={18} color="#D97706" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 13, fontWeight: "700", color: "#0F172A" }}>Tukar GEOVERSE Point</Text>
                <Text style={{ fontSize: 11, color: "#64748B", marginTop: 2 }}>
                  Saldo: {userPoints.toLocaleString("id-ID")} Pts {maxPointsUsable > 0 ? `(Hemat ${rp(Math.floor(maxPointsUsable * 0.01))} dg ${maxPointsUsable.toLocaleString("id-ID")} Pts)` : "(100 Poin = Rp 1)"}
                </Text>
              </View>
            </View>

            <Switch
              value={usePoints}
              onValueChange={(val) => {
                if (val && userPoints <= 0) {
                  Alert.alert("Point Kosong", "Setor sampah di Kanyaah Recycle untuk mengumpulkan Point!");
                  return;
                }
                setUsePoints(val);
              }}
              trackColor={{ false: "#E2E8F0", true: "#DCFCE7" }}
              thumbColor={usePoints ? "#16A34A" : "#94A3B8"}
            />
          </View>
        </View>

        {/* Section: Metode Pembayaran */}
        <View style={styles.card}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={styles.cardSectionLabel}>METODE PEMBAYARAN</Text>
            <TouchableOpacity
              onPress={() => {
                setTempDraftMethod(selectedPaymentMethod || "CASH");
                setMethodPickerModalVisible(true);
              }}
              activeOpacity={0.7}
              testID="btn-ubah-metode"
              accessibilityLabel="Ubah Metode"
            >
              <Text style={{ fontSize: 12, fontWeight: "700", color: "#1B7A4E" }}>Ubah Metode</Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity
            style={styles.paymentMethodRow}
            onPress={() => {
              setTempDraftMethod(selectedPaymentMethod || "CASH");
              setMethodPickerModalVisible(true);
            }}
            activeOpacity={0.8}
            testID="card-metode-pembayaran"
            accessibilityLabel="Pilih Metode Pembayaran"
          >
            <View
              style={[
                styles.paymentMethodIconBg,
                {
                  backgroundColor: !selectedPaymentMethod
                    ? "#F1F5F9"
                    : selectedPaymentMethod === "QRIS"
                    ? "#FFE4E6"
                    : selectedPaymentMethod === "CASH"
                    ? "#E8F5EE"
                    : "#E0F2FE",
                },
              ]}
            >
              {!selectedPaymentMethod ? (
                <CreditCard size={20} color="#64748B" />
              ) : selectedPaymentMethod === "QRIS" ? (
                <QrCode size={20} color="#E11D48" />
              ) : selectedPaymentMethod === "CASH" ? (
                <Banknote size={20} color="#1B7A4E" />
              ) : selectedPaymentMethod.endsWith("_VA") ? (
                <Building2 size={20} color="#0060AF" />
              ) : (
                <Wallet size={20} color="#0284C7" />
              )}
            </View>
            <View style={styles.paymentMethodBody}>
              <Text style={styles.paymentMethodTitle}>
                {!selectedPaymentMethod
                  ? "Pilih Metode Pembayaran"
                  : selectedPaymentMethod === "CASH"
                  ? "Bayar Tunai (COD)"
                  : selectedPaymentMethod === "QRIS"
                  ? "QRIS Nasional"
                  : selectedPaymentMethod.endsWith("_VA")
                  ? `Bank Transfer (${selectedPaymentMethod.replace("_VA", "")})`
                  : `E-Wallet ${selectedPaymentMethod}`}
              </Text>
              <Text style={styles.paymentMethodSub}>
                {!selectedPaymentMethod
                  ? "Ketuk untuk memilih metode pembayaran"
                  : selectedPaymentMethod === "CASH"
                  ? "Bayar langsung ke driver setelah perjalanan"
                  : "Pembayaran digital instan & otomatis terverifikasi"}
              </Text>
            </View>
            <View
              style={[
                styles.paymentMethodBadge,
                !selectedPaymentMethod && { backgroundColor: "#F1F5F9" },
              ]}
            >
              <Text
                style={[
                  styles.paymentMethodBadgeText,
                  !selectedPaymentMethod && { color: "#64748B" },
                ]}
              >
                {!selectedPaymentMethod ? "Pilih" : selectedPaymentMethod === "CASH" ? "Tunai" : "Digital"}
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Section: Ringkasan Perjalanan */}
        {destination.address.trim().length > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardSectionLabel}>RINGKASAN PERJALANAN</Text>

            <View style={styles.summaryRoute}>
              <View style={styles.summaryPoint}>
                <Text style={styles.summaryPointLabel}>Penjemputan</Text>
                <Text style={styles.summaryPointText}>{pickup.address}</Text>
              </View>

              <View style={styles.summaryArrow}>
                <ChevronRight size={16} color="#94A3B8" style={{ transform: [{ rotate: "90deg" }] }} />
              </View>

              <View style={styles.summaryPoint}>
                <Text style={styles.summaryPointLabel}>Tujuan</Text>
                <Text style={styles.summaryPointText}>{destination.address}</Text>
              </View>
            </View>

            <View style={styles.summaryDivider} />

            <View style={styles.summaryDetailsGrid}>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Kendaraan</Text>
                <Text style={styles.summaryVal}>Kanyaah Motor</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Jarak</Text>
                <Text style={styles.summaryVal}>
                  {rideRoute ? `${calculatedDistance.toFixed(1)} km` : "Menunggu rute"}
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Estimasi Waktu</Text>
                <Text style={styles.summaryVal}>
                  {rideRoute ? `${estimatedDuration} menit` : "Menunggu rute"}
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Metode Bayar</Text>
                <Text style={styles.summaryVal}>
                  {finalPayableFare === 0
                    ? "GEOVERSE Point (100%)"
                    : !selectedPaymentMethod
                    ? "Belum dipilih"
                    : selectedPaymentMethod === "CASH"
                    ? "Bayar Tunai"
                    : selectedPaymentMethod === "QRIS"
                    ? "QRIS Nasional"
                    : selectedPaymentMethod.endsWith("_VA")
                    ? `Bank Transfer (${selectedPaymentMethod.replace("_VA", "")})`
                    : `E-Wallet ${selectedPaymentMethod}`}
                </Text>
              </View>
              {/* Transparent backend fare breakdown */}
              {fareBreakdown && (
                <View style={styles.fareBreakdownBox}>
                  <Text style={styles.fareBreakdownHeader}>RINCIAN TARIF TRANSPARAN</Text>
                  <View style={styles.fareBreakdownRow}>
                    <Text style={styles.fareBreakdownLabel}>
                      {calculatedDistance < 4
                        ? `Tarif Jarak (< 4 km · Minimal Rp9.500)`
                        : `Tarif Jarak (${calculatedDistance.toFixed(1)} km × Rp2.500)`}
                    </Text>
                    <Text style={styles.fareBreakdownVal}>{rp(fareBreakdown.distanceFare || 9500)}</Text>
                  </View>
                  {fareBreakdown.timeFare > 0 && (
                    <View style={styles.fareBreakdownRow}>
                      <Text style={styles.fareBreakdownLabel}>Estimasi Waktu ({estimatedDuration} mnt)</Text>
                      <Text style={styles.fareBreakdownVal}>{rp(fareBreakdown.timeFare)}</Text>
                    </View>
                  )}
                  <View style={styles.fareBreakdownRow}>
                    <Text style={styles.fareBreakdownLabel}>Biaya Layanan Platform</Text>
                    <Text style={styles.fareBreakdownVal}>{rp(fareBreakdown.serviceFee || 2000)}</Text>
                  </View>
                  {fareBreakdown.discount > 0 && (
                    <View style={styles.fareBreakdownRow}>
                      <Text style={[styles.fareBreakdownLabel, { color: "#15803D" }]}>Diskon Promo</Text>
                      <Text style={[styles.fareBreakdownVal, { color: "#15803D", fontWeight: "700" }]}>-{rp(fareBreakdown.discount)}</Text>
                    </View>
                  )}
                  {pointDiscount > 0 && (
                    <View style={styles.fareBreakdownRow}>
                      <Text style={[styles.fareBreakdownLabel, { color: "#D97706", fontWeight: "700" }]}>Diskon GEOVERSE Point</Text>
                      <Text style={[styles.fareBreakdownVal, { color: "#D97706", fontWeight: "800" }]}>-{rp(pointDiscount)}</Text>
                    </View>
                  )}
                  <View style={{ backgroundColor: "#F0FDF4", borderRadius: 6, padding: 6, marginTop: 4 }}>
                    <Text style={{ fontSize: 10, color: "#166534" }}>
                      🇮🇩 Jangkauan operasional: Seluruh Indonesia (Rute aman s/d 50 km)
                    </Text>
                  </View>
                </View>
              )}

              <View style={[styles.summaryRow, { marginTop: 6, paddingTop: 6, borderTopWidth: 1, borderTopColor: "#F1F5F9" }]}>
                <View>
                  <Text style={[styles.summaryLabel, { fontWeight: "800", color: "#0F172A", fontSize: 13 }]}>Total Tarif</Text>
                  {isCalculatingFare && <Text style={{ fontSize: 10, color: "#94A3B8" }}>Menghitung tarif resmi...</Text>}
                </View>
                <Text style={[styles.summaryVal, { fontWeight: "900", color: "#1B7A4E", fontSize: 17 }]}>
                  {isCalculatingFare ? "..." : fareBreakdown ? rp(estimatedFare) : "Rp -"}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Safety info notice */}
        <View style={styles.safetyCard}>
          <ShieldCheck size={18} color="#15803D" />
          <Text style={styles.safetyText}>
            Driver GEOVERSE telah terverifikasi resmi oleh komunitas lokal GEOVERSE Kamojang.
          </Text>
        </View>

        <View style={{ height: getBottomSpace(insets.bottom, 72, 16) }} />
      </ScrollView>

      {/* Sticky Bottom Order Button */}
      <View style={[styles.stickyFooter, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <View style={styles.footerPriceCol}>
          <Text style={styles.footerPriceLabel}>Estimasi Tarif</Text>
          <Text style={styles.footerPriceVal}>
            {estimatedFare > 0 ? rp(estimatedFare) : "Rp -"}
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.orderButton, !canOrder && styles.orderButtonDisabled]}
          onPress={handleOrderRide}
          disabled={isSubmitting}
          activeOpacity={0.85}
          testID="btn-bayar-sekarang"
          accessibilityLabel="Bayar Sekarang"
        >
          {isSubmitting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Bike size={18} color="#FFFFFF" />
              <Text style={styles.orderButtonText}>Bayar Sekarang</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Modal Pemilihan Metode Pembayaran (Draft) */}
      <Modal
        visible={methodPickerModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => {
          setTempDraftMethod(selectedPaymentMethod || "CASH");
          setMethodPickerModalVisible(false);
        }}
      >
        <View style={{ flex: 1, backgroundColor: "rgba(15, 23, 42, 0.6)", justifyContent: "flex-end" }}>
          <View style={{ backgroundColor: "#FFFFFF", borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, maxHeight: "80%" }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <View>
                <Text style={{ fontSize: 16, fontWeight: "800", color: "#0F172A" }}>Pilih Metode Pembayaran</Text>
                <Text style={{ fontSize: 12, color: "#64748B", marginTop: 2 }}>
                  Estimasi Total: Rp {(estimatedFare > 0 ? estimatedFare : 9500).toLocaleString("id-ID")}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => {
                  setTempDraftMethod(selectedPaymentMethod || "CASH");
                  setMethodPickerModalVisible(false);
                }}
                style={{ padding: 6, borderRadius: 20, backgroundColor: "#F1F5F9" }}
                accessibilityLabel="Tutup Pemilihan Metode"
              >
                <X size={18} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingBottom: 16 }}>
              {[
                { id: "CASH", name: "Bayar Tunai (COD)", desc: "Bayar tunai ke driver setelah perjalanan selesai", icon: Banknote, color: "#16A34A" },
                { id: "QRIS", name: "QRIS Nasional", desc: "Scan QR lewat BCA, Mandiri, GoPay, OVO, DANA, ShopeePay", icon: QrCode, color: "#E11D48" },
                { id: "GOPAY", name: "GoPay / E-Wallet", desc: "Pembayaran instan langsung via GoPay", icon: Wallet, color: "#00AED6" },
                { id: "BCA_VA", name: "BCA Virtual Account", desc: "Transfer otomatis via BCA Mobile, myBCA, ATM", icon: Building2, color: "#0060AF" },
                { id: "MANDIRI_VA", name: "Mandiri Virtual Account", desc: "Transfer via Livin' by Mandiri atau ATM", icon: Building2, color: "#003366" },
              ].map((opt) => {
                const isSelected = tempDraftMethod === opt.id;
                const IconComp = opt.icon;
                return (
                  <TouchableOpacity
                    key={opt.id}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      padding: 14,
                      borderRadius: 16,
                      borderWidth: 1.5,
                      borderColor: isSelected ? "#16A34A" : "#E2E8F0",
                      backgroundColor: isSelected ? "#F0FDF4" : "#FFFFFF",
                      gap: 12,
                    }}
                    onPress={() => setTempDraftMethod(opt.id as PaymentMethodType)}
                    activeOpacity={0.8}
                    testID={`method-option-${opt.id}`}
                    accessibilityLabel={opt.name}
                  >
                    <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: opt.color + "15", alignItems: "center", justifyContent: "center" }}>
                      <IconComp size={20} color={opt.color} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 14, fontWeight: "700", color: "#0F172A" }}>{opt.name}</Text>
                      <Text style={{ fontSize: 11, color: "#64748B", marginTop: 2 }}>{opt.desc}</Text>
                    </View>
                    <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: isSelected ? "#16A34A" : "#CBD5E1", alignItems: "center", justifyContent: "center" }}>
                      {isSelected && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: "#16A34A" }} />}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <View style={{ gap: 10, paddingTop: 8 }}>
              <TouchableOpacity
                style={{ backgroundColor: "#16A34A", borderRadius: 16, paddingVertical: 15, alignItems: "center", justifyContent: "center" }}
                onPress={() => {
                  setSelectedPaymentMethod(tempDraftMethod);
                  setMethodPickerModalVisible(false);
                }}
                activeOpacity={0.88}
                testID="btn-lanjutkan-ubah-metode"
                accessibilityLabel="Lanjutkan Ubah Metode Pembayaran"
              >
                <Text style={{ fontSize: 14, fontWeight: "700", color: "#FFFFFF" }}>Lanjutkan Ubah Metode Pembayaran</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={{ paddingVertical: 10, alignItems: "center", justifyContent: "center" }}
                onPress={() => {
                  setTempDraftMethod(selectedPaymentMethod || "CASH");
                  setMethodPickerModalVisible(false);
                }}
                activeOpacity={0.7}
                testID="btn-batal-ubah-metode"
                accessibilityLabel="Batal"
              >
                <Text style={{ fontSize: 13, fontWeight: "600", color: "#64748B" }}>Batal</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Digital Payment Modal */}
      <DigitalPaymentModal
        visible={paymentModalVisible}
        onClose={() => {
          setPaymentModalVisible(false);
          if (createdOrderForPayment) {
            navigate("c_ride_tracking");
          }
        }}
        orderId={createdOrderForPayment?._id || "temp-order-id"}
        orderModel="RideOrder"
        amount={
          createdOrderForPayment?.totalAmount ||
          (createdOrderForPayment as any)?.finalAmount ||
          createdOrderForPayment?.estimatedFare ||
          (estimatedFare > 0 ? estimatedFare : 9500)
        }
        initialMethod={selectedPaymentMethod || "QRIS"}
        onPaymentSuccess={(payment) => {
          setSelectedPaymentMethod(payment.paymentMethod);
          setPaymentModalVisible(false);
          if (createdOrderForPayment) {
            navigate("c_ride_tracking");
          }
        }}
      />

      {/* Location Picker Modal */}
      <CustomerLocationPicker
        visible={locationPickerVisible}
        initialLocation={pickerInitialLocation}
        fallbackLocation={
          pickerTarget === "destination" && hasPickupCoordinates
            ? {
                latitude: pickup.latitude as number,
                longitude: pickup.longitude as number,
                detectedAddress: pickup.address,
                placeName: pickup.placeName,
              }
            : undefined
        }
        title={pickerTarget === "destination" ? "Pilih Lokasi Tujuan" : "Pilih Titik Penjemputan"}
        subtitle={
          pickerTarget === "destination"
            ? "Cari nama tempat / geser pin ke tujuan perjalanan"
            : "Tentukan titik penjemputan driver GEOVERSE"
        }
        badgeText={pickerTarget === "destination" ? "Pin Tujuan" : "Pin Jemput"}
        onClose={() => setLocationPickerVisible(false)}
        onConfirm={handleLocationConfirmed}
      />
    </ResponsiveSafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  topHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitles: {
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: "900",
    color: "#0F172A",
  },
  headerSub: {
    fontSize: 12,
    color: "#64748B",
    fontWeight: "600",
  },
  scrollContent: {
    padding: 16,
    gap: 14,
  },
  bannerBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E8F5EE",
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#C6E7D4",
    gap: 12,
  },
  bannerIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    elevation: 2,
    shadowColor: "#0F172A",
    shadowOpacity: 0.05,
    shadowRadius: 3,
  },
  bannerTextWrap: {
    flex: 1,
  },
  bannerTitle: {
    fontSize: 14,
    fontWeight: "900",
    color: "#064E3B",
  },
  bannerSub: {
    fontSize: 12,
    color: "#166534",
    marginTop: 2,
    fontWeight: "600",
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 16,
    gap: 12,
    elevation: 2,
    shadowColor: "#0F172A",
    shadowOpacity: 0.03,
    shadowRadius: 5,
  },
  cardSectionLabel: {
    fontSize: 11,
    fontWeight: "800",
    color: "#64748B",
    letterSpacing: 0.5,
  },
  locationInputRow: {
    flexDirection: "row",
    gap: 12,
  },
  pinIndicatorCol: {
    alignItems: "center",
    paddingTop: 32,
    width: 16,
  },
  dotCircle: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  dottedLine: {
    width: 2,
    height: 60,
    backgroundColor: "#CBD5E1",
    marginVertical: 4,
  },
  inputsCol: {
    flex: 1,
    gap: 14,
  },
  inputGroup: {
    gap: 6,
  },
  inputHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: "#1E293B",
  },
  detectLocationBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  detectLocationText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#1B7A4E",
  },
  inputBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
    minHeight: 46,
    gap: 8,
  },
  inputBoxHighlight: {
    borderColor: "#EA580C",
    backgroundColor: "#FFF7ED",
  },
  textInput: {
    flex: 1,
    fontSize: 12.5,
    color: "#0F172A",
    fontWeight: "600",
  },
  mapPinActionBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: "#E8F5EE",
    borderRadius: 6,
    justifyContent: "center",
    alignItems: "center",
  },
  mapPinActionText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#1B7A4E",
  },
  quickLocationsSection: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
    gap: 8,
  },
  quickLocationTitle: {
    fontSize: 11,
    fontWeight: "700",
    color: "#64748B",
  },
  quickLocationsRow: {
    flexDirection: "row",
    gap: 8,
  },
  quickLocationBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F1F5F9",
    paddingVertical: 8,
    borderRadius: 10,
    gap: 6,
  },
  quickLocationLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#334155",
  },
  mapPreviewWrapper: {
    height: 140,
    borderRadius: 16,
    overflow: "hidden",
    position: "relative",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  mapPreviewFrame: {
    width: "100%",
    height: "100%",
  },
  mapBadge: {
    position: "absolute",
    bottom: 8,
    right: 8,
    backgroundColor: "rgba(15, 23, 42, 0.8)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  mapBadgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  mapBadgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  routeStatusError: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#FEF2F2",
    borderColor: "#FECACA",
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
  },
  routeStatusText: {
    flex: 1,
    color: "#991B1B",
    fontSize: 11,
    fontWeight: "600",
  },
  vehicleOptionCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
    padding: 12,
    gap: 12,
  },
  vehicleOptionCardActive: {
    borderColor: "#1B7A4E",
    backgroundColor: "#F0FDF4",
  },
  vehicleOptionCardDisabled: {
    opacity: 0.6,
    borderColor: "#E2E8F0",
  },
  vehicleIconBg: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  vehicleInfoCol: {
    flex: 1,
    gap: 2,
  },
  vehicleTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  vehicleTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#0F172A",
  },
  availableBadge: {
    backgroundColor: "#DCFCE7",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  availableBadgeText: {
    fontSize: 9,
    fontWeight: "800",
    color: "#15803D",
  },
  comingSoonBadge: {
    backgroundColor: "#F1F5F9",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#CBD5E1",
  },
  comingSoonBadgeText: {
    fontSize: 9,
    fontWeight: "800",
    color: "#64748B",
  },
  vehicleDesc: {
    fontSize: 11,
    color: "#64748B",
    fontWeight: "600",
  },
  vehicleMetricsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 2,
  },
  vehicleMetricText: {
    fontSize: 10.5,
    color: "#64748B",
    fontWeight: "600",
  },
  vehiclePriceCol: {
    alignItems: "flex-end",
  },
  vehiclePriceText: {
    fontSize: 15,
    fontWeight: "900",
    color: "#1B7A4E",
  },
  vehiclePricePlaceholder: {
    fontSize: 13,
    fontWeight: "700",
    color: "#64748B",
  },
  noteInputBox: {
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 4,
  },
  noteTextInput: {
    fontSize: 12,
    color: "#0F172A",
    fontWeight: "500",
    minHeight: 40,
  },
  charCount: {
    fontSize: 10,
    color: "#94A3B8",
    textAlign: "right",
  },
  paymentMethodRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    padding: 10,
    gap: 10,
  },
  paymentMethodIconBg: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#E8F5EE",
    alignItems: "center",
    justifyContent: "center",
  },
  paymentMethodBody: {
    flex: 1,
    gap: 1,
  },
  paymentMethodTitle: {
    fontSize: 12.5,
    fontWeight: "800",
    color: "#0F172A",
  },
  paymentMethodSub: {
    fontSize: 10.5,
    color: "#64748B",
    fontWeight: "500",
  },
  paymentMethodBadge: {
    backgroundColor: "#E8F5EE",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  paymentMethodBadgeText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#1B7A4E",
  },
  summaryRoute: {
    gap: 6,
  },
  summaryPoint: {
    gap: 1,
  },
  summaryPointLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: "#94A3B8",
  },
  summaryPointText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#0F172A",
  },
  summaryArrow: {
    alignItems: "flex-start",
    paddingLeft: 4,
  },
  summaryDivider: {
    height: 1,
    backgroundColor: "#F1F5F9",
    marginVertical: 4,
  },
  summaryDetailsGrid: {
    gap: 6,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  summaryLabel: {
    fontSize: 11.5,
    color: "#64748B",
    fontWeight: "600",
  },
  summaryVal: {
    fontSize: 12,
    color: "#0F172A",
    fontWeight: "700",
  },
  safetyCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F0FDF4",
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: "#BBF7D0",
    gap: 10,
  },
  safetyText: {
    flex: 1,
    fontSize: 11,
    color: "#166534",
    fontWeight: "600",
    lineHeight: 15,
  },
  stickyFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    gap: 12,
    elevation: 8,
    shadowColor: "#0F172A",
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: -3 },
  },
  footerPriceCol: {
    gap: 1,
  },
  footerPriceLabel: {
    fontSize: 10.5,
    color: "#64748B",
    fontWeight: "600",
  },
  footerPriceVal: {
    fontSize: 16,
    fontWeight: "900",
    color: "#1B7A4E",
  },
  orderButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#1B7A4E",
    minHeight: 48,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 14,
    gap: 8,
  },
  orderButtonDisabled: {
    backgroundColor: "#94A3B8",
  },
  orderButtonText: {
    color: "#FFFFFF",
    fontSize: 13.5,
    fontWeight: "800",
  },

  fareBreakdownBox: {
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    padding: 12,
    marginVertical: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 6,
  },
  fareBreakdownHeader: {
    fontSize: 10.5,
    fontWeight: "800",
    color: "#64748B",
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  fareBreakdownRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  fareBreakdownLabel: {
    fontSize: 12,
    color: "#64748B",
  },
  fareBreakdownVal: {
    fontSize: 12,
    fontWeight: "600",
    color: "#1E293B",
  },
});