import { handler, jsonOk, parseBody, notFound } from "@/lib/http";
import { requireAdmin } from "@/lib/auth/guard";
import { orderStatusSchema } from "@/lib/validations";
import { getDb } from "@/lib/db";
import { orders, orderStatusHistory } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { newId } from "@/lib/crypto";
import { audit, notify } from "@/lib/audit";
import { refundOrder } from "@/lib/services/checkout.service";
import { z } from "zod";

export const PATCH = handler(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const admin = await requireAdmin();
  const { id } = await ctx.params;
  const body = await parseBody(req, orderStatusSchema);
  const db = getDb();
  const [row] = await db.select().from(orders).where(eq(orders.id, id));
  if (!row) throw notFound("Order");
  const deliveredAt = body.deliveryStatus === "delivered" ? new Date() : row.deliveredAt;
  await db.update(orders).set({ orderStatus: body.orderStatus, deliveryStatus: body.deliveryStatus ?? row.deliveryStatus, deliveredAt, notes: body.note ?? row.notes }).where(eq(orders.id, id));
  await db.insert(orderStatusHistory).values({ id: newId("tl"), orderId: id, title: `Order ${body.orderStatus.toUpperCase()}`, description: body.note ?? "Updated by administrator.", orderStatus: body.orderStatus, deliveryStatus: body.deliveryStatus, actorId: admin.id });
  await audit(admin.id, admin.email, "order.status_updated", "order", id, { orderStatus: body.orderStatus });
  await notify({ audience: "customer", userId: row.userId, type: "order", title: `Order update — ${row.reference}`, message: body.note ?? `Your order is now ${body.orderStatus}.`, link: `/dashboard/orders/${id}` });
  return jsonOk({ ok: true });
});
export const POST = handler(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  // refund action: POST {amount?, reason, idempotencyKey}
  const admin = await requireAdmin();
  const { id } = await ctx.params;
  const body = await parseBody(req, z.object({ amount: z.number().positive().optional(), reason: z.string().min(3), idempotencyKey: z.string().min(8) }));
  const refund = await refundOrder(admin, id, body.reason, body.idempotencyKey, body.amount !== undefined ? Math.round(body.amount * 100) : undefined);
  return jsonOk({ refund }, 201);
});
