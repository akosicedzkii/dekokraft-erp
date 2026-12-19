"use client";

import { useState } from "react";
import { History, X } from "lucide-react";
import { CrudModule, type FieldSpec } from "@/components/crud-module";
import { formatDate, formatMoney } from "@/lib/legacy";

interface PriceRow {
  id: number;
  price: number | null;
  date_created: string | null;
  color: string | null;
  color_abb: string | null;
}

export function CategoriesClient({
  initialRows,
  fields,
  serverPagination,
  currencySymbol,
}: {
  initialRows: Record<string, unknown>[];
  fields: FieldSpec[];
  serverPagination: {
    page: number;
    pageSize: number;
    total: number;
    q: string;
    status: string;
  };
  currencySymbol: string;
}) {
  const [priceModal, setPriceModal] = useState<{
    title: string;
    rows: PriceRow[];
    loading: boolean;
  } | null>(null);

  async function openOldPrices(row: Record<string, unknown>) {
    const title = String(row.title || row.code || `Category #${row.id}`);
    setPriceModal({ title, rows: [], loading: true });
    try {
      const res = await fetch(`/api/categories/${row.id}/prices`);
      const data = await res.json();
      setPriceModal({ title, rows: data.rows || [], loading: false });
    } catch {
      setPriceModal({ title, rows: [], loading: false });
    }
  }

  return (
    <>
      <CrudModule
        title="Product Category"
        subtitle="Master product categories (products table)"
        resource="categories"
        initialRows={initialRows}
        serverPagination={serverPagination}
        columnsConfig={[
          { key: "id", header: "ID" },
          { key: "code", header: "Code" },
          { key: "title", header: "Title" },
          { key: "class", header: "Class" },
          { key: "fob", header: "FOB" },
          { key: "location", header: "Location" },
          { key: "status", header: "Status", isStatus: true },
        ]}
        fields={fields}
        extraRowAction={(row) => (
          <button
            type="button"
            onClick={() => openOldPrices(row)}
            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded hover:bg-emerald-100 cursor-pointer"
            title="Show Old Prices"
          >
            <History className="h-3 w-3" />
            Old Prices
          </button>
        )}
      />

      {priceModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-zinc-200 shadow-xl w-full max-w-md max-h-[80vh] flex flex-col">
            <div className="px-5 py-3.5 border-b border-zinc-200 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-zinc-900 truncate pr-2">
                Old Prices — {priceModal.title}
              </h2>
              <button
                type="button"
                onClick={() => setPriceModal(null)}
                className="p-1 text-zinc-400 hover:text-zinc-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto divide-y divide-zinc-100">
              {priceModal.loading ? (
                <div className="py-6 text-center text-xs text-zinc-400">Loading history...</div>
              ) : priceModal.rows.length === 0 ? (
                <div className="py-6 text-center text-xs text-zinc-400">
                  No historical price entries found.
                </div>
              ) : (
                priceModal.rows.map((p) => (
                  <div key={p.id} className="py-2 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-mono font-semibold text-zinc-900 tabular-nums">
                        {formatMoney(p.price, currencySymbol)}
                      </span>
                      {p.color_abb && (
                        <span className="ml-2 text-zinc-500">({p.color_abb})</span>
                      )}
                    </div>
                    <span className="text-zinc-400 tabular-nums">
                      {formatDate(p.date_created)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
