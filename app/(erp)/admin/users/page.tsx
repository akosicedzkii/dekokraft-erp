import { dbQuery } from "@/db";
import { UsersClient } from "@/components/users-client";
import { RolePermissionsCard } from "@/components/role-permissions-card";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const [users, roles, roleModules] = await Promise.all([
    dbQuery<{
      id: number;
      username: string;
      role_id: number | null;
      status: number | null;
      date_created: string | null;
      first_name: string | null;
      last_name: string | null;
      email_address: string | null;
      role_name: string | null;
    }>(
      `SELECT ua.id, ua.username, ua.role_id, ua.status, ua.date_created,
              up.first_name, up.last_name, up.email_address, r.role_name
       FROM user_accounts ua
       LEFT JOIN user_profiles up ON up.user_id = ua.id
       LEFT JOIN roles r ON r.id = ua.role_id
       WHERE ua.status IS NULL OR ua.status != 3
       ORDER BY ua.id DESC`
    ),
    dbQuery<{ id: number; role_name: string | null }>(
      `SELECT id, role_name FROM roles ORDER BY id ASC`
    ),
    dbQuery<{ role_id: number; module: string }>(
      `SELECT role_id, module FROM role_modules WHERE role_id IS NOT NULL AND module IS NOT NULL`
    ),
  ]);

  return (
    <div className="space-y-6">
      <UsersClient initialUsers={users} roles={roles} />
      <RolePermissionsCard roles={roles} initialRoleModules={roleModules} />
    </div>
  );
}
