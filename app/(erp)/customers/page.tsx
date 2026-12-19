import { dbQuery } from "@/db";
import { CrudModule, type FieldSpec } from "@/components/crud-module";

export const dynamic = "force-dynamic";

const FIELDS: FieldSpec[] = [
  { name: "company_name", label: "Company Name", required: true },
  { name: "customer_name", label: "Contact Name", required: true },
  { name: "attn", label: "Attn", required: true },
  { name: "customer_email", label: "Email" },
  { name: "customer_mobile", label: "Mobile / Phone" },
  { name: "customer_address", label: "Address" },
  { name: "city", label: "City" },
  { name: "country", label: "Country" },
  {
    name: "status",
    label: "Status",
    type: "select",
    defaultValue: "1",
    options: [
      { value: "1", label: "Active (1)" },
      { value: "0", label: "Pending (0)" },
      { value: "3", label: "Archived (3)" },
    ],
  },
];

export default async function CustomersPage() {
  const rows = await dbQuery(
    `SELECT id, company_name, customer_name, attn, customer_email, customer_mobile, customer_address, city, country, status
     FROM customers WHERE status IS NULL OR status != '3' ORDER BY id DESC LIMIT 500`
  );

  return (
    <CrudModule
      title="Customers"
      subtitle="Buyer accounts & shipping contacts"
      resource="customers"
      initialRows={rows}
      columnsConfig={[
        { key: "id", header: "ID" },
        { key: "company_name", header: "Company" },
        { key: "customer_name", header: "Contact" },
        { key: "customer_email", header: "Email" },
        { key: "country", header: "Country" },
        { key: "status", header: "Status", isStatus: true },
      ]}
      fields={FIELDS}
    />
  );
}
