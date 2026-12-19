import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Printer } from "lucide-react";
import { dbQuery, dbQueryOne } from "@/db";
import { getAppSettings } from "@/lib/app-settings";
import { StatusBadge } from "@/components/status-badge";
import { CreateMoButton } from "@/components/create-mo-button";
import { formatDate, formatMoney } from "@/lib/legacy";

export const dynamic = "force-dynamic";

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const invId = Number(id);
  const { currencySymbol } = getAppSettings();

  const invoice = await dbQueryOne<Record<string, unknown>>(
    `SELECT i.*, c.company_name, c.customer_address,
            (SELECT mo.id FROM marketing_order mo WHERE mo.invoice_id = i.id ORDER BY mo.id DESC LIMIT 1) AS linked_mo_id
     FROM invoices i
     LEFT JOIN customers c ON c.id = i.customer_id
     WHERE i.id = ?`,
    [invId]
  );

  if (!invoice) notFound();

  const lines = await dbQuery<{
    id: number;
    product_id: number | null;
    article: string;
    quantity: number | null;
    product_price: number | null;
    new_price: number | null;
    discount: number | null;
    variant_desc: string | null;
    color: string | null;
    color_abb: string | null;
    product_code: string | null;
    product_title: string | null;
  }>(
    `SELECT il.id, il.product_id, il.article, il.quantity, il.product_price, il.new_price, il.discount,
            pv.description AS variant_desc, pv.color, pv.color_abb,
            p.code AS product_code, p.title AS product_title
     FROM invoice_lines il
     LEFT JOIN product_variants pv ON pv.id = il.product_id
     LEFT JOIN products p ON p.id = pv.product_id
     WHERE il.invoice_id = ?
     ORDER BY il.arrangement ASC, il.id ASC`,
    [invId]
  );

  const invNum = Number(invoice.invoice_number || 0);
  const displayNo = invNum > 0 ? invNum : invoice.id;
  const moNum = Number(invoice.mo_number || 0) || Number(invoice.linked_mo_id || 0);

  const grandTotal = lines.reduce((sum, l) => {
    const price = Number(l.new_price ?? l.product_price ?? 0);
    const qty = Number(l.quantity ?? 0);
    return sum + qty * price;
  }, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/invoices"
            className="p-2 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-600"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
                Invoice #{String(displayNo)}
              </h1>
              <StatusBadge status={invoice.status as number} />
            </div>
            <p className="text-xs text-zinc-500 mt-0.5">
              {String(invoice.company_name || invoice.attn || "")} &bull;{" "}
              {formatDate(invoice.invoice_date as string)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <CreateMoButton invoiceId={invId} existingMoId={moNum} />
          <Link
            href={`/invoices/${invId}/print`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-zinc-200 rounded-lg hover:bg-zinc-50 text-zinc-700"
          >
            <Printer className="h-3.5 w-3.5" />
            A4 Print
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="bg-white p-3.5 rounded-xl border border-zinc-200/80">
          <div className="text-[11px] text-zinc-500">Type</div>
          <div className="text-sm font-medium text-zinc-900 mt-0.5">
            {String(invoice.invoice_type || "—")}
          </div>
        </div>
        <div className="bg-white p-3.5 rounded-xl border border-zinc-200/80">
          <div className="text-[11px] text-zinc-500">MO #</div>
          <div className="text-sm font-mono font-medium text-zinc-900 mt-0.5">
            {moNum > 0 ? `#${moNum}` : "—"}
          </div>
        </div>
        <div className="bg-white p-3.5 rounded-xl border border-zinc-200/80">
          <div className="text-[11px] text-zinc-500">Bank</div>
          <div className="text-sm font-medium text-zinc-900 mt-0.5">
            {String(invoice.bank || "—")}
          </div>
        </div>
        <div className="bg-white p-3.5 rounded-xl border border-zinc-200/80">
          <div className="text-[11px] text-zinc-500">Payment Terms</div>
          <div className="text-sm font-medium text-zinc-900 mt-0.5">
            {String(invoice.payment_terms || "—")}
          </div>
        </div>
        <div className="bg-white p-3.5 rounded-xl border border-zinc-200/80">
          <div className="text-[11px] text-zinc-500">Calculated Total ({lines.length} lines)</div>
          <div className="text-sm font-mono font-bold text-emerald-700 tabular-nums mt-0.5">
            {formatMoney(grandTotal, currencySymbol)}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-zinc-200/80 shadow-xs overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-zinc-50 text-[11px] uppercase tracking-wider text-zinc-500 border-b border-zinc-200/80">
            <tr>
              <th className="px-4 py-3 font-semibold">#</th>
              <th className="px-4 py-3 font-semibold">Code</th>
              <th className="px-4 py-3 font-semibold">Product / Variant</th>
              <th className="px-4 py-3 font-semibold">Article / Note</th>
              <th className="px-4 py-3 font-semibold text-right">Qty</th>
              <th className="px-4 py-3 font-semibold text-right">Unit Price</th>
              <th className="px-4 py-3 font-semibold text-right">Subtotal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {lines.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-zinc-400">
                  No invoice lines found for Invoice #{String(displayNo)}.
                </td>
              </tr>
            ) : (
              lines.map((l, idx) => {
                const price = Number(l.new_price ?? l.product_price ?? 0);
                const qty = Number(l.quantity ?? 0);
                const productLabel =
                  l.variant_desc || l.product_title || `Variant #${l.product_id ?? "—"}`;
                const colorLabel =
                  l.color || l.color_abb
                    ? ` — ${l.color || ""}${l.color_abb ? ` (${l.color_abb})` : ""}`
                    : "";

                return (
                  <tr key={l.id} className="hover:bg-zinc-50/70">
                    <td className="px-4 py-2.5 text-xs text-zinc-400 tabular-nums">{idx + 1}</td>
                    <td className="px-4 py-2.5 font-mono text-xs text-zinc-600">
                      {l.product_code || "—"}
                    </td>
                    <td className="px-4 py-2.5 text-xs font-medium text-zinc-900">
                      {productLabel}
                      <span className="font-normal text-zinc-500">{colorLabel}</span>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-zinc-600">{l.article || "—"}</td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums">
                      {qty}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums">
                      {formatMoney(price, currencySymbol)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs font-semibold tabular-nums">
                      {formatMoney(qty * price, currencySymbol)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
