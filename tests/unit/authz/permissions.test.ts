import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { hasPermission, isPermission, PERMISSIONS, ROLE_DEFINITIONS } from "@/server/authz/permissions";

const migration = readFileSync(
  path.resolve(import.meta.dirname, "../../../prisma/migrations/20261110170100_roles_and_audit_guard/migration.sql"),
  "utf8",
);

function migrationRole(key: string) {
  const match = migration.match(new RegExp(`\\('${key}', '[^']*', '[^']*', (true|false),\\s*ARRAY\\[([^\\]]*)\\]`));
  if (!match) throw new Error(`role ${key} not found in migration`);
  return {
    isStaff: match[1] === "true",
    permissions: match[2]!
      .split(",")
      .map((item) => item.trim().replace(/^'|'$/g, ""))
      .filter(Boolean),
  };
}

describe("roles and permissions", () => {
  it.each(Object.entries(ROLE_DEFINITIONS))(
    "the migration seeds role '%s' exactly as defined in code",
    (key, definition) => {
      expect(migrationRole(key)).toEqual({ isStaff: definition.isStaff, permissions: [...definition.permissions] });
    },
  );

  it("gives customers no permissions at all", () => {
    expect(ROLE_DEFINITIONS.customer.isStaff).toBe(false);
    expect(ROLE_DEFINITIONS.customer.permissions).toEqual([]);
  });

  it("lets support agents in but not confirm payments, refund or change data", () => {
    const support = ROLE_DEFINITIONS.support.permissions;
    expect(hasPermission(support, "admin:access")).toBe(true);
    for (const forbidden of [
      "payments:confirm",
      "payments:refund",
      "customers:manage",
      "entitlements:manage",
      "plans:manage",
      "audit:read",
    ] as const) {
      expect(hasPermission(support, forbidden), forbidden).toBe(false);
    }
  });

  it("gives administrators every permission", () => {
    expect([...ROLE_DEFINITIONS.admin.permissions].sort()).toEqual([...PERMISSIONS].sort());
  });

  it("recognizes valid permission names", () => {
    expect(isPermission("payments:confirm")).toBe(true);
    expect(isPermission("payments:steal")).toBe(false);
  });
});
