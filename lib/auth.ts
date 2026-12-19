import crypto from "node:crypto";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { dbQueryOne } from "@/db";
import {
  SESSION_COOKIE,
  signSessionToken,
  verifySessionToken,
  type SessionUser,
} from "@/lib/session";

export { SESSION_COOKIE, signSessionToken, verifySessionToken, type SessionUser };

export async function verifyPassword(
  plain: string,
  storedHash: string | null | undefined,
  salt: string | null | undefined
): Promise<boolean> {
  if (!storedHash) return false;

  // 1. Modern bcryptjs hash
  if (storedHash.startsWith("$2a$") || storedHash.startsWith("$2b$") || storedHash.startsWith("$2y$")) {
    return bcrypt.compare(plain, storedHash);
  }

  // 2. Legacy CodeIgniter SHA-256 + salt (hex)
  const s = salt || "";
  const cand1 = crypto.createHash("sha256").update(plain + s).digest("hex");
  const cand2 = crypto.createHash("sha256").update(s + plain).digest("hex");
  const cand3 = crypto.createHash("sha256").update(plain).digest("hex");
  const normalized = storedHash.toLowerCase();
  return cand1 === normalized || cand2 === normalized || cand3 === normalized;
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function authenticateUser(
  username: string,
  password: string
): Promise<SessionUser | null> {
  const row = await dbQueryOne<{
    id: number;
    username: string;
    password: string | null;
    salt: string | null;
    role_id: number | null;
    status: number | null;
    first_name: string | null;
    last_name: string | null;
    role_name: string | null;
  }>(
    `SELECT ua.id, ua.username, ua.password, ua.salt, ua.role_id, ua.status,
            up.first_name, up.last_name, r.role_name
     FROM user_accounts ua
     LEFT JOIN user_profiles up ON up.user_id = ua.id
     LEFT JOIN roles r ON r.id = ua.role_id
     WHERE ua.username = ? AND (ua.status IS NULL OR ua.status != 3)
     LIMIT 1`,
    [username.trim()]
  );

  if (!row) return null;
  const ok = await verifyPassword(password, row.password, row.salt);
  if (!ok) return null;

  const fullName = [row.first_name, row.last_name].filter(Boolean).join(" ").trim();
  return {
    id: row.id,
    username: row.username,
    displayName: fullName || row.username,
    roleId: row.role_id ?? 2,
    roleName: row.role_name || "User",
  };
}
