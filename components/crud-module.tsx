"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { Plus, Pencil, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { DataTable } from "@/components/data-table";
import { ServerPagination } from "@/components/server-pagination";
import { StatusBadge } from "@/components/status-badge";

export interface FieldSpec {
  name: string;
  label: string;
  type?: "text" | "number" | "textarea" | "select";
  required?: boolean;
  defaultValue?: string | number;
  options?: { value: string | number; label: string }[];
}

interface CrudModuleProps {
  title: string;
  subtitle?: string;
  resource: string;
  initialRows: Record<string, unknown>[];
  columnsConfig: { key: string; header: string; isStatus?: boolean }[];
  fields: FieldSpec[];
  extraRowAction?: (row: Record<string, unknown>) => React.ReactNode;
  serverPagination?: {
    page: number;
    pageSize: number;
    total: number;
    q: string;
    status: string;
  };
}

export function CrudModule({
  title,
  subtitle,
  resource,
  initialRows,
  columnsConfig,
  fields,
  extraRowAction,
  serverPagination,
}: CrudModuleProps) {
  const router = useRouter();
  const [rows, setRows] = useState(initialRows);

  useEffect(() => {
    setRows(initialRows);
  }, [initialRows]);
  const [editing, setEditing] = useState<Record<string, unknown> | null>(null);
  const [formState, setFormState] = useState<Record<string, string | number>>({});
  const [saving, setSaving] = useState(false);

  function openNew() {
    const init: Record<string, string | number> = {};
    for (const f of fields) {
      init[f.name] = f.defaultValue ?? (f.type === "number" ? 0 : "");
    }
    setFormState(init);
    setEditing({});
  }

  function openEdit(row: Record<string, unknown>) {
    const init: Record<string, string | number> = {};
    for (const f of fields) {
      const val = row[f.name];
      init[f.name] = val !== null && val !== undefined ? String(val) : "";
    }
    setFormState(init);
    setEditing(row);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const isEdit = Boolean(editing && editing.id);
      const payload: Record<string, unknown> = { ...formState };
      for (const f of fields) {
        if (f.type === "number") {
          payload[f.name] = Number(formState[f.name] || 0);
        }
      }
      if (isEdit) payload.id = editing!.id;

      const res = await fetch(`/api/crud/${resource}`, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error || "Save failed");
        return;
      }

      toast.success(isEdit ? "Updated record" : "Created record");
      setEditing(null);
      const listRes = await fetch(`/api/crud/${resource}`);
      if (listRes.ok) {
        const data = await listRes.json();
        setRows(data.rows || []);
      }
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive(id: number) {
    if (!confirm("Archive this record (status = 3)?")) return;
    const res = await fetch(`/api/crud/${resource}?id=${id}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error("Archive failed");
      return;
    }
    toast.success("Record archived");
    setRows((prev) => prev.filter((r) => Number(r.id) !== id));
    router.refresh();
  }

  const columns = useMemo<ColumnDef<Record<string, unknown>>[]>(() => {
    const base: ColumnDef<Record<string, unknown>>[] = columnsConfig.map((col) => ({
      accessorKey: col.key,
      header: col.header,
      cell: ({ getValue }) => {
        const val = getValue();
        if (col.isStatus) return <StatusBadge status={val as string | number | null} />;
        return (
          <span className="max-w-xs truncate block">
            {val !== null && val !== undefined && val !== "" ? String(val) : "—"}
          </span>
        );
      },
    }));

    base.push({
      id: "actions",
      header: "Actions",
      enableSorting: false,
      cell: ({ row }) => {
        const item = row.original;
        return (
          <div className="flex items-center gap-1.5">
            {extraRowAction && extraRowAction(item)}
            <button
              type="button"
              onClick={() => openEdit(item)}
              className="p-1.5 rounded border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer"
              title="Edit"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleArchive(Number(item.id))}
              className="p-1.5 rounded border border-slate-200 hover:bg-rose-50 text-rose-600 cursor-pointer"
              title="Archive"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      },
    });
    return base;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [columnsConfig]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">{title}</h1>
          {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium rounded-lg cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Add New
        </button>
      </div>

      {serverPagination && (
        <ServerPagination
          page={serverPagination.page}
          pageSize={serverPagination.pageSize}
          total={serverPagination.total}
          q={serverPagination.q}
          status={serverPagination.status}
        />
      )}

      <DataTable
        columns={columns}
        data={rows}
        pageSize={serverPagination ? serverPagination.pageSize : 15}
      />

      {editing !== null && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">
                {editing.id ? `Edit ${title} #${editing.id}` : `New ${title}`}
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-3 overflow-y-auto">
              {fields.map((f) => (
                <div key={f.name}>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    {f.label}
                  </label>
                  {f.type === "select" ? (
                    <select
                      value={String(formState[f.name] ?? "")}
                      onChange={(e) =>
                        setFormState((s) => ({ ...s, [f.name]: e.target.value }))
                      }
                      className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    >
                      {(f.options || []).map((opt) => (
                        <option key={String(opt.value)} value={String(opt.value)}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  ) : f.type === "textarea" ? (
                    <textarea
                      rows={3}
                      value={String(formState[f.name] ?? "")}
                      onChange={(e) =>
                        setFormState((s) => ({ ...s, [f.name]: e.target.value }))
                      }
                      required={f.required}
                      className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  ) : (
                    <input
                      type={f.type || "text"}
                      step={f.type === "number" ? "any" : undefined}
                      value={String(formState[f.name] ?? "")}
                      onChange={(e) =>
                        setFormState((s) => ({ ...s, [f.name]: e.target.value }))
                      }
                      required={f.required}
                      className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  )}
                </div>
              ))}
              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-3.5 py-1.5 text-xs font-medium border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-1.5 text-xs font-medium bg-emerald-700 hover:bg-emerald-800 text-white rounded-md disabled:opacity-60 cursor-pointer"
                >
                  {saving ? "Saving..." : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
