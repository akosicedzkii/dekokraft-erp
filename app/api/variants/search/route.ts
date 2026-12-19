import { NextRequest, NextResponse } from "next/server";
import { dbQuery } from "@/db";

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") || "").trim();
  const like = `%${q}%`;
  const rows = await dbQuery(
    `SELECT pv.id, pv.description, pv.color, pv.color_abb, p.code, p.fob
     FROM product_variants pv
     LEFT JOIN products p ON p.id = pv.product_id
     WHERE (pv.status IS NULL OR pv.status != 3)
       AND (? = '' OR pv.description LIKE ? OR p.code LIKE ? OR pv.color LIKE ?)
     ORDER BY pv.id DESC LIMIT 30`,
    [q, like, like, like]
  );
  return NextResponse.json({ rows });
}
