import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { dbQuery, dbQueryOne } from "@/db";
import { getAppSettings } from "@/lib/app-settings";
import { ColorBomEditor } from "@/components/color-bom-editor";
import { StatusBadge } from "@/components/status-badge";

export const dynamic = "force-dynamic";

export default async function ColorDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const colorId = Number(id);
  const { currencySymbol } = getAppSettings();

  const [color, bomItems, materials] = await Promise.all([
    dbQueryOne<{ id: number; name: string | null; code: string | null; status: number | null }>(
      `SELECT id, name, code, status FROM colors WHERE id = ?`,
      [colorId]
    ),
    dbQuery<{ id: number; material_id: number; qty: string | null }>(
      `SELECT id, material_id, qty FROM color_materials
       WHERE color_id = ? AND material_id IS NOT NULL AND material_id != 0
       ORDER BY id ASC`,
      [colorId]
    ),
    dbQuery<{ id: number; material_name: string | null; unit: string | null; cost: number | null }>(
      `SELECT id, material_name, unit, cost FROM materials
       WHERE status IS NULL OR status != 3 ORDER BY material_name ASC`
    ),
  ]);

  if (!color) notFound();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/colors"
            className="p-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-600"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold text-slate-900">
                {color.name} ({color.code})
              </h1>
              <StatusBadge status={color.status} />
            </div>
            <p className="text-xs text-slate-500">Color #{color.id} — Relational Material BOM</p>
          </div>
        </div>
      </div>

      <ColorBomEditor
        colorId={color.id}
        initialItems={bomItems}
        materials={materials}
        currencySymbol={currencySymbol}
      />
    </div>
  );
}
