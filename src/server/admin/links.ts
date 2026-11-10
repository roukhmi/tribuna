import "server-only";
import { env } from "../env";
import { buildAdminHref } from "./paths";

/**
 * Public URL of an admin page. Server-only on purpose: the secret path must only
 * ever be rendered into HTML sent to staff.
 */
export function adminHref(subpath = ""): string {
  return buildAdminHref(env.ADMIN_PATH, subpath);
}
