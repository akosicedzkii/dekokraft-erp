import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { dbQuery, dbQueryOne } from "@/db";
import { getAppSettings } from "@/lib/app-settings";
import { PrintButton } from "@/components/print-button";
import { formatDate, formatMoney, parseLegacyQty } from "@/lib/legacy";

export const dynamic = "force-dynamic";

type PrintMode = "with_price" | "no_price" | "bq" | "labels";

function computeCbm(masterCarton: string | null): number {
  if (!masterCarton) return 0;
  const nums = masterCarton
    .toUpperCase()
    .split("X")
    .map((s) => parseFloat(s.trim()))
    .filter((n) => Number.isFinite(n) && n > 0);
  if (nums.length !== 3) return 0;
  return (nums[0] * nums[1] * nums[2]) / 61023.7;
}

export default async function MarketingOrderPrintPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ mode?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const moId = Number(id);
  const mode: PrintMode =
    sp.mode === "no_price" || sp.mode === "bq" || sp.mode === "labels"
      ? sp.mode
      : "with_price";
  const { currencySymbol, currencyCode } = getAppSettings();

  const mo = await dbQueryOne<{
    id: number;
    invoice_id: number | null;
    date_created: string | null;
  }>(`SELECT id, invoice_id, date_created FROM marketing_order WHERE id = ?`, [moId]);

  if (!mo) notFound();

  const invoice = mo.invoice_id
    ? await dbQueryOne<{
        id: number;
        invoice_number: number | null;
        invoice_date: string | null;
        attn: string;
        remarks: string | null;
        company_name: string | null;
      }>(
        `SELECT i.id, i.invoice_number, i.invoice_date, i.attn, i.remarks, c.company_name
         FROM invoices i LEFT JOIN customers c ON c.id = i.customer_id WHERE i.id = ?`,
        [mo.invoice_id]
      )
    : null;

  const lines = mo.invoice_id
    ? await dbQuery<{
        id: number;
        product_id: number | null;
        article: string;
        quantity: number | null;
        product_price: number | null;
        new_price: number | null;
        variant_desc: string | null;
        color: string | null;
        color_abb: string | null;
        product_class: string | null;
        product_code: string | null;
        in_: string | null;
        mstr: string | null;
        inner_carton: string | null;
        master_carton: string | null;
      }>(
        `SELECT il.id, il.product_id, il.article, il.quantity, il.product_price, il.new_price,
                pv.description AS variant_desc, pv.color, pv.color_abb,
                p.class AS product_class, p.code AS product_code,
                p.in_, p.mstr, p.inner_carton, p.master_carton
         FROM invoice_lines il
         LEFT JOIN product_variants pv ON pv.id = il.product_id
         LEFT JOIN products p ON p.id = pv.product_id
         WHERE il.invoice_id = ?
         ORDER BY il.arrangement ASC, il.id ASC`,
        [mo.invoice_id]
      )
    : [];

  // Master BQ aggregation if mode === 'bq'
  const bqMaterials = new Map<
    string,
    { name: string; unit: string; type: string; jp: string; qty: number }
  >();
  if (mode === "bq") {
    for (const line of lines) {
      const qty = Number(line.quantity ?? 0);
      if (!line.product_id || qty <= 0) continue;

      const profMats = await dbQuery<{
        material_id: number;
        qty: string | null;
        material_name: string | null;
        unit: string | null;
        type: string | null;
        jp: string | null;
      }>(
        `SELECT ppm.material_id, ppm.qty, m.material_name, m.unit, m.type, m.jp
         FROM product_profile_materials ppm
         LEFT JOIN materials m ON m.id = ppm.material_id
         WHERE ppm.product_variant_id = ? AND ppm.material_id IS NOT NULL AND ppm.material_id != 0`,
        [line.product_id]
      );
      for (const pm of profMats) {
        const key = `M-${pm.material_id}`;
        const cur = bqMaterials.get(key) || {
          name: pm.material_name || `Material #${pm.material_id}`,
          unit: pm.unit || "",
          type: pm.type || "Material",
          jp: pm.jp || "NONE",
          qty: 0,
        };
        cur.qty += parseLegacyQty(pm.qty) * qty;
        bqMaterials.set(key, cur);
      }

      if (line.color_abb || line.color) {
        const colorMats = await dbQuery<{
          material_id: number;
          qty: string | null;
          material_name: string | null;
          unit: string | null;
          jp: string | null;
        }>(
          `SELECT cm.material_id, cm.qty, m.material_name, m.unit, m.jp
           FROM color_materials cm
           JOIN colors c ON c.id = cm.color_id
           LEFT JOIN materials m ON m.id = cm.material_id
           WHERE (c.code = ? OR c.name = ?) AND cm.material_id IS NOT NULL AND cm.material_id != 0`,
          [line.color_abb || "", line.color || ""]
        );
        for (const cm of colorMats) {
          const key = `C-${cm.material_id}`;
          const cur = bqMaterials.get(key) || {
            name: cm.material_name || `Material #${cm.material_id}`,
            unit: cm.unit || "",
            type: "Color Composition",
            jp: cm.jp || "NONE",
            qty: 0,
          };
          cur.qty += parseLegacyQty(cm.qty) * qty;
          bqMaterials.set(key, cur);
        }
      }
    }
  }

  const tabs: { key: PrintMode; label: string }[] = [
    { key: "with_price", label: "MO With Prices" },
    { key: "no_price", label: "MO Without Prices" },
    { key: "bq", label: "Master BQ" },
    { key: "labels", label: "Sticker Labels" },
  ];

  const totalQty = lines.reduce((s, l) => s + Number(l.quantity ?? 0), 0);
  const grandTotal = lines.reduce(
    (s, l) => s + Number(l.quantity ?? 0) * Number(l.new_price ?? l.product_price ?? 0),
    0
  );

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Link
            href={`/marketing-orders/${moId}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-zinc-200 rounded-lg hover:bg-zinc-50 text-zinc-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to MO #{moId}
          </Link>
          <div className="flex items-center bg-zinc-100 p-0.5 rounded-lg border border-zinc-200">
            {tabs.map((t) => (
              <Link
                key={t.key}
                href={`/marketing-orders/${moId}/print?mode=${t.key}`}
                className={`px-2.5 py-1 text-xs font-medium rounded-md ${
                  mode === t.key
                    ? "bg-white text-zinc-900 shadow-xs"
                    : "text-zinc-500 hover:text-zinc-800"
                }`}
              >
                {t.label}
              </Link>
            ))}
          </div>
        </div>
        <PrintButton />
      </div>

      <div className="bg-white border border-zinc-200 p-8 max-w-5xl mx-auto text-black print:border-0 print:p-0 text-[11px]">
        {/* Header */}
        <div className="border-b-2 border-black pb-3 mb-4 flex items-start justify-between">
          <div>
            <div className="text-lg font-bold">DEKOKRAFT INC.</div>
            <div className="text-xs font-semibold uppercase tracking-wider">
              {mode === "bq"
                ? `MARKETING ORDER #${mo.id} — MASTER BILL OF QUANTITY (BQ)`
                : mode === "labels"
                ? `MARKETING ORDER #${mo.id} — PRODUCT / CARTON LABELS`
                : mode === "no_price"
                ? `MARKETING ORDER #${mo.id} (PRODUCTION COPY)`
                : `MARKETING ORDER #${mo.id}`}
            </div>
          </div>
          <div className="text-right text-xs space-y-0.5">
            <div>
              <span className="font-bold">Customer:</span>{" "}
              {invoice?.company_name || invoice?.attn || "—"}
            </div>
            <div>
              <span className="font-bold">Invoice #:</span>{" "}
              {invoice
                ? invoice.invoice_number && invoice.invoice_number > 0
                  ? invoice.invoice_number
                  : invoice.id
                : "—"}
            </div>
            <div>
              <span className="font-bold">Date:</span> {formatDate(mo.date_created)}
            </div>
          </div>
        </div>

        {mode === "labels" ? (
          <div className="grid grid-cols-3 gap-3">
            {lines.map((l, idx) => {
              const stockNo = [l.product_class, l.product_code, l.color_abb]
                .filter(Boolean)
                .join("-");
              const cbm = computeCbm(l.master_carton);
              return (
                <div
                  key={l.id}
                  className="border border-black p-2.5 text-[10px] space-y-1 break-inside-avoid"
                >
                  <div className="font-bold border-b border-zinc-300 pb-0.5 flex justify-between">
                    <span>{invoice?.company_name || invoice?.attn || "DEKOKRAFT"}</span>
                    <span>#{idx + 1}</span>
                  </div>
                  <div>
                    <span className="font-semibold">Stock No:</span>{" "}
                    <span className="font-mono">{stockNo || l.product_id}</span>
                  </div>
                  <div>
                    <span className="font-semibold">Packing:</span> {l.in_ || "0"}/{l.mstr || "0"}{" "}
                    &bull; <span className="font-semibold">CBM:</span>{" "}
                    {cbm > 0 ? cbm.toFixed(4) : "—"}
                  </div>
                  <div>
                    <span className="font-semibold">Desc:</span> {l.variant_desc || "—"}
                  </div>
                  <div>
                    <span className="font-semibold">Color:</span> {l.color || "—"} &bull;{" "}
                    <span className="font-semibold">Qty:</span> {l.quantity}
                  </div>
                </div>
              );
            })}
          </div>
        ) : mode === "bq" ? (
          <table className="w-full border-collapse border border-black text-xs">
            <thead>
              <tr className="bg-zinc-100">
                <th className="border border-black px-2 py-1.5 text-left">#</th>
                <th className="border border-black px-2 py-1.5 text-left">Category</th>
                <th className="border border-black px-2 py-1.5 text-left">JP</th>
                <th className="border border-black px-2 py-1.5 text-left">Material</th>
                <th className="border border-black px-2 py-1.5 text-left">Unit</th>
                <th className="border border-black px-2 py-1.5 text-right">Total Qty</th>
              </tr>
            </thead>
            <tbody>
              {[...bqMaterials.values()].map((m, idx) => (
                <tr key={idx}>
                  <td className="border border-black px-2 py-1">{idx + 1}</td>
                  <td className="border border-black px-2 py-1">{m.type}</td>
                  <td className="border border-black px-2 py-1 font-mono">{m.jp}</td>
                  <td className="border border-black px-2 py-1 font-medium">{m.name}</td>
                  <td className="border border-black px-2 py-1">{m.unit || "—"}</td>
                  <td className="border border-black px-2 py-1 text-right font-mono font-semibold">
                    {m.qty.toFixed(3)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <>
            <table className="w-full border-collapse border border-black text-[10.5px] mb-6">
              <thead>
                <tr className="bg-zinc-100">
                  <th className="border border-black px-2 py-1 text-left">#</th>
                  <th className="border border-black px-2 py-1 text-left">Stock #</th>
                  <th className="border border-black px-2 py-1 text-left">Description</th>
                  <th className="border border-black px-2 py-1 text-left">Color</th>
                  <th className="border border-black px-2 py-1 text-center">In/Mstr</th>
                  <th className="border border-black px-2 py-1 text-left">Inner / Master Box</th>
                  <th className="border border-black px-2 py-1 text-right">Qty</th>
                  {mode === "with_price" && (
                    <>
                      <th className="border border-black px-2 py-1 text-right">U. Price</th>
                      <th className="border border-black px-2 py-1 text-right">Total</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {lines.map((l, idx) => {
                  const stockNo = [l.product_class, l.product_code, l.color_abb]
                    .filter(Boolean)
                    .join("-");
                  const price = Number(l.new_price ?? l.product_price ?? 0);
                  const qty = Number(l.quantity ?? 0);
                  return (
                    <tr key={l.id}>
                      <td className="border border-black px-2 py-1">{idx + 1}</td>
                      <td className="border border-black px-2 py-1 font-mono">
                        {stockNo || l.product_id}
                      </td>
                      <td className="border border-black px-2 py-1">{l.variant_desc || "—"}</td>
                      <td className="border border-black px-2 py-1">{l.color || "—"}</td>
                      <td className="border border-black px-2 py-1 text-center">
                        {l.in_ || "0"}/{l.mstr || "0"}
                      </td>
                      <td className="border border-black px-2 py-1 text-[10px]">
                        {l.inner_carton || "—"} / {l.master_carton || "—"}
                      </td>
                      <td className="border border-black px-2 py-1 text-right font-mono">{qty}</td>
                      {mode === "with_price" && (
                        <>
                          <td className="border border-black px-2 py-1 text-right font-mono">
                            {formatMoney(price, currencySymbol)}
                          </td>
                          <td className="border border-black px-2 py-1 text-right font-mono font-semibold">
                            {formatMoney(qty * price, currencySymbol)}
                          </td>
                        </>
                      )}
                    </tr>
                  );
                })}
                <tr className="font-bold bg-zinc-50">
                  <td colSpan={6} className="border border-black px-2 py-1.5 text-right">
                    TOTAL QTY
                  </td>
                  <td className="border border-black px-2 py-1.5 text-right font-mono">
                    {totalQty}
                  </td>
                  {mode === "with_price" && (
                    <td colSpan={2} className="border border-black px-2 py-1.5 text-right font-mono">
                      {currencyCode} {formatMoney(grandTotal, currencySymbol)}
                    </td>
                  )}
                </tr>
              </tbody>
            </table>

            <div className="grid grid-cols-3 gap-6 pt-8 text-center text-xs">
              <div>
                <div className="border-t border-black pt-1 font-semibold">Resin Dept.</div>
              </div>
              <div>
                <div className="border-t border-black pt-1 font-semibold">Spray Dept.</div>
              </div>
              <div>
                <div className="border-t border-black pt-1 font-semibold">Finishing Dept.</div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
