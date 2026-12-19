import { NextRequest, NextResponse } from "next/server";
import { dbExecute } from "@/db";
import { getSessionUser } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import { nowSqlTimestamp } from "@/lib/legacy";

const ALLOWED_FIELDS = [
  "net_weight",
  "peso_conversion",
  "selling_lc",
  "subcon_lc",
  "derived_price_a",
  "derived_price_b",
  "provided_resin_mat",
  "provided_resin_lab",
  "provided_finishing_mat",
  "provided_finishing_lab",
  "provided_artist_mat",
  "provided_artist_lab",
  "in_box_cost",
  "mstr_box_cost",
] as const;

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const actor = await getSessionUser();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const profileId = Number(id);
  const body = (await req.json()) as Record<string, unknown>;

  const sets: string[] = [];
  const vals: unknown[] = [];

  for (const field of ALLOWED_FIELDS) {
    if (body[field] !== undefined) {
      sets.push(`${field} = ?`);
      vals.push(String(body[field] ?? ""));
    }
  }
  if (sets.length === 0) {
    return NextResponse.json({ error: "No fields to update" }, { status: 400 });
  }

  sets.push("date_modified = ?", "modified_by = ?");
  vals.push(nowSqlTimestamp(), actor.id, profileId);

  await dbExecute(`UPDATE product_profiles SET ${sets.join(", ")} WHERE id = ?`, vals);
  await writeAuditLog("Product Profile", `Updated costing for Profile #${profileId}`, actor.username);

  return NextResponse.json({ ok: true });
}
