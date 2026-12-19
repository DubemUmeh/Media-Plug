import { handler, jsonOk, notFound } from "@/lib/http";
import { requireAuth } from "@/lib/auth/guard";
import { getDb } from "@/lib/db";
import { payments } from "@/lib/db/schema";
import { eq, and, or } from "drizzle-orm";
import { toPayment } from "@/lib/services/marketplace.service";
import { reconcilePaymentFromBachs } from "@/lib/payments/webhook.service";

/** Status/recovery by payment id or paymentRef: re-verifies with Bachs server-side, credits once if paid. */
export const GET = handler(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const user = await requireAuth();
  const { id } = await ctx.params;
  const db = getDb();
  const [pay] = await db.select().from(payments).where(and(eq(payments.userId, user.id), or(eq(payments.id, id), eq(payments.paymentRef, id)))).limit(1);
  if (!pay) throw notFound("Payment");
  try {
    const { payment } = await reconcilePaymentFromBachs(pay);
    return jsonOk({ payment: toPayment(payment, user.name) });
  } catch {
    return jsonOk({ payment: toPayment(pay, user.name) }); // return pending state
  }
});
