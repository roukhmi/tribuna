import { getRewrittenUrl, isRewrite } from "next/experimental/testing/server";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { proxy } from "@/proxy";
import { auth } from "@/server/auth";
import { resolveStaffFromHeaders } from "@/server/authz/staff";
import { db } from "@/server/db";
import { resetDatabase } from "../../support/db";
import { createUser, TEST_PASSWORD } from "../../support/factories";

const ADMIN_PATH = process.env.ADMIN_PATH!;
const BASE = process.env.APP_URL!;

async function sessionCookie(email: string): Promise<string> {
  const response = await auth.api.signInEmail({ body: { email, password: TEST_PASSWORD }, asResponse: true });
  expect(response.status).toBe(200);
  return response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ");
}

const cookies: Record<"admin" | "support" | "customer", string> = { admin: "", support: "", customer: "" };

beforeAll(async () => {
  await resetDatabase(db);
  for (const role of ["admin", "support", "customer"] as const) {
    const user = await createUser(db, role);
    cookies[role] = await sessionCookie(user.email);
  }
});
afterAll(() => db.$disconnect());

/*
 * On a real server the proxy asks /api/staff-gate whether the session is staff (it
 * may run where the database is out of reach). Here there is no HTTP server, so the
 * test answers that request with the route handler itself.
 */
beforeAll(() => {
  const realFetch = globalThis.fetch;
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    if (url.pathname !== "/api/staff-gate") return realFetch(input, init);
    const { GET } = await import("@/app/api/staff-gate/route");
    return GET(new Request(url, init));
  });
});
afterAll(() => vi.restoreAllMocks());

const request = (path: string, cookie?: string) =>
  new NextRequest(`${BASE}${path}`, { headers: cookie ? { cookie } : {} });

const rewrittenPath = (response: Response) => {
  const target = getRewrittenUrl(response as never);
  return target ? new URL(target).pathname : null;
};

describe("staff detection", () => {
  it("recognizes administrators and support agents", async () => {
    await expect(resolveStaffFromHeaders(new Headers({ cookie: cookies.admin }))).resolves.toMatchObject({
      roleKey: "admin",
    });
    await expect(resolveStaffFromHeaders(new Headers({ cookie: cookies.support }))).resolves.toMatchObject({
      roleKey: "support",
    });
  });

  it("never treats customers, anonymous visitors or forged cookies as staff", async () => {
    await expect(resolveStaffFromHeaders(new Headers({ cookie: cookies.customer }))).resolves.toBeNull();
    await expect(resolveStaffFromHeaders(new Headers())).resolves.toBeNull();
    await expect(resolveStaffFromHeaders(new Headers({ cookie: "sp.session_token=forged.value" }))).resolves.toBeNull();
  });
});

describe("proxy: the admin area is hidden", () => {
  it("serves the secret path from the internal admin area to staff, marked noindex", async () => {
    const response = await proxy(request(`/${ADMIN_PATH}/orders`, cookies.admin));
    expect(isRewrite(response)).toBe(true);
    expect(rewrittenPath(response)).toBe("/admin/orders");
    expect(response.headers.get("x-robots-tag")).toContain("noindex");
    expect(response.headers.get("cache-control")).toContain("no-store");
  });

  it.each([
    ["an anonymous visitor", undefined],
    ["a signed-in customer", "customer"],
  ] as const)("routes the secret path like any unknown public page for %s", async (_label, role) => {
    const response = await proxy(request(`/${ADMIN_PATH}`, role ? cookies[role] : undefined));
    expect(rewrittenPath(response)).toBe(`/en/${ADMIN_PATH}`);
    expect(response.headers.get("x-robots-tag")).toBeNull();
  });

  it("never serves /admin directly, not even to staff", async () => {
    const response = await proxy(request("/admin", cookies.admin));
    expect(rewrittenPath(response)).toBe("/en/admin");
  });

  it("adds a nonce-based CSP and forwards the same nonce to rendering", async () => {
    const response = await proxy(request("/"));
    const csp = response.headers.get("content-security-policy") ?? "";
    const nonce = csp.match(/'nonce-([^']+)'/)?.[1];
    expect(nonce).toBeTruthy();
    expect(response.headers.get("x-middleware-request-x-nonce")).toBe(nonce);
  });
});
