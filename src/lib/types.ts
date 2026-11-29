export const MATERIALS = [
  "Copper Wire",
  "PET Plastic",
  "Aluminum",
  "Cardboard",
  "E-Waste",
  "Ferrous Metal",
] as const;
export type Material = (typeof MATERIALS)[number];

export const GRADES = [
  "Grade A - Clean",
  "Grade B - Mixed",
  "Grade C - Contaminated",
] as const;
export type Grade = (typeof GRADES)[number];

export type Status = "In Stock" | "Sold";
export type Currency = "INR" | "USD";

export interface InventoryItem {
  id: string;
  date: string; // ISO timestamp
  material: Material;
  grade: Grade;
  weightKg: number;
  rateInr: number; // INR per kg at time of logging
  co2PerKg: number;
  status: Status;
  source: "AI Scan" | "Manual";
  confidence?: number;
  soldAt?: string;
  note?: string;
}

export interface ScanResult {
  material_category: Material;
  quality_grade: Grade;
  confidence_score: number;
  contamination_notes: string;
  estimated_rate_per_kg: { inr: number; usd: number };
  co2_saved_per_kg: number;
  mode: "ai" | "demo";
  mode_note?: string;
}

export interface Buyer {
  id: string;
  name: string;
  type: string;
  area: string;
  distanceKm: number;
  rating: number;
  verified: boolean;
  phone: string;
  minLotKg: number;
  /** INR/kg for Grade A material, by accepted material */
  prices: Partial<Record<Material, number>>;
  /** Approximate position relative to the yard (0,0), in km — used to plot and
   * order a pickup route. Not real-world GPS, just enough to lay out a map. */
  x: number;
  y: number;
}
