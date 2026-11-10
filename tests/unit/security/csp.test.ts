import { describe, expect, it } from "vitest";
import { buildContentSecurityPolicy, createNonce } from "@/server/security/csp";

const directive = (policy: string, name: string) =>
  policy
    .split("; ")
    .find((part) => part.startsWith(`${name} `) || part === name)
    ?.split(" ")
    .slice(1);

describe("content security policy", () => {
  const production = buildContentSecurityPolicy({ nonce: "abc123", isDev: false, upgradeInsecureRequests: true });

  it("only runs scripts that carry this request's nonce", () => {
    expect(directive(production, "script-src")).toEqual(["'self'", "'nonce-abc123'", "'strict-dynamic'"]);
    expect(directive(production, "script-src")).not.toContain("'unsafe-inline'");
    expect(directive(production, "script-src")).not.toContain("'unsafe-eval'");
  });

  it("blocks framing, plugins and base-tag hijacking", () => {
    expect(directive(production, "frame-ancestors")).toEqual(["'none'"]);
    expect(directive(production, "object-src")).toEqual(["'none'"]);
    expect(directive(production, "base-uri")).toEqual(["'self'"]);
    expect(directive(production, "form-action")).toEqual(["'self'"]);
  });

  it("upgrades insecure requests only when the site runs on HTTPS", () => {
    expect(production).toContain("upgrade-insecure-requests");
    expect(buildContentSecurityPolicy({ nonce: "n", isDev: false, upgradeInsecureRequests: false })).not.toContain(
      "upgrade-insecure-requests",
    );
  });

  it("allows eval and websockets only in development (React dev tooling, hot reload)", () => {
    const dev = buildContentSecurityPolicy({ nonce: "n", isDev: true, upgradeInsecureRequests: false });
    expect(directive(dev, "script-src")).toContain("'unsafe-eval'");
    expect(directive(dev, "connect-src")).toContain("ws:");
    expect(directive(production, "connect-src")).toEqual(["'self'"]);
  });

  it("adds hosted payment pages to form-action when a provider needs them", () => {
    const withGateway = buildContentSecurityPolicy({
      nonce: "n",
      isDev: false,
      upgradeInsecureRequests: true,
      formActionOrigins: ["https://payment.example.ma"],
    });
    expect(directive(withGateway, "form-action")).toEqual(["'self'", "https://payment.example.ma"]);
  });

  it("creates a fresh, unguessable nonce each time", () => {
    const nonces = new Set(Array.from({ length: 1000 }, createNonce));
    expect(nonces.size).toBe(1000);
    expect(createNonce()).toMatch(/^[A-Za-z0-9+/]{24}$/);
  });
});
