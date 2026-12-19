import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { dbExecute, dbQuery, dbQueryOne } from "@/db";
import { getSessionUser } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import { nowSqlTimestamp } from "@/lib/legacy";

const CloneSchema = z.object({
  fromProfileId: z.coerce.number().int().positive(),
  toVariantId: z.coerce.number().int().positive(),
});

export async function POST(req: NextRequest) {
  const actor = await getSessionUser();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = CloneSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid clone request" }, { status: 400 });
  }

  const src = await dbQueryOne<Record<string, unknown>>(
    `SELECT * FROM product_profiles WHERE id = ?`,
    [parsed.data.fromProfileId]
  );
  if (!src) return NextResponse.json({ error: "Source profile not found" }, { status: 404 });

  const now = nowSqlTimestamp();
  const res = await dbExecute(
    `INSERT INTO product_profiles
      (product_variant_id, date_created, created_by, net_weight, provided_resin_cast, provided_resin_clean,
       provided_finishing, selling_lc, subcon_lc, derived_price_a, derived_price_b, peso_conversion,
       provided_resin_mat, provided_resin_lab, provided_finishing_mat, provided_finishing_lab,
       provided_artist_mat, provided_artist_lab, provided_trading, in_box_cost, mstr_box_cost,
       in_poly_cont, mstr_poly_cont, in_poly_cost, mstr_poly_cost,
       resin_unit_price, finishing_unit_price, spray_unit_price, hand_paint_unit_price,
       in_poly_size, mstr_poly_size)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      parsed.data.toVariantId,
      now,
      actor.id,
      src.net_weight ?? "",
      src.provided_resin_cast ?? "0",
      src.provided_resin_clean ?? "0",
      src.provided_finishing ?? "0",
      src.selling_lc ?? "0",
      src.subcon_lc ?? "0",
      src.derived_price_a ?? "0",
      src.derived_price_b ?? "0",
      src.peso_conversion ?? "56",
      src.provided_resin_mat ?? "0",
      src.provided_resin_lab ?? "0",
      src.provided_finishing_mat ?? "0",
      src.provided_finishing_lab ?? "0",
      src.provided_artist_mat ?? "0",
      src.provided_artist_lab ?? "0",
      src.provided_trading ?? "0",
      src.in_box_cost ?? "0",
      src.mstr_box_cost ?? "0",
      src.in_poly_cont ?? 0,
      src.mstr_poly_cont ?? 0,
      src.in_poly_cost ?? "0",
      src.mstr_poly_cost ?? "0",
      src.resin_unit_price ?? "0",
      src.finishing_unit_price ?? "0",
      src.spray_unit_price ?? "0",
      src.hand_paint_unit_price ?? "0",
      src.in_poly_size ?? "",
      src.mstr_poly_size ?? "",
    ]
  );

  const newProfileId = res.insertId;

  const groups = await dbQuery<{ id: number; material_group_name: string | null }>(
    `SELECT id, material_group_name FROM product_material_group WHERE product_profile_id = ?`,
    [parsed.data.fromProfileId]
  );

  const groupMap = new Map<number, number>();
  for (const g of groups) {
    const gr = await dbExecute(
      `INSERT INTO product_material_group (material_group_name, product_profile_id, date_created, created_by)
       VALUES (?, ?, ?, ?)`,
      [g.material_group_name, newProfileId, now, actor.id]
    );
    groupMap.set(g.id, gr.insertId);
  }

  const mats = await dbQuery<{
    material_id: number | null;
    qty: string | null;
    product_material_group_id: number | null;
  }>(
    `SELECT material_id, qty, product_material_group_id FROM product_profile_materials WHERE product_profile_id = ?`,
    [parsed.data.fromProfileId]
  );

  for (const m of mats) {
    await dbExecute(
      `INSERT INTO product_profile_materials
        (material_id, qty, product_material_group_id, product_profile_id, product_variant_id, date_created, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        m.material_id,
        m.qty,
        m.product_material_group_id ? groupMap.get(m.product_material_group_id) ?? null : null,
        newProfileId,
        parsed.data.toVariantId,
        now,
        actor.id,
      ]
    );
  }

  await writeAuditLog(
    "Product Profile",
    `Cloned Profile #${parsed.data.fromProfileId} -> #${newProfileId} (Variant #${parsed.data.toVariantId})`,
    actor.username
  );

  return NextResponse.json({ id: newProfileId });
}
