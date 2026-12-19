import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "deko_session";

export interface SessionUser {
  id: number;
  username: string;
  displayName: string;
  roleId: number;
  roleName: string;
}

function getSecretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET || "dekokraft-local-lan-session-secret-change-me";
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(user: SessionUser): Promise<string> {
  return new SignJWT({
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    roleId: user.roleId,
    roleName: user.roleName,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecretKey());
}

export async function verifySessionToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    return {
      id: Number(payload.id),
      username: String(payload.username),
      displayName: String(payload.displayName),
      roleId: Number(payload.roleId),
      roleName: String(payload.roleName),
    };
  } catch {
    return null;
  }
}
