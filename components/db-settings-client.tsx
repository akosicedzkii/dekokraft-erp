"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Database, CheckCircle2, AlertCircle, RefreshCw } from "lucide-react";
import { toast } from "sonner";

interface Props {
  initialConfig: {
    driver: "sqlite" | "mariadb";
    host: string;
    port: number;
    user: string;
    database: string;
    hasPassword: boolean;
  };
}

export function DbSettingsClient({ initialConfig }: Props) {
  const router = useRouter();
  const [driver, setDriver] = useState<"sqlite" | "mariadb">(initialConfig.driver);
  const [host, setHost] = useState(initialConfig.host);
  const [port, setPort] = useState(String(initialConfig.port));
  const [user, setUser] = useState(initialConfig.user);
  const [password, setPassword] = useState(initialConfig.hasPassword ? "__KEEP__" : "");
  const [database, setDatabase] = useState(initialConfig.database);
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  async function runTest() {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch("/api/admin/db-config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "test",
          host,
          port: Number(port || 3306),
          user,
          password,
          database,
        }),
      });
      const data = await res.json();
      setTestResult({ ok: Boolean(data.ok), message: data.message || data.error });
      if (data.ok) toast.success(data.message);
      else toast.error(data.message || "Connection failed");
    } finally {
      setTesting(false);
    }
  }

  async function switchDriver(targetDriver: "sqlite" | "mariadb") {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/db-config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save",
          driver: targetDriver,
          host,
          port: Number(port || 3306),
          user,
          password,
          database,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to switch database");
        return;
      }
      setDriver(targetDriver);
      toast.success(data.message);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="bg-white rounded-lg border border-slate-200 shadow-xs p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <Database className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Database Connection &amp; MariaDB Switcher
            </h2>
            <p className="text-xs text-slate-500">
              Currently active:{" "}
              <span className="font-semibold text-emerald-700">
                {driver === "mariadb"
                  ? `MariaDB (${host}:${port}/${database})`
                  : "Local SQLite (data/dekokraft.db)"}
              </span>
            </p>
          </div>
        </div>

        {driver === "mariadb" && (
          <button
            type="button"
            disabled={saving}
            onClick={() => switchDriver("sqlite")}
            className="px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer"
          >
            Switch back to Local SQLite
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">MariaDB Host</label>
          <input
            value={host}
            onChange={(e) => setHost(e.target.value)}
            className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md"
            placeholder="localhost"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Port</label>
          <input
            type="number"
            value={port}
            onChange={(e) => setPort(e.target.value)}
            className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md"
            placeholder="3306"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">User</label>
          <input
            value={user}
            onChange={(e) => setUser(e.target.value)}
            className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md"
            placeholder="root"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md"
            placeholder="(empty)"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Database Name</label>
          <input
            value={database}
            onChange={(e) => setDatabase(e.target.value)}
            className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md"
            placeholder="main_new"
          />
        </div>
      </div>

      {testResult && (
        <div
          className={`flex items-center gap-2 px-3 py-2 rounded-md text-xs border ${
            testResult.ok
              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
              : "bg-rose-50 text-rose-800 border-rose-200"
          }`}
        >
          {testResult.ok ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{testResult.message}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={runTest}
          disabled={testing}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${testing ? "animate-spin" : ""}`} />
          {testing ? "Testing..." : "Test MariaDB Connection"}
        </button>

        <button
          type="button"
          onClick={() => switchDriver("mariadb")}
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg disabled:opacity-60 cursor-pointer"
        >
          <Database className="h-3.5 w-3.5" />
          {saving ? "Connecting..." : "Save & Connect to MariaDB"}
        </button>
      </div>
    </div>
  );
}
