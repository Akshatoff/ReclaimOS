import { MATERIAL_INFO } from "./materials";
import type { Material } from "./types";

/** Tiny deterministic PRNG (mulberry32) so trend lines are stable across
 * reloads/renders instead of jumping around — no backend price feed exists
 * yet, so this stands in for one until a real market-data source is wired up. */
function mulberry32(seed: number) {
  let s = seed | 0;
  return function rand() {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashStr(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
  return h;
}

export interface TrendPoint {
  day: number;
  rate: number;
}

export type TrendDirection = "rising" | "falling" | "stable";

export interface MaterialTrend {
  material: Material;
  points: TrendPoint[];
  currentRate: number;
  weekAgoRate: number;
  pctChange: number;
  direction: TrendDirection;
}

const DAYS = 14;

/** Builds a 14-day synthetic rate history that ends at today's reference
 * Grade-A rate, with a seeded random walk standing in for real market data. */
export function buildTrend(material: Material): MaterialTrend {
  const base = MATERIAL_INFO[material].rate;
  const rand = mulberry32(hashStr(material) ^ 0x9e3779b9);
  const points: TrendPoint[] = [];
  let rate = base * (0.92 + rand() * 0.16);
  for (let day = 0; day < DAYS; day++) {
    const drift = (rand() - 0.46) * base * 0.025;
    rate = Math.max(base * 0.6, rate + drift);
    points.push({ day, rate: Math.round(rate * 10) / 10 });
  }
  points[DAYS - 1] = { day: DAYS - 1, rate: base };
  const currentRate = points[DAYS - 1].rate;
  const weekAgoRate = points[DAYS - 8].rate;
  const pctChange = Math.round(((currentRate - weekAgoRate) / weekAgoRate) * 1000) / 10;
  const direction: TrendDirection = pctChange > 3 ? "rising" : pctChange < -3 ? "falling" : "stable";
  return { material, points, currentRate, weekAgoRate, pctChange, direction };
}

export function buildAllTrends(materials: readonly Material[]): MaterialTrend[] {
  return materials.map((m) => buildTrend(m));
}

/** A short, rule-based sell/hold nudge — not financial advice, just a
 * friendly read of the 7-day trend direction and size. */
export function adviceFor(trend: MaterialTrend): "hold" | "sell" | "watch" {
  if (trend.direction === "rising" && trend.pctChange >= 6) return "hold";
  if (trend.direction === "falling" && trend.pctChange <= -6) return "sell";
  return "watch";
}
