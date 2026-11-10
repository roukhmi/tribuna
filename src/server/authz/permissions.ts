/**
 * Role-based access control definitions — the single source of truth.
 *
 * The `roles` table mirrors these defaults (inserted by a migration and re-synced by
 * `npm run db:seed`). Runtime checks read the role from the database, so a role's
 * permissions can be tightened without a deploy.
 *
 * This module is pure (no server-only imports) so the seed script and tests can use it.
 */

export const PERMISSIONS = [
  /** Required to see the admin area at all. */
  "admin:access",
  "analytics:read",
  "customers:read",
  "customers:manage",
  "orders:read",
  "orders:manage",
  "payments:read",
  /** Confirm or reject manual payments (bank transfers). Every use is audit-logged. */
  "payments:confirm",
  "payments:refund",
  "subscriptions:read",
  "subscriptions:manage",
  /** Provision, reveal or change subscription access details. */
  "entitlements:manage",
  "plans:manage",
  "faq:manage",
  "support:read",
  "support:manage",
  "audit:read",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export type RoleDefinition = {
  name: string;
  description: string;
  isStaff: boolean;
  permissions: readonly Permission[];
};

export const ROLE_DEFINITIONS = {
  customer: {
    name: "Customer",
    description: "Customer account. No access to the admin area.",
    isStaff: false,
    permissions: [],
  },
  support: {
    name: "Support agent",
    description: "Reads orders and customers, handles support tickets.",
    isStaff: true,
    permissions: [
      "admin:access",
      "customers:read",
      "orders:read",
      "payments:read",
      "subscriptions:read",
      "support:read",
      "support:manage",
    ],
  },
  admin: {
    name: "Administrator",
    description: "Full access, including payment confirmation and refunds.",
    isStaff: true,
    permissions: PERMISSIONS,
  },
} as const satisfies Record<string, RoleDefinition>;

export type RoleKey = keyof typeof ROLE_DEFINITIONS;

export const DEFAULT_ROLE_KEY: RoleKey = "customer";

export function isPermission(value: string): value is Permission {
  return (PERMISSIONS as readonly string[]).includes(value);
}

export function hasPermission(granted: readonly string[], required: Permission): boolean {
  return granted.includes(required);
}
