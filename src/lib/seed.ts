import { rateFor, MATERIAL_INFO } from "./materials";
import type { Buyer, Grade, InventoryItem, Material, Status } from "./types";

type Row = [
  daysAgo: number,
  hour: number,
  material: Material,
  grade: Grade,
  kg: number,
  status: Status,
  source: "AI Scan" | "Manual",
];

const A: Grade = "Grade A - Clean";
const B: Grade = "Grade B - Mixed";
const C: Grade = "Grade C - Contaminated";

const ROWS: Row[] = [
  [0, 9, "Copper Wire", B, 6.4, "In Stock", "AI Scan"],
  [0, 10, "Aluminum", A, 18.5, "In Stock", "AI Scan"],
  [0, 11, "PET Plastic", B, 42, "In Stock", "Manual"],
  [0, 13, "Cardboard", A, 65, "In Stock", "Manual"],
  [1, 9, "Ferrous Metal", B, 120, "In Stock", "Manual"],
  [1, 12, "E-Waste", B, 24.5, "In Stock", "AI Scan"],
  [1, 15, "Copper Wire", A, 4.2, "In Stock", "AI Scan"],
  [2, 10, "PET Plastic", A, 58, "In Stock", "AI Scan"],
  [2, 14, "Aluminum", B, 31, "In Stock", "Manual"],
  [3, 9, "Ferrous Metal", A, 210, "Sold", "Manual"],
  [3, 16, "Cardboard", B, 90, "In Stock", "Manual"],
  [4, 11, "E-Waste", C, 16, "In Stock", "AI Scan"],
  [5, 10, "Copper Wire", B, 9.8, "Sold", "AI Scan"],
  [5, 13, "PET Plastic", C, 35, "In Stock", "Manual"],
  [6, 9, "Aluminum", A, 26, "Sold", "AI Scan"],
  [6, 15, "Ferrous Metal", C, 85, "In Stock", "Manual"],
];

export function buildSeedInventory(now = new Date()): InventoryItem[] {
  return ROWS.map(([daysAgo, hour, material, grade, kg, status, source], i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - daysAgo);
    d.setHours(hour, (i * 7) % 60, 0, 0);
    if (d > now) d.setTime(now.getTime() - (i + 1) * 60_000);
    return {
      id: `seed-${i + 1}`,
      date: d.toISOString(),
      material,
      grade,
      weightKg: kg,
      rateInr: rateFor(material, grade),
      co2PerKg: MATERIAL_INFO[material].co2,
      status,
      source,
      confidence: source === "AI Scan" ? 85 + ((i * 3) % 13) : undefined,
      soldAt: status === "Sold" ? d.toISOString() : undefined,
    };
  }).sort((a, b) => b.date.localeCompare(a.date));
}

export const BUYERS: Buyer[] = [
  {
    id: "b1",
    name: "GreenLoop Metals Pvt Ltd",
    type: "Non-ferrous smelter",
    area: "Industrial Area Phase 2",
    distanceKm: 6.5,
    rating: 4.8,
    verified: true,
    phone: "+91 98100 11001",
    minLotKg: 5,
    prices: { "Copper Wire": 702, Aluminum: 164 },
    x: 5.3,
    y: 3.7,
  },
  {
    id: "b2",
    name: "Sagar PolyRecycle Mills",
    type: "PET flake & fibre mill",
    area: "MIDC Zone B",
    distanceKm: 12.2,
    rating: 4.6,
    verified: true,
    phone: "+91 98220 22002",
    minLotKg: 100,
    prices: { "PET Plastic": 33 },
    x: -2.1,
    y: 12.0,
  },
  {
    id: "b3",
    name: "EcoCycle E-Waste Solutions",
    type: "Authorized e-waste recycler",
    area: "Tech Park Road",
    distanceKm: 9.1,
    rating: 4.7,
    verified: true,
    phone: "+91 98330 33003",
    minLotKg: 25,
    prices: { "E-Waste": 108, "Copper Wire": 668 },
    x: -7.9,
    y: 4.5,
  },
  {
    id: "b4",
    name: "Bharat Steel Re-Rolling Mill",
    type: "Steel re-rolling mill",
    area: "Steel Market Yard",
    distanceKm: 15.8,
    rating: 4.4,
    verified: true,
    phone: "+91 98440 44004",
    minLotKg: 200,
    prices: { "Ferrous Metal": 39 },
    x: -14.3,
    y: -6.7,
  },
  {
    id: "b5",
    name: "Kaveri Paper & Board Mill",
    type: "Paper & kraft mill",
    area: "Riverside Estate",
    distanceKm: 18.4,
    rating: 4.3,
    verified: true,
    phone: "+91 98550 55005",
    minLotKg: 150,
    prices: { Cardboard: 15.5 },
    x: -4.8,
    y: -17.8,
  },
  {
    id: "b6",
    name: "City Scrap Aggregators Co-op",
    type: "Multi-material aggregator",
    area: "Old Market Road",
    distanceKm: 2.8,
    rating: 4.1,
    verified: true,
    phone: "+91 98660 66006",
    minLotKg: 20,
    prices: {
      "PET Plastic": 29.5,
      Aluminum: 154,
      Cardboard: 13.5,
      "Ferrous Metal": 35,
      "E-Waste": 96,
    },
    x: 1.4,
    y: -2.4,
  },
  {
    id: "b7",
    name: "Alu-Cast Foundry Works",
    type: "Aluminium foundry",
    area: "Foundry Cluster",
    distanceKm: 8.0,
    rating: 4.5,
    verified: true,
    phone: "+91 98770 77007",
    minLotKg: 40,
    prices: { Aluminum: 170 },
    x: 7.7,
    y: 2.1,
  },
  {
    id: "b8",
    name: "Nayan Plastics & Fibre",
    type: "Plastic granulator",
    area: "Link Road Godowns",
    distanceKm: 4.6,
    rating: 4.2,
    verified: true,
    phone: "+91 98880 88008",
    minLotKg: 30,
    prices: { "PET Plastic": 31 },
    x: 4.3,
    y: -1.6,
  },
];
