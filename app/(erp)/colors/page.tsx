import { dbQuery, dbQueryOne } from "@/db";
import { ColorsClient } from "@/components/colors-client";
import { buildStatusWhere, parseListQuery } from "@/lib/list-query";

export const dynamic = "force-dynamic";

export default async function ColorsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; q?: string; status?: string }>;
}) {
  const sp = await searchParams;
  const { page, pageSize, offset, q, status } = parseListQuery(sp, 25);
  const st = buildStatusWhere(status, "c.status");
  const whereParts = [st.clause];
  const params: unknown[] = [...st.params];

  if (q) {
    const like = `%${q}%`;
    whereParts.push("(c.name LIKE ? OR c.code LIKE ?)");
    params.push(like, like);
  }
  const whereSql = whereParts.join(" AND ");

  const [countRow, rows] = await Promise.all([
    dbQueryOne<{ cnt: number }>(`SELECT COUNT(*) AS cnt FROM colors c WHERE ${whereSql}`, params),
    dbQuery(
      `SELECT c.id, c.name, c.code, c.status,
              (SELECT COUNT(*) FROM color_materials cm
               WHERE cm.color_id = c.id AND cm.material_id IS NOT NULL AND cm.material_id != 0) AS material_count
       FROM colors c
       WHERE ${whereSql}
       ORDER BY c.id DESC LIMIT ? OFFSET ?`,
      [...params, pageSize, offset]
    ),
  ]);

  return (
    <ColorsClient
      initialRows={rows}
      serverPagination={{ page, pageSize, total: Number(countRow?.cnt ?? 0), q, status }}
    />
  );
}
