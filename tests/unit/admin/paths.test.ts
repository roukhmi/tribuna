import { describe, expect, it } from "vitest";
import { buildAdminHref, toInternalAdminPath } from "@/server/admin/paths";

const SECRET = "k7q2-mx94-vd3a-p8r1";

describe("secret admin path mapping", () => {
  it("maps the secret base and its sub-pages to the internal admin routes", () => {
    expect(toInternalAdminPath(`/${SECRET}`, SECRET)).toBe("/admin");
    expect(toInternalAdminPath(`/${SECRET}/orders`, SECRET)).toBe("/admin/orders");
    expect(toInternalAdminPath(`/${SECRET}/orders/ORD-7KQ2-M9XA`, SECRET)).toBe("/admin/orders/ORD-7KQ2-M9XA");
  });

  it("ignores everything else, including /admin and look-alike paths", () => {
    expect(toInternalAdminPath("/admin", SECRET)).toBeNull();
    expect(toInternalAdminPath("/admin/orders", SECRET)).toBeNull();
    expect(toInternalAdminPath(`/${SECRET}x`, SECRET)).toBeNull();
    expect(toInternalAdminPath(`/fr/${SECRET}`, SECRET)).toBeNull();
    expect(toInternalAdminPath("/", SECRET)).toBeNull();
  });

  it("builds public admin links", () => {
    expect(buildAdminHref(SECRET)).toBe(`/${SECRET}`);
    expect(buildAdminHref(SECRET, "/")).toBe(`/${SECRET}`);
    expect(buildAdminHref(SECRET, "orders")).toBe(`/${SECRET}/orders`);
    expect(buildAdminHref(SECRET, "/orders")).toBe(`/${SECRET}/orders`);
  });
});
