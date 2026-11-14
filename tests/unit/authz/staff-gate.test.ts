import { describe, expect, it } from "vitest";
import { staffGateToken } from "@/server/authz/staff-gate";

describe("staff gate token", () => {
  it("is stable for a secret and never contains the secret itself", async () => {
    const secret = "s".repeat(40);
    const token = await staffGateToken(secret);
    expect(token).toMatch(/^[0-9a-f]{64}$/);
    expect(await staffGateToken(secret)).toBe(token);
    expect(token).not.toContain(secret);
  });

  it("changes with the secret", async () => {
    expect(await staffGateToken("a".repeat(40))).not.toBe(await staffGateToken("b".repeat(40)));
  });
});
