export interface ParsedListQuery {
  page: number;
  pageSize: number;
  offset: number;
  q: string;
  status: string;
}

export function parseListQuery(
  sp: { page?: string; q?: string; status?: string },
  pageSize = 25
): ParsedListQuery {
  const page = Math.max(1, Number(sp.page || 1) || 1);
  const q = (sp.q || "").trim();
  const status = sp.status || "active_all";
  return {
    page,
    pageSize,
    offset: (page - 1) * pageSize,
    q,
    status,
  };
}

export function buildStatusWhere(status: string, col = "status", asString = false): {
  clause: string;
  params: unknown[];
} {
  if (status === "1" || status === "0" || status === "3") {
    return { clause: `${col} = ?`, params: [asString ? status : Number(status)] };
  }
  return {
    clause: `(${col} IS NULL OR ${col} != ?)`,
    params: [asString ? "3" : 3],
  };
}
