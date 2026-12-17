import { handler, jsonOk, notFound } from "@/lib/http";
import { requireAuth } from "@/lib/auth/guard";
import { getDb } from "@/lib/db";
import { payments } from "@/lib/db/schema";
import { eq, and, or } from "drizzle-orm";
import { toPayment } from "@/lib/services/marketplace.service";
import { fetchCheckoutSession } from "@/lib/payments/bachs";
import { creditVerifiedPayment } from "@/lib/wallet/wallet.service";
import { centsFromDecimalString } from "@/lib/crypto";

/** Status/recovery by payment id or paymentRef: re-verifies with Bachs server-side, credits once if paid. */
export const GET = handler(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const user = await requireAuth();
  const { id } = await ctx.params;
  const db = getDb();
  const [pay] = await db.select().from(payments).where(and(eq(payments.userId, user.id), or(eq(payments.id, id), eq(payments.paymentRef, id)))).limit(1);
  if (!pay) throw notFound("Payment");
  if (pay.status !== "verified" && pay.providerCheckoutId) {
    try {
      const session = await fetchCheckoutSession(pay.providerCheckoutId) as unknown as { status?: string; payment_status?: string; amount?: string; currency?: string; charge?: { id?: string } };
      if (session.status === "completed" || session.payment_status === "paid") {
        const amt = session.amount ? centsFromDecimalString(String(session.amount)) : null;
        const cur = session.currency ? String(session.currency) : null;
        if ((amt === null || amt === pay.amountCents) && (!cur || cur.toUpperCase() === pay.currency.toUpperCase())) {
          return jsonOk({ payment: toPayment(await creditVerifiedPayment(pay.id), user.name) });
        }
      }
    } catch { /* return pending state below */ }
  }
  return jsonOk({ payment: toPayment(pay, user.name) });
});
