import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { dbQuery, dbQueryOne } from "@/db";
import { getAppSettings } from "@/lib/app-settings";
import { ProductProfileEditor } from "@/components/product-profile-editor";
import { ProductThumbnail } from "@/components/product-thumbnail";
import { formatDate, formatMoney, parseLegacyQty } from "@/lib/legacy";

export const dynamic = "force-dynamic";

export default async function ProductProfileDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profileId = Number(id);
  const { currencySymbol } = getAppSettings();

  const profile = await dbQueryOne<Record<string, unknown>>(
    `SELECT pp.*, pv.description AS variant_desc, pv.color, pv.color_abb, pv.cover_image
     FROM product_profiles pp
     LEFT JOIN product_variants pv ON pv.id = pp.product_variant_id
     WHERE pp.id = ?`,
    [profileId]
  );

  if (!profile) notFound();

  const variantId = Number(profile.product_variant_id || 0);

  const [groups, bomRows, priceHistory] = await Promise.all([
    dbQuery<{ id: number; material_group_name: string | null }>(
      `SELECT id, material_group_name FROM product_material_group WHERE product_profile_id = ? ORDER BY id ASC`,
      [profileId]
    ),
    dbQuery<{
      id: number;
      material_id: number | null;
      qty: string | null;
      product_material_group_id: number | null;
      material_name: string | null;
      unit: string | null;
    }>(
      `SELECT ppm.id, ppm.material_id, ppm.qty, ppm.product_material_group_id,
              m.material_name, m.unit
       FROM product_profile_materials ppm
       LEFT JOIN materials m ON m.id = ppm.material_id
       WHERE ppm.product_profile_id = ? AND ppm.material_id IS NOT NULL AND ppm.material_id != 0
       ORDER BY ppm.id ASC`,
      [profileId]
    ),
    variantId > 0
      ? dbQuery<{ id: number; price: number | null; date_created: string | null }>(
          `SELECT id, price, date_created FROM product_price_history
           WHERE product_id = ? ORDER BY id DESC LIMIT 20`,
          [variantId]
        )
      : Promise.resolve([]),
  ]);

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Link
          href="/products"
          className="p-2 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-600"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <ProductThumbnail
          filename={profile.cover_image as string | null}
          alt={String(profile.variant_desc || profileId)}
          size="lg"
        />
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            Product Profile #{profileId} — {String(profile.variant_desc || "")}{" "}
            {profile.color_abb ? `(${String(profile.color_abb)})` : ""}
          </h1>
          <p className="text-xs text-zinc-500">Costing breakdown, grouped BOM &amp; price history</p>
        </div>
      </div>

      <ProductProfileEditor profileId={profileId} initialData={profile} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-white rounded-xl border border-zinc-200/80 shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-zinc-100">
            <h2 className="text-sm font-semibold text-zinc-900">
              Grouped Materials BOM ({groups.length} groups, {bomRows.length} items)
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-zinc-50 text-[11px] uppercase text-zinc-500 border-b border-zinc-200/80">
                <tr>
                  <th className="px-4 py-2.5">Group</th>
                  <th className="px-4 py-2.5">Material</th>
                  <th className="px-4 py-2.5">Unit</th>
                  <th className="px-4 py-2.5 text-right">Qty</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {bomRows.map((row) => {
                  const grp = groups.find((g) => g.id === row.product_material_group_id);
                  return (
                    <tr key={row.id} className="hover:bg-zinc-50/70">
                      <td className="px-4 py-2 text-xs text-zinc-500">
                        {grp?.material_group_name || "General"}
                      </td>
                      <td className="px-4 py-2 text-xs font-medium text-zinc-900">
                        {row.material_name || `Material #${row.material_id}`}
                      </td>
                      <td className="px-4 py-2 text-xs text-zinc-500">{row.unit || "—"}</td>
                      <td className="px-4 py-2 text-xs text-right font-mono tabular-nums">
                        {parseLegacyQty(row.qty)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-xl border border-zinc-200/80 shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-zinc-100">
            <h2 className="text-sm font-semibold text-zinc-900">Product Price History</h2>
          </div>
          <div className="divide-y divide-zinc-100 max-h-96 overflow-y-auto">
            {priceHistory.length === 0 ? (
              <div className="p-5 text-xs text-zinc-400 text-center">No price history recorded.</div>
            ) : (
              priceHistory.map((ph) => (
                <div key={ph.id} className="px-5 py-2.5 flex items-center justify-between text-xs">
                  <span className="font-mono font-semibold text-zinc-900 tabular-nums">
                    {formatMoney(ph.price, currencySymbol)}
                  </span>
                  <span className="text-zinc-400 tabular-nums">{formatDate(ph.date_created)}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
