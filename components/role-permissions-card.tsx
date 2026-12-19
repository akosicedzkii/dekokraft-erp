"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, Save } from "lucide-react";
import { toast } from "sonner";
import { ALL_ERP_MODULES } from "@/lib/rbac-constants";

interface RoleRow {
  id: number;
  role_name: string | null;
}

export function RolePermissionsCard({
  roles,
  initialRoleModules,
}: {
  roles: RoleRow[];
  initialRoleModules: { role_id: number; module: string }[];
}) {
  const router = useRouter();
  const [selectedRoleId, setSelectedRoleId] = useState(roles[1]?.id ?? roles[0]?.id ?? 1);
  const [roleMap, setRoleMap] = useState<Record<number, string[]>>(() => {
    const map: Record<number, string[]> = {};
    for (const r of roles) map[r.id] = [];
    for (const rm of initialRoleModules) {
      if (!map[rm.role_id]) map[rm.role_id] = [];
      if (!map[rm.role_id].includes(rm.module)) map[rm.role_id].push(rm.module);
    }
    return map;
  });
  const [saving, setSaving] = useState(false);

  const currentModules = roleMap[selectedRoleId] || [];

  function toggleModule(modKey: string) {
    setRoleMap((prev) => {
      const list = prev[selectedRoleId] || [];
      const next = list.includes(modKey)
        ? list.filter((m) => m !== modKey)
        : [...list, modKey];
      return { ...prev, [selectedRoleId]: next };
    });
  }

  async function savePermissions() {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/roles", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roleId: selectedRoleId, modules: currentModules }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to update permissions");
        return;
      }
      toast.success("Role permissions saved");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="bg-white rounded-xl border border-zinc-200/80 shadow-xs p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 pb-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-700" />
          <div>
            <h2 className="text-sm font-semibold text-zinc-900">
              Role Module Permissions (role_modules)
            </h2>
            <p className="text-xs text-zinc-500">
              Super Admin (Role #1) always has full access; configure other roles below.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={selectedRoleId}
            onChange={(e) => setSelectedRoleId(Number(e.target.value))}
            className="px-3 py-1.5 text-xs border border-zinc-200 rounded-lg"
          >
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.role_name} (#{r.id})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={savePermissions}
            disabled={saving || selectedRoleId === 1}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg disabled:opacity-50 cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? "Saving..." : "Save Permissions"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2">
        {ALL_ERP_MODULES.map((mod) => {
          const checked = selectedRoleId === 1 || currentModules.includes(mod.key);
          return (
            <label
              key={mod.key}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                checked
                  ? "bg-emerald-50/70 border-emerald-200 text-emerald-900"
                  : "bg-zinc-50 border-zinc-200/70 text-zinc-600"
              }`}
            >
              <input
                type="checkbox"
                checked={checked}
                disabled={selectedRoleId === 1}
                onChange={() => toggleModule(mod.key)}
                className="accent-emerald-700"
              />
              <span className="truncate">{mod.label}</span>
            </label>
          );
        })}
      </div>
    </div>
  );
}
