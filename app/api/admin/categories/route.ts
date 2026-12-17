import { handler, jsonOk, parseBody } from "@/lib/http";
import { requireAdmin } from "@/lib/auth/guard";
import { categorySchema } from "@/lib/validations";
import { getDb } from "@/lib/db";
import { categories } from "@/lib/db/schema";
import { newId } from "@/lib/crypto";
import { audit } from "@/lib/audit";
export const GET = handler(async () => { await requireAdmin(); return jsonOk(await getDb().select().from(categories)); });
export const POST = handler(async (req: Request) => {
  const admin = await requireAdmin();
  const body = await parseBody(req, categorySchema);
  const id = newId("cat");
  const [row] = await getDb().insert(categories).values({ id, ...body }).returning();
  await audit(admin.id, admin.email, "category.created", "category", id, {});
  return jsonOk(row, 201);
});
