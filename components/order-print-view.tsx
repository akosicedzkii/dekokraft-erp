import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { dbQuery, dbQueryOne } from "@/db";
import { PrintButton } from "@/components/print-button";
import { formatDate, formatMoney, parseLegacyQty } from "@/lib/legacy";

export async function OrderPrintView({
  kind,
  id,
  mode,
}: {
  kind: "purchase-orders" | "job-orders";
  id: number;
  mode: "formal" | "no_price" | "sub_bq";
}) {
  const isPo = kind === "purchase-orders";
  const headerTable = isPo ? "purchase_orders" : "job_orders";
  const linesTable = isPo ? "purchase_order_lines" : "job_order_lines";
  const fkCol = isPo ? "po_id" : "jo_id";
  const countCol = isPo ? "po_count" : "jo_count";

  const order = await dbQueryOne<{
    id: number;
    subcon_id: number | null;
    mo_id: number | null;
    job_type: string | null;
    deadline: string | null;
    remarks: string | null;
    date_created: string | null;
    subcon_name: string | null;
    subcon_address: string | null;
  }>(
    `SELECT o.*, s.name AS subcon_name, s.address AS subcon_address
     FROM ${headerTable} o
     LEFT JOIN subcon s ON s.id = o.subcon_id
     WHERE o.id = ?`,
    [id]
  );

  if (!order) notFound();

  const lines = await dbQuery<{
    id: number;
    order_count: number;
    product_id: number | null;
    description: string | null;
    color: string | null;
    color_abb: string | null;
    product_class: string | null;
    product_code: string | null;
    net_weight: string | null;
    resin_unit_price: string | null;
    finishing_unit_price: string | null;
    spray_unit_price: string | null;
    hand_paint_unit_price: string | null;
  }>(
    `SELECT l.id, l.${countCol} AS order_count, il.product_id,
            pv.description, pv.color, pv.color_abb,
            p.class AS product_class, p.code AS product_code,
            pp.net_weight, pp.resin_unit_price, pp.finishing_unit_price,
            pp.spray_unit_price, pp.hand_paint_unit_price
     FROM ${linesTable} l
     LEFT JOIN invoice_lines il ON il.id = l.invoice_line_id
     LEFT JOIN product_variants pv ON pv.id = il.product_id
     LEFT JOIN products p ON p.id = pv.product_id
     LEFT JOIN product_profiles pp ON pp.product_variant_id = il.product_id
     WHERE l.${fkCol} = ?
     ORDER BY l.id ASC`,
    [id]
  );

  const subBq = new Map<string, { name: string; unit: string; jp: string; qty: number }>();
  if (mode === "sub_bq") {
    for (const l of lines) {
      if (!l.product_id || l.order_count <= 0) continue;
      const mats = await dbQuery<{
        material_id: number;
        qty: string | null;
        material_name: string | null;
        unit: string | null;
        jp: string | null;
      }>(
        `SELECT ppm.material_id, ppm.qty, m.material_name, m.unit, m.jp
         FROM product_profile_materials ppm
         LEFT JOIN materials m ON m.id = ppm.material_id
         WHERE ppm.product_variant_id = ? AND ppm.material_id IS NOT NULL AND ppm.material_id != 0`,
        [l.product_id]
      );
      for (const m of mats) {
        const key = `${m.jp || "NONE"}-${m.material_id}`;
        const cur = subBq.get(key) || {
          name: m.material_name || `Material #${m.material_id}`,
          unit: m.unit || "",
          jp: m.jp || "NONE",
          qty: 0,
        };
        cur.qty += parseLegacyQty(m.qty) * l.order_count;
        subBq.set(key, cur);
      }
    }
  }

  function unitPriceFor(l: (typeof lines)[number]): number {
    const jt = (order?.job_type || "").toLowerCase();
    if (jt.includes("resin")) return parseFloat(l.resin_unit_price || "0") || 0;
    if (jt.includes("spray")) return parseFloat(l.spray_unit_price || "0") || 0;
    if (jt.includes("paint")) return parseFloat(l.hand_paint_unit_price || "0") || 0;
    return parseFloat(l.finishing_unit_price || "0") || 0;
  }

  const grandTotal = lines.reduce((s, l) => s + l.order_count * unitPriceFor(l), 0);

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Link
            href={`/${kind}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-zinc-200 rounded-lg hover:bg-zinc-50 text-zinc-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </Link>
          <div className="flex items-center bg-zinc-100 p-0.5 rounded-lg border border-zinc-200">
            <Link
              href={`/${kind}/${id}/print?mode=formal`}
              className={`px-2.5 py-1 text-xs font-medium rounded-md ${
                mode === "formal" ? "bg-white text-zinc-900 shadow-xs" : "text-zinc-500"
              }`}
            >
              Formal {isPo ? "PO" : "JO"}
            </Link>
            {!isPo && (
              <Link
                href={`/${kind}/${id}/print?mode=no_price`}
                className={`px-2.5 py-1 text-xs font-medium rounded-md ${
                  mode === "no_price" ? "bg-white text-zinc-900 shadow-xs" : "text-zinc-500"
                }`}
              >
                JO (No Price)
              </Link>
            )}
            <Link
              href={`/${kind}/${id}/print?mode=sub_bq`}
              className={`px-2.5 py-1 text-xs font-medium rounded-md ${
                mode === "sub_bq" ? "bg-white text-zinc-900 shadow-xs" : "text-zinc-500"
              }`}
            >
              Sub-BQ (Materials)
            </Link>
          </div>
        </div>
        <PrintButton />
      </div>

      <div className="bg-white border border-zinc-200 p-8 max-w-4xl mx-auto text-black print:border-0 print:p-0 text-[11px]">
        <div className="border-b-2 border-black pb-3 mb-4 flex items-start justify-between">
          <div>
            <div className="text-lg font-bold">DEKOKRAFT INC.</div>
            <div className="text-xs font-bold uppercase tracking-wider">
              {mode === "sub_bq"
                ? `${isPo ? "PURCHASE" : "JOB"} ORDER #${order.id} — SUB-BQ (BILL OF QUANTITY)`
                : `${isPo ? "PURCHASE" : "JOB"} ORDER #${order.id}`}
            </div>
          </div>
          <div className="text-right text-xs space-y-0.5">
            <div>
              <span className="font-bold">Subcon:</span> {order.subcon_name || "—"}
            </div>
            <div>
              <span className="font-bold">MO #:</span> {order.mo_id ?? "—"} &bull;{" "}
              <span className="font-bold">Type:</span> {order.job_type || "—"}
            </div>
            <div>
              <span className="font-bold">Deadline:</span> {formatDate(order.deadline)}
            </div>
          </div>
        </div>

        {mode === "sub_bq" ? (
          <table className="w-full border-collapse border border-black text-xs">
            <thead>
              <tr className="bg-zinc-100">
                <th className="border border-black px-2 py-1.5 text-left">JP</th>
                <th className="border border-black px-2 py-1.5 text-left">Item Name</th>
                <th className="border border-black px-2 py-1.5 text-left">Unit</th>
                <th className="border border-black px-2 py-1.5 text-right">Issuance Qty</th>
                <th className="border border-black px-2 py-1.5 text-right w-24">Issued</th>
              </tr>
            </thead>
            <tbody>
              {[...subBq.values()]
                .sort((a, b) => a.jp.localeCompare(b.jp))
                .map((m, i) => (
                  <tr key={i}>
                    <td className="border border-black px-2 py-1 font-mono">{m.jp}</td>
                    <td className="border border-black px-2 py-1 font-medium">{m.name}</td>
                    <td className="border border-black px-2 py-1">{m.unit || "—"}</td>
                    <td className="border border-black px-2 py-1 text-right font-mono">
                      {m.qty.toFixed(3)}
                    </td>
                    <td className="border border-black px-2 py-1"></td>
                  </tr>
                ))}
            </tbody>
          </table>
        ) : (
          <table className="w-full border-collapse border border-black text-xs mb-6">
            <thead>
              <tr className="bg-zinc-100">
                <th className="border border-black px-2 py-1.5 text-left">#</th>
                <th className="border border-black px-2 py-1.5 text-left">Stock #</th>
                <th className="border border-black px-2 py-1.5 text-left">Description</th>
                <th className="border border-black px-2 py-1.5 text-left">Color</th>
                <th className="border border-black px-2 py-1.5 text-center">Tgt. Wgt</th>
                <th className="border border-black px-2 py-1.5 text-right">Qty</th>
                {mode === "formal" && (
                  <>
                    <th className="border border-black px-2 py-1.5 text-right">U. Price (₱)</th>
                    <th className="border border-black px-2 py-1.5 text-right">Amount (₱)</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {lines.map((l, idx) => {
                const up = unitPriceFor(l);
                const stockNo = [l.product_class, l.product_code, l.color_abb]
                  .filter(Boolean)
                  .join("-");
                return (
                  <tr key={l.id}>
                    <td className="border border-black px-2 py-1">{idx + 1}</td>
                    <td className="border border-black px-2 py-1 font-mono">
                      {stockNo || l.product_id}
                    </td>
                    <td className="border border-black px-2 py-1">{l.description || "—"}</td>
                    <td className="border border-black px-2 py-1">{l.color || "—"}</td>
                    <td className="border border-black px-2 py-1 text-center">
                      {l.net_weight || "—"}
                    </td>
                    <td className="border border-black px-2 py-1 text-right font-mono">
                      {l.order_count}
                    </td>
                    {mode === "formal" && (
                      <>
                        <td className="border border-black px-2 py-1 text-right font-mono">
                          {formatMoney(up)}
                        </td>
                        <td className="border border-black px-2 py-1 text-right font-mono font-semibold">
                          {formatMoney(l.order_count * up)}
                        </td>
                      </>
                    )}
                  </tr>
                );
              })}
              {mode === "formal" && (
                <tr className="font-bold bg-zinc-50">
                  <td colSpan={7} className="border border-black px-2 py-1.5 text-right">
                    TOTAL AMOUNT (PHP)
                  </td>
                  <td className="border border-black px-2 py-1.5 text-right font-mono">
                    ₱{formatMoney(grandTotal)}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}

        <div className="pt-4 text-[10px] border-t border-zinc-300 text-zinc-700">
          Remarks: {order.remarks || "—"}
        </div>
      </div>
    </div>
  );
}
