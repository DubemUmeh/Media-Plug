import { handler, jsonOk, parseBody, paginationParams } from "@/lib/http";
import { requireAdmin, requireSuperAdmin } from "@/lib/auth/guard";
import { bachsPayoutSchema, bachsPayoutQuoteSchema } from "@/lib/validations";
import { createBachsPayout, createBachsPayoutQuote, listBachsPayouts, listBachsPayoutDestinations } from "@/lib/payments/bachs-admin";
import { audit } from "@/lib/audit";

/** Bachs payouts/withdrawals and saved destinations (read-only listing). */
export const GET = handler(async (req: Request) => {
  await requireAdmin();
  const url = new URL(req.url);
  const { pageSize, offset } = paginationParams(url, 100);
  const status = url.searchParams.get("status") ?? undefined;
  const [payouts, destinations] = await Promise.all([
    listBachsPayouts({ limit: pageSize, offset, status }),
    offset === 0 ? listBachsPayoutDestinations() : Promise.resolve([]),
  ]);
  return jsonOk({ ...payouts, destinations });
});

/**
 * Initiate a payout from the real Bachs balance to a saved destination.
 * Super admin only, audited, idempotent. Bachs may still hold a payout for
 * review: the response status is trusted as-is (accepted ≠ completed).
 */
export const POST = handler(async (req: Request) => {
  const actor = await requireSuperAdmin();
  const body = await parseBody(req, bachsPayoutSchema);
  const payout = await createBachsPayout(
    { destination: body.destinationId, amount: body.amount, quote_id: body.quoteId, reference: body.reference },
    body.idempotencyKey,
  );
  await audit(actor.id, actor.email, "bachs.payout.requested", "bachs_payout", payout.id, {
    destinationId: body.destinationId, amount: body.amount ?? null, quoteId: body.quoteId ?? null, status: payout.status,
  });
  return jsonOk({ payout }, 201);
});

/** Cross-currency payout quote (locks a rate) before creating the payout. */
export const PUT = handler(async (req: Request) => {
  await requireAdmin();
  const body = await parseBody(req, bachsPayoutQuoteSchema);
  const quote = await createBachsPayoutQuote(body.fromCurrency, body.toCurrency, body.amount);
  return jsonOk({ quote });
});
