import {
  pgTable,
  uuid,
  text,
  numeric,
  integer,
  timestamp,
  boolean,
  doublePrecision,
} from "drizzle-orm/pg-core";

// Mirrors `InventoryItem` in src/lib/types.ts. Using `text` for material/
// grade/status/source instead of a pg enum keeps this in sync with the
// MATERIALS/GRADES const arrays without needing a migration every time a
// value is added there — validate against those arrays in application code.
export const inventoryItems = pgTable("inventory_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  date: timestamp("date", { withTimezone: true }).notNull().defaultNow(),
  material: text("material").notNull(),
  grade: text("grade").notNull(),
  weightKg: doublePrecision("weight_kg").notNull(),
  rateInr: doublePrecision("rate_inr").notNull(),
  co2PerKg: doublePrecision("co2_per_kg").notNull(),
  status: text("status").notNull().default("In Stock"), // "In Stock" | "Sold"
  source: text("source").notNull(), // "AI Scan" | "Manual"
  confidence: integer("confidence"),
  soldAt: timestamp("sold_at", { withTimezone: true }),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// Mirrors `Buyer` in src/lib/types.ts. `prices` stays JSON since it's a
// sparse per-material map, not a fixed set of columns.
export const buyers = pgTable("buyers", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  type: text("type").notNull(),
  area: text("area").notNull(),
  distanceKm: doublePrecision("distance_km").notNull(),
  rating: numeric("rating", { precision: 2, scale: 1 }).notNull(),
  verified: boolean("verified").notNull().default(false),
  phone: text("phone").notNull(),
  minLotKg: doublePrecision("min_lot_kg").notNull(),
  prices: text("prices").notNull(), // JSON.stringify(Partial<Record<Material, number>>)
  x: doublePrecision("x").notNull(),
  y: doublePrecision("y").notNull(),
});
