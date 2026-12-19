import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDbConfig, saveDbConfig, testMariaDbConnection, type DbDriver } from "@/db";
import { getSessionUser } from "@/lib/auth";

const ConfigSchema = z.object({
  action: z.enum(["test", "save"]),
  driver: z.enum(["sqlite", "mariadb"]).optional(),
  host: z.string().default("localhost"),
  port: z.coerce.number().int().min(1).max(65535).default(3306),
  user: z.string().default("root"),
  password: z.string().default(""),
  database: z.string().default("main_new"),
});

export async function GET() {
  const cfg = getDbConfig();
  return NextResponse.json({
    config: {
      driver: cfg.driver,
      host: cfg.host,
      port: cfg.port,
      user: cfg.user,
      database: cfg.database,
      hasPassword: Boolean(cfg.password),
    },
  });
}

export async function POST(req: NextRequest) {
  const actor = await getSessionUser();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = ConfigSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid configuration" },
      { status: 400 }
    );
  }

  const { action, host, port, user, password, database } = parsed.data;
  const current = getDbConfig();
  const effectivePassword = password === "__KEEP__" ? current.password : password;

  if (action === "test") {
    const result = await testMariaDbConnection({
      host,
      port,
      user,
      password: effectivePassword,
      database,
    });
    return NextResponse.json(result, { status: result.ok ? 200 : 400 });
  }

  const driver: DbDriver = parsed.data.driver ?? "sqlite";
  if (driver === "mariadb") {
    const check = await testMariaDbConnection({
      host,
      port,
      user,
      password: effectivePassword,
      database,
    });
    if (!check.ok) {
      return NextResponse.json(
        { error: `Cannot switch to MariaDB: ${check.message}` },
        { status: 400 }
      );
    }
  }

  await saveDbConfig({
    driver,
    host,
    port,
    user,
    password: effectivePassword,
    database,
  });

  return NextResponse.json({
    ok: true,
    driver,
    message:
      driver === "mariadb"
        ? `Switched active database to MariaDB (${host}:${port}/${database})`
        : "Switched active database to Local SQLite (data/dekokraft.db)",
  });
}
