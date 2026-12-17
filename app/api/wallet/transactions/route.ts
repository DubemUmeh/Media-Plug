import { handler, jsonOk, pageMeta, paginationParams } from "@/lib/http";
import { requireAuth } from "@/lib/auth/guard";
import { getDb } from "@/lib/db";
import { walletTransactions } from "@/lib/db/schema";
import { eq, desc, count } from "drizzle-orm";
import { toTransaction } from "@/lib/services/marketplace.service";
export const GET = handler(async (req: Request) => {
  const user = await requireAuth();
  const { page, pageSize, offset } = paginationParams(new URL(req.url));
  const db = getDb();
  const [rows, total] = await Promise.all([
    db.select().from(walletTransactions).where(eq(walletTransactions.userId, user.id)).orderBy(desc(walletTransactions.createdAt)).limit(pageSize).offset(offset),
    db.select({ n: count() }).from(walletTransactions).where(eq(walletTransactions.userId, user.id)),
  ]);
  return jsonOk({ items: rows.map((t) => toTransaction(t)), meta: pageMeta(Number(total[0].n), page, pageSize) });
});
