import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { issueInvoice } from "@/features/invoices/issue";
import { normalizeReference, REFERENCE_PATTERN } from "@/features/orders/reference";
import { AWAITING_PAYMENT_STATUSES } from "@/features/orders/status";
import { transitionOrder } from "@/features/orders/transitions";
import { recordAudit, type AuditActor, type RequestContext } from "@/server/audit";
import { ForbiddenError } from "@/server/authz/errors";
import { hasPermission } from "@/server/authz/permissions";
import type { StaffContext } from "@/server/authz/staff";
import type { Db, DbTransaction } from "@/server/create-db";
import { PaymentRuleError } from "./errors";
import { isManualProvider } from "./registry";

/**
 * Staff verification of offline payments (bank transfers).
 *
 * An order paid by bank transfer stays unpaid until a staff member with the
 * `payments:confirm` permission checks the bank statement and confirms it here.
 * Every confirmation and rejection is written to the audit log — with who did it,
 * the bank reference, the amount received and the note — in the same transaction
 * as the change itself. A bank reference can only ever confirm one payment.
 */

const orderReference = z
  .string()
  .transform(normalizeReference)
  .pipe(z.string().regex(REFERENCE_PATTERN, "invalid order reference"));

export const confirmManualPaymentInput = z.object({
  orderReference,
  /** The reference shown on the bank statement for this transfer. */
  transferReference: z.string().trim().min(3).max(64),
  /** Amount actually received, in minor units. Must equal the order total. */
  amountReceived: z.number().int().positive(),
  currency: z.string().regex(/^[A-Z]{3}$/),
  note: z.string().trim().max(500).optional(),
});

export const rejectManualPaymentInput = z.object({
  orderReference,
  /** Internal reason (audit log). */
  reason: z.string().trim().min(3).max(500),
  /** Optional message shown to the customer in the order timeline. */
  customerNote: z.string().trim().max(300).optional(),
});

export type ConfirmManualPaymentInput = z.input<typeof confirmManualPaymentInput>;
export type RejectManualPaymentInput = z.input<typeof rejectManualPaymentInput>;

function staffActor(staff: StaffContext): AuditActor {
  return { type: "STAFF", id: staff.userId, label: staff.email };
}

function assertCanConfirm(staff: StaffContext) {
  // Defense in depth: callers already checked, but this function is the boundary.
  if (!hasPermission(staff.permissions, "payments:confirm")) throw new ForbiddenError("payments:confirm");
}

async function lockOrder(tx: DbTransaction, reference: string) {
  const locked = await tx.$queryRaw<Array<{ id: string }>>`
    SELECT "id" FROM "orders" WHERE "reference" = ${reference} FOR UPDATE`;
  const id = locked[0]?.id;
  if (!id) throw new PaymentRuleError("order_not_found");
  return tx.order.findUniqueOrThrow({ where: { id } });
}

export async function confirmManualPayment(
  db: Db,
  staff: StaffContext,
  rawInput: ConfirmManualPaymentInput,
  context?: RequestContext,
): Promise<{ orderReference: string; paymentId: string }> {
  assertCanConfirm(staff);
  const input = confirmManualPaymentInput.parse(rawInput);

  try {
    return await db.$transaction(async (tx) => {
      const order = await lockOrder(tx, input.orderReference);
      if (!isManualProvider(order.paymentMethod)) throw new PaymentRuleError("not_manual_payment");
      if (!AWAITING_PAYMENT_STATUSES.includes(order.status)) throw new PaymentRuleError("order_not_awaiting_payment");
      if (input.currency !== order.currency || input.amountReceived !== order.totalAmount) {
        throw new PaymentRuleError(
          "amount_mismatch",
          `Received ${input.amountReceived} ${input.currency}, order total is ${order.totalAmount} ${order.currency}`,
        );
      }

      const reused = await tx.payment.findUnique({
        where: { provider_providerRef: { provider: order.paymentMethod, providerRef: input.transferReference } },
        select: { id: true },
      });
      if (reused) throw new PaymentRuleError("transfer_reference_already_used");

      const open = await tx.payment.findFirst({
        where: { orderId: order.id, provider: order.paymentMethod, status: { in: ["PENDING", "PROCESSING"] } },
        orderBy: { createdAt: "desc" },
      });
      const verified = {
        status: "SUCCEEDED" as const,
        providerRef: input.transferReference,
        amount: input.amountReceived,
        currency: input.currency,
        verifiedById: staff.userId,
        verifiedAt: new Date(),
      };
      const payment = open
        ? await tx.payment.update({ where: { id: open.id }, data: verified })
        : await tx.payment.create({ data: { orderId: order.id, provider: order.paymentMethod, ...verified } });

      const actor = staffActor(staff);
      await transitionOrder(tx, {
        orderId: order.id,
        from: order.status,
        to: "PAID",
        cause: "manual_payment_verification",
        actor,
        auditMetadata: { paymentId: payment.id, transferReference: input.transferReference },
        context,
      });
      const invoice = await issueInvoice(tx, order);
      await recordAudit(tx, {
        actor,
        action: "invoice.issued",
        entityType: "Invoice",
        entityId: invoice.id,
        after: { number: invoice.number, totalAmount: invoice.totalAmount, currency: invoice.currency },
        metadata: { orderReference: order.reference },
        context,
      });
      await recordAudit(tx, {
        actor,
        action: "payment.manual.confirmed",
        entityType: "Payment",
        entityId: payment.id,
        before: { status: open?.status ?? null },
        after: { status: "SUCCEEDED" },
        metadata: {
          orderId: order.id,
          orderReference: order.reference,
          provider: order.paymentMethod,
          transferReference: input.transferReference,
          amountReceived: input.amountReceived,
          currency: input.currency,
          note: input.note ?? null,
        },
        context,
      });

      return { orderReference: order.reference, paymentId: payment.id };
    });
  } catch (error) {
    // Two staff members confirming different orders with the same bank reference at once.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new PaymentRuleError("transfer_reference_already_used");
    }
    throw error;
  }
}

/** A customer said they paid, but the transfer is not on the statement: back to "pending payment". */
export async function rejectManualPayment(
  db: Db,
  staff: StaffContext,
  rawInput: RejectManualPaymentInput,
  context?: RequestContext,
): Promise<{ orderReference: string }> {
  assertCanConfirm(staff);
  const input = rejectManualPaymentInput.parse(rawInput);

  return db.$transaction(async (tx) => {
    const order = await lockOrder(tx, input.orderReference);
    if (!isManualProvider(order.paymentMethod)) throw new PaymentRuleError("not_manual_payment");
    if (order.status !== "PAYMENT_PROCESSING") throw new PaymentRuleError("order_not_awaiting_verification");

    const actor = staffActor(staff);
    await transitionOrder(tx, {
      orderId: order.id,
      from: order.status,
      to: "PENDING_PAYMENT",
      cause: "manual_payment_rejection",
      actor,
      customerNote: input.customerNote,
      auditMetadata: { reason: input.reason },
      context,
    });
    await recordAudit(tx, {
      actor,
      action: "payment.manual.rejected",
      entityType: "Order",
      entityId: order.id,
      metadata: { orderReference: order.reference, reason: input.reason, customerNote: input.customerNote ?? null },
      context,
    });
    return { orderReference: order.reference };
  });
}
