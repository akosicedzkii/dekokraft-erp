import Link from "next/link";
import { dbQuery } from "@/db";
import { StatusBadge } from "@/components/status-badge";
import { CloneProfileButton } from "@/components/clone-profile-button";

export const dynamic = "force-dynamic";

export default async function ProductProfilesPage() {
  const rows = await dbQuery<{
    id: number;
    product_variant_id: number | null;
    variant_desc: string | null;
    color: string | null;
    color_abb: string | null;
    net_weight: string;
    selling_lc: string;
    subcon_lc: string;
    derived_price_a: string;
    derived_price_b: string;
    status: number | null;
  }>(
    `SELECT pp.id, pp.product_variant_id, pv.description AS variant_desc,
            pv.color, pv.color_abb, pv.status,
            pp.net_weight, pp.selling_lc, pp.subcon_lc, pp.derived_price_a, pp.derived_price_b
     FROM product_profiles pp
     LEFT JOIN product_variants pv ON pv.id = pp.product_variant_id
     ORDER BY pp.id DESC LIMIT 200`
  );

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Product Profile</h1>
        <p className="text-xs text-slate-500">
          Costing sheets, labor/material breakdowns &amp; grouped BOMs (product_profiles)
        </p>
      </div>

      <div className="bg-white rounded-lg border border-slate-200 shadow-xs overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-xs uppercase text-slate-600 border-b border-slate-200">
            <tr>
              <th className="px-4 py-2.5">Profile ID</th>
              <th className="px-4 py-2.5">Product Variant</th>
              <th className="px-4 py-2.5">Net Weight</th>
              <th className="px-4 py-2.5">Selling LC</th>
              <th className="px-4 py-2.5">Subcon LC</th>
              <th className="px-4 py-2.5">Price A / B</th>
              <th className="px-4 py-2.5">Status</th>
              <th className="px-4 py-2.5 text-right">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                  No product profiles found.
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5 font-mono text-xs">#{r.id}</td>
                  <td className="px-4 py-2.5 text-slate-800 font-medium">
                    {r.variant_desc || `Variant #${r.product_variant_id}`}{" "}
                    {r.color_abb ? `(${r.color_abb})` : ""}
                  </td>
                  <td className="px-4 py-2.5 text-xs">{r.net_weight || "—"}</td>
                  <td className="px-4 py-2.5 text-xs font-mono">{r.selling_lc}</td>
                  <td className="px-4 py-2.5 text-xs font-mono">{r.subcon_lc}</td>
                  <td className="px-4 py-2.5 text-xs font-mono">
                    {r.derived_price_a} / {r.derived_price_b}
                  </td>
                  <td className="px-4 py-2.5">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="px-4 py-2.5 text-right space-x-2 whitespace-nowrap">
                    <Link
                      href={`/products/${r.id}`}
                      className="text-xs font-medium text-emerald-700 hover:underline"
                    >
                      View Costing &amp; BOM
                    </Link>
                    <CloneProfileButton profileId={r.id} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
