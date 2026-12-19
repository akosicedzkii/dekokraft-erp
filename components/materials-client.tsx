"use client";

import Link from "next/link";
import { CrudModule, type FieldSpec } from "@/components/crud-module";

const FIELDS: FieldSpec[] = [
  { name: "material_name", label: "Material Name", required: true },
  { name: "unit", label: "Unit (kg, L, pc)", required: true },
  { name: "cost", label: "Unit Cost", type: "number", defaultValue: 0 },
  { name: "type", label: "Material Type (Resin, Paint, Finishing)", required: true },
  { name: "conversion_unit", label: "Conversion Unit (g, ml)", defaultValue: "" },
  { name: "conversion_type", label: "Conversion Factor", type: "number", defaultValue: 1 },
  { name: "conversion_value", label: "Conversion Value", defaultValue: "1" },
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

export function MaterialsClient({
  initialRows,
  serverPagination,
}: {
  initialRows: Record<string, unknown>[];
  serverPagination: {
    page: number;
    pageSize: number;
    total: number;
    q: string;
    status: string;
  };
}) {
  return (
    <CrudModule
      title="Materials"
      subtitle="Raw materials inventory, unit conversions & costing"
      resource="materials"
      initialRows={initialRows}
      serverPagination={serverPagination}
      columnsConfig={[
        { key: "id", header: "ID" },
        { key: "material_name", header: "Material Name" },
        { key: "type", header: "Type" },
        { key: "unit", header: "Unit" },
        { key: "cost", header: "Cost" },
        { key: "conversion_unit", header: "Conv. Unit" },
        { key: "status", header: "Status", isStatus: true },
      ]}
      fields={FIELDS}
      extraRowAction={(row) => (
        <Link
          href={`/materials/${row.id}`}
          className="px-2 py-1 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded hover:bg-emerald-100"
        >
          History
        </Link>
      )}
    />
  );
}
