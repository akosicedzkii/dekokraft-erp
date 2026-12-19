import { dbQuery, dbQueryOne } from "@/db";
import { MaterialsClient } from "@/components/materials-client";
import { buildStatusWhere, parseListQuery } from "@/lib/list-query";

export const dynamic = "force-dynamic";

export default async function MaterialsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; q?: string; status?: string }>;
}) {
  const sp = await searchParams;
  const { page, pageSize, offset, q, status } = parseListQuery(sp, 25);
  const st = buildStatusWhere(status, "status");
  const whereParts = [st.clause];
  const params: unknown[] = [...st.params];

  if (q) {
    const like = `%${q}%`;
    whereParts.push("(material_name LIKE ? OR type LIKE ?)");
    params.push(like, like);
  }
  const whereSql = whereParts.join(" AND ");

  const [countRow, rows] = await Promise.all([
    dbQueryOne<{ cnt: number }>(`SELECT COUNT(*) AS cnt FROM materials WHERE ${whereSql}`, params),
    dbQuery(
      `SELECT id, material_name, unit, cost, type, conversion_unit, conversion_type, conversion_value, status
       FROM materials WHERE ${whereSql} ORDER BY id DESC LIMIT ? OFFSET ?`,
      [...params, pageSize, offset]
    ),
  ]);

  return (
    <MaterialsClient
      initialRows={rows}
      serverPagination={{ page, pageSize, total: Number(countRow?.cnt ?? 0), q, status }}
    />
  );
}
