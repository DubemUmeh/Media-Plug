import { handler, jsonOk } from "@/lib/http";
import { requireAdmin } from "@/lib/auth/guard";
import { getBachsBalances } from "@/lib/payments/bachs-admin";

/** Available/pending balances per currency from the real Bachs account. */
export const GET = handler(async () => {
  await requireAdmin();
  const balances = await getBachsBalances();
  return jsonOk(balances);
});
