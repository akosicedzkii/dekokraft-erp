"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FolderOpen, Save } from "lucide-react";
import { toast } from "sonner";

export function UploadsSettingsClient({
  initialDir,
  initialExists,
  initialCount,
}: {
  initialDir: string;
  initialExists: boolean;
  initialCount: number;
}) {
  const router = useRouter();
  const [uploadsDir, setUploadsDir] = useState(initialDir);
  const [status, setStatus] = useState({ exists: initialExists, count: initialCount });
  const [saving, setSaving] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/uploads-dir", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ uploadsDir }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to save path");
        return;
      }
      setStatus({ exists: data.exists, count: data.count });
      toast.success(
        data.exists
          ? `Saved! Found ${data.count.toLocaleString()} images`
          : "Saved path (folder does not exist yet)"
      );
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
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-100 flex items-center justify-center">
            <FolderOpen className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-zinc-900">
              Legacy Images Folder (`uploads/`)
            </h2>
            <p className="text-xs text-zinc-500">
              {status.exists
                ? `Connected — ${status.count.toLocaleString()} image(s) detected`
                : "Folder not found yet — copy CodeIgniter uploads/ here or point to its path"}
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 items-center">
        <input
          value={uploadsDir}
          onChange={(e) => setUploadsDir(e.target.value)}
          className="flex-1 min-w-64 px-3 py-1.5 text-sm font-mono border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/30"
          placeholder="C:\Users\cedzk\Downloads\dekoo\uploads"
        />
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg disabled:opacity-60 cursor-pointer"
        >
          <Save className="h-3.5 w-3.5" />
          {saving ? "Saving..." : "Save & Scan Folder"}
        </button>
      </div>
    </form>
  );
}
