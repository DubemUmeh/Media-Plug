import { handler, jsonOk } from "@/lib/http";
import { requireAdmin } from "@/lib/auth/guard";
import { getDb } from "@/lib/db";
import { walletTransactions, user as userTable } from "@/lib/db/schema";
import { desc, eq } from "drizzle-orm";
import { toTransaction } from "@/lib/services/marketplace.service";
export const GET = handler(async () => {
  await requireAdmin();
  const db = getDb();
  const rows = await db.select().from(walletTransactions).orderBy(desc(walletTransactions.createdAt)).limit(200);
  const out = [];
  for (const t of rows) { const [u] = await db.select({ name: userTable.name }).from(userTable).where(eq(userTable.id, t.userId)); out.push(toTransaction(t, u?.name ?? "")); }
  return jsonOk(out);
});
