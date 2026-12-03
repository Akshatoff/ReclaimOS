import { NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { inventoryItems } from "@/db/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/inventory — list all batches, newest first.
// This is an optional DB-backed alternative to the localStorage store in
// src/lib/store.tsx. The UI doesn't call this yet — wire it up by replacing
// the store's localStorage reads/writes with fetch() calls to these routes
// once you want data to persist across devices instead of per-browser.
export async function GET() {
  try {
    const rows = await db
      .select()
      .from(inventoryItems)
      .orderBy(desc(inventoryItems.date));
    return NextResponse.json(rows);
  } catch (err) {
    console.error("[api/inventory] GET failed:", err);
    return NextResponse.json({ error: "Failed to load inventory" }, { status: 500 });
  }
}

// POST /api/inventory — log a new batch.
// Body: { material, grade, weightKg, rateInr, co2PerKg, source, confidence?, note? }
export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const { material, grade, weightKg, rateInr, co2PerKg, source, confidence, note } = body;
  if (!material || !grade || !weightKg || !rateInr || !source) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  try {
    const [row] = await db
      .insert(inventoryItems)
      .values({
        material: String(material),
        grade: String(grade),
        weightKg: Number(weightKg),
        rateInr: Number(rateInr),
        co2PerKg: Number(co2PerKg ?? 0),
        source: String(source),
        confidence: confidence != null ? Number(confidence) : null,
        note: note != null ? String(note) : null,
        status: "In Stock",
      })
      .returning();
    return NextResponse.json(row, { status: 201 });
  } catch (err) {
    console.error("[api/inventory] POST failed:", err);
    return NextResponse.json({ error: "Failed to log batch" }, { status: 500 });
  }
}
