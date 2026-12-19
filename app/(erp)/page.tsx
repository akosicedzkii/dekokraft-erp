import Link from "next/link";
import {
  Package,
  CalendarPlus,
  Clock,
  Boxes,
  FileText,
  Users,
  ArrowUpRight,
  FolderKanban,
  Layers,
} from "lucide-react";
import { dbQuery, dbQueryOne, currentMonthPrefix } from "@/db";
import { ProductThumbnail } from "@/components/product-thumbnail";
import { formatDate } from "@/lib/legacy";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const monthLike = `${currentMonthPrefix()}%`;

  const [
    prodStats,
    stockStats,
    invStats,
    custStats,
    recentCategories,
    recentVariants,
    latestMembers,
  ] = await Promise.all([
    dbQueryOne<{ total: number; this_month: number; pending: number }>(
      `SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN date_created LIKE ? THEN 1 ELSE 0 END) AS this_month,
        SUM(CASE WHEN status = 0 THEN 1 ELSE 0 END) AS pending
       FROM product_variants
       WHERE status IS NULL OR status != 3`,
      [monthLike]
    ),
    dbQueryOne<{ total_stocks: number }>(
      `SELECT COUNT(*) AS total_stocks FROM stocks`
    ),
    dbQueryOne<{ total: number; this_month: number; pending: number }>(
      `SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN date_created LIKE ? THEN 1 ELSE 0 END) AS this_month,
        SUM(CASE WHEN status = 0 THEN 1 ELSE 0 END) AS pending
       FROM invoices
       WHERE status IS NULL OR status != 3`,
      [monthLike]
    ),
    dbQueryOne<{ total: number }>(
      `SELECT COUNT(*) AS total FROM customers WHERE status IS NULL OR status != '3'`
    ),
    dbQuery<{ id: number; title: string | null; description: string | null; code: string | null }>(
      `SELECT id, title, description, code FROM products
       WHERE status IS NULL OR status != 3
       ORDER BY id DESC LIMIT 5`
    ),
    dbQuery<{
      id: number;
      description: string | null;
      color: string | null;
      color_abb: string | null;
      cover_image: string | null;
    }>(
      `SELECT id, description, color, color_abb, cover_image FROM product_variants
       WHERE status IS NULL OR status != 3
       ORDER BY id DESC LIMIT 5`
    ),
    dbQuery<{
      id: number;
      username: string;
      first_name: string | null;
      last_name: string | null;
      date_created: string | null;
    }>(
      `SELECT ua.id, ua.username, up.first_name, up.last_name, ua.date_created
       FROM user_accounts ua
       LEFT JOIN user_profiles up ON up.user_id = ua.id
       WHERE ua.status IS NULL OR ua.status != 3
       ORDER BY ua.id DESC LIMIT 8`
    ),
  ]);

  const topKpis = [
    {
      label: "Total Products",
      value: Number(prodStats?.total ?? 0).toLocaleString(),
      sub: "Active variants",
      icon: Package,
    },
    {
      label: "Added This Month",
      value: Number(prodStats?.this_month ?? 0).toLocaleString(),
      sub: currentMonthPrefix(),
      icon: CalendarPlus,
    },
    {
      label: "Pending Review",
      value: Number(prodStats?.pending ?? 0).toLocaleString(),
      sub: "Status = 0",
      icon: Clock,
    },
    {
      label: "Total Stock Records",
      value: Number(stockStats?.total_stocks ?? 0).toLocaleString(),
      sub: "Tracked units",
      icon: Boxes,
    },
  ];

  const salesKpis = [
    { label: "Total Invoices", value: Number(invStats?.total ?? 0).toLocaleString(), icon: FileText },
    { label: "Invoices This Month", value: Number(invStats?.this_month ?? 0).toLocaleString(), icon: CalendarPlus },
    { label: "Pending Invoices", value: Number(invStats?.pending ?? 0).toLocaleString(), icon: Clock },
    { label: "Total Customers", value: Number(custStats?.total ?? 0).toLocaleString(), icon: Users },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Overview</h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            Live manufacturing, inventory, and sales metrics
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/invoices"
            className="px-3 py-1.5 text-xs font-medium bg-white border border-zinc-200 rounded-lg text-zinc-700 hover:bg-zinc-50 transition-colors"
          >
            View Invoices
          </Link>
          <Link
            href="/charge-slips"
            className="px-3 py-1.5 text-xs font-medium bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg transition-colors"
          >
            Charge Slips
          </Link>
        </div>
      </div>

      {/* Top KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {topKpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="bg-white rounded-xl border border-zinc-200/80 p-4 shadow-xs flex items-start justify-between"
            >
              <div>
                <div className="text-xs font-medium text-zinc-500">{kpi.label}</div>
                <div className="text-2xl font-semibold tracking-tight text-zinc-900 tabular-nums mt-1">
                  {kpi.value}
                </div>
                <div className="text-[11px] text-zinc-400 mt-1">{kpi.sub}</div>
              </div>
              <div className="h-9 w-9 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-100 flex items-center justify-center shrink-0">
                <Icon className="h-4 w-4" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column */}
        <div className="lg:col-span-8 space-y-6">
          {/* Recently Added Product Categories */}
          <div className="bg-white rounded-xl border border-zinc-200/80 shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-zinc-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FolderKanban className="h-4 w-4 text-emerald-700" />
                <h2 className="text-sm font-semibold text-zinc-900">Recent Product Categories</h2>
              </div>
              <Link
                href="/categories"
                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800"
              >
                View all <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="divide-y divide-zinc-100">
              {recentCategories.map((cat) => (
                <div
                  key={cat.id}
                  className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-zinc-50/70 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-zinc-900 truncate">
                      {cat.title || cat.code || `Category #${cat.id}`}
                    </div>
                    <div className="text-[11px] text-zinc-500 truncate mt-0.5">
                      {cat.description || "—"}
                    </div>
                  </div>
                  {cat.code && (
                    <span className="shrink-0 text-[11px] font-mono bg-zinc-100 text-zinc-700 px-2 py-0.5 rounded-md border border-zinc-200/70">
                      {cat.code}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Recently Added Product Variants */}
          <div className="bg-white rounded-xl border border-zinc-200/80 shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-zinc-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-emerald-700" />
                <h2 className="text-sm font-semibold text-zinc-900">Recent Product Variants</h2>
              </div>
              <Link
                href="/variants"
                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800"
              >
                View all <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="divide-y divide-zinc-100">
              {recentVariants.map((v) => (
                <div
                  key={v.id}
                  className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-zinc-50/70 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <ProductThumbnail
                      filename={v.cover_image}
                      alt={v.description || `Variant #${v.id}`}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-zinc-900 truncate">
                        {v.description || `Variant #${v.id}`}
                      </div>
                      <div className="text-[11px] text-zinc-500 truncate mt-0.5">
                        {v.color || "Standard"}
                      </div>
                    </div>
                  </div>
                  {v.color_abb && (
                    <span className="shrink-0 text-[11px] font-mono bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded-md border border-emerald-200/70">
                      {v.color_abb}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-xl border border-zinc-200/80 shadow-xs p-5 space-y-3">
            <h2 className="text-sm font-semibold text-zinc-900">Sales &amp; Customers</h2>
            <div className="grid grid-cols-2 gap-3">
              {salesKpis.map((kpi) => {
                const Icon = kpi.icon;
                return (
                  <div
                    key={kpi.label}
                    className="p-3 rounded-lg bg-zinc-50 border border-zinc-200/60"
                  >
                    <div className="flex items-center justify-between text-zinc-400">
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                    <div className="text-lg font-semibold text-zinc-900 tabular-nums mt-1.5">
                      {kpi.value}
                    </div>
                    <div className="text-[11px] text-zinc-500 leading-tight mt-0.5">
                      {kpi.label}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-zinc-200/80 shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-zinc-100 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-zinc-900">Team Members</h2>
              <Link
                href="/admin/users"
                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800"
              >
                Manage <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="divide-y divide-zinc-100">
              {latestMembers.slice(0, 6).map((m) => {
                const name =
                  [m.first_name, m.last_name].filter(Boolean).join(" ").trim() || m.username;
                return (
                  <div key={m.id} className="px-5 py-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="h-7 w-7 rounded-full bg-zinc-100 border border-zinc-200 text-zinc-700 flex items-center justify-center text-xs font-semibold shrink-0">
                        {name.slice(0, 1).toUpperCase()}
                      </div>
                      <span className="text-xs font-medium text-zinc-800 truncate">{name}</span>
                    </div>
                    <span className="text-[11px] text-zinc-400 tabular-nums shrink-0">
                      {formatDate(m.date_created)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
