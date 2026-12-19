import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { dbQuery, dbQueryOne } from "@/db";
import { getAppSettings } from "@/lib/app-settings";
import { formatDate, formatMoney } from "@/lib/legacy";

export const dynamic = "force-dynamic";

export default async function MaterialDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const matId = Number(id);
  const { currencySymbol } = getAppSettings();

  const material = await dbQueryOne<{
    id: number;
    material_name: string | null;
    unit: string | null;
    cost: number | null;
    type: string;
    conversion_unit: string;
    conversion_type: number;
  }>(
    `SELECT id, material_name, unit, cost, type, conversion_unit, conversion_type FROM materials WHERE id = ?`,
    [matId]
  );

  if (!material) notFound();

  const history = await dbQuery<{ id: number; price: number | null; date_created: string | null }>(
    `SELECT id, price, date_created FROM materials_price_history WHERE materials_id = ? ORDER BY id DESC LIMIT 30`,
    [matId]
  );

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Link
          href="/materials"
          className="p-2 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-600"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            {material.material_name}
          </h1>
          <p className="text-xs text-zinc-500">
            Type: {material.type || "—"} &bull; Unit: {material.unit || "—"} &bull; Current Cost:{" "}
            {formatMoney(material.cost, currencySymbol)}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-zinc-200/80 shadow-xs overflow-hidden max-w-2xl">
        <div className="px-5 py-3.5 border-b border-zinc-100">
          <h2 className="text-sm font-semibold text-zinc-900">Material Price History</h2>
        </div>
        <div className="divide-y divide-zinc-100">
          {history.length === 0 ? (
            <div className="p-6 text-center text-xs text-zinc-400">
              No price history entries for this material.
            </div>
          ) : (
            history.map((h) => (
              <div key={h.id} className="px-5 py-2.5 flex items-center justify-between text-xs">
                <span className="font-mono font-semibold text-zinc-900 tabular-nums">
                  {formatMoney(h.price, currencySymbol)}
                </span>
                <span className="text-zinc-400 tabular-nums">{formatDate(h.date_created)}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
