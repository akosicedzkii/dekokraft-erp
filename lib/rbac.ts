import { dbQuery } from "@/db";
import { ALL_ERP_MODULES, ROUTE_TO_MODULE } from "@/lib/rbac-constants";

export { ALL_ERP_MODULES, ROUTE_TO_MODULE };

export async function getAllowedModulesForRole(roleId: number): Promise<string[]> {
  if (roleId === 1) {
    return ALL_ERP_MODULES.map((m) => m.key);
  }
  const rows = await dbQuery<{ module: string | null }>(
    `SELECT module FROM role_modules WHERE role_id = ? AND module IS NOT NULL`,
    [roleId]
  );
  if (rows.length === 0) {
    return ["dashboard", "search"];
  }
  return rows.map((r) => r.module!).filter(Boolean);
}
