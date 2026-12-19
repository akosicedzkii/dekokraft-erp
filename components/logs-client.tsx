"use client";

import { useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Search, Download, Eye, X, ChevronLeft, ChevronRight } from "lucide-react";
import { formatDate } from "@/lib/legacy";

export interface LogRow {
  id: number;
  log: string | null;
  created_by: string | null;
  date_created: string | null;
  module: string | null;
  details: string | null;
}

export function LogsClient({
  rows,
  modules,
  page,
  pageSize,
  total,
  q,
  selectedModule,
}: {
  rows: LogRow[];
  modules: string[];
  page: number;
  pageSize: number;
  total: number;
  q: string;
  selectedModule: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [queryInput, setQueryInput] = useState(q);
  const [inspectRow, setInspectRow] = useState<LogRow | null>(null);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  function navigate(next: { page?: number; q?: string; module?: string }) {
    const sp = new URLSearchParams(searchParams.toString());
    if (next.page !== undefined) sp.set("page", String(next.page));
    if (next.q !== undefined) {
      if (next.q.trim()) sp.set("q", next.q.trim());
      else sp.delete("q");
    }
    if (next.module !== undefined) {
      if (next.module && next.module !== "all") sp.set("module", next.module);
      else sp.delete("module");
    }
    router.push(`${pathname}?${sp.toString()}`);
  }

  const exportHref = `/api/admin/logs/export?q=${encodeURIComponent(q)}&module=${encodeURIComponent(
    selectedModule
  )}`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Audit Logs</h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            Search &amp; filter system activity ({total.toLocaleString()} matching entries)
          </p>
        </div>
        <a
          href={exportHref}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-zinc-200 hover:bg-zinc-50 text-zinc-700 text-xs font-medium rounded-lg"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </a>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white rounded-xl border border-zinc-200/80 p-3 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              navigate({ page: 1, q: queryInput });
            }}
            className="relative w-72"
          >
            <Search className="h-3.5 w-3.5 text-zinc-400 absolute left-3 top-2.5" />
            <input
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="Search log, user, details & press Enter..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none focus:bg-white focus:ring-2 focus:ring-emerald-600/30"
            />
          </form>

          <select
            value={selectedModule}
            onChange={(e) => navigate({ page: 1, module: e.target.value })}
            className="px-3 py-1.5 text-xs bg-zinc-50 border border-zinc-200 rounded-lg"
          >
            <option value="all">All Modules</option>
            {modules.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 text-xs text-zinc-500 tabular-nums">
          <span>
            Page {page.toLocaleString()} of {totalPages.toLocaleString()}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => navigate({ page: page - 1 })}
              className="p-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => navigate({ page: page + 1 })}
              className="p-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-white rounded-xl border border-zinc-200/80 shadow-xs overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-zinc-50 text-[11px] uppercase tracking-wider text-zinc-500 border-b border-zinc-200/80">
            <tr>
              <th className="px-4 py-3 font-semibold w-20">ID</th>
              <th className="px-4 py-3 font-semibold w-36">Date</th>
              <th className="px-4 py-3 font-semibold w-32">User</th>
              <th className="px-4 py-3 font-semibold w-36">Module</th>
              <th className="px-4 py-3 font-semibold">Activity</th>
              <th className="px-4 py-3 font-semibold text-right w-24">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-xs text-zinc-400">
                  No logs match your filters.
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.id} className="hover:bg-zinc-50/70">
                  <td className="px-4 py-2.5 font-mono text-xs text-zinc-400 tabular-nums">
                    #{r.id}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-zinc-500 tabular-nums">
                    {formatDate(r.date_created)}
                  </td>
                  <td className="px-4 py-2.5 text-xs font-mono text-zinc-700">
                    {r.created_by || "—"}
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="inline-flex px-2 py-0.5 rounded-md text-[11px] font-medium bg-zinc-100 text-zinc-700 border border-zinc-200/70">
                      {r.module || "System"}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-xs text-zinc-800 max-w-md truncate">
                    {r.log || "—"}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => setInspectRow(r)}
                      className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded hover:bg-emerald-100 cursor-pointer"
                    >
                      <Eye className="h-3 w-3" />
                      View
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {inspectRow && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-zinc-200 shadow-xl w-full max-w-2xl">
            <div className="px-5 py-3.5 border-b border-zinc-200 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-zinc-900">
                Audit Log #{inspectRow.id}
              </h2>
              <button
                type="button"
                onClick={() => setInspectRow(null)}
                className="p-1 text-zinc-400 hover:text-zinc-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <span className="text-zinc-400 block">Module</span>
                  <span className="font-medium text-zinc-900">{inspectRow.module || "—"}</span>
                </div>
                <div>
                  <span className="text-zinc-400 block">User</span>
                  <span className="font-mono text-zinc-900">{inspectRow.created_by || "—"}</span>
                </div>
                <div>
                  <span className="text-zinc-400 block">Timestamp</span>
                  <span className="font-mono text-zinc-900">{inspectRow.date_created || "—"}</span>
                </div>
              </div>
              <div>
                <span className="text-zinc-400 block mb-1">Log Message</span>
                <div className="p-2.5 rounded-lg bg-zinc-50 border border-zinc-200/80 text-zinc-800">
                  {inspectRow.log || "—"}
                </div>
              </div>
              <div>
                <span className="text-zinc-400 block mb-1.5">Details</span>
                <DetailsTable raw={inspectRow.details} />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function formatCellValue(val: unknown): string {
  if (val === null || val === undefined || val === "") return "—";
  if (typeof val === "object") return JSON.stringify(val, null, 2);
  return String(val);
}

function DetailsTable({ raw }: { raw: string | null }) {
  if (!raw || !raw.trim()) {
    return (
      <div className="p-3 rounded-lg bg-zinc-50 border border-zinc-200/80 text-zinc-400 text-xs">
        No details recorded.
      </div>
    );
  }

  let parsed: unknown = null;
  try {
    parsed = JSON.parse(raw);
  } catch {
    parsed = null;
  }

  if (parsed && Array.isArray(parsed) && parsed.length > 0 && typeof parsed[0] === "object") {
    const keys = Array.from(
      new Set(parsed.flatMap((item) => (item && typeof item === "object" ? Object.keys(item) : [])))
    );
    return (
      <div className="border border-zinc-200/80 rounded-lg overflow-auto max-h-72">
        <table className="w-full text-left text-[11px]">
          <thead className="bg-zinc-50 text-zinc-500 uppercase border-b border-zinc-200/80">
            <tr>
              {keys.map((k) => (
                <th key={k} className="px-3 py-2 font-semibold whitespace-nowrap">
                  {k}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {parsed.map((item, idx) => (
              <tr key={idx} className="hover:bg-zinc-50/70">
                {keys.map((k) => (
                  <td key={k} className="px-3 py-1.5 font-mono text-zinc-800 whitespace-pre-wrap">
                    {formatCellValue((item as Record<string, unknown>)[k])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
    const entries = Object.entries(parsed as Record<string, unknown>);
    return (
      <div className="border border-zinc-200/80 rounded-lg overflow-auto max-h-72">
        <table className="w-full text-left text-[11px]">
          <thead className="bg-zinc-50 text-zinc-500 uppercase border-b border-zinc-200/80">
            <tr>
              <th className="px-3 py-2 font-semibold w-40">Field</th>
              <th className="px-3 py-2 font-semibold">Value</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {entries.map(([k, v]) => (
              <tr key={k} className="hover:bg-zinc-50/70 align-top">
                <td className="px-3 py-1.5 font-medium text-zinc-600 bg-zinc-50/50 border-r border-zinc-100">
                  {k}
                </td>
                <td className="px-3 py-1.5 font-mono text-zinc-800 whitespace-pre-wrap break-all">
                  {formatCellValue(v)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <pre className="p-2.5 rounded-lg bg-zinc-50 border border-zinc-200/80 text-zinc-700 whitespace-pre-wrap break-words max-h-60 overflow-y-auto font-mono text-[11px]">
      {raw}
    </pre>
  );
}
