import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { dbExecute, dbQueryOne } from "@/db";
import { getSessionUser } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import { nowSqlTimestamp } from "@/lib/legacy";

const StockSchema = z.object({
  id: z.coerce.number().int().positive(),
  delta: z.coerce.number().int().refine((n) => n !== 0, "Delta cannot be zero"),
});

export async function POST(req: NextRequest) {
  const actor = await getSessionUser();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = StockSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid stock adjustment" }, { status: 400 });
  }

  const row = await dbQueryOne<{ count: number | null }>(
    `SELECT count FROM product_variants WHERE id = ?`,
    [parsed.data.id]
  );
  if (!row) return NextResponse.json({ error: "Variant not found" }, { status: 404 });

  const nextCount = Math.max(0, Number(row.count ?? 0) + parsed.data.delta);
  await dbExecute(
    `UPDATE product_variants SET count = ?, date_modified = ?, modified_by = ? WHERE id = ?`,
    [nextCount, nowSqlTimestamp(), actor.id, parsed.data.id]
  );

  await writeAuditLog(
    "Product Variants",
    `${parsed.data.delta > 0 ? "Replenished" : "Reduced"} Variant #${parsed.data.id} by ${Math.abs(
      parsed.data.delta
    )} (new count: ${nextCount})`,
    actor.username
  );

  return NextResponse.json({ count: nextCount });
}
