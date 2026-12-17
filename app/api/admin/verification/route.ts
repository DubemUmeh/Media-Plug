import { handler, jsonOk } from "@/lib/http";
import { requireAdmin } from "@/lib/auth/guard";
import { getDb } from "@/lib/db";
import { verificationSubmissions, user as userTable } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";
export const GET = handler(async () => {
  await requireAdmin();
  const db = getDb();
  const rows = await db.select().from(verificationSubmissions).orderBy(desc(verificationSubmissions.createdAt)).limit(100);
  const out = [];
  for (const r of rows) {
    const [u] = await db.select({ email: userTable.email, name: userTable.name }).from(userTable).where(eq(userTable.id, r.userId));
    out.push({ ...r, userEmail: u?.email, userName: u?.name, documentReference: undefined }); // never expose doc key to broad admin list rendering beyond review detail
  }
  return jsonOk(out);
});
