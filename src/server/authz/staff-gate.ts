/**
 * The proxy runs on the hosting provider's edge, where the database is out of
 * reach. To decide whether a visitor of the secret admin address is staff, it
 * asks the site itself (src/app/api/staff-gate/route.ts, which runs on Node.js
 * with the database). That route answers only requests carrying this token,
 * derived from the auth secret; everyone else gets a plain 404.
 *
 * Web Crypto only, so the same code runs in the proxy and in the route.
 */
export const STAFF_GATE_PATH = "/api/staff-gate";
export const STAFF_GATE_HEADER = "x-staff-gate";

export async function staffGateToken(secret: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`staff-gate:${secret}`));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}
