import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import type { DbClient } from "../create-db";
import type { RoleKey } from "../authz/permissions";

export type CredentialUserInput = {
  name: string;
  email: string;
  password: string;
  roleKey: RoleKey;
  locale?: string;
  /** Seeded staff accounts are pre-verified; customers verify through email. */
  emailVerified?: boolean;
};

/**
 * Creates an email + password account in Better Auth's format (scrypt hash in a
 * "credential" account). Used by the seed script and tests — customers sign up
 * through Better Auth itself.
 */
export async function createCredentialUser(db: DbClient, input: CredentialUserInput) {
  const userId = randomUUID();
  return db.user.create({
    data: {
      id: userId,
      name: input.name,
      email: input.email.trim().toLowerCase(),
      emailVerified: input.emailVerified ?? true,
      roleKey: input.roleKey,
      locale: input.locale ?? "en",
      accounts: {
        create: {
          id: randomUUID(),
          accountId: userId,
          providerId: "credential",
          password: await hashPassword(input.password),
        },
      },
    },
  });
}
