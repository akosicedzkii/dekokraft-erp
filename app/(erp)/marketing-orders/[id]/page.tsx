import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Printer } from "lucide-react";
import { dbQuery, dbQueryOne } from "@/db";
import { getAppSettings } from "@/lib/app-settings";
import { IssueChargeSlipButton } from "@/components/issue-charge-slip-button";
import { StatusBadge } from "@/components/status-badge";
import { formatDate, formatMoney, parseLegacyQty } from "@/lib/legacy";

export const dynamic = "force-dynamic";

export default async function MarketingOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const moId = Number(id);
  const { currencySymbol } = getAppSettings();

  const mo = await dbQueryOne<{
    id: number;
    invoice_id: number | null;
    status: string | null;
    date_created: string | null;
  }>(`SELECT id, invoice_id, status, date_created FROM marketing_order WHERE id = ?`, [moId]);

  if (!mo) notFound();

  const [lines, subcons] = await Promise.all([
    mo.invoice_id
      ? dbQuery<{
          id: number;
          product_id: number | null;
          quantity: number | null;
          description: string | null;
          color: string | null;
          color_abb: string | null;
        }>(
          `SELECT il.id, il.product_id, il.quantity, pv.description, pv.color, pv.color_abb
           FROM invoice_lines il
           LEFT JOIN product_variants pv ON pv.id = il.product_id
           WHERE il.invoice_id = ?`,
          [mo.invoice_id]
        )
      : Promise.resolve([]),
    dbQuery<{ id: number; name: string | null }>(
      `SELECT id, name FROM subcon WHERE status IS NULL OR status != 3 ORDER BY name ASC`
    ),
  ]);

  // Explode BOM materials across all invoice lines (product_profile_materials + color_materials)
  const exploded = new Map<
    number,
    { material_id: number; name: string; unit: string; cost: number; totalQty: number }
  >();

  for (const line of lines) {
    const lineQty = Number(line.quantity ?? 0);
    if (!line.product_id || lineQty <= 0) continue;

    const profMats = await dbQuery<{
      material_id: number;
      qty: string | null;
      material_name: string | null;
      unit: string | null;
      cost: number | null;
    }>(
      `SELECT ppm.material_id, ppm.qty, m.material_name, m.unit, m.cost
       FROM product_profile_materials ppm
       LEFT JOIN materials m ON m.id = ppm.material_id
       WHERE ppm.product_variant_id = ? AND ppm.material_id IS NOT NULL AND ppm.material_id != 0`,
      [line.product_id]
    );

    for (const pm of profMats) {
      const addQty = parseLegacyQty(pm.qty) * lineQty;
      const cur = exploded.get(pm.material_id) || {
        material_id: pm.material_id,
        name: pm.material_name || `Material #${pm.material_id}`,
        unit: pm.unit || "",
        cost: Number(pm.cost ?? 0),
        totalQty: 0,
      };
      cur.totalQty += addQty;
      exploded.set(pm.material_id, cur);
    }

    if (line.color_abb || line.color) {
      const colorMats = await dbQuery<{
        material_id: number;
        qty: string | null;
        material_name: string | null;
        unit: string | null;
        cost: number | null;
      }>(
        `SELECT cm.material_id, cm.qty, m.material_name, m.unit, m.cost
         FROM color_materials cm
         JOIN colors c ON c.id = cm.color_id
         LEFT JOIN materials m ON m.id = cm.material_id
         WHERE (c.code = ? OR c.name = ?) AND cm.material_id IS NOT NULL AND cm.material_id != 0`,
        [line.color_abb || "", line.color || ""]
      );

      for (const cm of colorMats) {
        const addQty = parseLegacyQty(cm.qty) * lineQty;
        const cur = exploded.get(cm.material_id) || {
          material_id: cm.material_id,
          name: cm.material_name || `Material #${cm.material_id}`,
          unit: cm.unit || "",
          cost: Number(cm.cost ?? 0),
          totalQty: 0,
        };
        cur.totalQty += addQty;
        exploded.set(cm.material_id, cur);
      }
    }
  }

  const mrpRows = [...exploded.values()].sort((a, b) => a.name.localeCompare(b.name));
  const totalEstCost = mrpRows.reduce((s, r) => s + r.totalQty * r.cost, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/marketing-orders"
            className="p-2 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-600"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
                Marketing Order #{mo.id}
              </h1>
              <StatusBadge status={mo.status} />
            </div>
            <p className="text-xs text-zinc-500 mt-0.5">
              Linked Invoice:{" "}
              {mo.invoice_id ? (
                <Link href={`/invoices/${mo.invoice_id}`} className="text-emerald-700 hover:underline">
                  #{mo.invoice_id}
                </Link>
              ) : (
                "—"
              )}{" "}
              &bull; {formatDate(mo.date_created)} &bull; {lines.length} order lines
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href={`/marketing-orders/${mo.id}/print?mode=with_price`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-zinc-200 rounded-lg hover:bg-zinc-50 text-zinc-700"
          >
            <Printer className="h-3.5 w-3.5" />
            MO Print Suite (4 Modes)
          </Link>
        </div>
      </div>

      <IssueChargeSlipButton moId={mo.id} subcons={subcons} />

      <div className="bg-white rounded-xl border border-zinc-200/80 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-zinc-100 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900">
              Material Requirements Explosion (MRP)
            </h2>
            <p className="text-xs text-zinc-500">
              Aggregated from Product Profile BOMs &amp; Color Formulas ({mrpRows.length} materials)
            </p>
          </div>
          <div className="text-xs font-medium text-zinc-700">
            Est. Material Cost:{" "}
            <span className="font-mono font-semibold text-emerald-700">
              {formatMoney(totalEstCost, currencySymbol)}
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-zinc-50 text-[11px] uppercase text-zinc-500 border-b border-zinc-200/80">
              <tr>
                <th className="px-4 py-2.5">Material</th>
                <th className="px-4 py-2.5">Unit</th>
                <th className="px-4 py-2.5 text-right">Required Qty</th>
                <th className="px-4 py-2.5 text-right">Unit Cost</th>
                <th className="px-4 py-2.5 text-right">Est. Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {mrpRows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-xs text-zinc-400">
                    No BOM materials linked to the variants on this Marketing Order yet.
                  </td>
                </tr>
              ) : (
                mrpRows.map((r) => (
                  <tr key={r.material_id} className="hover:bg-zinc-50/70">
                    <td className="px-4 py-2.5 text-xs font-medium text-zinc-900">{r.name}</td>
                    <td className="px-4 py-2.5 text-xs text-zinc-500">{r.unit || "—"}</td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums">
                      {r.totalQty.toFixed(3)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums">
                      {formatMoney(r.cost, currencySymbol)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs font-semibold tabular-nums">
                      {formatMoney(r.totalQty * r.cost, currencySymbol)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
