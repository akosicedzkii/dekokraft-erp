"use client";

import { useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Search, ChevronLeft, ChevronRight } from "lucide-react";

interface ServerPaginationProps {
  page: number;
  pageSize: number;
  total: number;
  q: string;
  status: string;
  showStatusTabs?: boolean;
}

const STATUS_TABS = [
  { value: "active_all", label: "All Active" },
  { value: "1", label: "Active (1)" },
  { value: "0", label: "Pending (0)" },
  { value: "3", label: "Archived (3)" },
];

export function ServerPagination({
  page,
  pageSize,
  total,
  q,
  status,
  showStatusTabs = true,
}: ServerPaginationProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [queryInput, setQueryInput] = useState(q);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  function navigate(next: { page?: number; q?: string; status?: string }) {
    const sp = new URLSearchParams(searchParams.toString());
    if (next.page !== undefined) sp.set("page", String(next.page));
    if (next.q !== undefined) {
      if (next.q.trim()) sp.set("q", next.q.trim());
      else sp.delete("q");
    }
    if (next.status !== undefined) sp.set("status", next.status);
    router.push(`${pathname}?${sp.toString()}`);
  }

  return (
    <div className="bg-white rounded-xl border border-zinc-200/80 p-3 flex flex-wrap items-center justify-between gap-3 shadow-xs">
      <div className="flex flex-wrap items-center gap-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigate({ page: 1, q: queryInput });
          }}
          className="relative w-64"
        >
          <Search className="h-3.5 w-3.5 text-zinc-400 absolute left-3 top-2.5" />
          <input
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            placeholder="Search database & press Enter..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none focus:bg-white focus:ring-2 focus:ring-emerald-600/30"
          />
        </form>

        {showStatusTabs && (
          <div className="flex items-center bg-zinc-100 p-0.5 rounded-lg border border-zinc-200/60">
            {STATUS_TABS.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => navigate({ page: 1, status: t.value })}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                  status === t.value
                    ? "bg-white text-zinc-900 shadow-xs"
                    : "text-zinc-500 hover:text-zinc-800"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 text-xs text-zinc-500 tabular-nums">
        <span>
          {total.toLocaleString()} total &bull; Page {page} of {totalPages.toLocaleString()}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => navigate({ page: page - 1 })}
            className="p-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => navigate({ page: page + 1 })}
            className="p-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 disabled:opacity-40 cursor-pointer"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
