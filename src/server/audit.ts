import type { Prisma } from "@/generated/prisma/client";
import type { ActorType } from "@/generated/prisma/enums";

export type AuditActor = {
  type: ActorType;
  id?: string | null;
  /** Human-readable identity at the time (staff email, provider id…). */
  label?: string | null;
};

export type RequestContext = {
  ipAddress?: string | null;
  userAgent?: string | null;
};

export type AuditEntry = {
  actor: AuditActor;
  /** Dotted verb, e.g. "payment.manual.confirmed". */
  action: string;
  entityType: string;
  entityId: string;
  before?: Prisma.InputJsonValue;
  after?: Prisma.InputJsonValue;
  metadata?: Prisma.InputJsonValue;
  context?: RequestContext;
};

type AuditWriter = Pick<Prisma.TransactionClient, "auditLog">;

/**
 * Appends an audit log entry. Call it inside the same transaction as the change it
 * describes, so the change and its audit trail commit (or roll back) together.
 * The table rejects UPDATE/DELETE at the database level.
 */
export async function recordAudit(db: AuditWriter, entry: AuditEntry): Promise<void> {
  await db.auditLog.create({
    data: {
      actorType: entry.actor.type,
      actorId: entry.actor.id ?? null,
      actorLabel: entry.actor.label ?? null,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId,
      before: entry.before,
      after: entry.after,
      metadata: entry.metadata,
      ipAddress: entry.context?.ipAddress ?? null,
      userAgent: entry.context?.userAgent?.slice(0, 512) ?? null,
    },
  });
}
