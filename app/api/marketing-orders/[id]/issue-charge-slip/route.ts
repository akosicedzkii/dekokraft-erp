import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { dbExecute, dbQuery, dbQueryOne } from "@/db";
import { getSessionUser } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import { nowSqlTimestamp } from "@/lib/legacy";

const IssueSchema = z.object({
  subcon_id: z.coerce.number().int().default(0),
  to: z.string().min(1, "Recipient (To) is required"),
  charge_slip_type: z.string().default("Material Issuance"),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const actor = await getSessionUser();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const moId = Number(id);
  const body = await req.json();
  const parsed = IssueSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid input" },
      { status: 400 }
    );
  }

  const mo = await dbQueryOne<{ id: number; invoice_id: number | null }>(
    `SELECT id, invoice_id FROM marketing_order WHERE id = ?`,
    [moId]
  );
  if (!mo || !mo.invoice_id) {
    return NextResponse.json({ error: "Marketing Order or linked Invoice not found" }, { status: 404 });
  }

  const inv = await dbQueryOne<{ attn: string; company_name: string | null }>(
    `SELECT i.attn, c.company_name FROM invoices i LEFT JOIN customers c ON c.id = i.customer_id WHERE i.id = ?`,
    [mo.invoice_id]
  );

  const lines = await dbQuery<{ id: number; quantity: number | null }>(
    `SELECT id, quantity FROM invoice_lines WHERE invoice_id = ?`,
    [mo.invoice_id]
  );
  const totalCount = lines.reduce((s, l) => s + Number(l.quantity ?? 0), 0);
  const now = nowSqlTimestamp();

  const csRes = await dbExecute(
    `INSERT INTO charge_slip
      (client, invoice_id, prepared_by, charge_slip_type, created_by, date_created, status, \`to\`, mo_id, subcon, count)
     VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?)`,
    [
      inv?.company_name || inv?.attn || "",
      mo.invoice_id,
      actor.displayName,
      parsed.data.charge_slip_type,
      String(actor.id),
      now,
      parsed.data.to,
      moId,
      parsed.data.subcon_id || null,
      totalCount,
    ]
  );

  for (const line of lines) {
    await dbExecute(
      `INSERT INTO cs_items (invoice_lines_id, mo_id, charge_slip_type, cs_id, count)
       VALUES (?, ?, ?, ?, ?)`,
      [line.id, moId, parsed.data.charge_slip_type, csRes.insertId, Number(line.quantity ?? 0)]
    );
  }

  await writeAuditLog(
    "Charge Slip",
    `Issued Charge Slip #${csRes.insertId} from MO #${moId}`,
    actor.username
  );

  return NextResponse.json({ id: csRes.insertId });
}
