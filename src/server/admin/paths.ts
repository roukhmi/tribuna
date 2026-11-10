/**
 * The admin area lives in src/app/admin but is never served at /admin.
 * It is only reachable through a secret, configurable path (ADMIN_PATH), and only
 * for staff sessions — see src/proxy.ts. Everyone else gets the site's normal 404,
 * identical to any unknown URL.
 *
 * Pure helpers (no env access) so they can be unit-tested.
 */
export const INTERNAL_ADMIN_BASE = "/admin";

/** Maps `/<secret>/orders` → `/admin/orders`; returns null for any other path. */
export function toInternalAdminPath(pathname: string, adminPath: string): string | null {
  const base = `/${adminPath}`;
  if (pathname === base) return INTERNAL_ADMIN_BASE;
  if (pathname.startsWith(`${base}/`)) return `${INTERNAL_ADMIN_BASE}${pathname.slice(base.length)}`;
  return null;
}

/** Builds a public admin URL path, e.g. adminHref("abc…", "/orders") → "/abc…/orders". */
export function buildAdminHref(adminPath: string, subpath = ""): string {
  if (!subpath || subpath === "/") return `/${adminPath}`;
  return `/${adminPath}${subpath.startsWith("/") ? subpath : `/${subpath}`}`;
}
