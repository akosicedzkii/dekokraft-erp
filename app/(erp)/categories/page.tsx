import { dbQuery, dbQueryOne } from "@/db";
import { getAppSettings } from "@/lib/app-settings";
import type { FieldSpec } from "@/components/crud-module";
import { CategoriesClient } from "@/components/categories-client";
import { buildStatusWhere, parseListQuery } from "@/lib/list-query";

export const dynamic = "force-dynamic";

const FIELDS: FieldSpec[] = [
  { name: "code", label: "Category Code", required: true },
  { name: "title", label: "Title", required: true },
  { name: "description", label: "Description", type: "textarea" },
  { name: "class", label: "Class" },
  { name: "fob", label: "FOB ($)", type: "number", defaultValue: 0 },
  { name: "in_", label: "Inner Carton", defaultValue: "" },
  { name: "mstr", label: "Master Carton", defaultValue: "" },
  { name: "location", label: "Location" },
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

export default async function CategoriesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; q?: string; status?: string }>;
}) {
  const sp = await searchParams;
  const { page, pageSize, offset, q, status } = parseListQuery(sp, 25);
  const { currencySymbol } = getAppSettings();
  const st = buildStatusWhere(status, "status");
  const whereParts = [st.clause];
  const params: unknown[] = [...st.params];

  if (q) {
    const like = `%${q}%`;
    whereParts.push("(title LIKE ? OR code LIKE ? OR description LIKE ?)");
    params.push(like, like, like);
  }
  const whereSql = whereParts.join(" AND ");

  const [countRow, rows] = await Promise.all([
    dbQueryOne<{ cnt: number }>(`SELECT COUNT(*) AS cnt FROM products WHERE ${whereSql}`, params),
    dbQuery(
      `SELECT id, code, title, description, class, fob, in_, mstr, location, status
       FROM products WHERE ${whereSql} ORDER BY id DESC LIMIT ? OFFSET ?`,
      [...params, pageSize, offset]
    ),
  ]);

  return (
    <CategoriesClient
      initialRows={rows}
      serverPagination={{ page, pageSize, total: Number(countRow?.cnt ?? 0), q, status }}
      fields={FIELDS}
      currencySymbol={currencySymbol}
    />
  );
}
