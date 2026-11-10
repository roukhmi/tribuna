import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { recordAudit } from "@/server/audit";
import { db } from "@/server/db";
import { resetDatabase } from "../../support/db";

beforeEach(() => resetDatabase(db));
afterAll(() => db.$disconnect());

describe("audit log", () => {
  it("is append-only: the database rejects updates and deletions", async () => {
    await recordAudit(db, {
      actor: { type: "STAFF", id: "staff-1", label: "admin@example.test" },
      action: "payment.manual.confirmed",
      entityType: "Payment",
      entityId: "payment-1",
      metadata: { transferReference: "VIR-1" },
    });
    const entry = await db.auditLog.findFirstOrThrow();

    await expect(db.auditLog.update({ where: { id: entry.id }, data: { action: "tampered" } })).rejects.toThrow(
      /append-only/,
    );
    await expect(db.auditLog.delete({ where: { id: entry.id } })).rejects.toThrow(/append-only/);
    await expect(db.auditLog.deleteMany()).rejects.toThrow(/append-only/);

    await expect(db.auditLog.findUniqueOrThrow({ where: { id: entry.id } })).resolves.toMatchObject({
      action: "payment.manual.confirmed",
    });
  });
});
