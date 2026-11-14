import { expect, test, type APIRequestContext } from "@playwright/test";
import { ADMIN_PATH, client, visibleSignature } from "./helpers";

let anonymous: APIRequestContext;
let customer: APIRequestContext;
let support: APIRequestContext;
let admin: APIRequestContext;

test.beforeAll(async () => {
  [anonymous, customer, support, admin] = await Promise.all([
    client(),
    client("customer"),
    client("support"),
    client("admin"),
  ]);
});

test.afterAll(async () => {
  await Promise.all([anonymous, customer, support, admin].map((api) => api?.dispose()));
});

test.describe("the admin area is invisible to customers and visitors", () => {
  test("the secret path and /admin look exactly like any unknown page", async () => {
    const reference = await anonymous.get("/this-page-does-not-exist");
    expect(reference.status()).toBe(404);
    const expected = visibleSignature(await reference.text());

    const probes: Array<[APIRequestContext, string]> = [
      [anonymous, `/${ADMIN_PATH}`],
      [anonymous, `/${ADMIN_PATH}/orders`],
      [anonymous, "/admin"],
      [customer, `/${ADMIN_PATH}`],
      [customer, "/admin"],
    ];
    for (const [client, path] of probes) {
      const response = await client.get(path);
      expect(response.status(), path).toBe(404);
      expect(visibleSignature(await response.text()), path).toEqual(expected);
      expect(response.headers()["x-robots-tag"], path).toBeUndefined();
    }
  });

  test("the proxy's internal staff check answers nobody else, not even staff", async () => {
    for (const client of [anonymous, customer, admin]) {
      const response = await client.get("/api/staff-gate");
      expect(response.status()).toBe(404);
      expect(await response.text()).not.toContain("staff");
    }
  });

  test("there is no admin sign-in page anywhere", async () => {
    for (const path of ["/admin/login", "/admin/sign-in", "/login", `/${ADMIN_PATH}/login`]) {
      expect((await anonymous.get(path)).status(), path).toBe(404);
    }
  });

  test("public pages, robots.txt and the sitemap never reveal the admin address", async () => {
    for (const client of [anonymous, customer]) {
      for (const path of ["/", "/fr", "/es", "/missing-page", "/robots.txt", "/sitemap.xml"]) {
        expect(await (await client.get(path)).text(), path).not.toContain(ADMIN_PATH);
      }
    }
    expect((await (await anonymous.get("/robots.txt")).text()).toLowerCase()).not.toContain("admin");
  });
});

test.describe("staff access", () => {
  test("support agents and administrators reach the console at the secret path", async () => {
    for (const client of [support, admin]) {
      const response = await client.get(`/${ADMIN_PATH}`);
      expect(response.status()).toBe(200);
      expect(await response.text()).toContain("Admin console");
      expect(response.headers()["x-robots-tag"]).toContain("noindex");
      expect(response.headers()["cache-control"]).toContain("no-store");
    }
  });

  test("even staff cannot use /admin directly", async () => {
    const response = await admin.get("/admin");
    expect(response.status()).toBe(404);
    expect(await response.text()).not.toContain("Admin console");
  });

  test("unknown admin pages show the admin 404 to staff", async () => {
    const response = await admin.get(`/${ADMIN_PATH}/does-not-exist`);
    expect(response.status()).toBe(404);
    expect(await response.text()).toContain("Admin page not found");
  });
});

test.describe("payment callbacks", () => {
  test("only enabled providers with a signed callback are routed", async () => {
    for (const provider of ["paypal", "bank_transfer", "cmi"]) {
      const response = await anonymous.post(`/api/webhooks/${provider}`, { data: { forged: true } });
      expect(response.status(), provider).toBe(404);
    }
  });
});
