import { handler, jsonOk, parseBody, forbidden, notFound, conflict, unauthenticated } from "@/lib/http";
import { getAreaActor, isAdminRole } from "@/lib/auth/guard";
import type { AuthUser } from "@/lib/db/types";
import { messageSendSchema } from "@/lib/validations";
import { notify } from "@/lib/audit";
import { publishMessageEvent } from "@/lib/messages/events";
import { getDb } from "@/lib/db";
import { messages, orders } from "@/lib/db/schema";
import { eq, asc, desc, and, isNull, inArray } from "drizzle-orm";
import { encryptSecret, decryptSecret, newId } from "@/lib/crypto";
import type { DbMessage } from "@/lib/db/types";
import type { OrderMessage } from "@/lib/marketplace/types";

/** Credential bodies are stored AES-256-GCM encrypted (lib/crypto v1 format). */
function toMessage(row: DbMessage): OrderMessage {
  let body = row.body;
  if (row.isCredentials) {
    try {
      body = decryptSecret(row.body);
    } catch {
      body = "[encrypted login details]";
    }
  }
  return {
    id: row.id,
    orderId: row.orderId,
    senderId: row.senderId,
    senderRole: row.senderRole as OrderMessage["senderRole"],
    body,
    isCredentials: row.isCredentials,
    createdAt: row.createdAt.toISOString(),
  };
}

async function resolveActor(req: Request): Promise<AuthUser> {
  const user = await getAreaActor(req);
  if (!user) throw unauthenticated();
  return user;
}

async function loadAuthorizedOrder(orderId: string, userId: string, isAdmin: boolean) {
  const db = getDb();
  const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
  if (!order) throw notFound("Order");
  if (!isAdmin && order.userId !== userId) throw forbidden("This order does not belong to you.");
  return order;
}

/** Column the viewer's side uses for hide-for-me deletions. */
const deletedCol = (isAdmin: boolean) =>
  isAdmin ? messages.deletedByAdminAt : messages.deletedByCustomerAt;
/** Column the viewer's side uses for read tracking. */
const readCol = (isAdmin: boolean) =>
  isAdmin ? messages.readByAdminAt : messages.readByCustomerAt;
/** sender_role values authored by the OTHER side (unread for the viewer). */
const otherSideRoles = (isAdmin: boolean) =>
  isAdmin ? (["customer"] as const) : (["admin", "super_admin"] as const);

/**
 * Unread counts per order for the viewer: messages from the other side that
 * the viewer has neither read nor deleted (for themselves). Scoped to the
 * given (authorized, paid) order ids.
 */
async function unreadCountsByOrder(
  orderIds: string[],
  isAdmin: boolean
): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  if (orderIds.length === 0) return counts;
  const db = getDb();
  const rows = await db
    .select({ orderId: messages.orderId })
    .from(messages)
    .where(
      and(
        inArray(messages.orderId, orderIds),
        inArray(messages.senderRole, [...otherSideRoles(isAdmin)]),
        isNull(readCol(isAdmin)),
        isNull(deletedCol(isAdmin))
      )
    );
  for (const r of rows) counts.set(r.orderId, (counts.get(r.orderId) ?? 0) + 1);
  return counts;
}

/** Paid orders the viewer may see threads for (admins: all, customers: own). */
async function loadPaidOrders(user: AuthUser, isAdmin: boolean) {
  const db = getDb();
  const orderRows = isAdmin
    ? await db.select().from(orders).orderBy(desc(orders.createdAt)).limit(100)
    : await db.select().from(orders).where(eq(orders.userId, user.id)).orderBy(desc(orders.createdAt)).limit(100);
  return orderRows.filter((o) => o.paymentStatus === "paid");
}

export const GET = handler(async (req: Request) => {
  const user = await resolveActor(req);
  const isAdmin = isAdminRole(user.role);
  const db = getDb();
  const params = new URL(req.url).searchParams;
  const orderId = params.get("orderId");

  if (orderId) {
    await loadAuthorizedOrder(orderId, user.id, isAdmin);
    const rows = await db
      .select()
      .from(messages)
      .where(and(eq(messages.orderId, orderId), isNull(deletedCol(isAdmin))))
      .orderBy(asc(messages.createdAt));
    // Viewing a thread marks the other side's messages read for the viewer.
    await db
      .update(messages)
      .set(isAdmin ? { readByAdminAt: new Date() } : { readByCustomerAt: new Date() })
      .where(
        and(
          eq(messages.orderId, orderId),
          inArray(messages.senderRole, [...otherSideRoles(isAdmin)]),
          isNull(readCol(isAdmin)),
          isNull(deletedCol(isAdmin))
        )
      );
    return jsonOk(rows.map(toMessage));
  }

  const paid = await loadPaidOrders(user, isAdmin);

  // Unread summary for sidebar badges: { total, byOrder }
  if (params.get("unread") === "1") {
    const counts = await unreadCountsByOrder(paid.map((o) => o.id), isAdmin);
    const byOrder = Object.fromEntries(counts);
    return jsonOk({ total: [...counts.values()].reduce((a, b) => a + b, 0), byOrder });
  }

  // Thread list with per-order unread counts.
  const counts = await unreadCountsByOrder(paid.map((o) => o.id), isAdmin);
  const threads = [];
  for (const order of paid) {
    const rows = await db
      .select()
      .from(messages)
      .where(and(eq(messages.orderId, order.id), isNull(deletedCol(isAdmin))))
      .orderBy(desc(messages.createdAt))
      .limit(1);
    threads.push({
      orderId: order.id,
      reference: order.reference,
      lastMessage: rows[0] ? toMessage(rows[0]) : null,
      unreadCount: counts.get(order.id) ?? 0,
    });
  }
  return jsonOk({ threads });
});

export const POST = handler(async (req: Request) => {
  const user = await resolveActor(req);
  const isAdmin = isAdminRole(user.role);
  const body = await parseBody(req, messageSendSchema);
  if (body.isCredentials && !isAdmin) {
    throw forbidden("Only admins can send login details.");
  }
  const order = await loadAuthorizedOrder(body.orderId, user.id, isAdmin);
  if (body.isCredentials && order.paymentStatus !== "paid") {
    throw conflict("Login details can only be sent after the order is paid.");
  }
  const db = getDb();
  const [row] = await db
    .insert(messages)
    .values({
      id: newId("msg"),
      orderId: body.orderId,
      senderId: user.id,
      senderRole: user.role === "user" ? "customer" : user.role,
      body: body.isCredentials ? encryptSecret(body.body) : body.body,
      isCredentials: body.isCredentials,
    })
    .returning();
  // Bell notification for the other side. Never copy credential plaintext
  // into a notification — those stay only in the (encrypted) thread.
  const preview = body.isCredentials
    ? "Login details were sent for this order. Open the message thread to view them."
    : body.body.length > 120
      ? `${body.body.slice(0, 120)}…`
      : body.body;
  if (isAdmin) {
    await notify({
      audience: "customer",
      userId: order.userId,
      type: "message",
      title: `New message — ${order.reference}`,
      message: preview,
      link: `/dashboard/messages?order=${order.id}`,
    });
  } else {
    await notify({
      audience: "admin",
      type: "message",
      title: `New message — ${order.reference}`,
      message: preview,
      link: `/admin/messages?order=${order.id}`,
    });
  }
  // Real-time push to the other party's open sessions (SSE stream).
  publishMessageEvent({
    orderId: order.id,
    recipientUserId: isAdmin ? order.userId : null,
    message: toMessage(row),
  });
  return jsonOk(toMessage(row), 201);
});

/**
 * Delete the whole conversation thread for an order — for the acting side
 * only. Sets only that side's deleted timestamp on every message in the
 * thread, so the other party still sees the full conversation. Messages
 * sent afterwards start a fresh thread for the deleter (their deleted
 * timestamps are null) while the other side sees one continuous thread.
 */
export const DELETE = handler(async (req: Request) => {
  const user = await resolveActor(req);
  const isAdmin = isAdminRole(user.role);
  const orderId = new URL(req.url).searchParams.get("orderId");
  if (!orderId) throw notFound("Conversation");
  await loadAuthorizedOrder(orderId, user.id, isAdmin);
  const db = getDb();
  const deleted = await db
    .update(messages)
    .set(isAdmin ? { deletedByAdminAt: new Date() } : { deletedByCustomerAt: new Date() })
    .where(and(eq(messages.orderId, orderId), isNull(deletedCol(isAdmin))))
    .returning({ id: messages.id });
  return jsonOk({ ok: true, orderId, deletedCount: deleted.length });
});
