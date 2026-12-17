import { handler, jsonOk, parseBody } from "@/lib/http";
import { requireAdmin } from "@/lib/auth/guard";
import { productSchema } from "@/lib/validations";
import { getDb } from "@/lib/db";
import { products } from "@/lib/db/schema";
import { centsFromDollars, newId } from "@/lib/crypto";
import { listProducts } from "@/lib/services/marketplace.service";
import { audit } from "@/lib/audit";

export const GET = handler(async (req: Request) => {
  await requireAdmin();
  const url = new URL(req.url);
  const { items, total } = await listProducts({ status: url.searchParams.get("status") ?? "all", page: Number(url.searchParams.get("page") ?? 1), pageSize: Number(url.searchParams.get("pageSize") ?? 100) }, true);
  return jsonOk({ items, total });
});
export const POST = handler(async (req: Request) => {
  const admin = await requireAdmin();
  const body = await parseBody(req, productSchema);
  const db = getDb(); const id = newId("prod");
  const [row] = await db.insert(products).values({
    id, title: body.title, platform: body.platform, categoryId: body.categoryId, description: body.description,
    priceCents: centsFromDollars(body.price), status: body.status ?? "draft", specs: body.specs ?? {}, sellerId: admin.id,
  }).returning();
  await audit(admin.id, admin.email, "product.created", "product", id, { title: body.title });
  return jsonOk(row, 201);
});
