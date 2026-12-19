"use client";

import Link from "next/link";
import { FlaskConical, Printer } from "lucide-react";
import { CrudModule, type FieldSpec } from "@/components/crud-module";

export function MarketingOrdersClient({
  initialRows,
  fields,
}: {
  initialRows: Record<string, unknown>[];
  fields: FieldSpec[];
}) {
  return (
    <CrudModule
      title="Marketing Order (MO)"
      subtitle="Production marketing orders linked to invoices"
      resource="marketing-orders"
      initialRows={initialRows}
      columnsConfig={[
        { key: "id", header: "MO #" },
        { key: "invoice_id", header: "Invoice ID" },
        { key: "date_created", header: "Date Created" },
        { key: "status", header: "Status", isStatus: true },
      ]}
      fields={fields}
      extraRowAction={(row) => (
        <div className="flex items-center gap-1">
          <Link
            href={`/marketing-orders/${row.id}`}
            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded hover:bg-emerald-100"
          >
            <FlaskConical className="h-3 w-3" />
            MRP
          </Link>
          <Link
            href={`/marketing-orders/${row.id}/print`}
            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-zinc-700 bg-zinc-100 border border-zinc-200 rounded hover:bg-zinc-200/70"
          >
            <Printer className="h-3 w-3" />
            Print
          </Link>
        </div>
      )}
    />
  );
}
