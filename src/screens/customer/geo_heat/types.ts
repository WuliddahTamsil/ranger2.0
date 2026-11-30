/**
 * types.ts
 * Types and interfaces for Geo-Heat (PGE Kamojang Center of Excellence)
 */

export interface GeoHeatFeature {
  id: string;
  name: string;
  category: "thermal_energy" | "heating" | "eco_innovation" | "direct_use";
  description: string;
  status: "active" | "coming_soon" | "development";
  iconName?: string;
}

export interface GeoHeatInquiry {
  id: string;
  userId: string;
  userName: string;
  userPhone: string;
  featureInterest: string;
  notes?: string;
  createdAt: string;
}
