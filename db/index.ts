import fs from "node:fs";
import path from "node:path";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import mysql, { type Pool, type RowDataPacket, type ResultSetHeader } from "mysql2/promise";
import { initializeSqliteDatabase } from "./sqlite-init";

export type DbDriver = "sqlite" | "mariadb";

export interface DbConfig {
  driver: DbDriver;
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
}

const DATA_DIR = path.join(process.cwd(), "data");
const CONFIG_FILE = path.join(DATA_DIR, "db-config.json");
const SQLITE_FILE = path.join(DATA_DIR, "dekokraft.db");

const globalForDb = globalThis as unknown as {
  __dekokraftSqlite?: DatabaseSync;
  __dekokraftMysqlPool?: Pool;
  __dekokraftMysqlKey?: string;
};

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function getDbConfig(): DbConfig {
  const envDefaults: DbConfig = {
    driver: process.env.DB_DRIVER === "mariadb" ? "mariadb" : "sqlite",
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "main_new",
  };

  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const raw = JSON.parse(fs.readFileSync(CONFIG_FILE, "utf8")) as Partial<DbConfig>;
      return {
        driver: raw.driver === "mariadb" ? "mariadb" : "sqlite",
        host: raw.host || envDefaults.host,
        port: Number(raw.port || envDefaults.port),
        user: raw.user || envDefaults.user,
        password: raw.password ?? envDefaults.password,
        database: raw.database || envDefaults.database,
      };
    }
  } catch {
    // Fall back to envDefaults
  }
  return envDefaults;
}

export async function saveDbConfig(next: DbConfig): Promise<void> {
  ensureDataDir();
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(next, null, 2), "utf8");
  if (globalForDb.__dekokraftMysqlPool) {
    try {
      await globalForDb.__dekokraftMysqlPool.end();
    } catch {
      // ignore close errors
    }
    globalForDb.__dekokraftMysqlPool = undefined;
    globalForDb.__dekokraftMysqlKey = undefined;
  }
}

function getSqlite(): DatabaseSync {
  if (!globalForDb.__dekokraftSqlite) {
    ensureDataDir();
    const db = new DatabaseSync(SQLITE_FILE);
    db.exec("PRAGMA journal_mode = WAL");
    initializeSqliteDatabase(db);
    globalForDb.__dekokraftSqlite = db;
  }
  return globalForDb.__dekokraftSqlite;
}

function getMysqlPool(cfg: DbConfig): Pool {
  const key = `${cfg.host}:${cfg.port}:${cfg.user}:${cfg.database}`;
  if (!globalForDb.__dekokraftMysqlPool || globalForDb.__dekokraftMysqlKey !== key) {
    globalForDb.__dekokraftMysqlPool = mysql.createPool({
      host: cfg.host,
      port: cfg.port,
      user: cfg.user,
      password: cfg.password,
      database: cfg.database,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      dateStrings: true,
    });
    globalForDb.__dekokraftMysqlKey = key;
  }
  return globalForDb.__dekokraftMysqlPool;
}

export async function testMariaDbConnection(
  cfg: Omit<DbConfig, "driver">
): Promise<{ ok: boolean; message: string; tableCount?: number; version?: string }> {
  let conn: mysql.Connection | undefined;
  try {
    conn = await mysql.createConnection({
      host: cfg.host,
      port: cfg.port,
      user: cfg.user,
      password: cfg.password,
      database: cfg.database,
      connectTimeout: 5000,
    });
    const [verRows] = await conn.query<RowDataPacket[]>("SELECT VERSION() AS version");
    const [tblRows] = await conn.query<RowDataPacket[]>(
      "SELECT COUNT(*) AS cnt FROM information_schema.tables WHERE table_schema = ?",
      [cfg.database]
    );
    return {
      ok: true,
      message: `Connected to MariaDB ${verRows[0]?.version ?? ""} (${tblRows[0]?.cnt ?? 0} tables in ${cfg.database})`,
      tableCount: Number(tblRows[0]?.cnt ?? 0),
      version: String(verRows[0]?.version ?? ""),
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Unable to connect to MariaDB",
    };
  } finally {
    if (conn) {
      await conn.end().catch(() => {});
    }
  }
}

export async function dbQuery<T = Record<string, unknown>>(
  sql: string,
  params: unknown[] = []
): Promise<T[]> {
  const cfg = getDbConfig();
  if (cfg.driver === "mariadb") {
    const pool = getMysqlPool(cfg);
    const [rows] = await pool.query<RowDataPacket[]>(sql, params);
    return rows as T[];
  }
  const sqlite = getSqlite();
  const rows = sqlite.prepare(sql).all(...(params as SQLInputValue[]));
  return rows.map((r) => ({ ...r })) as T[];
}

export async function dbQueryOne<T = Record<string, unknown>>(
  sql: string,
  params: unknown[] = []
): Promise<T | null> {
  const rows = await dbQuery<T>(sql, params);
  return rows[0] ?? null;
}

export async function dbExecute(
  sql: string,
  params: unknown[] = []
): Promise<{ insertId: number; affectedRows: number }> {
  const cfg = getDbConfig();
  if (cfg.driver === "mariadb") {
    const pool = getMysqlPool(cfg);
    const [res] = await pool.query<ResultSetHeader>(sql, params);
    return {
      insertId: Number(res.insertId || 0),
      affectedRows: Number(res.affectedRows || 0),
    };
  }
  const sqlite = getSqlite();
  const info = sqlite.prepare(sql).run(...(params as SQLInputValue[]));
  return {
    insertId: Number(info.lastInsertRowid || 0),
    affectedRows: Number(info.changes || 0),
  };
}

export function currentMonthPrefix(): string {
  return new Date().toISOString().slice(0, 7); // YYYY-MM
}
