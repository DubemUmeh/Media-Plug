import { handler, jsonOk, notFound, forbidden } from "@/lib/http";
import { requireAuth, isAdminRole } from "@/lib/auth/guard";
import { getDb } from "@/lib/db";
import { orders as ordersTable, orderItems, inventoryAccounts } from "@/lib/db/schema";
import { eq, or } from "drizzle-orm";
import { decryptSecret } from "@/lib/crypto";
import { loadOrders } from "@/lib/services/marketplace.service";

/** Order detail. Credentials only when delivered AND requester is buyer or admin. */
export const GET = handler(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  const user = await requireAuth();
  const db = getDb();
  const [row] = await db.select().from(ordersTable).where(or(eq(ordersTable.id, id), eq(ordersTable.reference, id))).limit(1);
  if (!row) throw notFound("Order");
  const isOwner = row.userId === user.id;
  if (!isOwner && !isAdminRole(user.role)) throw forbidden("You do not own this order.");
  const [mapped] = await loadOrders(eq(ordersTable.id, row.id));
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, row.id));
  const credentials = [];
  if (row.deliveryStatus === "delivered" || isAdminRole(user.role)) {
    for (const i of items) {
      if (!i.inventoryAccountId) continue;
      const [inv] = await db.select().from(inventoryAccounts).where(eq(inventoryAccounts.id, i.inventoryAccountId));
      if (!inv) continue;
      try { credentials.push({ inventoryId: inv.id, handle: inv.handle, credentials: JSON.parse(decryptSecret(inv.credentialsEncrypted)) }); } catch { /* skip undecryptable */ }
    }
  }
  return jsonOk({ order: mapped, credentials });
});
