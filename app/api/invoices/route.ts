import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { dbExecute } from "@/db";
import { getSessionUser } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import { nowSqlTimestamp } from "@/lib/legacy";

const CreateInvoiceSchema = z.object({
  customer_id: z.coerce.number().int().positive(),
  invoice_type: z.string().min(1),
  bank: z.string().default(""),
  payment_terms: z.string().default(""),
  attn: z.string().default(""),
  remarks: z.string().default(""),
  status: z.coerce.number().int().default(0),
      lines: z
        .array(
          z.object({
            product_id: z.coerce.number().int().positive(),
            article: z.string().default(""),
            quantity: z.coerce.number().int().positive(),
            product_price: z.coerce.number().min(0),
            discount: z.coerce.number().min(0).max(100).default(0),
          })
        )
        .min(1, "Add at least one line item"),
});

export async function POST(req: NextRequest) {
  const actor = await getSessionUser();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = CreateInvoiceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid invoice data" },
      { status: 400 }
    );
  }

  const now = nowSqlTimestamp();
  const totalAmount = parsed.data.lines.reduce(
    (sum, l) => sum + l.quantity * l.product_price * (1 - (l.discount || 0) / 100),
    0
  );

  const invRes = await dbExecute(
    `INSERT INTO invoices
      (invoice_date, customer_id, mo_number, remarks, invoice_type, bank, payment_terms,
       delivery_time, date_created, created_by, total_amount, status, invoice_number, attn, pdf_due)
     VALUES (?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, '')`,
    [
      now,
      parsed.data.customer_id,
      parsed.data.remarks,
      parsed.data.invoice_type,
      parsed.data.bank,
      parsed.data.payment_terms,
      now,
      now,
      actor.id,
      totalAmount,
      parsed.data.status,
      parsed.data.attn,
    ]
  );

  let idx = 1;
  for (const line of parsed.data.lines) {
    const disc = line.discount || 0;
    const netPrice = line.product_price * (1 - disc / 100);
    await dbExecute(
      `INSERT INTO invoice_lines
        (product_id, invoice_id, new_price, discount, quantity, product_price, article, arrangement)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        line.product_id,
        invRes.insertId,
        netPrice,
        disc,
        line.quantity,
        line.product_price,
        line.article,
        idx++,
      ]
    );
  }

  await writeAuditLog(
    "Invoices",
    `Created Invoice #${invRes.insertId} (${parsed.data.lines.length} lines)`,
    actor.username
  );

  return NextResponse.json({ id: invRes.insertId });
}
