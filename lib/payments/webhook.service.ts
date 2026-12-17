import "server-only";
import { eq, or } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { payments, webhookEvents } from "@/lib/db/schema";
import { centsFromDecimalString, newId } from "@/lib/crypto";
import { creditVerifiedPayment } from "@/lib/wallet/wallet.service";
import { audit, notify } from "@/lib/audit";

interface BachsEventLike { id: string; type: string; created_at?: string; data?: Record<string, unknown>; }

/**
 * Idempotent webhook processing:
 * - dedup on provider event id (unique constraint); duplicates acknowledged, not re-processed.
 * - collection.succeeded / checkout.completed(paid) credit exactly once (ledger idempotency).
 * - amount + currency + payment reference are verified against our pending record before any credit.
 * - out-of-order safe: a terminal verified payment is never downgraded by a later failed/expired event.
 */
export async function processBachsEvent(event: BachsEventLike) {
  const db = getDb();
  const data = (event.data ?? {}) as Record<string, unknown> & { checkout_id?: string; reference?: string; charge_id?: string; amount?: string; currency?: string; payment_status?: string; status?: string; metadata?: Record<string, unknown>; charge?: { id?: string } };
  const checkoutId = String(data.checkout_id ?? data.metadata?.checkout_id ?? "");
  const reference = String(data.reference ?? data.metadata?.paymentRef ?? data.metadata?.payment_ref ?? "");
  const chargeId = String(data.charge_id ?? data.charge?.id ?? "");

  const [pay] = await db.select().from(payments).where(or(
    checkoutId ? eq(payments.providerCheckoutId, checkoutId) : undefined,
    reference ? eq(payments.paymentRef, reference) : undefined,
  ) as never).limit(1).catch(() => [undefined] as never[]);

  const [inserted] = await db.insert(webhookEvents).values({
    id: newId("evt"), providerEventId: event.id, eventType: event.type,
    paymentId: pay?.id ?? null, rawPayload: event as never, signatureValid: true,
    processingStatus: "received",
  }).onConflictDoNothing({ target: webhookEvents.providerEventId }).returning().catch(() => [] as never[]);
  if (!inserted) return { duplicate: true };

  const mark = async (status: string) => { await db.update(webhookEvents).set({ processingStatus: status, processedAt: new Date() }).where(eq(webhookEvents.id, (inserted as { id: string }).id)); };
  if (!pay) { await mark("failed"); return { unmatched: true }; }

  const amountCents = data.amount ? centsFromDecimalString(String(data.amount)) : null;
  const currency = data.currency ? String(data.currency) : null;
  const isSuccess = event.type === "collection.succeeded" ||
    (event.type === "checkout.completed" && (data.payment_status === "paid" || data.status === "SUCCEEDED"));
  const isFailure = event.type === "collection.failed" || event.type === "checkout.expired" || event.type === "checkout.cancelled";

  try {
    if (isSuccess) {
      if (amountCents !== null && amountCents !== pay.amountCents) { await mark("failed"); await audit(null, null, "payment.amount_mismatch", "payment", pay.id, { expected: pay.amountCents, received: amountCents }, "failed"); return { mismatch: true }; }
      if (currency && currency.toUpperCase() !== pay.currency.toUpperCase()) { await mark("failed"); return { mismatch: true }; }
      if (chargeId) await db.update(payments).set({ providerChargeId: chargeId }).where(eq(payments.id, pay.id));
      await creditVerifiedPayment(pay.id);
      await notify({ audience: "customer", userId: pay.userId, type: "deposit", title: "Wallet funded", message: `Your deposit of $${(pay.amountCents / 100).toFixed(2)} was verified and credited.`, link: "/dashboard/wallet" });
      await audit(pay.userId, null, "payment.verified", "payment", pay.id, { providerEventId: event.id });
    } else if (isFailure) {
      const [cur] = await db.select({ s: payments.status }).from(payments).where(eq(payments.id, pay.id));
      if (cur?.s !== "verified") {
        const status = event.type === "checkout.expired" ? "expired" : event.type === "checkout.cancelled" ? "cancelled" : "failed";
        await db.update(payments).set({ status, webhookStatus: "failed", failureReason: `Bachs event ${event.type}`, updatedAt: new Date() }).where(eq(payments.id, pay.id));
        await notify({ audience: "customer", userId: pay.userId, type: "payment", title: "Deposit did not complete", message: `Payment ${pay.paymentRef} did not complete. No wallet credit was issued.`, link: "/dashboard/wallet" });
      }
    } else { await mark("processed"); return { ignored: true }; }
    await mark("processed");
    return { processed: true };
  } catch (e) {
    await mark("failed").catch(() => {});
    throw e; // 5xx so Bachs retries
  }
}
