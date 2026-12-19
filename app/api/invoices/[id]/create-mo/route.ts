import { NextRequest, NextResponse } from "next/server";
import { dbExecute, dbQueryOne } from "@/db";
import { getSessionUser } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import { nowSqlTimestamp } from "@/lib/legacy";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const actor = await getSessionUser();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const invoiceId = Number(id);

  const existing = await dbQueryOne<{ id: number }>(
    `SELECT id FROM marketing_order WHERE invoice_id = ? AND (status IS NULL OR status != '3') LIMIT 1`,
    [invoiceId]
  );
  if (existing) {
    return NextResponse.json({ id: existing.id, alreadyExists: true });
  }

  const now = nowSqlTimestamp();
  const res = await dbExecute(
    `INSERT INTO marketing_order (invoice_id, status, created_by, date_created) VALUES (?, '1', ?, ?)`,
    [invoiceId, actor.id, now]
  );

  await dbExecute(`UPDATE invoices SET mo_number = ? WHERE id = ?`, [res.insertId, invoiceId]);
  await writeAuditLog(
    "Marketing Order",
    `Created MO #${res.insertId} from Invoice #${invoiceId}`,
    actor.username
  );

  return NextResponse.json({ id: res.insertId });
}
