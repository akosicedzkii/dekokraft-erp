import { statusBadgeClass, statusLabel } from "@/lib/legacy";

export function StatusBadge({ status }: { status: number | string | null | undefined }) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${statusBadgeClass(
        status
      )}`}
    >
      {statusLabel(status)}
    </span>
  );
}
