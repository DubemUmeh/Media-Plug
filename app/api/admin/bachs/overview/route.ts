import { handler, jsonOk } from "@/lib/http";
import { requireAdmin } from "@/lib/auth/guard";
import { getBachsAccountInfo, getBachsBalances, listBachsPayments, listBachsPayouts, listBachsRefunds } from "@/lib/payments/bachs-admin";

/**
 * Read-only Bachs merchant account summary for /admin/admin-wallet.
 * Figures come straight from Bachs (SDK/REST) for the key configured on the
 * server; they are never derived from demo data.
 */
export const GET = handler(async (req: Request) => {
  await requireAdmin();
  if (!process.env.BACHS_API_KEY) {
    return jsonOk({ configured: false, environment: null, account: null, balances: null, recent: null });
  }
  const url = new URL(req.url);
  const status = url.searchParams.get("status") ?? undefined;
  const [info, balances, payments, payouts, refunds] = await Promise.all([
    getBachsAccountInfo(),
    getBachsBalances(),
    listBachsPayments({ limit: 5, status }),
    listBachsPayouts({ limit: 5 }),
    listBachsRefunds({ limit: 5 }),
  ]);
  const account = info.account as { id?: string; name?: string; country?: string; balance_currencies?: string[]; enabled_capabilities?: string[]; is_active?: boolean };
  return jsonOk({
    configured: true, environment: info.environment,
    account: {
      id: account.id, name: account.name, country: account.country, isActive: account.is_active,
      balanceCurrencies: account.balance_currencies ?? [], capabilities: account.enabled_capabilities ?? [],
    },
    balances,
    recent: { payments: payments.items, payouts: payouts.items, refunds: refunds.items },
  });
});

