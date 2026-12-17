import { handler, jsonOk } from "@/lib/http";
import { requireAuth, getVerificationStatus } from "@/lib/auth/guard";
import { ensureWallet } from "@/lib/wallet/wallet.service";
import { getDb } from "@/lib/db";
import { walletTransactions, payments, user as userTable } from "@/lib/db/schema";
import { eq, desc, and } from "drizzle-orm";
import { dollarsFromCents } from "@/lib/crypto";
import { toTransaction, toPayment } from "@/lib/services/marketplace.service";

export const GET = handler(async () => {
  const user = await requireAuth();
  const wallet = await ensureWallet(user.id);
  const db = getDb();
  const [txns, pays] = await Promise.all([
    db.select().from(walletTransactions).where(eq(walletTransactions.userId, user.id)).orderBy(desc(walletTransactions.createdAt)).limit(100),
    db.select().from(payments).where(eq(payments.userId, user.id)).orderBy(desc(payments.createdAt)).limit(50),
  ]);
  const [u] = await db.select().from(userTable).where(eq(userTable.id, user.id));
  const deposits = txns.filter((t) => t.type === "wallet_deposit" && t.direction === "credit" && t.status === "successful").reduce((s, t) => s + t.amountCents, 0);
  const spending = txns.filter((t) => t.type === "account_purchase").reduce((s, t) => s + t.amountCents, 0);
  void and;
  const verificationStatus = await getVerificationStatus(user.id);
  return jsonOk({
    wallet: { id: wallet.id, currency: wallet.currency, availableBalance: dollarsFromCents(wallet.availableCents), pendingBalance: dollarsFromCents(wallet.pendingCents), status: wallet.status },
    customer: {
      id: user.id, name: u?.name ?? user.name, email: u?.email ?? user.email, phone: "",
      walletBalance: dollarsFromCents(wallet.availableCents), totalDeposits: dollarsFromCents(deposits),
      totalSpending: dollarsFromCents(spending), totalOrders: 0,
      status: verificationStatus === "suspended" ? "suspended" : "active", walletStatus: wallet.status,
      lastWalletActivity: wallet.updatedAt.toISOString(), country: "",
    },
    verificationStatus,
    transactions: txns.map((t) => toTransaction(t, u?.name ?? "")),
    payments: pays.map((p) => toPayment(p, u?.name ?? "")),
  });
});
