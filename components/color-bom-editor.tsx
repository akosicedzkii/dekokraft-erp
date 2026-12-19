"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Save } from "lucide-react";
import { toast } from "sonner";
import { formatMoney, parseLegacyQty } from "@/lib/legacy";

interface MaterialOption {
  id: number;
  material_name: string | null;
  unit: string | null;
  cost: number | null;
}

interface BomRow {
  material_id: number;
  qty: string;
}

export function ColorBomEditor({
  colorId,
  initialItems,
  materials,
  currencySymbol = "$",
}: {
  colorId: number;
  initialItems: { id: number; material_id: number; qty: string | null }[];
  materials: MaterialOption[];
  currencySymbol?: string;
}) {
  const router = useRouter();
  const [items, setItems] = useState<BomRow[]>(
    initialItems.map((it) => ({
      material_id: it.material_id,
      qty: String(parseLegacyQty(it.qty)),
    }))
  );
  const [saving, setSaving] = useState(false);

  const matMap = new Map(materials.map((m) => [m.id, m]));

  function addRow() {
    const firstMat = materials[0]?.id ?? 0;
    if (!firstMat) {
      toast.error("No active materials available");
      return;
    }
    setItems((prev) => [...prev, { material_id: firstMat, qty: "0" }]);
  }

  function removeRow(idx: number) {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  }

  function updateRow(idx: number, patch: Partial<BomRow>) {
    setItems((prev) => prev.map((row, i) => (i === idx ? { ...row, ...patch } : row)));
  }

  async function saveBom() {
    setSaving(true);
    try {
      const res = await fetch(`/api/colors/${colorId}/materials`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((it) => ({
            material_id: Number(it.material_id),
            qty: Number(it.qty || 0),
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to save BOM");
        return;
      }
      toast.success(`Saved ${data.count} BOM material(s)`);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  const totalCost = items.reduce((sum, it) => {
    const mat = matMap.get(Number(it.material_id));
    const q = parseLegacyQty(it.qty);
    return sum + q * Number(mat?.cost ?? 0);
  }, 0);

  return (
    <div className="bg-white rounded-lg border border-slate-200 shadow-xs">
      <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Color Materials BOM (color_materials)
          </h2>
          <p className="text-xs text-slate-500">
            Estimated formula cost:{" "}
            <span className="font-semibold text-emerald-700">
              {formatMoney(totalCost, currencySymbol)}
            </span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={addRow}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Material
          </button>
          <button
            type="button"
            onClick={saveBom}
            disabled={saving}
            className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-medium bg-emerald-700 hover:bg-emerald-800 text-white rounded-md disabled:opacity-60 cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? "Saving..." : "Save BOM"}
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-xs uppercase text-slate-600 border-b border-slate-200">
            <tr>
              <th className="px-4 py-2.5">Material</th>
              <th className="px-4 py-2.5 w-32">Unit</th>
              <th className="px-4 py-2.5 w-40">Qty (decimal)</th>
              <th className="px-4 py-2.5 w-32 text-right">Line Cost</th>
              <th className="px-4 py-2.5 w-16"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-xs text-slate-400">
                  No materials assigned to this color yet. Click &ldquo;Add Material&rdquo; to begin.
                </td>
              </tr>
            ) : (
              items.map((row, idx) => {
                const mat = matMap.get(Number(row.material_id));
                const lineCost = parseLegacyQty(row.qty) * Number(mat?.cost ?? 0);
                return (
                  <tr key={idx}>
                    <td className="px-4 py-2">
                      <select
                        value={row.material_id}
                        onChange={(e) =>
                          updateRow(idx, { material_id: Number(e.target.value) })
                        }
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600"
                      >
                        {materials.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.material_name} ({m.unit})
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-2 text-xs text-slate-500">{mat?.unit || "—"}</td>
                    <td className="px-4 py-2">
                      <input
                        type="number"
                        step="0.001"
                        min="0"
                        value={row.qty}
                        onChange={(e) => updateRow(idx, { qty: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600"
                      />
                    </td>
                    <td className="px-4 py-2 text-xs text-right font-mono text-slate-700">
                      {formatMoney(lineCost, currencySymbol)}
                    </td>
                    <td className="px-4 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => removeRow(idx)}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                        title="Remove"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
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
