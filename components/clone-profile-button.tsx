"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Copy } from "lucide-react";
import { toast } from "sonner";

export function CloneProfileButton({ profileId }: { profileId: number }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleClone() {
    const raw = window.prompt(
      `Clone Profile #${profileId} to which Product Variant ID?`
    );
    if (!raw) return;
    const toVariantId = parseInt(raw, 10);
    if (!toVariantId || Number.isNaN(toVariantId)) {
      toast.error("Enter a valid numeric Variant ID");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/products/clone", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fromProfileId: profileId, toVariantId }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Clone failed");
        return;
      }
      toast.success(`Cloned to Profile #${data.id}`);
      router.push(`/products/${data.id}`);
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleClone}
      disabled={loading}
      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-zinc-700 bg-zinc-100 border border-zinc-200 rounded hover:bg-zinc-200/70 cursor-pointer"
      title="Clone Product Profile"
    >
      <Copy className="h-3 w-3" />
      Clone
    </button>
  );
}
