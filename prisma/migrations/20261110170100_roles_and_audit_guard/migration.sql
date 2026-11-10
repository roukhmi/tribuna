-- Base roles. Kept in sync with src/server/authz/permissions.ts
-- (tests/unit/authz/role-migration.test.ts fails if they drift).
-- Inserted here so that the "customer" default on users.roleKey is always valid,
-- even in an environment where the seed has not run yet.
INSERT INTO "roles" ("key", "name", "description", "isStaff", "permissions", "updatedAt") VALUES
  ('customer', 'Customer', 'Customer account. No access to the admin area.', false,
    ARRAY[]::TEXT[], CURRENT_TIMESTAMP),
  ('support', 'Support agent', 'Reads orders and customers, handles support tickets.', true,
    ARRAY['admin:access', 'customers:read', 'orders:read', 'payments:read', 'subscriptions:read', 'support:read', 'support:manage']::TEXT[],
    CURRENT_TIMESTAMP),
  ('admin', 'Administrator', 'Full access, including payment confirmation and refunds.', true,
    ARRAY['admin:access', 'analytics:read', 'customers:read', 'customers:manage', 'orders:read', 'orders:manage', 'payments:read', 'payments:confirm', 'payments:refund', 'subscriptions:read', 'subscriptions:manage', 'entitlements:manage', 'plans:manage', 'faq:manage', 'support:read', 'support:manage', 'audit:read']::TEXT[],
    CURRENT_TIMESTAMP)
ON CONFLICT ("key") DO NOTHING;

-- The audit log is append-only: any UPDATE or DELETE is rejected by the database,
-- whatever the application code does. (TRUNCATE is still possible for test resets
-- and requires table-owner privileges.)
CREATE FUNCTION "audit_logs_reject_mutation"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'audit_logs is append-only: % is not allowed', TG_OP
    USING ERRCODE = 'insufficient_privilege';
END;
$$;

CREATE TRIGGER "audit_logs_append_only"
  BEFORE UPDATE OR DELETE ON "audit_logs"
  FOR EACH ROW EXECUTE FUNCTION "audit_logs_reject_mutation"();
