import { handler, jsonOk, parseBody, notFound, conflict } from "@/lib/http";
import { requireAdmin } from "@/lib/auth/guard";
import { productSchema } from "@/lib/validations";
import { getDb } from "@/lib/db";
import { products, orderItems } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { centsFromDollars } from "@/lib/crypto";
import { audit } from "@/lib/audit";

export const PATCH = handler(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const admin = await requireAdmin();
  const { id } = await ctx.params;
  const body = await parseBody(req, productSchema.partial());
  const db = getDb();
  const patch: Record<string, unknown> = { updatedAt: new Date() };
  if (body.title) patch.title = body.title;
  if (body.platform) patch.platform = body.platform;
  if (body.categoryId) patch.categoryId = body.categoryId;
  if (body.description !== undefined) patch.description = body.description;
  if (body.price !== undefined) patch.priceCents = centsFromDollars(body.price);
  if (body.status) patch.status = body.status;
  if (body.specs) patch.specs = body.specs;
  const [row] = await db.update(products).set(patch).where(eq(products.id, id)).returning();
  if (!row) throw notFound("Product");
  await audit(admin.id, admin.email, "product.updated", "product", id, { status: body.status });
  return jsonOk(row);
});
export const DELETE = handler(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const admin = await requireAdmin();
  const { id } = await ctx.params;
  const db = getDb();
  const [linked] = await db.select({ id: orderItems.id }).from(orderItems).where(eq(orderItems.productId, id)).limit(1);
  if (linked) throw conflict("Cannot delete a product with existing orders. Unpublish (suspend) it instead.", "HAS_ORDERS");
  const [row] = await db.delete(products).where(eq(products.id, id)).returning();
  if (!row) throw notFound("Product");
  await audit(admin.id, admin.email, "product.deleted", "product", id, {});
  return jsonOk({ ok: true });
});
