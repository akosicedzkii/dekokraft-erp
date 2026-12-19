"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Check, Printer, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/status-badge";
import { formatDate } from "@/lib/legacy";

interface OrderRow {
  id: number;
  subcon_name: string | null;
  mo_id: number | null;
  job_type: string | null;
  deadline: string | null;
  remarks: string | null;
  status: number | null;
}

interface MoLineOption {
  invoice_line_id: number;
  invoice_id: number;
  quantity: number | null;
  description: string | null;
  color_abb: string | null;
  code: string | null;
  selected: boolean;
  splitQty: number;
}

export function OrderModuleClient({
  kind,
  title,
  subtitle,
  initialRows,
  subcons,
  mos,
  jobTypes,
}: {
  kind: "purchase-orders" | "job-orders";
  title: string;
  subtitle: string;
  initialRows: OrderRow[];
  subcons: { id: number; name: string | null }[];
  mos: { id: number }[];
  jobTypes: string[];
}) {
  const router = useRouter();
  const [rows, setRows] = useState(initialRows);
  const [open, setOpen] = useState(false);
  const [moId, setMoId] = useState(mos[0]?.id ?? 0);
  const [subconId, setSubconId] = useState(subcons[0]?.id ?? 0);
  const [jobType, setJobType] = useState(jobTypes[0] ?? "Resin");
  const [deadline, setDeadline] = useState("");
  const [remarks, setRemarks] = useState("");
  const [moLines, setMoLines] = useState<MoLineOption[]>([]);
  const [loadingLines, setLoadingLines] = useState(false);
  const [saving, setSaving] = useState(false);

  async function loadMoLines(targetMoId: number) {
    setMoId(targetMoId);
    if (!targetMoId) {
      setMoLines([]);
      return;
    }
    setLoadingLines(true);
    try {
      const res = await fetch(`/api/orders/${kind}?mo_id=${targetMoId}`);
      const data = await res.json();
      setMoLines(
        (data.lines || []).map(
          (l: {
            invoice_line_id: number;
            invoice_id: number;
            quantity: number | null;
            description: string | null;
            color_abb: string | null;
            code: string | null;
          }) => ({
            ...l,
            selected: true,
            splitQty: Number(l.quantity ?? 1),
          })
        )
      );
    } finally {
      setLoadingLines(false);
    }
  }

  function openNew() {
    setOpen(true);
    if (moId) loadMoLines(moId);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const chosen = moLines.filter((l) => l.selected && l.splitQty > 0);
    if (chosen.length === 0) {
      toast.error("Select at least one MO line item");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/orders/${kind}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mo_id: moId,
          subcon_id: subconId,
          job_type: jobType,
          deadline,
          remarks,
          items: chosen.map((c) => ({
            invoice_id: c.invoice_id,
            invoice_line_id: c.invoice_line_id,
            count: c.splitQty,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to create order");
        return;
      }
      toast.success(`Created #${data.id}`);
      setOpen(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function updateStatus(id: number, status: number) {
    const res = await fetch(`/api/orders/${kind}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (!res.ok) {
      toast.error("Failed to update status");
      return;
    }
    toast.success(status === 1 ? "Approved" : "Archived");
    if (status === 3) {
      setRows((prev) => prev.filter((r) => r.id !== id));
    } else {
      setRows((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    }
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">{title}</h1>
          <p className="text-xs text-zinc-500 mt-0.5">{subtitle}</p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium rounded-lg cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          New from MO
        </button>
      </div>

      <div className="bg-white rounded-xl border border-zinc-200/80 shadow-xs overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-zinc-50 text-[11px] uppercase tracking-wider text-zinc-500 border-b border-zinc-200/80">
            <tr>
              <th className="px-4 py-3 font-semibold">#</th>
              <th className="px-4 py-3 font-semibold">Subcontractor</th>
              <th className="px-4 py-3 font-semibold">MO #</th>
              <th className="px-4 py-3 font-semibold">Type</th>
              <th className="px-4 py-3 font-semibold">Deadline</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {rows.map((r) => (
              <tr key={r.id} className="hover:bg-zinc-50/70">
                <td className="px-4 py-2.5 font-mono text-xs font-semibold">#{r.id}</td>
                <td className="px-4 py-2.5 text-xs font-medium text-zinc-800">
                  {r.subcon_name || "—"}
                </td>
                <td className="px-4 py-2.5 font-mono text-xs">{r.mo_id ? `#${r.mo_id}` : "—"}</td>
                <td className="px-4 py-2.5 text-xs text-zinc-600">{r.job_type || "—"}</td>
                <td className="px-4 py-2.5 text-xs text-zinc-500 tabular-nums">
                  {formatDate(r.deadline)}
                </td>
                <td className="px-4 py-2.5">
                  <StatusBadge status={r.status} />
                </td>
                <td className="px-4 py-2.5 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    {r.status !== 1 && (
                      <button
                        type="button"
                        onClick={() => updateStatus(r.id, 1)}
                        className="p-1.5 rounded border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                        title="Approve"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <Link
                      href={`/${kind}/${r.id}/print`}
                      className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-zinc-700 bg-zinc-100 border border-zinc-200 rounded hover:bg-zinc-200/70"
                    >
                      <Printer className="h-3 w-3" />
                      Print / Sub-BQ
                    </Link>
                    <button
                      type="button"
                      onClick={() => updateStatus(r.id, 3)}
                      className="p-1.5 rounded border border-zinc-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                      title="Archive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {open && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-zinc-200 shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col">
            <div className="px-5 py-3.5 border-b border-zinc-200 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-zinc-900">
                Create {title} from Marketing Order
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1 text-zinc-400 hover:text-zinc-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-5 space-y-4 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 mb-1">
                    Marketing Order (MO #)
                  </label>
                  <select
                    value={moId}
                    onChange={(e) => loadMoLines(Number(e.target.value))}
                    className="w-full px-3 py-1.5 text-xs border border-zinc-200 rounded-lg"
                  >
                    {mos.map((m) => (
                      <option key={m.id} value={m.id}>
                        MO #{m.id}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 mb-1">
                    Subcontractor
                  </label>
                  <select
                    value={subconId}
                    onChange={(e) => setSubconId(Number(e.target.value))}
                    className="w-full px-3 py-1.5 text-xs border border-zinc-200 rounded-lg"
                  >
                    {subcons.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name || `Subcon #${s.id}`}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 mb-1">Type</label>
                  <select
                    value={jobType}
                    onChange={(e) => setJobType(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs border border-zinc-200 rounded-lg"
                  >
                    {jobTypes.map((jt) => (
                      <option key={jt} value={jt}>
                        {jt}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 mb-1">Deadline</label>
                  <input
                    type="date"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs border border-zinc-200 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">Remarks</label>
                <input
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-zinc-200 rounded-lg"
                />
              </div>

              <div className="border border-zinc-200 rounded-lg overflow-hidden">
                <div className="bg-zinc-50 px-3 py-2 text-[11px] font-semibold uppercase text-zinc-500 border-b border-zinc-200">
                  Select Line Items &amp; Split Quantities
                </div>
                <div className="max-h-56 overflow-y-auto divide-y divide-zinc-100">
                  {loadingLines ? (
                    <div className="p-4 text-xs text-zinc-400">Loading MO lines...</div>
                  ) : moLines.length === 0 ? (
                    <div className="p-4 text-xs text-zinc-400">No line items in this MO.</div>
                  ) : (
                    moLines.map((l, idx) => (
                      <div
                        key={l.invoice_line_id}
                        className="px-3 py-2 flex items-center justify-between gap-3 text-xs"
                      >
                        <label className="flex items-center gap-2 min-w-0 flex-1 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={l.selected}
                            onChange={(e) =>
                              setMoLines((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, selected: e.target.checked } : row
                                )
                              )
                            }
                            className="accent-emerald-700"
                          />
                          <span className="truncate font-medium text-zinc-800">
                            {l.code ? `[${l.code}] ` : ""}
                            {l.description} {l.color_abb ? `(${l.color_abb})` : ""}
                          </span>
                        </label>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-zinc-400">MO: {l.quantity}</span>
                          <input
                            type="number"
                            min={1}
                            value={l.splitQty}
                            onChange={(e) =>
                              setMoLines((prev) =>
                                prev.map((row, i) =>
                                  i === idx
                                    ? { ...row, splitQty: Number(e.target.value || 1) }
                                    : row
                                )
                              )
                            }
                            className="w-20 px-2 py-1 border border-zinc-200 rounded text-right tabular-nums"
                          />
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-zinc-100">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-3.5 py-1.5 text-xs font-medium border border-zinc-200 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-1.5 text-xs font-medium bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg disabled:opacity-60 cursor-pointer"
                >
                  {saving ? "Creating..." : "Create Order"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
