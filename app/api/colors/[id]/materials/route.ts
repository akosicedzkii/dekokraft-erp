import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { dbExecute, dbQuery } from "@/db";
import { getSessionUser } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import { nowSqlTimestamp } from "@/lib/legacy";

const LineSchema = z.object({
  id: z.number().optional(),
  material_id: z.coerce.number().int().positive("Select a valid material"),
  qty: z.coerce.number().min(0, "Quantity must be >= 0"),
});

const SaveBomSchema = z.object({
  items: z.array(LineSchema),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const colorId = Number(id);
  const rows = await dbQuery(
    `SELECT cm.id, cm.material_id, cm.qty, m.material_name, m.unit, m.cost
     FROM color_materials cm
     LEFT JOIN materials m ON m.id = cm.material_id
     WHERE cm.color_id = ? AND cm.material_id IS NOT NULL AND cm.material_id != 0
     ORDER BY cm.id ASC`,
    [colorId]
  );
  return NextResponse.json({ rows });
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const colorId = Number(id);
  if (!colorId) return NextResponse.json({ error: "Invalid color id" }, { status: 400 });

  const body = await req.json();
  const parsed = SaveBomSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Validation failed" },
      { status: 400 }
    );
  }

  const now = nowSqlTimestamp();
  await dbExecute(`DELETE FROM color_materials WHERE color_id = ?`, [colorId]);

  for (const item of parsed.data.items) {
    await dbExecute(
      `INSERT INTO color_materials (material_id, qty, color_id, date_created, created_by)
       VALUES (?, ?, ?, ?, ?)`,
      [item.material_id, String(item.qty), colorId, now, user.id]
    );
  }

  await writeAuditLog(
    "Colors BOM",
    `Updated ${parsed.data.items.length} BOM materials for Color #${colorId}`,
    user.username
  );

  return NextResponse.json({ ok: true, count: parsed.data.items.length });
}
