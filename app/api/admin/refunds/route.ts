import { handler, jsonOk, parseBody } from "@/lib/http";
import { requireSuperAdmin } from "@/lib/auth/guard";
import { refundSchema } from "@/lib/validations";
import { refundOrder } from "@/lib/services/checkout.service";
import { centsFromDollars } from "@/lib/crypto";
export const POST = handler(async (req: Request) => {
  const admin = await requireSuperAdmin();
  const body = await parseBody(req, refundSchema);
  const refund = await refundOrder(admin, body.orderId, body.reason, body.idempotencyKey, body.amount !== undefined ? centsFromDollars(body.amount) : undefined);
  return jsonOk({ refund }, 201);
});
