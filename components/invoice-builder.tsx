"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Search, Save } from "lucide-react";
import { toast } from "sonner";
import { formatMoney } from "@/lib/legacy";

interface OptionItem {
  id: number;
  label: string;
}

interface VariantHit {
  id: number;
  description: string | null;
  color: string | null;
  color_abb: string | null;
  code: string | null;
  fob: number | null;
}

interface LineItem {
  product_id: number;
  label: string;
  article: string;
  quantity: number;
  product_price: number;
  discount: number;
}

export function InvoiceBuilder({
  customers,
  banks,
  paymentTerms,
  currencySymbol,
}: {
  customers: OptionItem[];
  banks: { name: string }[];
  paymentTerms: { name: string }[];
  currencySymbol: string;
}) {
  const router = useRouter();
  const [customerId, setCustomerId] = useState(customers[0]?.id ?? 1);
  const [invoiceType, setInvoiceType] = useState("Proforma Invoice");
  const [bank, setBank] = useState(banks[0]?.name ?? "");
  const [paymentTerm, setPaymentTerm] = useState(paymentTerms[0]?.name ?? "");
  const [attn, setAttn] = useState("");
  const [remarks, setRemarks] = useState("");
  const [status, setStatus] = useState(0);
  const [lines, setLines] = useState<LineItem[]>([]);

  const [variantQuery, setVariantQuery] = useState("");
  const [hits, setHits] = useState<VariantHit[]>([]);
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);

  async function searchVariants(q: string) {
    setVariantQuery(q);
    if (!q.trim()) {
      setHits([]);
      return;
    }
    setSearching(true);
    try {
      const res = await fetch(`/api/variants/search?q=${encodeURIComponent(q.trim())}`);
      if (res.ok) {
        const data = await res.json();
        setHits(data.rows || []);
      }
    } finally {
      setSearching(false);
    }
  }

  function addVariant(v: VariantHit) {
    setLines((prev) => [
      ...prev,
      {
        product_id: v.id,
        label: `${v.code ? `[${v.code}] ` : ""}${v.description || `Variant #${v.id}`} ${
          v.color_abb ? `(${v.color_abb})` : ""
        }`,
        article: "",
        quantity: 12,
        product_price: Number(v.fob || 0),
        discount: 0,
      },
    ]);
    setVariantQuery("");
    setHits([]);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (lines.length === 0) {
      toast.error("Add at least one line item");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_id: customerId,
          invoice_type: invoiceType,
          bank,
          payment_terms: paymentTerm,
          attn,
          remarks,
          status,
          lines: lines.map((l) => ({
            product_id: l.product_id,
            article: l.article,
            quantity: Number(l.quantity),
            product_price: Number(l.product_price),
            discount: Number(l.discount || 0),
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to create invoice");
        return;
      }
      toast.success(`Invoice #${data.id} created`);
      router.push(`/invoices/${data.id}`);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  const grandTotal = lines.reduce(
    (sum, l) => sum + l.quantity * l.product_price * (1 - (l.discount || 0) / 100),
    0
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="bg-white rounded-xl border border-zinc-200/80 p-5 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-medium text-zinc-600 mb-1">Customer</label>
          <select
            value={customerId}
            onChange={(e) => setCustomerId(Number(e.target.value))}
            className="w-full px-3 py-1.5 text-sm border border-zinc-200 rounded-lg"
          >
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-zinc-600 mb-1">Invoice Type</label>
          <select
            value={invoiceType}
            onChange={(e) => setInvoiceType(e.target.value)}
            className="w-full px-3 py-1.5 text-sm border border-zinc-200 rounded-lg"
          >
            <option>Proforma Invoice</option>
            <option>Commercial Invoice</option>
            <option>Sample Invoice</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-zinc-600 mb-1">Attn</label>
          <input
            value={attn}
            onChange={(e) => setAttn(e.target.value)}
            className="w-full px-3 py-1.5 text-sm border border-zinc-200 rounded-lg"
            placeholder="Buyer contact name"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-zinc-600 mb-1">Bank</label>
          <select
            value={bank}
            onChange={(e) => setBank(e.target.value)}
            className="w-full px-3 py-1.5 text-sm border border-zinc-200 rounded-lg"
          >
            <option value="">— Select Bank —</option>
            {banks.map((b) => (
              <option key={b.name} value={b.name}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-zinc-600 mb-1">Payment Terms</label>
          <select
            value={paymentTerm}
            onChange={(e) => setPaymentTerm(e.target.value)}
            className="w-full px-3 py-1.5 text-sm border border-zinc-200 rounded-lg"
          >
            <option value="">— Select Terms —</option>
            {paymentTerms.map((t) => (
              <option key={t.name} value={t.name}>
                {t.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-zinc-600 mb-1">Status</label>
          <select
            value={status}
            onChange={(e) => setStatus(Number(e.target.value))}
            className="w-full px-3 py-1.5 text-sm border border-zinc-200 rounded-lg"
          >
            <option value={0}>Pending / Draft (0)</option>
            <option value={1}>Active / Confirmed (1)</option>
          </select>
        </div>
        <div className="sm:col-span-2 lg:col-span-3">
          <label className="block text-xs font-medium text-zinc-600 mb-1">Remarks</label>
          <input
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            className="w-full px-3 py-1.5 text-sm border border-zinc-200 rounded-lg"
            placeholder="Packing or shipping notes..."
          />
        </div>
      </div>

      {/* Product Variant Picker */}
      <div className="bg-white rounded-xl border border-zinc-200/80 p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900">Line Items</h2>
            <p className="text-xs text-zinc-500">
              Total:{" "}
              <span className="font-semibold text-emerald-700 tabular-nums">
                {formatMoney(grandTotal, currencySymbol)}
              </span>
            </p>
          </div>
          <div className="relative w-full sm:w-80">
            <Search className="h-3.5 w-3.5 text-zinc-400 absolute left-3 top-2.5" />
            <input
              value={variantQuery}
              onChange={(e) => searchVariants(e.target.value)}
              placeholder="Search product variant by code or name..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none focus:bg-white focus:ring-2 focus:ring-emerald-600/30"
            />
            {(hits.length > 0 || searching) && (
              <div className="absolute left-0 right-0 mt-1 bg-white border border-zinc-200 rounded-lg shadow-lg z-30 max-h-60 overflow-y-auto divide-y divide-zinc-100">
                {searching ? (
                  <div className="p-3 text-xs text-zinc-400">Searching...</div>
                ) : (
                  hits.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => addVariant(v)}
                      className="w-full px-3 py-2 text-left text-xs hover:bg-emerald-50 flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="truncate font-medium text-zinc-800">
                        {v.code ? `[${v.code}] ` : ""}
                        {v.description} {v.color_abb ? `(${v.color_abb})` : ""}
                      </span>
                      <Plus className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-zinc-50 text-[11px] uppercase text-zinc-500 border-b border-zinc-200/80">
              <tr>
                <th className="px-3 py-2">Product Variant</th>
                <th className="px-3 py-2 w-44">Article / Note</th>
                <th className="px-3 py-2 w-24">Qty</th>
                <th className="px-3 py-2 w-28">Unit Price</th>
                <th className="px-3 py-2 w-24">Disc %</th>
                <th className="px-3 py-2 w-32 text-right">Subtotal</th>
                <th className="px-3 py-2 w-12"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {lines.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-6 text-center text-xs text-zinc-400">
                    Search and select a product variant above to add line items.
                  </td>
                </tr>
              ) : (
                lines.map((l, idx) => (
                  <tr key={idx}>
                    <td className="px-3 py-2 text-xs font-medium text-zinc-800">{l.label}</td>
                    <td className="px-3 py-2">
                      <input
                        value={l.article}
                        onChange={(e) =>
                          setLines((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, article: e.target.value } : row
                            )
                          )
                        }
                        className="w-full px-2 py-1 text-xs border border-zinc-200 rounded"
                        placeholder="Optional note"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="number"
                        min={1}
                        value={l.quantity}
                        onChange={(e) =>
                          setLines((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, quantity: Number(e.target.value || 1) } : row
                            )
                          )
                        }
                        className="w-full px-2 py-1 text-xs border border-zinc-200 rounded tabular-nums"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="number"
                        step="0.01"
                        min={0}
                        value={l.product_price}
                        onChange={(e) =>
                          setLines((prev) =>
                            prev.map((row, i) =>
                              i === idx
                                ? { ...row, product_price: Number(e.target.value || 0) }
                                : row
                            )
                          )
                        }
                        className="w-full px-2 py-1 text-xs border border-zinc-200 rounded tabular-nums"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="number"
                        step="0.01"
                        min={0}
                        max={100}
                        value={l.discount}
                        onChange={(e) =>
                          setLines((prev) =>
                            prev.map((row, i) =>
                              i === idx
                                ? { ...row, discount: Number(e.target.value || 0) }
                                : row
                            )
                          )
                        }
                        className="w-full px-2 py-1 text-xs border border-zinc-200 rounded tabular-nums"
                      />
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-xs font-semibold tabular-nums">
                      {formatMoney(
                        l.quantity * l.product_price * (1 - (l.discount || 0) / 100),
                        currencySymbol
                      )}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => setLines((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex justify-end pt-2 border-t border-zinc-100">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium rounded-lg disabled:opacity-60 cursor-pointer"
          >
            <Save className="h-4 w-4" />
            {saving ? "Creating Invoice..." : "Save Invoice"}
          </button>
        </div>
      </div>
    </form>
  );
}
