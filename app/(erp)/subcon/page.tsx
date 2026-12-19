import { dbQuery } from "@/db";
import { CrudModule, type FieldSpec } from "@/components/crud-module";

export const dynamic = "force-dynamic";

const FIELDS: FieldSpec[] = [
  { name: "code", label: "Subcon Code", required: true },
  { name: "name", label: "Subcontractor Name", required: true },
  { name: "subcon_details", label: "Specialty / Details", type: "textarea" },
  { name: "address", label: "Address" },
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

export default async function SubconPage() {
  const rows = await dbQuery(
    `SELECT id, code, name, subcon_details, address, status FROM subcon WHERE status IS NULL OR status != 3 ORDER BY id DESC`
  );

  return (
    <CrudModule
      title="Subcon"
      subtitle="Subcontractors for casting, finishing & hand painting"
      resource="subcon"
      initialRows={rows}
      columnsConfig={[
        { key: "code", header: "Code" },
        { key: "name", header: "Name" },
        { key: "subcon_details", header: "Details" },
        { key: "address", header: "Address" },
        { key: "status", header: "Status", isStatus: true },
      ]}
      fields={FIELDS}
    />
  );
}
