import { handler, jsonOk, parseBody, forbidden, notFound, conflict } from "@/lib/http";
import { requireAuth, isAdminRole } from "@/lib/auth/guard";
import { messageSendSchema } from "@/lib/validations";
import { getDb } from "@/lib/db";
import { messages, orders } from "@/lib/db/schema";
import { eq, asc, desc } from "drizzle-orm";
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

async function loadAuthorizedOrder(orderId: string, userId: string, isAdmin: boolean) {
  const db = getDb();
  const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
  if (!order) throw notFound("Order");
  if (!isAdmin && order.userId !== userId) throw forbidden("This order does not belong to you.");
  return order;
}

export const GET = handler(async (req: Request) => {
  const user = await requireAuth();
  const isAdmin = isAdminRole(user.role);
  const db = getDb();
  const orderId = new URL(req.url).searchParams.get("orderId");

  if (orderId) {
    await loadAuthorizedOrder(orderId, user.id, isAdmin);
    const rows = await db
      .select()
      .from(messages)
      .where(eq(messages.orderId, orderId))
      .orderBy(asc(messages.createdAt));
    return jsonOk(rows.map(toMessage));
  }

  // Thread list: paid orders (admins see all, customers see their own).
  const orderRows = isAdmin
    ? await db.select().from(orders).orderBy(desc(orders.createdAt)).limit(100)
    : await db.select().from(orders).where(eq(orders.userId, user.id)).orderBy(desc(orders.createdAt)).limit(100);
  const paid = orderRows.filter((o) => o.paymentStatus === "paid");
  const threads = [];
  for (const order of paid) {
    const rows = await db
      .select()
      .from(messages)
      .where(eq(messages.orderId, order.id))
      .orderBy(desc(messages.createdAt))
      .limit(1);
    threads.push({
      orderId: order.id,
      reference: order.reference,
      lastMessage: rows[0] ? toMessage(rows[0]) : null,
    });
  }
  return jsonOk({ threads });
});

export const POST = handler(async (req: Request) => {
  const user = await requireAuth();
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
  return jsonOk(toMessage(row), 201);
});
