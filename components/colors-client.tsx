"use client";

import Link from "next/link";
import { FlaskConical } from "lucide-react";
import { CrudModule, type FieldSpec } from "@/components/crud-module";

const FIELDS: FieldSpec[] = [
  { name: "name", label: "Color Name", required: true },
  { name: "code", label: "Color Code (e.g. PL, WW)", required: true },
  {
    name: "status",
    label: "Status",
    type: "select",
    defaultValue: 1,
    options: [
      { value: 1, label: "Active (1)" },
      { value: 0, label: "Pending (0)" },
      { value: 3, label: "Archived (3)" },
    ],
  },
];

export function ColorsClient({
  initialRows,
  serverPagination,
}: {
  initialRows: Record<string, unknown>[];
  serverPagination?: {
    page: number;
    pageSize: number;
    total: number;
    q: string;
    status: string;
  };
}) {
  return (
    <CrudModule
      title="Colors"
      subtitle="Finish colors & relational material BOMs"
      resource="colors"
      initialRows={initialRows}
      serverPagination={serverPagination}
      columnsConfig={[
        { key: "id", header: "ID" },
        { key: "code", header: "Code" },
        { key: "name", header: "Color Name" },
        { key: "material_count", header: "BOM Items" },
        { key: "status", header: "Status", isStatus: true },
      ]}
      fields={FIELDS}
      extraRowAction={(row) => (
        <Link
          href={`/colors/${row.id}`}
          className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded hover:bg-emerald-100"
        >
          <FlaskConical className="h-3 w-3" />
          BOM
        </Link>
      )}
    />
  );
}
