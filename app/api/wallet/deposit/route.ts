import { handler, jsonOk, parseBody, badRequest, notFound } from "@/lib/http";
import { requireAuth, requireVerified } from "@/lib/auth/guard";
import { depositSchema } from "@/lib/validations";
import { getDb } from "@/lib/db";
import { payments } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { centsFromDollars, newId } from "@/lib/crypto";
import { MIN_DEPOSIT_CENTS, MAX_DEPOSIT_CENTS, newRef, ensureWallet } from "@/lib/wallet/wallet.service";
import { createWalletFundingCheckout, fetchCheckoutSession } from "@/lib/payments/bachs";
import { creditVerifiedPayment } from "@/lib/wallet/wallet.service";
import { toPayment } from "@/lib/services/marketplace.service";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";
import { centsFromDecimalString } from "@/lib/crypto";

/** Initiate wallet funding: auth + verification guard, server-side amount/reference, Bachs checkout. No credit here. */
export const POST = handler(async (req: Request) => {
  const user = await requireVerified(await requireAuth());
  rateLimit(`deposit:${user.id}`, 10, 60_000); rateLimit(`deposit:ip:${clientIp(req)}`, 30, 60_000);
  const body = await parseBody(req, depositSchema);
  const amountCents = centsFromDollars(body.amount);
  if (amountCents < MIN_DEPOSIT_CENTS) throw badRequest(`Minimum deposit is $${(MIN_DEPOSIT_CENTS / 100).toFixed(2)}.`, "BELOW_MINIMUM");
  if (amountCents > MAX_DEPOSIT_CENTS) throw badRequest(`Maximum single deposit is $${(MAX_DEPOSIT_CENTS / 100).toLocaleString()}.`, "ABOVE_MAXIMUM");
  const db = getDb();
  const idempotencyKey = body.idempotencyKey ?? `deposit:${user.id}:${Date.now()}`;
  const [existing] = await db.select().from(payments).where(eq(payments.idempotencyKey, idempotencyKey)).limit(1);
  if (existing) return jsonOk({ payment: toPayment(existing), checkoutUrl: existing.checkoutUrl, replay: true });
  const wallet = await ensureWallet(user.id);
  const paymentId = newId("pay"); const paymentRef = newRef("KM-PAY");
  const [pay] = await db.insert(payments).values({
    id: paymentId, paymentRef, userId: user.id, walletId: wallet.id, amountCents, currency: body.currency,
    idempotencyKey, status: "pending_verification",
  }).returning();
  try {
    const session = await createWalletFundingCheckout({ paymentId, paymentRef, userId: user.id, email: user.email, name: user.name, amountCents, currency: body.currency });
    const [updated] = await db.update(payments).set({ providerCheckoutId: session.checkoutId, checkoutUrl: session.checkoutUrl, updatedAt: new Date() }).where(eq(payments.id, paymentId)).returning();
    await audit(user.id, user.email, "payment.initiated", "payment", paymentId, { amountCents });
    return jsonOk({ payment: toPayment(updated), checkoutUrl: session.checkoutUrl, checkoutId: session.checkoutId }, 201);
  } catch (e) {
    await db.update(payments).set({ status: "needs_reconciliation", failureReason: "Provider initiation outcome unknown; reconcile by paymentRef.", updatedAt: new Date() }).where(eq(payments.id, paymentId));
    throw e;
  }
});
/** Recover status after popup close/redirect: re-fetch from Bachs server-side; credit only if Bachs confirms paid amount/currency. */
export const GET = handler(async (req: Request) => {
  const user = await requireAuth();
  const ref = new URL(req.url).searchParams.get("paymentRef");
  if (!ref) throw badRequest("paymentRef is required.");
  const db = getDb();
  const [pay] = await db.select().from(payments).where(and(eq(payments.paymentRef, ref), eq(payments.userId, user.id))).limit(1);
  if (!pay) throw notFound("Payment");
  if (pay.status !== "verified" && pay.providerCheckoutId) {
    try {
      const session = await fetchCheckoutSession(pay.providerCheckoutId) as unknown as { status?: string; payment_status?: string; amount?: string; currency?: string; charge?: { id?: string } };
      const paid = session.status === "completed" || session.payment_status === "paid";
      if (paid) {
        const amt = session.amount ? centsFromDecimalString(String(session.amount)) : null;
        const cur = session.currency ? String(session.currency) : null;
        if ((amt === null || amt === pay.amountCents) && (!cur || cur.toUpperCase() === pay.currency.toUpperCase())) {
          await db.update(payments).set({ providerChargeId: session.charge?.id ?? pay.providerChargeId }).where(eq(payments.id, pay.id));
          const credited = await creditVerifiedPayment(pay.id);
          return jsonOk({ payment: toPayment(credited, user.name), recovered: true });
        }
        await audit(user.id, user.email, "payment.amount_mismatch", "payment", pay.id, { expected: pay.amountCents, received: amt }, "failed");
      }
    } catch (e) { console.error("[deposit/reconcile]", e); }
  }
  return jsonOk({ payment: toPayment(pay, user.name) });
});
