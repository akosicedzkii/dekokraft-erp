import { dbQuery } from "@/db";
import { CrudModule, type FieldSpec } from "@/components/crud-module";

export const dynamic = "force-dynamic";

const FIELDS: FieldSpec[] = [
  { name: "code", label: "Term Code", required: true },
  { name: "name", label: "Term Name", required: true },
  { name: "details", label: "Details", type: "textarea" },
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

export default async function PaymentTermsPage() {
  const rows = await dbQuery(
    `SELECT id, code, name, details, status FROM payment_terms WHERE status IS NULL OR status != 3 ORDER BY id DESC`
  );

  return (
    <CrudModule
      title="Payment Terms"
      subtitle="Standard export & local payment terms"
      resource="payment-terms"
      initialRows={rows}
      columnsConfig={[
        { key: "code", header: "Code" },
        { key: "name", header: "Term Name" },
        { key: "details", header: "Details" },
        { key: "status", header: "Status", isStatus: true },
      ]}
      fields={FIELDS}
    />
  );
}
