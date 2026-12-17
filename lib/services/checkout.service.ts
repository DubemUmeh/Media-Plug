import "server-only";
import { eq, inArray, sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { products, inventoryAccounts, orders, orderItems, orderStatusHistory } from "@/lib/db/schema";
import { postLedger, newRef, ensureWallet } from "@/lib/wallet/wallet.service";
import { newId } from "@/lib/crypto";
import { ApiError, badRequest, conflict } from "@/lib/http";
import { audit, notify } from "@/lib/audit";
import type { AuthUser } from "@/lib/auth/guard";

/**
 * Atomic checkout: locks wallet + inventory rows, re-reads authoritative prices from DB,
 * verifies availability, debits wallet via ledger, snapshots order items, marks inventory sold.
 * Any failure rolls back the whole transaction. Client cart prices are never sent/trusted —
 * only productId + quantity.
 */
export async function checkoutWithWallet(user: AuthUser, items: { productId: string; quantity: number }[], idempotencyKey: string) {
  const db = getDb();
  if (!items.length) throw badRequest("Cart is empty.");
  const seen = new Set<string>();
  for (const i of items) { if (seen.has(i.productId)) throw badRequest("Duplicate product in cart."); seen.add(i.productId); if (!Number.isInteger(i.quantity) || i.quantity < 1 || i.quantity > 10) throw badRequest("Invalid quantity."); }

  const result = await db.transaction(async (tx) => {
    // Idempotent replay: same key returns the original order group.
    const prior = await tx.select().from(orders).where(eq(orders.idempotencyKey, idempotencyKey)).limit(1);
    if (prior[0]) return { orders: [prior[0]], replay: true };

    const wallet = await (async () => {
      await tx.insert((await import("@/lib/db/schema")).wallets).values({ id: newId("wal"), userId: user.id }).onConflictDoNothing();
      const [w] = await tx.select().from((await import("@/lib/db/schema")).wallets).where(eq((await import("@/lib/db/schema")).wallets.userId, user.id));
      return w!;
    })();

    const productIds = items.map((i) => i.productId);
    const prodRows = await tx.select().from(products).where(inArray(products.id, productIds)).for("update");
    const byId = new Map(prodRows.map((p) => [p.id, p]));
    const lines: { product: typeof prodRows[number]; quantity: number; units: { id: string; handle: string }[] }[] = [];
    let totalCents = 0;
    for (const item of items) {
      const product = byId.get(item.productId);
      if (!product) throw badRequest(`Listing ${item.productId} is no longer available.`, "LISTING_UNAVAILABLE");
      if (product.status !== "published") throw badRequest(`Listing unavailable: ${product.title}`, "LISTING_UNAVAILABLE");
      if (product.sellerId && product.sellerId === user.id) throw badRequest("You cannot purchase your own listing.", "SELF_PURCHASE");
      const units = await tx.select({ id: inventoryAccounts.id, handle: inventoryAccounts.handle }).from(inventoryAccounts)
        .where(sql`${inventoryAccounts.productId} = ${product.id} AND ${inventoryAccounts.status} = 'available'`)
        .orderBy(inventoryAccounts.addedAt).limit(item.quantity).for("update");
      if (units.length < item.quantity) throw conflict(`Only ${units.length} unit(s) available for ${product.title}.`, "INSUFFICIENT_STOCK");
      lines.push({ product, quantity: item.quantity, units });
      totalCents += product.priceCents * item.quantity;
    }
    if (wallet.availableCents < totalCents) throw new ApiError(402, "INSUFFICIENT_FUNDS", "Insufficient wallet balance. Fund your wallet first.");

    const created: { id: string; reference: string }[] = [];
    // One order per line (matches existing UI: order per account), each with snapshot; single wallet debit for total.
    const txn = await postLedger(tx, {
      walletId: wallet.id, userId: user.id, type: "account_purchase",
      description: `Marketplace purchase (${lines.length} listing${lines.length > 1 ? "s" : ""})`,
      amountCents: totalCents, direction: "debit", idempotencyKey: `checkout:${idempotencyKey}`,
    });
    for (const line of lines) {
      const lineCents = line.product.priceCents * line.quantity;
      const orderId = newId("ord"); const reference = newRef("KM-ORD");
      const hasUnits = line.units.length > 0;
      const [order] = await tx.insert(orders).values({
        id: orderId, reference, userId: user.id, amountCents: lineCents, currency: line.product.currency,
        paymentStatus: "paid", orderStatus: hasUnits ? "processing" : "pending",
        deliveryStatus: hasUnits ? "in_escrow" : "pending_transfer",
        walletTransactionId: txn.id, idempotencyKey: lines.length === 1 ? idempotencyKey : null,
        notes: hasUnits ? "Credentials held in escrow pending admin delivery confirmation." : "Awaiting inventory assignment.",
      }).returning();
      for (const unit of line.units) {
        await tx.insert(orderItems).values({
          id: newId("oit"), orderId, productId: line.product.id, productTitleSnapshot: line.product.title,
          platformSnapshot: line.product.platform, inventoryAccountId: unit.id, handleSnapshot: unit.handle,
          unitPriceCentsSnapshot: line.product.priceCents, quantity: 1,
        });
        const upd = await tx.update(inventoryAccounts).set({ status: "sold", assignedOrderId: orderId, ownerUserId: user.id })
          .where(sql`${inventoryAccounts.id} = ${unit.id} AND ${inventoryAccounts.status} = 'available'`).returning({ id: inventoryAccounts.id });
        if (!upd[0]) throw conflict("An account was just sold to another buyer.", "DOUBLE_SALE_PREVENTED");
      }
      await tx.insert(orderStatusHistory).values([
        { id: newId("tl"), orderId, title: "Order Placed & Wallet Debited", description: `$${(lineCents / 100).toFixed(2)} deducted from wallet.`, orderStatus: order.orderStatus, deliveryStatus: order.deliveryStatus, actorId: user.id },
      ]);
      created.push({ id: order.id, reference: order.reference });
    }
    return { orders: created, replay: false, txnReference: txn.reference };
  });
  if (!result.replay) {
    await audit(user.id, user.email, "order.created", "order", result.orders.map((o) => o.id).join(","), { count: result.orders.length });
    for (const o of result.orders)
      await notify({ audience: "customer", userId: user.id, type: "order", title: `Order placed — ${o.reference}`, message: "Your wallet purchase was confirmed. Delivery is tracked in My Orders.", link: `/dashboard/orders/${o.id}` });
  }
  return result;
}
export async function refundOrder(actor: AuthUser, orderId: string, reason: string, idempotencyKey: string, amountCents?: number) {
  const db = getDb();
  const { refunds } = await import("@/lib/db/schema");
  return db.transaction(async (tx) => {
    const [existing] = await tx.select().from(refunds).where(eq(refunds.idempotencyKey, idempotencyKey)).limit(1);
    if (existing) return existing;
    const rows = await tx.select().from(orders).where(eq(orders.id, orderId)).for("update");
    const order = rows[0]; if (!order) throw new ApiError(404, "NOT_FOUND", "Order not found.");
    if (order.paymentStatus === "refunded") throw conflict("Order already refunded.", "ALREADY_REFUNDED");
    const cents = amountCents ?? order.amountCents;
    if (cents <= 0 || cents > order.amountCents) throw badRequest("Refund amount must be between 0 and order total.");
    if (!order.walletTransactionId) throw badRequest("Order has no wallet debit to refund.");
    const { wallets } = await import("@/lib/db/schema");
    const [walletRows] = await tx.select().from(wallets).where(eq(wallets.userId, order.userId)).for("update");
    if (!walletRows) throw new ApiError(404, "NOT_FOUND", "Wallet not found.");
    const txn = await postLedger(tx, {
      walletId: walletRows.id, userId: order.userId, type: "refund", description: `Refund for order ${order.reference}: ${reason}`,
      amountCents: cents, direction: "credit", orderId: order.id, relatedTransactionId: order.walletTransactionId,
      idempotencyKey: `refund:${idempotencyKey}`, auditReason: reason, authorizedBy: actor.email,
    });
    await tx.update(orders).set({ paymentStatus: cents >= order.amountCents ? "refunded" : "partially_refunded", orderStatus: cents >= order.amountCents ? "cancelled" : order.orderStatus, deliveryStatus: cents >= order.amountCents ? "cancelled" : order.deliveryStatus }).where(eq(orders.id, orderId));
    await tx.insert(orderStatusHistory).values({ id: newId("tl"), orderId, title: "Refund Issued", description: reason, actorId: actor.id });
    const [refund] = await tx.insert(refunds).values({
      id: newId("ref"), orderId, originalTransactionId: order.walletTransactionId, refundTransactionId: txn.id,
      amountCents: cents, reason, initiatedBy: actor.id, approvedBy: actor.id, idempotencyKey,
    }).returning();
    return refund;
  });
}
export { ensureWallet };
