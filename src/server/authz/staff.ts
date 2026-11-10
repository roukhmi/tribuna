import "server-only";
import { getSessionCookie } from "better-auth/cookies";
import { headers } from "next/headers";
import { cache } from "react";
import { AUTH_COOKIE_PREFIX, auth } from "../auth";
import { db } from "../db";
import { ForbiddenError } from "./errors";
import { hasPermission, type Permission } from "./permissions";

export type StaffContext = {
  userId: string;
  email: string;
  name: string;
  roleKey: string;
  roleName: string;
  permissions: readonly string[];
};

/**
 * Resolves the signed-in staff member from request headers, or null when the
 * request has no session, the session is invalid, or the role is not staff.
 * Authoritative: checks the session and the role in the database every time.
 */
export async function resolveStaffFromHeaders(requestHeaders: Headers): Promise<StaffContext | null> {
  // Fast path: no session cookie at all → no database work.
  if (!getSessionCookie(requestHeaders, { cookiePrefix: AUTH_COOKIE_PREFIX })) return null;

  const session = await auth.api.getSession({ headers: requestHeaders });
  const roleKey = session?.user.roleKey;
  if (!session || !roleKey) return null;

  const role = await db.role.findUnique({ where: { key: roleKey } });
  if (!role || !role.isStaff || !hasPermission(role.permissions, "admin:access")) return null;

  return {
    userId: session.user.id,
    email: session.user.email,
    name: session.user.name,
    roleKey: role.key,
    roleName: role.name,
    permissions: role.permissions,
  };
}

/** Staff context for the current request (memoized per request). */
export const getStaffContext = cache(async () => resolveStaffFromHeaders(await headers()));

export { ForbiddenError };

/**
 * Guard for admin server actions and route handlers. Pages hidden behind the
 * secret path are not a security boundary — every mutation must call this.
 */
export async function requireStaffPermission(permission: Permission): Promise<StaffContext> {
  const staff = await getStaffContext();
  if (!staff || !hasPermission(staff.permissions, permission)) throw new ForbiddenError(permission);
  return staff;
}
