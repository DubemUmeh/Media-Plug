import { handler, jsonOk, notFound } from "@/lib/http";
import { getProductById } from "@/lib/services/marketplace.service";
import { getDb } from "@/lib/db";
import { inventoryAccounts } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth/guard";

export const GET = handler(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  const product = await getProductById(id);
  if (!product || product.status !== "published") {
    // admins may preview drafts
    try { await requireAdmin(); if (!product) throw notFound("Listing"); }
    catch (e) { if ((e as { code?: string }).code === "NOT_FOUND") throw e; throw notFound("Listing"); }
  }
  const db = getDb();
  const units = await db.select({ id: inventoryAccounts.id, handle: inventoryAccounts.handle, followersCount: inventoryAccounts.followersCount, accountAgeYear: inventoryAccounts.accountAgeYear, country: inventoryAccounts.country, ogeIncluded: inventoryAccounts.ogeIncluded, specsSummary: inventoryAccounts.specsSummary, status: inventoryAccounts.status })
    .from(inventoryAccounts).where(and(eq(inventoryAccounts.productId, id), eq(inventoryAccounts.status, "available")));
  // NOTE: handles of AVAILABLE units only; credentials are never exposed here.
  return jsonOk({ product, availableUnits: units });
});
