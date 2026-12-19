import { handler, jsonOk, parseBody, paginationParams } from "@/lib/http";
import { requireAdmin, requireSuperAdmin } from "@/lib/auth/guard";
import { bachsRefundSchema } from "@/lib/validations";
import { createBachsRefund, listBachsRefunds } from "@/lib/payments/bachs-admin";
import { audit } from "@/lib/audit";
import { newRef } from "@/lib/wallet/wallet.service";

/** Refunds as reported by Bachs (status is Bachs' own: processing|success|failed). */
export const GET = handler(async (req: Request) => {
  await requireAdmin();
  const url = new URL(req.url);
  const { pageSize, offset } = paginationParams(url, 100);
  const status = url.searchParams.get("status") ?? undefined;
  const res = await listBachsRefunds({ limit: pageSize, offset, status });
  return jsonOk({ items: res.items, total: res.total });
});

/**
 * Request a refund on the real Bachs account for a completed payment.
 * The response is Bachs' own refund record (usually status "processing"):
 * it is NOT reported as refunded until Bachs' refund.paid webhook confirms it.
 * Money-moving: super admin only, audited, idempotent.
 */
export const POST = handler(async (req: Request) => {
  const actor = await requireSuperAdmin();
  const body = await parseBody(req, bachsRefundSchema);
  const reference = newRef("MP-REFUND");
  const refund = await createBachsRefund(
    { chargeId: body.chargeId, reference, amount: body.amount, reason: body.reason },
    body.idempotencyKey,
  );
  await audit(actor.id, actor.email, "bachs.refund.requested", "bachs_refund", String(refund.refund_id ?? reference), {
    chargeId: body.chargeId, amount: body.amount ?? "full", reference, status: refund.status,
  });
  return jsonOk({ refund }, 201);
});
