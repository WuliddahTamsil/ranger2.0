/**
 * geoDirectAssets.ts
 * Authentic Photo Assets & Metadata for PGE Geo Direct Use
 */

export interface GeoDirectPhoto {
  id: string;
  source: any;
  uri?: string;
  title: string;
  subtitle: string;
  tag: string;
  description: string;
}

export const DRYHOUSE_PHOTOS: GeoDirectPhoto[] = [
  {
    id: "exterior",
    source: require("../../../../assets/geo_direct/dryhouse_main.jpg"),
    title: "Geothermal Dryhouse Unit 2",
    subtitle: "PGE Area Kamojang",
    tag: "Fasilitas Utama",
    description: "Greenhouse pengeringan kopi berbasis energi panas bumi resmi PGE Area Kamojang.",
  },
  {
    id: "meja_pengering",
    source: require("../../../../assets/geo_direct/dryhouse_meja_pengering.jpg"),
    title: "Meja Pengering Kopi Bertingkat",
    subtitle: "Kapasitas Batch 6.000 kg",
    tag: "Higienis & Merata",
    description: "Rak kawat ram bertingkat dengan sirkulasi udara panas bumi yang stabil dan merata.",
  },
  {
    id: "operator",
    source: require("../../../../assets/geo_direct/dryhouse_operator.jpg"),
    title: "Kontrol Kualitas oleh Operator Ahli",
    subtitle: "Standar SOP PGE Kamojang",
    tag: "Quality Control",
    description: "Pemeriksaan berkala kadar air, suhu ruang, dan homogenitas oleh operator ahli PGE.",
  },
  {
    id: "pipa_geothermal",
    source: require("../../../../assets/geo_direct/dryhouse_pipa_geothermal.jpg"),
    title: "Jalur Pipa Excess Steam PL-402",
    subtitle: "Pemanfaatan Energi Bersih",
    tag: "Direct-Use Green Energy",
    description: "Sistem heat exchanger ramah lingkungan memanfaatkan uap panas buangan jalur pipa steam PL-402.",
  },
  {
    id: "paten_info",
    source: require("../../../../assets/geo_direct/dryhouse_paten_info.jpg"),
    title: "Sertifikasi Paten Resmi",
    subtitle: "Nomor Paten: IDS000008612",
    tag: "The First in the World",
    description: "Inovasi pengeringan kopi pertama di dunia yang dikembangkan oleh PT Pertamina Geothermal Energy Tbk.",
  },
];

export const getEquipmentMainPhoto = (code?: string, facilityType?: string) => {
  if (facilityType === "DRYHOUSE" || code === "EQ-01") {
    return DRYHOUSE_PHOTOS[0].source;
  }
  return require("../../../../assets/geo-direct.png");
};

export const resolveGeoDirectPhotoSource = (imgUri?: string | null | any) => {
  if (!imgUri) return DRYHOUSE_PHOTOS[0].source;
  if (typeof imgUri !== "string") return imgUri;
  if (imgUri.includes("dryhouse_main")) return DRYHOUSE_PHOTOS[0].source;
  if (imgUri.includes("dryhouse_meja_pengering")) return DRYHOUSE_PHOTOS[1].source;
  if (imgUri.includes("dryhouse_operator")) return DRYHOUSE_PHOTOS[2].source;
  if (imgUri.includes("dryhouse_pipa_geothermal")) return DRYHOUSE_PHOTOS[3].source;
  if (imgUri.includes("dryhouse_paten_info")) return DRYHOUSE_PHOTOS[4].source;
  return { uri: imgUri };
};
