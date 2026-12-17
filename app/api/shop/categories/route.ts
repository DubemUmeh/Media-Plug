import { handler, jsonOk } from "@/lib/http";
import { getDb } from "@/lib/db";
import { categories, products } from "@/lib/db/schema";
import { eq, count } from "drizzle-orm";
export const GET = handler(async () => {
  const db = getDb();
  const cats = await db.select().from(categories).where(eq(categories.active, true));
  const counts = await db.select({ categoryId: products.categoryId, n: count() }).from(products).where(eq(products.status, "published")).groupBy(products.categoryId);
  const m = new Map(counts.map((c) => [c.categoryId, Number(c.n)]));
  return jsonOk(cats.map((c) => ({ id: c.id, name: c.name, slug: c.slug, description: c.description, active: c.active, productCount: m.get(c.id) ?? 0 })));
});
