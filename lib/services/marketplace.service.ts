import "server-only";
import { eq, and, sql, desc, asc, count, sum, inArray, ilike, or } from "drizzle-orm";
import { getDb } from "@/lib/db";
import {
  products, categories, platforms, inventoryAccounts, orders, orderItems, orderStatusHistory,
  payments, walletTransactions, wallets, user as userTable, profiles, notifications, auditLogs, admins as adminsTable,
} from "@/lib/db/schema";
import { dollarsFromCents, decryptSecret } from "@/lib/crypto";
import type { Product, Order, Transaction, PaymentRecord, Customer, InventoryAccount, MarketplaceNotification, StaffMember } from "@/lib/marketplace/types";

type P = typeof products.$inferSelect;
export function toProduct(p: P, categoryName = "", stockCount = p.stockCount): Product {
  const specs = (p.specs ?? {}) as Record<string, unknown>;
  return {
    id: p.id, title: p.title, platform: p.platform as Product["platform"], categoryId: p.categoryId,
    categoryName: categoryName || String(specs.categoryName ?? ""), description: p.description,
    price: dollarsFromCents(p.priceCents),
    availability: stockCount === 0 && p.status === "published" ? "sold_out" : stockCount === 1 ? "low_stock" : "available",
    stockCount, status: p.status === "published" ? "published" : "draft",
    createdAt: p.createdAt.toISOString(),
    specs: {
      followers: String(specs.followers ?? ""), engagementRate: String(specs.engagementRate ?? ""),
      accountAge: String(specs.accountAge ?? ""), country: String(specs.country ?? ""),
      originalEmail: Boolean(specs.originalEmail), monetizationReady: Boolean(specs.monetizationReady),
      niche: String(specs.niche ?? ""),
    },
  };
}
export async function stockCounts(ids: string[]): Promise<Map<string, number>> {
  const db = getDb(); const m = new Map<string, number>();
  if (!ids.length) return m;
  const rows = await db.select({ productId: inventoryAccounts.productId, n: count() }).from(inventoryAccounts)
    .where(and(inArray(inventoryAccounts.productId, ids), eq(inventoryAccounts.status, "available"))).groupBy(inventoryAccounts.productId);
  rows.forEach((r) => m.set(r.productId, Number(r.n))); return m;
}
export async function listProducts(filters: { q?: string; platform?: string; categoryId?: string; status?: string; minPriceCents?: number; maxPriceCents?: number; minFollowers?: number; sort?: string; page: number; pageSize: number }, includeDrafts = false) {
  const db = getDb();
  const conds: ReturnType<typeof sql>[] = [];
  const status = includeDrafts ? (filters.status ?? "all") : "published";
  if (status !== "all") conds.push(eq(products.status, status) as never);
  if (filters.platform) conds.push(eq(products.platform, filters.platform) as never);
  if (filters.categoryId) conds.push(eq(products.categoryId, filters.categoryId) as never);
  if (filters.minPriceCents !== undefined) conds.push(sql`${products.priceCents} >= ${filters.minPriceCents}`);
  if (filters.maxPriceCents !== undefined) conds.push(sql`${products.priceCents} <= ${filters.maxPriceCents}`);
  if (filters.q) conds.push(or(ilike(products.title, `%${filters.q}%`), ilike(products.description, `%${filters.q}%`)) as never);
  const where = conds.length ? and(...conds) : undefined;
  const orderBy = filters.sort === "price_asc" ? asc(products.priceCents) : filters.sort === "price_desc" ? desc(products.priceCents) : desc(products.createdAt);
  const [rows, totalRows, cats] = await Promise.all([
    db.select().from(products).where(where).orderBy(orderBy).limit(filters.pageSize).offset((filters.page - 1) * filters.pageSize),
    db.select({ n: count() }).from(products).where(where),
    db.select().from(categories),
  ]);
  const catName = new Map(cats.map((c) => [c.id, c.name]));
  const stocks = await stockCounts(rows.map((r) => r.id));
  return { items: rows.map((r) => toProduct(r, catName.get(r.categoryId) ?? "", stocks.get(r.id) ?? 0)), total: Number(totalRows[0]?.n ?? 0), rows };
}
export async function getProductById(id: string) {
  const db = getDb();
  const [p] = await db.select().from(products).where(eq(products.id, id));
  if (!p) return null;
  const [cat] = await db.select().from(categories).where(eq(categories.id, p.categoryId));
  const stocks = await stockCounts([id]);
  return toProduct(p, cat?.name ?? "", stocks.get(id) ?? 0);
}
export function toOrder(o: typeof orders.$inferSelect, items: { productId: string; productTitleSnapshot: string; platformSnapshot: string; inventoryAccountId: string | null; handleSnapshot: string | null }[], history: { id: string; title: string; description: string; createdAt: Date }[], customerName = "", customerEmail = ""): Order {
  const first = items[0];
  return {
    id: o.id, reference: o.reference, customerId: o.userId, customerName, customerEmail,
    productId: first?.productId ?? "", productTitle: first?.productTitleSnapshot ?? "",
    platform: (first?.platformSnapshot ?? "instagram") as Order["platform"],
    inventoryAccountId: first?.inventoryAccountId ?? undefined,
    amount: dollarsFromCents(o.amountCents), paymentMethod: "Wallet Balance",
    paymentStatus: (o.paymentStatus === "paid" || o.paymentStatus === "refunded" || o.paymentStatus === "pending" || o.paymentStatus === "failed" ? o.paymentStatus : "paid") as Order["paymentStatus"],
    orderStatus: o.orderStatus as Order["orderStatus"], deliveryStatus: o.deliveryStatus as Order["deliveryStatus"],
    transactionId: o.walletTransactionId ?? "", transactionReference: o.reference,
    createdAt: o.createdAt.toISOString(), deliveredAt: o.deliveredAt?.toISOString(), notes: o.notes ?? undefined,
    timeline: history.map((h) => ({ id: h.id, title: h.title, description: h.description, timestamp: h.createdAt.toISOString(), completed: true })),
  };
}
export async function loadOrders(where: ReturnType<typeof eq> | undefined, limit = 100) {
  const db = getDb();
  const rows = await db.select().from(orders).where(where).orderBy(desc(orders.createdAt)).limit(limit);
  if (rows.length === 0) return [];
  // Batched: one query per related table instead of three queries per order (N+1).
  const orderIds = rows.map((o) => o.id);
  const userIds = [...new Set(rows.map((o) => o.userId))];
  const [items, hist, users] = await Promise.all([
    db.select().from(orderItems).where(inArray(orderItems.orderId, orderIds)),
    db.select().from(orderStatusHistory).where(inArray(orderStatusHistory.orderId, orderIds)).orderBy(asc(orderStatusHistory.createdAt)),
    db.select({ id: userTable.id, name: userTable.name, email: userTable.email }).from(userTable).where(inArray(userTable.id, userIds)),
  ]);
  const itemsByOrder = new Map<string, typeof items>();
  for (const i of items) { const l = itemsByOrder.get(i.orderId); if (l) l.push(i); else itemsByOrder.set(i.orderId, [i]); }
  const histByOrder = new Map<string, typeof hist>();
  for (const h of hist) { const l = histByOrder.get(h.orderId); if (l) l.push(h); else histByOrder.set(h.orderId, [h]); }
  const userById = new Map(users.map((u) => [u.id, u]));
  return rows.map((o) => {
    const u = userById.get(o.userId);
    return toOrder(o, itemsByOrder.get(o.id) ?? [], histByOrder.get(o.id) ?? [], u?.name ?? "", u?.email ?? "");
  });
}
export function toTransaction(t: typeof walletTransactions.$inferSelect, customerName = ""): Transaction {
  return {
    id: t.id, reference: t.reference, customerId: t.userId, customerName,
    type: t.type as Transaction["type"], description: t.description, amount: dollarsFromCents(t.amountCents),
    direction: t.direction as Transaction["direction"], date: t.createdAt.toISOString(),
    status: t.status as Transaction["status"],
    provider: (t.provider === "bachs_hq" ? "Bachs_HQ" : t.provider === "Internal Wallet" || !t.provider ? "Internal Wallet" : t.provider) as Transaction["provider"],
    orderId: t.orderId ?? undefined, paymentId: t.paymentId ?? undefined,
    auditReason: t.auditReason ?? undefined, authorizedBy: t.authorizedBy ?? undefined,
  };
}
export function toPayment(p: typeof payments.$inferSelect, customerName = ""): PaymentRecord {
  return {
    id: p.id, paymentRef: p.paymentRef, providerRef: p.providerChargeId ?? p.providerCheckoutId ?? "",
    customerId: p.userId, customerName, provider: "Bachs_HQ", amount: dollarsFromCents(p.amountCents),
    currency: "USD", status: (p.status === "verified" ? "verified" : p.status === "failed" || p.status === "expired" || p.status === "cancelled" ? "failed" : "pending_verification") as PaymentRecord["status"],
    webhookStatus: (p.webhookStatus === "verified" ? "verified" : p.webhookStatus === "failed" ? "failed" : "awaiting_webhook") as PaymentRecord["webhookStatus"],
    createdAt: p.createdAt.toISOString(), verifiedAt: p.verifiedAt?.toISOString(), failureReason: p.failureReason ?? undefined,
  };
}
export function toInventory(a: typeof inventoryAccounts.$inferSelect, productTitle = "", includeCredentials = false): InventoryAccount {
  let credentials: InventoryAccount["credentials"] = { username: "", loginEmail: "", password: "", originalEmail: "", originalEmailPassword: "", twoFactorBackupCodes: [], recoveryNotes: "" };
  if (includeCredentials) { try { credentials = JSON.parse(decryptSecret(a.credentialsEncrypted)); } catch { credentials = { ...credentials, username: a.handle }; } }
  return {
    id: a.id, productId: a.productId, productTitle, platform: "instagram" as InventoryAccount["platform"],
    handle: a.handle, followersCount: a.followersCount, accountAgeYear: a.accountAgeYear ?? 0,
    country: a.country ?? "", ogeIncluded: a.ogeIncluded,
    status: (["available", "reserved", "sold"].includes(a.status) ? a.status : "available") as InventoryAccount["status"],
    addedAt: a.addedAt.toISOString(), assignedOrderId: a.assignedOrderId ?? undefined, ownerCustomerId: a.ownerUserId ?? undefined,
    specsSummary: a.specsSummary, credentials,
  };
}
export async function adminStats() {
  const db = getDb();
  const [users, verified, pendingV, avail, sold, orderCount, revenue, funding, payOk, payPending] = await Promise.all([
    db.select({ n: count() }).from(userTable),
    db.select({ n: count() }).from(profiles).where(eq(profiles.verificationStatus, "verified")),
    db.select({ n: count() }).from(profiles).where(eq(profiles.verificationStatus, "pending")),
    db.select({ n: count() }).from(inventoryAccounts).where(eq(inventoryAccounts.status, "available")),
    db.select({ n: count() }).from(inventoryAccounts).where(eq(inventoryAccounts.status, "sold")),
    db.select({ n: count() }).from(orders),
    db.select({ n: sum(orders.amountCents) }).from(orders).where(sql`${orders.paymentStatus} IN ('paid','partially_refunded')`),
    db.select({ n: sum(payments.amountCents) }).from(payments).where(eq(payments.status, "verified")),
    db.select({ n: count() }).from(payments).where(eq(payments.status, "verified")),
    db.select({ n: count() }).from(payments).where(eq(payments.status, "pending_verification")),
  ]);
  const monthly = await db.execute(sql`SELECT to_char(date_trunc('month', created_at),'Mon') AS month, SUM(amount_cents)/100.0 AS sales, COUNT(*) AS orders FROM orders WHERE payment_status IN ('paid','partially_refunded') GROUP BY 1, date_trunc('month', created_at) ORDER BY date_trunc('month', created_at) LIMIT 6`) as unknown as Array<{ month: string; sales: string; orders: string }>;
  return {
    registeredUsers: Number(users[0].n), verifiedUsers: Number(verified[0].n), pendingVerification: Number(pendingV[0].n),
    availableAccounts: Number(avail[0].n), soldAccounts: Number(sold[0].n), totalOrders: Number(orderCount[0].n),
    revenueUsd: dollarsFromCents(Number(revenue[0]?.n ?? 0)), walletFundingUsd: dollarsFromCents(Number(funding[0]?.n ?? 0)),
    successfulPayments: Number(payOk[0].n), pendingPayments: Number(payPending[0].n),
    monthlyRevenueSeries: monthly.map((m) => ({ month: m.month, sales: Number(m.sales), deposits: 0, orders: Number(m.orders) })),
  };
}
export async function loadCustomers() {
  const db = getDb();
  const rows = await db.select({ u: userTable, p: profiles, w: wallets }).from(userTable)
    .leftJoin(profiles, eq(profiles.userId, userTable.id)).leftJoin(wallets, eq(wallets.userId, userTable.id)).orderBy(desc(userTable.createdAt)).limit(200);
  if (rows.length === 0) return [];
  // Per-customer totals in two grouped queries (was four queries per customer, up to 800 for 200 customers).
  const userIds = [...new Set(rows.map((r) => r.u.id))];
  const [txAgg, orderAgg] = await Promise.all([
    db.select({
      userId: walletTransactions.userId,
      dep: sql<string | null>`sum(${walletTransactions.amountCents}) filter (where ${walletTransactions.type} = 'wallet_deposit' and ${walletTransactions.direction} = 'credit' and ${walletTransactions.status} = 'successful')`,
      spend: sql<string | null>`sum(${walletTransactions.amountCents}) filter (where ${walletTransactions.type} = 'account_purchase')`,
      last: sql<string | null>`max(created_at)`,
    }).from(walletTransactions).where(inArray(walletTransactions.userId, userIds)).groupBy(walletTransactions.userId),
    db.select({ userId: orders.userId, n: count() }).from(orders).where(inArray(orders.userId, userIds)).groupBy(orders.userId),
  ]);
  const txByUser = new Map(txAgg.map((t) => [t.userId, t]));
  const ordersByUser = new Map(orderAgg.map((o) => [o.userId, Number(o.n)]));
  const out: (Customer & { verificationStatus: string; role: string; emailVerified: boolean })[] = [];
  for (const r of rows) {
    const t = txByUser.get(r.u.id);
    out.push({
      id: r.u.id, name: r.u.name, email: r.u.email, phone: r.p?.phone ?? "", registeredAt: r.u.createdAt.toISOString(),
      walletBalance: dollarsFromCents(r.w?.availableCents ?? 0), totalDeposits: dollarsFromCents(Number(t?.dep ?? 0)),
      totalSpending: dollarsFromCents(Number(t?.spend ?? 0)), totalOrders: ordersByUser.get(r.u.id) ?? 0,
      status: r.p?.verificationStatus === "suspended" ? "suspended" : "active", walletStatus: r.w?.status === "frozen" ? "frozen" : "active",
      lastWalletActivity: t?.last ? new Date(t.last).toISOString() : r.u.createdAt.toISOString(),
      country: r.p?.country ?? "", verificationStatus: r.p?.verificationStatus ?? "unverified", role: "user", emailVerified: r.u.emailVerified,
    });
  }
  return out;
}
/** Staff directory backed by the separate `admins` table (seeded/provisioned
 *  via scripts/seed.ts or POST /api/admin/staff) — never the users table. */
export async function loadStaff(): Promise<StaffMember[]> {
  const db = getDb();
  const rows = await db
    .select()
    .from(adminsTable)
    .orderBy(desc(adminsTable.updatedAt))
    .limit(200);
  return rows.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role === "super_admin" ? "Super Admin" : "Operations Manager",
    permissions:
      u.role === "super_admin"
        ? ["All Permissions", "Wallet Adjustments", "Role Management", "Maintenance"]
        : ["Products", "Inventory", "Orders", "Customers"],
    status: u.disabled ? "cancelled" : "active",
    lastActive: u.updatedAt.toISOString(),
  }));
}

export const toNotification = (n: typeof notifications.$inferSelect): MarketplaceNotification => ({
  id: n.id, audience: n.audience as MarketplaceNotification["audience"], customerId: n.userId ?? undefined,
  type: n.type as MarketplaceNotification["type"], title: n.title, message: n.message,
  createdAt: n.createdAt.toISOString(), read: Boolean(n.readAt), link: n.link ?? undefined,
});
export { auditLogs, platforms, categories };
