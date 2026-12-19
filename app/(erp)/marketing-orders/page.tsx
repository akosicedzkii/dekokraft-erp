import { dbQuery } from "@/db";
import type { FieldSpec } from "@/components/crud-module";
import { MarketingOrdersClient } from "@/components/marketing-orders-client";

export const dynamic = "force-dynamic";

export default async function MarketingOrdersPage() {
  const [rows, invoices] = await Promise.all([
    dbQuery(
      `SELECT id, invoice_id, status, date_created FROM marketing_order
       WHERE status IS NULL OR status != '3' ORDER BY id DESC LIMIT 500`
    ),
    dbQuery<{ id: number; invoice_number: number | null; attn: string }>(
      `SELECT id, invoice_number, attn FROM invoices WHERE status IS NULL OR status != 3 ORDER BY id DESC LIMIT 200`
    ),
  ]);

  const fields: FieldSpec[] = [
    {
      name: "invoice_id",
      label: "Linked Invoice",
      type: "select",
      defaultValue: invoices[0]?.id ?? 1,
      options: invoices.map((i) => ({
        value: i.id,
        label: `INV #${i.invoice_number && i.invoice_number > 0 ? i.invoice_number : i.id} — ${
          i.attn || "No Attn"
        }`,
      })),
    },
    {
      name: "status",
      label: "Status",
      type: "select",
      defaultValue: "1",
      options: [
        { value: "1", label: "Active (1)" },
        { value: "0", label: "Pending (0)" },
        { value: "3", label: "Archived (3)" },
      ],
    },
  ];

  return <MarketingOrdersClient initialRows={rows} fields={fields} />;
}
