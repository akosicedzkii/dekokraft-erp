"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Coins, Check } from "lucide-react";
import { toast } from "sonner";
import { CURRENCY_PRESETS, type AppSettings } from "@/lib/app-settings-constants";

export function CurrencySettingsClient({ initialSettings }: { initialSettings: AppSettings }) {
  const router = useRouter();
  const [code, setCode] = useState(initialSettings.currencyCode);
  const [symbol, setSymbol] = useState(initialSettings.currencySymbol);
  const [saving, setSaving] = useState(false);

  async function save(nextCode = code, nextSymbol = symbol) {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/currency", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currencyCode: nextCode, currencySymbol: nextSymbol }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to save currency");
        return;
      }
      setCode(data.settings.currencyCode);
      setSymbol(data.settings.currencySymbol);
      toast.success(`Currency set to ${data.settings.currencyCode} (${data.settings.currencySymbol})`);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="bg-white rounded-xl border border-zinc-200/80 shadow-xs p-5 space-y-4">
      <div className="flex items-center justify-between border-b border-zinc-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center border border-emerald-100">
            <Coins className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-zinc-900">Currency &amp; Display Format</h2>
            <p className="text-xs text-zinc-500">
              Active currency:{" "}
              <span className="font-semibold text-zinc-900">
                {code} ({symbol})
              </span>
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {CURRENCY_PRESETS.map((preset) => {
          const active = code === preset.currencyCode && symbol === preset.currencySymbol;
          return (
            <button
              key={preset.currencyCode}
              type="button"
              disabled={saving}
              onClick={() => save(preset.currencyCode, preset.currencySymbol)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                active
                  ? "bg-emerald-700 text-white border-emerald-700"
                  : "bg-zinc-50 text-zinc-700 border-zinc-200 hover:bg-zinc-100"
              }`}
            >
              {active && <Check className="h-3.5 w-3.5" />}
              <span>
                {preset.currencyCode} ({preset.currencySymbol})
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 items-end">
        <div>
          <label className="block text-xs font-medium text-zinc-600 mb-1">Custom Code</label>
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            maxLength={10}
            className="w-full px-3 py-1.5 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            placeholder="USD"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-zinc-600 mb-1">Custom Symbol</label>
          <input
            value={symbol}
            onChange={(e) => setSymbol(e.target.value)}
            maxLength={5}
            className="w-full px-3 py-1.5 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            placeholder="$"
          />
        </div>
        <div>
          <button
            type="button"
            disabled={saving}
            onClick={() => save()}
            className="w-full sm:w-auto px-4 py-2 text-xs font-medium bg-zinc-900 hover:bg-zinc-800 text-white rounded-lg disabled:opacity-60 cursor-pointer"
          >
            {saving ? "Saving..." : "Save Custom Currency"}
          </button>
        </div>
      </div>
    </div>
  );
}
