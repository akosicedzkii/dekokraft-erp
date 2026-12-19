import fs from "node:fs";
import path from "node:path";
import { dbQuery, dbQueryOne, getDbConfig } from "@/db";
import { getAppSettings } from "@/lib/app-settings";
import { DbSettingsClient } from "@/components/db-settings-client";
import { CurrencySettingsClient } from "@/components/currency-settings-client";
import { UploadsSettingsClient } from "@/components/uploads-settings-client";
import { formatDate } from "@/lib/legacy";

export const dynamic = "force-dynamic";

const TRACKED_TABLES = [
  "products",
  "product_variants",
  "product_profiles",
  "colors",
  "color_materials",
  "materials",
  "customers",
  "invoices",
  "marketing_order",
  "purchase_orders",
  "job_orders",
  "charge_slip",
  "user_accounts",
];

export default async function AdminSettingsPage() {
  const cfg = getDbConfig();
  const appSettings = getAppSettings();

  const resolvedUploads = path.resolve(appSettings.uploadsDir);
  const uploadsExists = fs.existsSync(resolvedUploads);
  let uploadsCount = 0;
  if (uploadsExists) {
    const exts = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif"]);
    for (const sub of ["", "product_variants", "products", "user_profiles", "profile_image"]) {
      const p = sub ? path.join(resolvedUploads, sub) : resolvedUploads;
      try {
        for (const entry of fs.readdirSync(p, { withFileTypes: true })) {
          if (entry.isFile() && exts.has(path.extname(entry.name).toLowerCase())) {
            uploadsCount++;
          }
        }
      } catch {
        // ignore missing subdir
      }
    }
  }

  const counts = await Promise.all(
    TRACKED_TABLES.map(async (tbl) => {
      try {
        const row = await dbQueryOne<{ cnt: number }>(`SELECT COUNT(*) AS cnt FROM ${tbl}`);
        return { table: tbl, count: Number(row?.cnt ?? 0) };
      } catch {
        return { table: tbl, count: -1 };
      }
    })
  );

  const recentLogs = await dbQuery<{
    id: number;
    log: string | null;
    created_by: string | null;
    date_created: string | null;
    module: string | null;
  }>(`SELECT id, log, created_by, date_created, module FROM logs ORDER BY id DESC LIMIT 15`);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Settings / DB Info</h1>
        <p className="text-xs text-slate-500">
          Switch between Local SQLite and live MariaDB (main_new), and inspect table health
        </p>
      </div>

      <CurrencySettingsClient initialSettings={appSettings} />

      <UploadsSettingsClient
        initialDir={appSettings.uploadsDir}
        initialExists={uploadsExists}
        initialCount={uploadsCount}
      />

      <DbSettingsClient
        initialConfig={{
          driver: cfg.driver,
          host: cfg.host,
          port: cfg.port,
          user: cfg.user,
          database: cfg.database,
          hasPassword: Boolean(cfg.password),
        }}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-lg border border-slate-200 shadow-xs">
          <div className="px-4 py-3 border-b border-slate-100">
            <h2 className="text-sm font-semibold text-slate-800">Active Database Row Counts</h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-4">
            {counts.map((c) => (
              <div key={c.table} className="p-2.5 rounded border border-slate-100 bg-slate-50">
                <div className="text-[11px] font-mono text-slate-500 truncate">{c.table}</div>
                <div className="text-sm font-bold text-slate-900 mt-0.5">
                  {c.count >= 0 ? c.count.toLocaleString() : "N/A"}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-lg border border-slate-200 shadow-xs">
          <div className="px-4 py-3 border-b border-slate-100">
            <h2 className="text-sm font-semibold text-slate-800">Recent Audit Logs</h2>
          </div>
          <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
            {recentLogs.map((l) => (
              <div key={l.id} className="px-4 py-2 text-xs flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="font-semibold text-emerald-700 mr-1.5">[{l.module || "ERP"}]</span>
                  <span className="text-slate-700">{l.log}</span>
                </div>
                <span className="text-[11px] text-slate-400 shrink-0">
                  {l.created_by} &bull; {formatDate(l.date_created)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
