import { dbQuery, dbQueryOne } from "@/db";
import type { FieldSpec } from "@/components/crud-module";
import { VariantsClient } from "@/components/variants-client";
import { buildStatusWhere, parseListQuery } from "@/lib/list-query";

export const dynamic = "force-dynamic";

export default async function VariantsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; q?: string; status?: string }>;
}) {
  const sp = await searchParams;
  const { page, pageSize, offset, q, status } = parseListQuery(sp, 25);
  const st = buildStatusWhere(status, "pv.status");
  const whereParts = [st.clause];
  const params: unknown[] = [...st.params];

  if (q) {
    const like = `%${q}%`;
    whereParts.push("(pv.description LIKE ? OR pv.color LIKE ? OR pv.color_abb LIKE ?)");
    params.push(like, like, like);
  }
  const whereSql = whereParts.join(" AND ");

  const [countRow, rows, categories] = await Promise.all([
    dbQueryOne<{ cnt: number }>(
      `SELECT COUNT(*) AS cnt FROM product_variants pv WHERE ${whereSql}`,
      params
    ),
    dbQuery(
      `SELECT pv.id, pv.product_id, pv.description, pv.color, pv.color_abb, pv.cover_image, pv.count, pv.location, pv.proto, pv.molds, pv.status
       FROM product_variants pv
       WHERE ${whereSql}
       ORDER BY pv.id DESC LIMIT ? OFFSET ?`,
      [...params, pageSize, offset]
    ),
    dbQuery<{ id: number; title: string | null; code: string | null }>(
      `SELECT id, title, code FROM products WHERE status IS NULL OR status != 3 ORDER BY id DESC LIMIT 200`
    ),
  ]);

  const fields: FieldSpec[] = [
    {
      name: "product_id",
      label: "Product Category",
      type: "select",
      defaultValue: categories[0]?.id ?? 1,
      options: categories.map((c) => ({
        value: c.id,
        label: `${c.code ? `[${c.code}] ` : ""}${c.title || `Category #${c.id}`}`,
      })),
    },
    { name: "description", label: "Variant Description", required: true },
    { name: "color", label: "Color Name", required: true },
    { name: "color_abb", label: "Color Abbr (e.g. PL, WW)", required: true },
    { name: "cover_image", label: "Cover Image Filename" },
    { name: "count", label: "Stock Count", type: "number", defaultValue: 0 },
    { name: "location", label: "Warehouse Location" },
    {
      name: "status",
      label: "Status",
      type: "select",
      defaultValue: 1,
      options: [
        { value: 1, label: "Active (1)" },
        { value: 0, label: "Pending (0)" },
        { value: 4, label: "In Production (4)" },
        { value: 3, label: "Archived (3)" },
      ],
    },
  ];

  return (
    <VariantsClient
      initialRows={rows}
      serverPagination={{ page, pageSize, total: Number(countRow?.cnt ?? 0), q, status }}
      fields={fields}
    />
  );
}
