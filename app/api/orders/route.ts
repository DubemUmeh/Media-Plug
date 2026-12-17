import { handler, jsonOk, parseBody } from "@/lib/http";
import { requireAuth, requireVerified } from "@/lib/auth/guard";
import { singlePurchaseSchema } from "@/lib/validations";
import { checkoutWithWallet } from "@/lib/services/checkout.service";
import { loadOrders } from "@/lib/services/marketplace.service";
import { eq } from "drizzle-orm";
import { orders as ordersTable } from "@/lib/db/schema";
import { rateLimit, clientIp } from "@/lib/rate-limit";

export const GET = handler(async () => {
  const user = await requireAuth();
  return jsonOk(await loadOrders(eq(ordersTable.userId, user.id)));
});
export const POST = handler(async (req: Request) => {
  const user = await requireVerified(await requireAuth());
  rateLimit(`checkout:${user.id}`, 20, 60_000); rateLimit(`orders:ip:${clientIp(req)}`, 60, 60_000);
  const body = await parseBody(req, singlePurchaseSchema);
  const result = await checkoutWithWallet(user, [{ productId: body.productId, quantity: 1 }], body.idempotencyKey);
  return jsonOk({ orderId: result.orders[0]?.id, orders: result.orders }, 201);
});
