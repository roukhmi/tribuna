import type { CredentialUserInput } from "../../src/server/accounts/credential-user";

/** Accounts created in the test database before the end-to-end run. */
export const E2E_PASSWORD = "E2e-Correct-Horse-9";

export const E2E_USERS = {
  admin: { name: "E2E Admin", email: "admin@e2e.test", password: E2E_PASSWORD, roleKey: "admin" },
  support: { name: "E2E Support", email: "support@e2e.test", password: E2E_PASSWORD, roleKey: "support" },
  customer: { name: "E2E Customer", email: "customer@e2e.test", password: E2E_PASSWORD, roleKey: "customer" },
  /** Pays one order end to end (invoice flow), apart from the other order tests. */
  buyer: { name: "Nadia Benali", email: "buyer@e2e.test", password: E2E_PASSWORD, roleKey: "customer" },
} as const satisfies Record<string, CredentialUserInput>;

/** Created by prisma/demo-data.ts with orders in every status (review screenshots). */
export const E2E_DEMO = { name: "Demo Customer", email: "demo@e2e.test", password: E2E_PASSWORD } as const;
