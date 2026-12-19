"use client";

import { useRouter } from "next/navigation";
import { PlusCircle, MinusCircle, Upload } from "lucide-react";
import { toast } from "sonner";
import { CrudModule, type FieldSpec } from "@/components/crud-module";
import { ProductThumbnail } from "@/components/product-thumbnail";

export function VariantsClient({
  initialRows,
  fields,
  serverPagination,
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
}) {
  const router = useRouter();

  async function adjustStock(id: number, sign: 1 | -1) {
    const raw = window.prompt(
      sign === 1 ? "Replenish stock by how many pcs?" : "Reduce stock by how many pcs?",
      "1"
    );
    if (!raw) return;
    const qty = Math.abs(parseInt(raw, 10));
    if (!qty || Number.isNaN(qty)) {
      toast.error("Enter a valid positive number");
      return;
    }

    const res = await fetch("/api/variants/stock", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, delta: sign * qty }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || "Stock update failed");
      return;
    }
    toast.success(`Stock updated to ${data.count}`);
    router.refresh();
  }

  return (
    <CrudModule
      title="Product Variants"
      subtitle="Color variants & stock counts (product_variants table)"
      resource="variants"
      initialRows={initialRows}
      serverPagination={serverPagination}
      columnsConfig={[
        { key: "id", header: "ID" },
        { key: "description", header: "Description" },
        { key: "color", header: "Color" },
        { key: "color_abb", header: "Abbr" },
        { key: "cover_image", header: "Image" },
        { key: "count", header: "Stock" },
        { key: "location", header: "Location" },
        { key: "status", header: "Status", isStatus: true },
      ]}
      fields={fields}
      extraRowAction={(row) => (
        <div className="flex items-center gap-1.5">
          <ProductThumbnail
            filename={row.cover_image as string | null}
            alt={String(row.description || row.id)}
            size="sm"
          />
          <label
            title="Upload Variant Image"
            className="p-1.5 rounded border border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100 cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" />
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const fd = new FormData();
                fd.append("file", file);
                const upRes = await fetch("/api/upload", { method: "POST", body: fd });
                const upData = await upRes.json();
                if (!upRes.ok) {
                  toast.error(upData.error || "Upload failed");
                  return;
                }
                const saveRes = await fetch("/api/crud/variants", {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ id: row.id, cover_image: upData.filename }),
                });
                if (!saveRes.ok) {
                  toast.error("Failed to link uploaded image");
                  return;
                }
                toast.success(`Uploaded ${upData.filename}`);
                router.refresh();
              }}
            />
          </label>
          <button
            type="button"
            onClick={() => adjustStock(Number(row.id), 1)}
            title="Replenish Stock (+)"
            className="p-1.5 rounded border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
          >
            <PlusCircle className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => adjustStock(Number(row.id), -1)}
            title="Reduce Stock (-)"
            className="p-1.5 rounded border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 cursor-pointer"
          >
            <MinusCircle className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    />
  );
}
