import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { dbExecute } from "@/db";
import { getSessionUser } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";

const UpdateRoleSchema = z.object({
  roleId: z.coerce.number().int().positive(),
  modules: z.array(z.string()),
});

export async function PUT(req: NextRequest) {
  const actor = await getSessionUser();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (actor.roleId !== 1) {
    return NextResponse.json({ error: "Only Super Admin can update role permissions" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = UpdateRoleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid role payload" }, { status: 400 });
  }

  await dbExecute(`DELETE FROM role_modules WHERE role_id = ?`, [parsed.data.roleId]);
  for (const mod of parsed.data.modules) {
    await dbExecute(`INSERT INTO role_modules (role_id, module) VALUES (?, ?)`, [
      parsed.data.roleId,
      mod,
    ]);
  }

  await writeAuditLog(
    "RBAC",
    `Updated ${parsed.data.modules.length} module permissions for Role #${parsed.data.roleId}`,
    actor.username
  );

  return NextResponse.json({ ok: true });
}
