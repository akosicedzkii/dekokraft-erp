"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ReceiptText } from "lucide-react";
import { toast } from "sonner";

export function IssueChargeSlipButton({
  moId,
  subcons,
}: {
  moId: number;
  subcons: { id: number; name: string | null }[];
}) {
  const router = useRouter();
  const [subconId, setSubconId] = useState(subcons[0]?.id ?? 0);
  const [to, setTo] = useState(subcons[0]?.name ?? "Production Floor");
  const [loading, setLoading] = useState(false);

  async function handleIssue(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(`/api/marketing-orders/${moId}/issue-charge-slip`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subcon_id: subconId, to }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to issue Charge Slip");
        return;
      }
      toast.success(`Charge Slip #${data.id} issued`);
      router.push(`/charge-slips/${data.id}/print`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleIssue}
      className="bg-white rounded-xl border border-zinc-200/80 p-4 shadow-xs flex flex-wrap items-end gap-3"
    >
      <div className="flex-1 min-w-44">
        <label className="block text-xs font-medium text-zinc-600 mb-1">Subcontractor</label>
        <select
          value={subconId}
          onChange={(e) => {
            const id = Number(e.target.value);
            setSubconId(id);
            const found = subcons.find((s) => s.id === id);
            if (found?.name) setTo(found.name);
          }}
          className="w-full px-3 py-1.5 text-xs border border-zinc-200 rounded-lg"
        >
          <option value={0}>— Internal / Production —</option>
          {subcons.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name || `Subcon #${s.id}`}
            </option>
          ))}
        </select>
      </div>
      <div className="flex-1 min-w-52">
        <label className="block text-xs font-medium text-zinc-600 mb-1">Issued To</label>
        <input
          value={to}
          onChange={(e) => setTo(e.target.value)}
          required
          className="w-full px-3 py-1.5 text-xs border border-zinc-200 rounded-lg"
        />
      </div>
      <button
        type="submit"
        disabled={loading}
        className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium rounded-lg disabled:opacity-60 cursor-pointer"
      >
        <ReceiptText className="h-3.5 w-3.5" />
        {loading ? "Issuing..." : "1-Click Issue Charge Slip"}
      </button>
    </form>
  );
}
