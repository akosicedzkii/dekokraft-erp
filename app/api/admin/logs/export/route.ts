import { NextRequest, NextResponse } from "next/server";
import { dbQuery } from "@/db";
import { getSessionUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const actor = await getSessionUser();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const q = (req.nextUrl.searchParams.get("q") || "").trim();
  const mod = (req.nextUrl.searchParams.get("module") || "").trim();
  const whereParts: string[] = ["1=1"];
  const params: unknown[] = [];

  if (mod && mod !== "all") {
    whereParts.push("module = ?");
    params.push(mod);
  }
  if (q) {
    const like = `%${q}%`;
    whereParts.push("(log LIKE ? OR created_by LIKE ? OR details LIKE ? OR module LIKE ?)");
    params.push(like, like, like, like);
  }

  const rows = await dbQuery<{
    id: number;
    date_created: string | null;
    created_by: string | null;
    module: string | null;
    log: string | null;
    details: string | null;
  }>(
    `SELECT id, date_created, created_by, module, log, details
     FROM logs WHERE ${whereParts.join(" AND ")} ORDER BY id DESC LIMIT 5000`,
    params
  );

  const escapeCsv = (v: string | null | undefined) =>
    `"${String(v ?? "").replace(/"/g, '""')}"`;

  const lines = [
    "ID,Date Created,User,Module,Log,Details",
    ...rows.map((r) =>
      [
        r.id,
        escapeCsv(r.date_created),
        escapeCsv(r.created_by),
        escapeCsv(r.module),
        escapeCsv(r.log),
        escapeCsv(r.details),
      ].join(",")
    ),
  ];

  return new NextResponse(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="dekokraft-audit-logs.csv"`,
    },
  });
}
