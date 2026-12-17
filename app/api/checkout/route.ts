import { handler, jsonOk, parseBody } from "@/lib/http";
import { requireAuth, requireVerified } from "@/lib/auth/guard";
import { checkoutSchema } from "@/lib/validations";
import { checkoutWithWallet } from "@/lib/services/checkout.service";
import { rateLimit, clientIp } from "@/lib/rate-limit";

export const POST = handler(async (req: Request) => {
  const user = await requireVerified(await requireAuth());
  rateLimit(`checkout:${user.id}`, 20, 60_000); rateLimit(`checkout:ip:${clientIp(req)}`, 60, 60_000);
  const body = await parseBody(req, checkoutSchema);
  const result = await checkoutWithWallet(user, body.items, body.idempotencyKey);
  return jsonOk({ orderIds: result.orders.map((o) => o.id), orders: result.orders, replay: result.replay }, result.replay ? 200 : 201);
});
