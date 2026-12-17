import { handler, jsonOk } from "@/lib/http";
import { requireAdmin } from "@/lib/auth/guard";
import { getDb } from "@/lib/db";
import { payments, user as userTable } from "@/lib/db/schema";
import { desc, eq } from "drizzle-orm";
import { toPayment } from "@/lib/services/marketplace.service";
export const GET = handler(async () => {
  await requireAdmin();
  const db = getDb();
  const rows = await db.select().from(payments).orderBy(desc(payments.createdAt)).limit(200);
  const out = [];
  for (const p of rows) { const [u] = await db.select({ name: userTable.name }).from(userTable).where(eq(userTable.id, p.userId)); out.push(toPayment(p, u?.name ?? "")); }
  return jsonOk(out);
});
