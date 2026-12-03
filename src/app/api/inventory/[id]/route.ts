import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { inventoryItems } from "@/db/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// PATCH /api/inventory/:id — mark a batch sold (or update any field).
// Body: { status?: "Sold", soldAt?: ISOString, ...any other column }
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  try {
    const updates: Partial<typeof inventoryItems.$inferInsert> = {};
    if (body.status) updates.status = String(body.status);
    if (body.soldAt) updates.soldAt = new Date(String(body.soldAt));
    if (body.note !== undefined) updates.note = body.note ? String(body.note) : null;

    const [row] = await db
      .update(inventoryItems)
      .set(updates)
      .where(eq(inventoryItems.id, id))
      .returning();

    if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(row);
  } catch (err) {
    console.error("[api/inventory/:id] PATCH failed:", err);
    return NextResponse.json({ error: "Failed to update batch" }, { status: 500 });
  }
}

// DELETE /api/inventory/:id — remove a batch entry.
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const [row] = await db.delete(inventoryItems).where(eq(inventoryItems.id, id)).returning();
    if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/inventory/:id] DELETE failed:", err);
    return NextResponse.json({ error: "Failed to delete batch" }, { status: 500 });
  }
}
