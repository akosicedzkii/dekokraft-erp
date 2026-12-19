import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { dbExecute, dbQuery, dbQueryOne } from "@/db";
import { getSessionUser } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import { nowSqlTimestamp } from "@/lib/legacy";

const CreateOrderSchema = z.object({
  mo_id: z.coerce.number().int().positive(),
  subcon_id: z.coerce.number().int().positive(),
  job_type: z.string().min(1),
  deadline: z.string().default(""),
  remarks: z.string().default(""),
  items: z
    .array(
      z.object({
        invoice_id: z.coerce.number().int(),
        invoice_line_id: z.coerce.number().int(),
        count: z.coerce.number().int().positive(),
      })
    )
    .min(1, "Select at least one MO line item"),
});

export async function GET(req: NextRequest) {
  const moId = Number(req.nextUrl.searchParams.get("mo_id") || 0);
  if (!moId) return NextResponse.json({ lines: [] });

  const mo = await dbQueryOne<{ id: number; invoice_id: number | null }>(
    `SELECT id, invoice_id FROM marketing_order WHERE id = ?`,
    [moId]
  );
  if (!mo || !mo.invoice_id) return NextResponse.json({ lines: [] });

  const lines = await dbQuery(
    `SELECT il.id AS invoice_line_id, il.invoice_id, il.quantity,
            pv.description, pv.color_abb, p.code
     FROM invoice_lines il
     LEFT JOIN product_variants pv ON pv.id = il.product_id
     LEFT JOIN products p ON p.id = pv.product_id
     WHERE il.invoice_id = ?
     ORDER BY il.arrangement ASC, il.id ASC`,
    [mo.invoice_id]
  );
  return NextResponse.json({ lines });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ kind: string }> }
) {
  const actor = await getSessionUser();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { kind } = await context.params;
  if (kind !== "purchase-orders" && kind !== "job-orders") {
    return NextResponse.json({ error: "Invalid order kind" }, { status: 400 });
  }

  const body = await req.json();
  const parsed = CreateOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid input" },
      { status: 400 }
    );
  }

  const now = nowSqlTimestamp();
  const isPo = kind === "purchase-orders";
  const headerTable = isPo ? "purchase_orders" : "job_orders";
  const linesTable = isPo ? "purchase_order_lines" : "job_order_lines";
  const fkCol = isPo ? "po_id" : "jo_id";
  const countCol = isPo ? "po_count" : "jo_count";

  const res = await dbExecute(
    `INSERT INTO ${headerTable} (subcon_id, date_created, created_by, job_type, mo_id, deadline, status, remarks)
     VALUES (?, ?, ?, ?, ?, ?, 0, ?)`,
    [
      parsed.data.subcon_id,
      now,
      actor.id,
      parsed.data.job_type,
      parsed.data.mo_id,
      parsed.data.deadline || now,
      parsed.data.remarks,
    ]
  );

  for (const item of parsed.data.items) {
    await dbExecute(
      `INSERT INTO ${linesTable} (subcon_id, invoice_id, invoice_line_id, date_created, created_by, job_type, mo_id, ${fkCol}, ${countCol})
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        parsed.data.subcon_id,
        item.invoice_id,
        item.invoice_line_id,
        now,
        actor.id,
        parsed.data.job_type,
        parsed.data.mo_id,
        res.insertId,
        item.count,
      ]
    );
  }

  await writeAuditLog(
    isPo ? "Purchase Order" : "Job Order",
    `Created ${isPo ? "PO" : "JO"} #${res.insertId} for MO #${parsed.data.mo_id}`,
    actor.username
  );

  return NextResponse.json({ id: res.insertId });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ kind: string }> }
) {
  const actor = await getSessionUser();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { kind } = await context.params;
  if (kind !== "purchase-orders" && kind !== "job-orders") {
    return NextResponse.json({ error: "Invalid order kind" }, { status: 400 });
  }

  const body = (await req.json()) as { id?: number; status?: number };
  if (!body.id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const table = kind === "purchase-orders" ? "purchase_orders" : "job_orders";
  await dbExecute(
    `UPDATE ${table} SET status = ?, date_modified = ?, modified_by = ? WHERE id = ?`,
    [Number(body.status ?? 1), nowSqlTimestamp(), actor.id, body.id]
  );
  await writeAuditLog(
    kind === "purchase-orders" ? "Purchase Order" : "Job Order",
    `Updated status of #${body.id} to ${body.status}`,
    actor.username
  );
  return NextResponse.json({ ok: true });
}
