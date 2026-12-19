import { dbQuery } from "@/db";
import { CrudModule, type FieldSpec } from "@/components/crud-module";

export const dynamic = "force-dynamic";

const FIELDS: FieldSpec[] = [
  { name: "code", label: "Bank Code", required: true },
  { name: "name", label: "Bank Name", required: true },
  { name: "beneficiary_name", label: "Beneficiary Name", required: true },
  { name: "bank_details", label: "Account / SWIFT Details", type: "textarea" },
  { name: "address", label: "Branch Address" },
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

export default async function BanksPage() {
  const rows = await dbQuery(
    `SELECT id, code, name, beneficiary_name, bank_details, address, status
     FROM banks WHERE status IS NULL OR status != 3 ORDER BY id DESC`
  );

  return (
    <CrudModule
      title="Banks"
      subtitle="Company bank accounts for Proforma & Commercial Invoices"
      resource="banks"
      initialRows={rows}
      columnsConfig={[
        { key: "code", header: "Code" },
        { key: "name", header: "Bank Name" },
        { key: "beneficiary_name", header: "Beneficiary" },
        { key: "bank_details", header: "Details" },
        { key: "status", header: "Status", isStatus: true },
      ]}
      fields={FIELDS}
    />
  );
}
