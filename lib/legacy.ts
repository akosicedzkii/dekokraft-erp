export const STATUS = {
  PENDING: 0,
  ACTIVE: 1,
  ARCHIVED: 3,
} as const;

export type LegacyStatus = (typeof STATUS)[keyof typeof STATUS] | number;

export function statusLabel(status: number | string | null | undefined): string {
  const n = Number(status);
  if (n === 1) return "Active";
  if (n === 0) return "Pending";
  if (n === 3) return "Archived";
  if (n === 4) return "In Production";
  return String(status ?? "Unknown");
}

export function statusBadgeClass(status: number | string | null | undefined): string {
  const n = Number(status);
  if (n === 1) return "bg-emerald-50 text-emerald-700 border-emerald-200";
  if (n === 0) return "bg-amber-50 text-amber-700 border-amber-200";
  if (n === 3) return "bg-slate-100 text-slate-500 border-slate-200";
  return "bg-sky-50 text-sky-700 border-sky-200";
}

/**
 * Safely parses legacy TEXT qty values such as ".600", "0.5", "05", "", or NULL.
 */
export function parseLegacyQty(val: string | number | null | undefined): number {
  if (val === null || val === undefined) return 0;
  if (typeof val === "number") return Number.isFinite(val) ? val : 0;
  const trimmed = String(val).trim();
  if (!trimmed) return 0;
  const parsed = parseFloat(trimmed);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function nowSqlTimestamp(): string {
  return new Date().toISOString().slice(0, 19).replace("T", " ");
}

export function formatDate(val: string | Date | null | undefined): string {
  if (!val) return "—";
  const d = val instanceof Date ? val : new Date(String(val).replace(" ", "T"));
  if (Number.isNaN(d.getTime())) return String(val).slice(0, 10);
  return d.toISOString().slice(0, 10);
}

export function formatMoney(
  val: number | string | null | undefined,
  symbol = ""
): string {
  const n = Number(val ?? 0);
  const formatted = Number.isFinite(n)
    ? n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : "0.00";
  return symbol ? `${symbol}${formatted}` : formatted;
}
