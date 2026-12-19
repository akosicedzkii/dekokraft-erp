import Link from "next/link";
import { Plus, Printer } from "lucide-react";
import { dbQuery, dbQueryOne } from "@/db";
import { getAppSettings } from "@/lib/app-settings";
import { StatusBadge } from "@/components/status-badge";
import { ServerPagination } from "@/components/server-pagination";
import { buildStatusWhere, parseListQuery } from "@/lib/list-query";
import { formatDate, formatMoney } from "@/lib/legacy";

export const dynamic = "force-dynamic";

export default async function InvoicesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; q?: string; status?: string }>;
}) {
  const sp = await searchParams;
  const { page, pageSize, offset, q, status } = parseListQuery(sp, 25);
  const { currencySymbol } = getAppSettings();

  const st = buildStatusWhere(status, "i.status");
  const whereParts = [st.clause];
  const params: unknown[] = [...st.params];

  if (q) {
    const like = `%${q}%`;
    whereParts.push(
      "(CAST(i.id AS CHAR) LIKE ? OR CAST(i.invoice_number AS CHAR) LIKE ? OR i.attn LIKE ? OR c.company_name LIKE ?)"
    );
    params.push(like, like, like, like);
  }
  const whereSql = whereParts.join(" AND ");

  const [countRow, rows] = await Promise.all([
    dbQueryOne<{ cnt: number }>(
      `SELECT COUNT(*) AS cnt FROM invoices i LEFT JOIN customers c ON c.id = i.customer_id WHERE ${whereSql}`,
      params
    ),
    dbQuery<{
      id: number;
      invoice_number: number | null;
      invoice_date: string | null;
      invoice_type: string | null;
      mo_number: number | null;
      mo_id: number | null;
      attn: string;
      total_amount: number | null;
      computed_total: number | null;
      line_count: number;
      status: number | null;
      company_name: string | null;
    }>(
      `SELECT i.id, i.invoice_number, i.invoice_date, i.invoice_type, i.mo_number,
              (SELECT mo.id FROM marketing_order mo WHERE mo.invoice_id = i.id ORDER BY mo.id DESC LIMIT 1) AS mo_id,
              i.attn, i.total_amount, i.status, c.company_name,
              (SELECT COUNT(*) FROM invoice_lines il WHERE il.invoice_id = i.id) AS line_count,
              (SELECT COALESCE(SUM(COALESCE(il.new_price, il.product_price, 0) * COALESCE(il.quantity, 0)), 0)
               FROM invoice_lines il WHERE il.invoice_id = i.id) AS computed_total
       FROM invoices i
       LEFT JOIN customers c ON c.id = i.customer_id
       WHERE ${whereSql}
       ORDER BY i.id DESC LIMIT ? OFFSET ?`,
      [...params, pageSize, offset]
    ),
  ]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Invoices</h1>
          <p className="text-xs text-zinc-500 mt-0.5">Proforma &amp; Commercial Invoices</p>
        </div>
        <Link
          href="/invoices/new"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium rounded-lg"
        >
          <Plus className="h-4 w-4" />
          New Invoice
        </Link>
      </div>

      <ServerPagination
        page={page}
        pageSize={pageSize}
        total={Number(countRow?.cnt ?? 0)}
        q={q}
        status={status}
      />

      <div className="bg-white rounded-xl border border-zinc-200/80 shadow-xs overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-zinc-50 text-[11px] uppercase tracking-wider text-zinc-500 border-b border-zinc-200/80">
            <tr>
              <th className="px-4 py-3 font-semibold">Invoice #</th>
              <th className="px-4 py-3 font-semibold">Customer / Attn</th>
              <th className="px-4 py-3 font-semibold">Type</th>
              <th className="px-4 py-3 font-semibold">MO #</th>
              <th className="px-4 py-3 font-semibold">Date</th>
              <th className="px-4 py-3 font-semibold text-right">Lines</th>
              <th className="px-4 py-3 font-semibold text-right">Total Amount</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold text-right">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {rows.map((inv) => {
              const hasCustomNo =
                inv.invoice_number !== null &&
                inv.invoice_number !== undefined &&
                inv.invoice_number > 0;
              const displayNo = hasCustomNo ? inv.invoice_number! : inv.id;
              const displayMo =
                inv.mo_number && inv.mo_number > 0 ? inv.mo_number : inv.mo_id;
              const displayTotal =
                inv.total_amount && inv.total_amount > 0
                  ? inv.total_amount
                  : inv.computed_total ?? 0;

              return (
                <tr key={inv.id} className="hover:bg-zinc-50/70 transition-colors">
                  <td className="px-4 py-2.5 font-mono text-xs font-semibold">
                    <Link href={`/invoices/${inv.id}`} className="text-emerald-700 hover:underline">
                      #{displayNo}
                    </Link>
                    {hasCustomNo && inv.invoice_number !== inv.id ? (
                      <span className="ml-1.5 text-[10px] text-zinc-400 font-normal">
                        (ID {inv.id})
                      </span>
                    ) : null}
                  </td>
                  <td className="px-4 py-2.5 text-xs font-medium text-zinc-800">
                    {inv.company_name || inv.attn || "—"}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-zinc-500">{inv.invoice_type || "—"}</td>
                  <td className="px-4 py-2.5 font-mono text-xs text-zinc-700">
                    {displayMo ? (
                      <Link href={`/marketing-orders/${displayMo}`} className="hover:underline">
                        #{displayMo}
                      </Link>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-zinc-500 tabular-nums">
                    {formatDate(inv.invoice_date)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-xs text-zinc-600 tabular-nums">
                    {inv.line_count}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-xs font-medium text-zinc-900 tabular-nums">
                    {formatMoney(displayTotal, currencySymbol)}
                  </td>
                  <td className="px-4 py-2.5">
                    <StatusBadge status={inv.status} />
                  </td>
                  <td className="px-4 py-2.5 text-right space-x-2 whitespace-nowrap">
                    <Link
                      href={`/invoices/${inv.id}`}
                      className="text-xs font-medium text-emerald-700 hover:underline"
                    >
                      View Lines ({inv.line_count})
                    </Link>
                    <Link
                      href={`/invoices/${inv.id}/print`}
                      className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-zinc-700 bg-zinc-100 border border-zinc-200 rounded hover:bg-zinc-200/70"
                    >
                      <Printer className="h-3 w-3" />
                      Print
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
