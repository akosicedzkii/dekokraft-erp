import { NextRequest, NextResponse } from "next/server";
import { dbQuery } from "@/db";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const productId = Number(id);

  const rows = await dbQuery(
    `SELECT pph.id, pph.price, pph.date_created, pv.color, pv.color_abb
     FROM product_price_history pph
     LEFT JOIN product_variants pv ON pv.id = pph.product_id
     WHERE pph.product_id = ? OR pv.product_id = ?
     ORDER BY pph.id DESC LIMIT 30`,
    [productId, productId]
  );

  return NextResponse.json({ rows });
}
