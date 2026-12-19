"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ClipboardList } from "lucide-react";
import { toast } from "sonner";

export function CreateMoButton({
  invoiceId,
  existingMoId,
}: {
  invoiceId: number;
  existingMoId: number;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  if (existingMoId > 0) {
    return (
      <button
        type="button"
        onClick={() => router.push(`/marketing-orders/${existingMoId}`)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg hover:bg-emerald-100 cursor-pointer"
      >
        <ClipboardList className="h-3.5 w-3.5" />
        Open MO #{existingMoId}
      </button>
    );
  }

  async function createMo() {
    setLoading(true);
    try {
      const res = await fetch(`/api/invoices/${invoiceId}/create-mo`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to create MO");
        return;
      }
      toast.success(`Marketing Order #${data.id} created`);
      router.push(`/marketing-orders/${data.id}`);
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={createMo}
      disabled={loading}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg disabled:opacity-60 cursor-pointer"
    >
      <ClipboardList className="h-3.5 w-3.5" />
      {loading ? "Creating MO..." : "Create Marketing Order"}
    </button>
  );
}
