import { timingSafeEqual } from "node:crypto";
import { resolveStaffFromHeaders } from "@/server/authz/staff";
import { STAFF_GATE_HEADER, staffGateToken } from "@/server/authz/staff-gate";
import { env } from "@/server/env";

/**
 * Internal: answers the proxy's question "is this request from staff?" (see
 * src/server/authz/staff-gate.ts). Requests without the proxy's token get a 404.
 * Only a yes/no leaves this route; the admin layout still checks on its own.
 */
export async function GET(request: Request) {
  const given = Buffer.from(request.headers.get(STAFF_GATE_HEADER) ?? "");
  const expected = Buffer.from(await staffGateToken(env.BETTER_AUTH_SECRET));
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return new Response("Not found", { status: 404 });
  }

  const staff = await resolveStaffFromHeaders(request.headers);
  return Response.json({ staff: staff !== null }, { headers: { "Cache-Control": "private, no-store" } });
}
