import "server-only";
import { eq, or } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { payments, webhookEvents } from "@/lib/db/schema";
import { centsFromDecimalString, newId } from "@/lib/crypto";
import { creditVerifiedPayment } from "@/lib/wallet/wallet.service";
import { audit, notify } from "@/lib/audit";
import { fetchCheckoutSession } from "@/lib/payments/bachs";

interface BachsEventLike { id: string; type: string; created_at?: string; data?: Record<string, unknown>; }
type PaymentRow = typeof payments.$inferSelect;

export type BachsEventClass =
  | "success" | "failure" | "refund_paid" | "refund_failed"
  | "needs_reconciliation" | "record_only" | "ignored";

/**
 * Classify a Bachs event by its documented type (docs.bachs.io/guides/webhooks):
 * `collection.succeeded` is the fulfilment signal; `checkout.completed` only
 * counts when `data.payment_status === "paid"` (a free checkout fires it with
 * `no_payment_required` and collects no money). Refund/payout/dispute/
 * subscription events are recorded and audited, never treated as payments.
 */
export function classifyBachsEvent(type: string, data: Record<string, unknown>): BachsEventClass {
  if (type === "collection.succeeded") return "success";
  if (type === "checkout.completed") return data.payment_status === "paid" ? "success" : "ignored";
  if (type === "collection.failed" || type === "checkout.expired" || type === "checkout.cancelled") return "failure";
  if (type === "collection.underpaid" || type === "collection.overpaid") return "needs_reconciliation";
  if (type === "refund.paid") return "refund_paid";
  if (type === "refund.failed") return "refund_failed";
  if (/^(payout|payout_destination|dispute|invoice)\./.test(type) || type.startsWith("customer.subscription.") || type.startsWith("refund.")) return "record_only";
  return "ignored";
}

/** A success may only credit when the provider amount AND currency are present and exactly match our record. */
export function paymentAmountCheck(
  data: { amount?: unknown; currency?: unknown },
  pay: { amountCents: number; currency: string },
): "match" | "mismatch" | "missing" {
  if (data.amount === undefined || data.amount === null || data.amount === "" || !data.currency) return "missing";
  const cents = centsFromDecimalString(String(data.amount));
  if (!Number.isFinite(cents) || cents !== pay.amountCents) return "mismatch";
  if (String(data.currency).toUpperCase() !== pay.currency.toUpperCase()) return "mismatch";
  return "match";
}

/**
 * Idempotent webhook processing:
 * - dedup on provider event id (unique constraint); duplicates acknowledged, not re-processed.
 * - collection.succeeded / checkout.completed(paid) credit exactly once (ledger idempotency),
 *   and only after amount + currency exactly match the pending record.
 * - out-of-order safe: a terminal verified payment is never downgraded by a later failed/expired event.
 */
export async function processBachsEvent(event: BachsEventLike) {
  const db = getDb();
  const data = (event.data ?? {}) as Record<string, unknown> & {
    checkout_id?: string; reference?: string; charge_id?: string; amount?: string; currency?: string;
    payment_status?: string; status?: string; metadata?: Record<string, unknown>; charge?: { id?: string };
  };
  const checkoutId = String(data.checkout_id ?? data.metadata?.checkout_id ?? "");
  const reference = String(data.reference ?? data.metadata?.paymentRef ?? data.metadata?.payment_ref ?? "");
  const chargeId = String(data.charge_id ?? data.charge?.id ?? "");
  const metaPaymentId = data.metadata?.paymentId ? String(data.metadata.paymentId) : "";

  const conditions = [
    checkoutId ? eq(payments.providerCheckoutId, checkoutId) : undefined,
    reference ? eq(payments.paymentRef, reference) : undefined,
    chargeId ? eq(payments.providerChargeId, chargeId) : undefined,
    metaPaymentId ? eq(payments.id, metaPaymentId) : undefined,
  ].filter(Boolean) as never[];
  // DB errors here must propagate (500 -> Bachs retries), never be swallowed into "unmatched".
  const pay = conditions.length
    ? (await db.select().from(payments).where(or(...conditions)).limit(1))[0] as PaymentRow | undefined
    : undefined;

  const [inserted] = await db.insert(webhookEvents).values({
    id: newId("evt"), providerEventId: event.id, eventType: event.type,
    paymentId: pay?.id ?? null, rawPayload: event as never, signatureValid: true,
    processingStatus: "received",
  }).onConflictDoNothing({ target: webhookEvents.providerEventId }).returning();
  if (!inserted) return { duplicate: true };

  const mark = async (status: string) => { await db.update(webhookEvents).set({ processingStatus: status, processedAt: new Date() }).where(eq(webhookEvents.id, inserted.id)); };
  const kind = classifyBachsEvent(event.type, data as Record<string, unknown>);

  try {
    if (kind === "ignored") { await mark("processed"); return { ignored: true }; }

    if (kind === "record_only") {
      // Payout / subscription / dispute / other refund lifecycle events: record + audit.
      // They never move the customer wallet; money movement stays in Bachs / admin flows.
      await audit(pay?.userId ?? null, null, `bachs.${event.type}`, "payment", pay?.id, { providerEventId: event.id, chargeId: chargeId || null });
      if (event.type.startsWith("dispute.")) {
        await notify({ audience: "admin", type: "payment", title: `Bachs dispute event: ${event.type}`, message: `Event ${event.id} was recorded. Review it in the Bachs admin wallet.`, link: "/admin/admin-wallet" });
      }
      await mark("processed");
      return { processed: true, recorded: true };
    }

    if (!pay) { await mark("failed"); return { unmatched: true }; }

    if (kind === "success") {
      const check = paymentAmountCheck(data, pay);
      if (check !== "match") {
        // Never credit on a missing/unverifiable amount. Flag for manual reconciliation instead.
        await db.update(payments).set({ status: "needs_reconciliation", webhookStatus: "amount_mismatch", failureReason: `Bachs ${event.type} amount/currency did not match our record (${check}).`, updatedAt: new Date() }).where(eq(payments.id, pay.id));
        await audit(pay.userId, null, "payment.amount_mismatch", "payment", pay.id, { expected: pay.amountCents, received: data.amount ?? null, currency: data.currency ?? null, check }, "failed");
        await mark("failed");
        return { mismatch: true };
      }
      if (chargeId) await db.update(payments).set({ providerChargeId: chargeId }).where(eq(payments.id, pay.id));
      await creditVerifiedPayment(pay.id);
      await notify({ audience: "customer", userId: pay.userId, type: "deposit", title: "Wallet funded", message: `Your deposit of $${(pay.amountCents / 100).toFixed(2)} was verified and credited.`, link: "/dashboard/wallet" });
      await audit(pay.userId, null, "payment.verified", "payment", pay.id, { providerEventId: event.id });
    } else if (kind === "failure") {
      const [cur] = await db.select({ s: payments.status }).from(payments).where(eq(payments.id, pay.id));
      if (cur?.s !== "verified") {
        const status = event.type === "checkout.expired" ? "expired" : event.type === "checkout.cancelled" ? "cancelled" : "failed";
        await db.update(payments).set({ status, webhookStatus: "failed", failureReason: `Bachs event ${event.type}`, updatedAt: new Date() }).where(eq(payments.id, pay.id));
        await notify({ audience: "customer", userId: pay.userId, type: "payment", title: "Deposit did not complete", message: `Payment ${pay.paymentRef} did not complete. No wallet credit was issued.`, link: "/dashboard/wallet" });
      }
    } else if (kind === "needs_reconciliation") {
      if (pay.status !== "verified") {
        await db.update(payments).set({ status: "needs_reconciliation", webhookStatus: event.type, failureReason: `Bachs event ${event.type}; amount needs manual reconciliation.`, updatedAt: new Date() }).where(eq(payments.id, pay.id));
      }
      await audit(pay.userId, null, "payment.needs_reconciliation", "payment", pay.id, { providerEventId: event.id, type: event.type }, "failed");
    } else if (kind === "refund_paid") {
      // Bachs returned the money. If we already credited the wallet, an admin must
      // reconcile (debit the wallet) — flag it, never silently keep both.
      const next = pay.status === "verified" ? "needs_reconciliation" : "refunded";
      await db.update(payments).set({ status: next, webhookStatus: "refunded", failureReason: `Bachs refund.paid (${event.id}).`, updatedAt: new Date() }).where(eq(payments.id, pay.id));
      await audit(pay.userId, null, "payment.refunded", "payment", pay.id, { providerEventId: event.id, alreadyCredited: pay.status === "verified" });
      await notify({ audience: "admin", type: "payment", title: "Bachs refund paid", message: `Payment ${pay.paymentRef} was refunded at Bachs. Reconcile the customer wallet in admin.`, link: "/admin/admin-wallet" });
    } else if (kind === "refund_failed") {
      await audit(pay.userId, null, "payment.refund_failed", "payment", pay.id, { providerEventId: event.id }, "failed");
    }
    await mark("processed");
    return { processed: true };
  } catch (e) {
    await mark("failed").catch(() => {});
    throw e; // 5xx so Bachs retries
  }
}

/**
 * Server-side reconciliation used after popup close / hosted return: re-fetch the
 * checkout session from Bachs and credit only when Bachs confirms paid with the
 * exact amount + currency of our pending record. A browser redirect or overlay
 * event alone never credits.
 */
export async function reconcilePaymentFromBachs(pay: PaymentRow): Promise<{ payment: PaymentRow; credited: boolean }> {
  const db = getDb();
  if (pay.status === "verified" || !pay.providerCheckoutId) return { payment: pay, credited: false };
  const session = await fetchCheckoutSession(pay.providerCheckoutId) as unknown as {
    status?: string; payment_status?: string; amount?: string; currency?: string;
    charge?: { id?: string; payment_id?: string; status?: string; amount?: string; currency?: string } | null;
  };
  const paid = session.payment_status === "paid" || session.status === "completed" || session.charge?.status === "succeeded";
  if (!paid) return { payment: pay, credited: false };
  const check = paymentAmountCheck(
    { amount: session.amount ?? session.charge?.amount, currency: session.currency ?? session.charge?.currency },
    pay,
  );
  if (check !== "match") {
    await audit(pay.userId, null, "payment.amount_mismatch", "payment", pay.id, { expected: pay.amountCents, received: session.amount ?? null, currency: session.currency ?? null, check }, "failed");
    return { payment: pay, credited: false };
  }
  const chargeId = session.charge?.payment_id ?? session.charge?.id;
  if (chargeId) await db.update(payments).set({ providerChargeId: chargeId }).where(eq(payments.id, pay.id));
  const credited = await creditVerifiedPayment(pay.id);
  return { payment: credited, credited: true };
}
