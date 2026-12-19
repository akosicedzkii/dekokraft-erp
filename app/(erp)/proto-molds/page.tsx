import { dbQuery } from "@/db";
import { CrudModule, type FieldSpec } from "@/components/crud-module";

export const dynamic = "force-dynamic";

const FIELDS: FieldSpec[] = [
  { name: "code", label: "Category Code", required: true },
  { name: "title", label: "Product Title", required: true },
  { name: "proto", label: "Proto Flag (1/0)" },
  { name: "proto_location", label: "Proto Location" },
  { name: "molds", label: "Molds Flag (1/0)" },
  { name: "mould_location", label: "Mould Location" },
  { name: "green_proto", label: "Green Proto" },
  { name: "green_proto_location", label: "Green Proto Location" },
  { name: "pink_proto", label: "Pink Proto" },
  { name: "pink_proto_location", label: "Pink Proto Location" },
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

export default async function ProtoMoldsPage() {
  const rows = await dbQuery(
    `SELECT id, code, title, proto, proto_location, molds, mould_location,
            green_proto, green_proto_location, pink_proto, pink_proto_location, status
     FROM products WHERE status IS NULL OR status != 3 ORDER BY id DESC LIMIT 500`
  );

  return (
    <CrudModule
      title="Proto and Molds"
      subtitle="Prototype & mold bay location tracking"
      resource="categories"
      initialRows={rows}
      columnsConfig={[
        { key: "code", header: "Code" },
        { key: "title", header: "Product" },
        { key: "proto_location", header: "Proto Loc" },
        { key: "mould_location", header: "Mould Loc" },
        { key: "green_proto_location", header: "Green Proto Loc" },
        { key: "pink_proto_location", header: "Pink Proto Loc" },
        { key: "status", header: "Status", isStatus: true },
      ]}
      fields={FIELDS}
    />
  );
}
