import { dbQuery, dbQueryOne } from "@/db";
import { LogsClient, type LogRow } from "@/components/logs-client";

export const dynamic = "force-dynamic";

export default async function AdminLogsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; q?: string; module?: string }>;
}) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page || 1) || 1);
  const pageSize = 50;
  const offset = (page - 1) * pageSize;
  const q = (sp.q || "").trim();
  const selectedModule = (sp.module || "all").trim();

  const whereParts: string[] = ["1=1"];
  const params: unknown[] = [];

  if (selectedModule && selectedModule !== "all") {
    whereParts.push("module = ?");
    params.push(selectedModule);
  }
  if (q) {
    const like = `%${q}%`;
    whereParts.push("(log LIKE ? OR created_by LIKE ? OR details LIKE ? OR module LIKE ?)");
    params.push(like, like, like, like);
  }

  const whereSql = whereParts.join(" AND ");

  const [countRow, rows, modRows] = await Promise.all([
    dbQueryOne<{ cnt: number }>(`SELECT COUNT(*) AS cnt FROM logs WHERE ${whereSql}`, params),
    dbQuery<LogRow>(
      `SELECT id, log, created_by, date_created, module, details
       FROM logs WHERE ${whereSql} ORDER BY id DESC LIMIT ? OFFSET ?`,
      [...params, pageSize, offset]
    ),
    dbQuery<{ module: string | null }>(
      `SELECT DISTINCT module FROM logs WHERE module IS NOT NULL AND module != '' ORDER BY module ASC LIMIT 100`
    ),
  ]);

  return (
    <LogsClient
      rows={rows}
      modules={modRows.map((m) => m.module!).filter(Boolean)}
      page={page}
      pageSize={pageSize}
      total={Number(countRow?.cnt ?? 0)}
      q={q}
      selectedModule={selectedModule}
    />
  );
}
