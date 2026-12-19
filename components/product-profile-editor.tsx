"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";
import { toast } from "sonner";

const COST_FIELDS = [
  { key: "net_weight", label: "Net Weight" },
  { key: "peso_conversion", label: "Peso Conversion" },
  { key: "selling_lc", label: "Selling LC" },
  { key: "subcon_lc", label: "Subcon LC" },
  { key: "derived_price_a", label: "Derived Price A" },
  { key: "derived_price_b", label: "Derived Price B" },
  { key: "provided_resin_mat", label: "Resin Material" },
  { key: "provided_resin_lab", label: "Resin Labor" },
  { key: "provided_finishing_mat", label: "Finishing Material" },
  { key: "provided_finishing_lab", label: "Finishing Labor" },
  { key: "provided_artist_mat", label: "Artist Material" },
  { key: "provided_artist_lab", label: "Artist Labor" },
  { key: "in_box_cost", label: "Inner Box Cost" },
  { key: "mstr_box_cost", label: "Master Box Cost" },
] as const;

export function ProductProfileEditor({
  profileId,
  initialData,
}: {
  profileId: number;
  initialData: Record<string, unknown>;
}) {
  const router = useRouter();
  const [form, setForm] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    for (const f of COST_FIELDS) {
      init[f.key] = String(initialData[f.key] ?? "");
    }
    return init;
  });
  const [saving, setSaving] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/products/${profileId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        toast.error(d.error || "Save failed");
        return;
      }
      toast.success("Product Profile costing saved");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSave}
      className="bg-white rounded-xl border border-zinc-200/80 shadow-xs p-5 space-y-4"
    >
      <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
        <h2 className="text-sm font-semibold text-zinc-900">Costing Sheet</h2>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg disabled:opacity-60 cursor-pointer"
        >
          <Save className="h-3.5 w-3.5" />
          {saving ? "Saving..." : "Save Costing"}
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {COST_FIELDS.map((f) => (
          <div key={f.key}>
            <label className="block text-[11px] font-medium text-zinc-500 mb-1">{f.label}</label>
            <input
              value={form[f.key] ?? ""}
              onChange={(e) => setForm((prev) => ({ ...prev, [f.key]: e.target.value }))}
              className="w-full px-2.5 py-1.5 text-xs font-mono border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/30"
            />
          </div>
        ))}
      </div>
    </form>
  );
}
