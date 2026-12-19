import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { dbExecute, dbQuery } from "@/db";
import { getSessionUser, hashPassword } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import { nowSqlTimestamp } from "@/lib/legacy";

const CreateUserSchema = z.object({
  username: z.string().min(2).max(20),
  password: z.string().min(4),
  first_name: z.string().min(1),
  last_name: z.string().min(1),
  email_address: z.string().optional().default(""),
  role_id: z.coerce.number().int().positive(),
});

export async function GET() {
  const rows = await dbQuery(
    `SELECT ua.id, ua.username, ua.role_id, ua.status, ua.date_created,
            up.first_name, up.last_name, up.email_address, r.role_name
     FROM user_accounts ua
     LEFT JOIN user_profiles up ON up.user_id = ua.id
     LEFT JOIN roles r ON r.id = ua.role_id
     WHERE ua.status IS NULL OR ua.status != 3
     ORDER BY ua.id DESC`
  );
  return NextResponse.json({ rows });
}

export async function POST(req: NextRequest) {
  const actor = await getSessionUser();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = CreateUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid input" },
      { status: 400 }
    );
  }

  const now = nowSqlTimestamp();
  const hashed = await hashPassword(parsed.data.password);

  const accRes = await dbExecute(
    `INSERT INTO user_accounts (username, password, salt, date_created, created_by, role_id, status)
     VALUES (?, ?, '', ?, ?, ?, 1)`,
    [parsed.data.username.trim(), hashed, now, actor.id, parsed.data.role_id]
  );

  await dbExecute(
    `INSERT INTO user_profiles (first_name, last_name, email_address, user_id, date_created, created_by)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      parsed.data.first_name.trim(),
      parsed.data.last_name.trim(),
      parsed.data.email_address.trim(),
      accRes.insertId,
      now,
      actor.id,
    ]
  );

  await writeAuditLog("Admin Users", `Created user ${parsed.data.username}`, actor.username);
  return NextResponse.json({ id: accRes.insertId });
}

export async function DELETE(req: NextRequest) {
  const actor = await getSessionUser();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const id = Number(req.nextUrl.searchParams.get("id"));
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  await dbExecute(
    `UPDATE user_accounts SET status = 3, date_modified = ?, modified_by = ? WHERE id = ?`,
    [nowSqlTimestamp(), actor.id, id]
  );
  await writeAuditLog("Admin Users", `Archived user #${id}`, actor.username);
  return NextResponse.json({ ok: true });
}
