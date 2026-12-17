import { handler, jsonOk, parseBody } from "@/lib/http";
import { requireAdmin, requireSuperAdmin } from "@/lib/auth/guard";
import { walletAdjustSchema } from "@/lib/validations";
import { adminAdjust } from "@/lib/wallet/wallet.service";
import { centsFromDollars } from "@/lib/crypto";
import { getDb } from "@/lib/db";
import { wallets, user as userTable } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { dollarsFromCents } from "@/lib/crypto";

export const GET = handler(async () => {
  await requireAdmin();
  const db = getDb();
  const rows = await db.select({ w: wallets, u: userTable }).from(wallets).leftJoin(userTable, eq(userTable.id, wallets.userId)).limit(200);
  return jsonOk(rows.map((r) => ({ id: r.w.id, customerId: r.w.userId, customerName: r.u?.name ?? "", customerEmail: r.u?.email ?? "", balance: dollarsFromCents(r.w.availableCents), pending: dollarsFromCents(r.w.pendingCents), status: r.w.status, currency: r.w.currency })));
});
export const POST = handler(async (req: Request) => {
  const admin = await requireSuperAdmin();
  const body = await parseBody(req, walletAdjustSchema);
  const txn = await adminAdjust(admin, { userId: body.userId, amountCents: centsFromDollars(body.amount), direction: body.direction, reason: body.reason, idempotencyKey: body.idempotencyKey });
  return jsonOk({ transactionId: txn.id, reference: txn.reference }, 201);
});
