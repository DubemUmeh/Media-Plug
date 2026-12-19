import "server-only";
import { eq, sql } from "drizzle-orm";
import { getDb, type Db } from "@/lib/db";
import { wallets, walletTransactions, ledgerEntries } from "@/lib/db/schema";
import { newId, centsFromDollars } from "@/lib/crypto";
import { ApiError, badRequest, conflict, notFound } from "@/lib/http";
import { audit, notify } from "@/lib/audit";

export const MIN_DEPOSIT_CENTS = centsFromDollars(25);
export const MAX_DEPOSIT_CENTS = centsFromDollars(10_000);
export const newRef = (p: string) => `${p}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

export async function ensureWallet(userId: string) {
  const db = getDb();
  await db.insert(wallets).values({ id: newId("wal"), userId }).onConflictDoNothing({ target: wallets.userId });
  const [w] = await db.select().from(wallets).where(eq(wallets.userId, userId));
  if (!w) throw new Error("Wallet could not be created.");
  return w;
}
export async function getWalletForUser(userId: string) {
  const db = getDb();
  const [w] = await db.select().from(wallets).where(eq(wallets.userId, userId));
  if (!w) throw notFound("Wallet");
  return w;
}
/**
 * Core ledger posting. MUST be called inside a transaction where the wallet row is locked (FOR UPDATE).
 * Idempotent on idempotencyKey: a replay returns the existing transaction without moving money again.
 */
export async function postLedger(tx: Tx, p: {
  walletId: string; userId: string; type: string; description: string; amountCents: number;
  direction: "credit" | "debit"; idempotencyKey: string; provider?: string; orderId?: string; paymentId?: string;
  relatedTransactionId?: string; auditReason?: string; authorizedBy?: string;
}) {
  const existing = await tx.select().from(walletTransactions).where(eq(walletTransactions.idempotencyKey, p.idempotencyKey)).limit(1);
  if (existing[0]) return existing[0];
  const rows = await tx.execute(sql`SELECT id, available_cents, status FROM wallets WHERE id = ${p.walletId} FOR UPDATE`) as unknown as Array<{ id: string; available_cents: number; status: string }>;
  const wallet = rows[0];
  if (!wallet) throw notFound("Wallet");
  if (wallet.status === "frozen") throw new ApiError(403, "WALLET_FROZEN", "Wallet is frozen.");
  const delta = p.direction === "credit" ? p.amountCents : -p.amountCents;
  const newBalance = Number(wallet.available_cents) + delta;
  if (newBalance < 0) throw new ApiError(402, "INSUFFICIENT_FUNDS", "Insufficient wallet balance.");
  const txnId = newId("txn"); const reference = newRef("KM-TXN");
  const [txn] = await tx.insert(walletTransactions).values({
    id: txnId, reference, walletId: p.walletId, userId: p.userId, type: p.type, description: p.description,
    amountCents: p.amountCents, direction: p.direction, provider: p.provider ?? null, orderId: p.orderId ?? null,
    paymentId: p.paymentId ?? null, relatedTransactionId: p.relatedTransactionId ?? null,
    auditReason: p.auditReason ?? null, authorizedBy: p.authorizedBy ?? null, idempotencyKey: p.idempotencyKey,
  }).returning();
  await tx.insert(ledgerEntries).values({
    id: newId("led"), walletTransactionId: txnId, walletId: p.walletId, amountCents: delta,
    balanceAfterCents: newBalance, idempotencyKey: `${p.idempotencyKey}:ledger`,
  });
  await tx.update(wallets).set({ availableCents: newBalance, updatedAt: new Date() }).where(eq(wallets.id, p.walletId));
  return txn;
}
/** Credit a wallet exactly once for a verified payment (webhook / reconciliation path). */
export async function creditVerifiedPayment(paymentId: string) {
  const db = getDb();
  const { payments } = await import("@/lib/db/schema");
  return db.transaction(async (tx) => {
    const [payRows] = await tx.select().from(payments).where(eq(payments.id, paymentId)).for("update");
    if (!payRows) throw notFound("Payment");
    if (payRows.status === "verified") return payRows; // idempotent: already credited path executed once
    // A late collection can still succeed after an expiry/failure event
    // (e.g. a delayed bank transfer): Bachs-confirmed money must never be
    // dropped because a non-terminal status was recorded first.
    if (!["pending_verification", "needs_reconciliation", "failed", "expired", "cancelled"].includes(payRows.status))
      throw conflict(`Payment in status ${payRows.status} cannot be credited.`, "PAYMENT_NOT_CREDITABLE");
    const wallet = await ensureWalletInTx(tx, payRows.userId);
    await postLedger(tx, {
      walletId: wallet.id, userId: payRows.userId, type: "wallet_deposit",
      description: `Verified Wallet Deposit via Bachs HQ (${payRows.paymentRef})`,
      amountCents: payRows.amountCents, direction: "credit", provider: "bachs_hq",
      paymentId: payRows.id, idempotencyKey: `payment-credit:${payRows.id}`,
    });
    const [updated] = await tx.update(payments).set({ status: "verified", webhookStatus: "verified", verifiedAt: new Date(), updatedAt: new Date() }).where(eq(payments.id, payRows.id)).returning();
    return updated;
  });
}
async function ensureWalletInTx(tx: Tx, userId: string) {
  await tx.insert(wallets).values({ id: newId("wal"), userId }).onConflictDoNothing({ target: wallets.userId });
  const [w] = await tx.select().from(wallets).where(eq(wallets.userId, userId));
  if (!w) throw new Error("Wallet missing");
  return w;
}
export async function adminAdjust(actor: { id: string; email: string }, p: { userId: string; amountCents: number; direction: "credit" | "debit"; reason: string; idempotencyKey: string }) {
  if (p.amountCents <= 0) throw badRequest("Amount must be greater than zero.");
  const db = getDb();
  const txn = await db.transaction(async (tx) => {
    const wallet = await ensureWalletInTx(tx, p.userId);
    return postLedger(tx, {
      walletId: wallet.id, userId: p.userId, type: "admin_adjustment",
      description: `Manual Wallet ${p.direction === "credit" ? "Credit" : "Debit"}: ${p.reason}`,
      amountCents: p.amountCents, direction: p.direction, idempotencyKey: p.idempotencyKey,
      auditReason: p.reason, authorizedBy: actor.email,
    });
  });
  await audit(actor.id, actor.email, "wallet.adjustment", "wallet_transaction", txn.id, { userId: p.userId, amountCents: p.amountCents, direction: p.direction });
  await notify({ audience: "customer", userId: p.userId, type: "payment", title: "Wallet adjusted by administrator", message: `Your wallet was ${p.direction === "credit" ? "credited" : "debited"}: ${p.reason}`, link: "/dashboard/wallet" });
  return txn;
}
export { centsFromDollars };
