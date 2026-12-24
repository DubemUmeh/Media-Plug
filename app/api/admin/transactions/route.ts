import { handler, jsonOk } from "@/lib/http";
import { requireAdmin } from "@/lib/auth/guard";
import { getDb } from "@/lib/db";
import { walletTransactions, user as userTable } from "@/lib/db/schema";
import { desc, inArray } from "drizzle-orm";
import { toTransaction } from "@/lib/services/marketplace.service";
export const GET = handler(async () => {
  await requireAdmin();
  const db = getDb();
  const rows = await db.select().from(walletTransactions).orderBy(desc(walletTransactions.createdAt)).limit(200);
  if (rows.length === 0) return jsonOk([]);
  // One lookup for all customer names instead of one query per transaction (N+1).
  const users = await db.select({ id: userTable.id, name: userTable.name }).from(userTable).where(inArray(userTable.id, [...new Set(rows.map((t) => t.userId))]));
  const nameById = new Map(users.map((u) => [u.id, u.name]));
  return jsonOk(rows.map((t) => toTransaction(t, nameById.get(t.userId) ?? "")));
});
