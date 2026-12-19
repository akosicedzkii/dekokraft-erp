import { dbExecute } from "@/db";
import { nowSqlTimestamp } from "@/lib/legacy";

export async function writeAuditLog(
  module: string,
  log: string,
  createdBy: string,
  details?: string
): Promise<void> {
  try {
    await dbExecute(
      `INSERT INTO logs (log, created_by, date_created, module, details) VALUES (?, ?, ?, ?, ?)`,
      [log, createdBy, nowSqlTimestamp(), module, details ?? ""]
    );
  } catch {
    // Non-fatal audit failure
  }
}
