"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Search,
  FolderKanban,
  Layers,
  Package,
  Boxes,
  Palette,
  FlaskConical,
  FileText,
  Landmark,
  CreditCard,
  Users,
  Factory,
  ClipboardList,
  ShoppingCart,
  Wrench,
  ReceiptText,
  ShieldCheck,
  Settings,
  ScrollText,
  PanelLeft,
  LogOut,
  Database,
} from "lucide-react";
import type { SessionUser } from "@/lib/auth";
import { ROUTE_TO_MODULE } from "@/lib/rbac-constants";
import { toast } from "sonner";

interface AppShellProps {
  user: SessionUser;
  dbDriver: "sqlite" | "mariadb";
  currencyCode: string;
  allowedModules: string[];
  children: React.ReactNode;
}

const NAV_GROUPS = [
  {
    label: "Overview",
    items: [
      { href: "/", label: "Dashboard", icon: LayoutDashboard },
      { href: "/search", label: "Global Search", icon: Search },
    ],
  },
  {
    label: "Catalog & BOM",
    items: [
      { href: "/categories", label: "Product Category", icon: FolderKanban },
      { href: "/variants", label: "Product Variants", icon: Layers },
      { href: "/products", label: "Product Profile", icon: Package },
      { href: "/proto-molds", label: "Proto & Molds", icon: Boxes },
      { href: "/colors", label: "Colors & BOM", icon: Palette },
      { href: "/materials", label: "Materials", icon: FlaskConical },
    ],
  },
  {
    label: "Sales & Production",
    items: [
      { href: "/invoices", label: "Invoices", icon: FileText },
      { href: "/marketing-orders", label: "Marketing Order", icon: ClipboardList },
      { href: "/purchase-orders", label: "Purchase Order", icon: ShoppingCart },
      { href: "/job-orders", label: "Job Order", icon: Wrench },
      { href: "/charge-slips", label: "Charge Slip", icon: ReceiptText },
      { href: "/customers", label: "Customers", icon: Users },
      { href: "/subcon", label: "Subcontractors", icon: Factory },
      { href: "/banks", label: "Banks", icon: Landmark },
      { href: "/payment-terms", label: "Payment Terms", icon: CreditCard },
    ],
  },
  {
    label: "System",
    items: [
      { href: "/admin/users", label: "Users & Roles", icon: ShieldCheck },
      { href: "/admin/logs", label: "Audit Logs", icon: ScrollText },
      { href: "/admin/settings", label: "Settings", icon: Settings },
    ],
  },
];

export function AppShell({
  user,
  dbDriver,
  currencyCode,
  allowedModules,
  children,
}: AppShellProps) {
  const allowedSet = new Set(allowedModules);
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [quickQuery, setQuickQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function handleQuickSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = quickQuery.trim();
    router.push(q ? `/search?q=${encodeURIComponent(q)}` : "/search");
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    toast.success("Signed out");
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex bg-zinc-50 text-zinc-900">
      {/* Modern Left Sidebar */}
      <aside
        className={`no-print bg-white border-r border-zinc-200/80 shrink-0 flex flex-col transition-all duration-200 ${
          collapsed ? "w-16" : "w-60"
        }`}
      >
        <div className="h-14 px-3.5 border-b border-zinc-200/80 flex items-center gap-2.5 shrink-0">
          <div className="h-8 w-8 rounded-lg bg-emerald-700 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
            DK
          </div>
          {!collapsed && (
            <div className="min-w-0 leading-tight">
              <div className="font-semibold text-sm text-zinc-900 truncate">Dekokraft Inc.</div>
              <div className="text-[11px] text-zinc-400 truncate">Operations ERP</div>
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto py-3 px-2.5 space-y-5">
          {NAV_GROUPS.map((group) => {
            const visibleItems = group.items.filter((item) => {
              const mod = ROUTE_TO_MODULE[item.href];
              return !mod || allowedSet.has(mod);
            });
            if (visibleItems.length === 0) return null;
            return (
              <div key={group.label}>
                {!collapsed && (
                  <div className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                    {group.label}
                  </div>
                )}
                <nav className="space-y-0.5">
                  {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const active =
                    item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      title={collapsed ? item.label : undefined}
                      className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[13px] transition-colors ${
                        active
                          ? "bg-emerald-50 text-emerald-800 font-medium"
                          : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          active ? "text-emerald-700" : "text-zinc-400"
                        }`}
                      />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </Link>
                  );
                })}
                </nav>
              </div>
            );
          })}
        </div>

        {/* Sidebar Footer User + Sign Out */}
        <div className="p-2.5 border-t border-zinc-200/80 shrink-0">
          <div className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg bg-zinc-50 border border-zinc-200/60">
            <div className="h-7 w-7 rounded-full bg-emerald-700 text-white flex items-center justify-center text-xs font-semibold shrink-0">
              {user.displayName.slice(0, 1).toUpperCase()}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1 leading-tight">
                <div className="text-xs font-medium text-zinc-900 truncate">{user.displayName}</div>
                <div className="text-[10px] text-zinc-500 truncate">{user.roleName}</div>
              </div>
            )}
            <button
              type="button"
              onClick={handleLogout}
              title="Sign Out"
              className="p-1.5 rounded-md text-zinc-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Frosted White Top Bar */}
        <header className="no-print h-14 bg-white/85 backdrop-blur-md border-b border-zinc-200/80 px-4 md:px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 flex-1 max-w-xl">
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label="Toggle sidebar"
              className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer"
            >
              <PanelLeft className="h-4 w-4" />
            </button>

            <form onSubmit={handleQuickSearch} className="relative flex-1 max-w-sm">
              <Search className="h-3.5 w-3.5 text-zinc-400 absolute left-3 top-2.5" />
              <input
                ref={searchInputRef}
                type="text"
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder="Search products, invoices, MOs..."
                className="w-full pl-8 pr-14 py-1.5 text-xs bg-zinc-100/80 border border-zinc-200/80 rounded-lg text-zinc-800 placeholder:text-zinc-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600"
              />
              <kbd className="hidden sm:inline-block absolute right-2 top-1.5 px-1.5 py-0.5 text-[10px] font-mono text-zinc-400 bg-white border border-zinc-200 rounded">
                Ctrl K
              </kbd>
            </form>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/admin/settings"
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-zinc-100 hover:bg-zinc-200/70 text-zinc-700 border border-zinc-200/80 transition-colors"
            >
              <Database className="h-3.5 w-3.5 text-emerald-700" />
              <span>{dbDriver === "mariadb" ? "MariaDB" : "SQLite"}</span>
              <span className="text-zinc-300">&bull;</span>
              <span className="font-mono">{currencyCode}</span>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 border border-zinc-200/80 transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-5 md:p-7 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
