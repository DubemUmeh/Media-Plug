import { handler, jsonOk, pageMeta, paginationParams } from "@/lib/http";
import { shopQuery } from "@/lib/validations";
import { listProducts } from "@/lib/services/marketplace.service";
import { centsFromDollars } from "@/lib/crypto";
import { requireAuth, isAdminRole } from "@/lib/auth/guard";

export const GET = handler(async (req: Request) => {
  const url = new URL(req.url);
  const q = shopQuery.parse(Object.fromEntries(url.searchParams));
  const user = await getSessionOptional();
  const includeAdmin = user ? isAdminRole(user.role) && q.status !== "published" : false;
  const { items, total } = await listProducts({
    q: q.q, platform: q.platform, categoryId: q.categoryId, status: includeAdmin ? q.status : "published",
    minPriceCents: q.minPrice !== undefined ? centsFromDollars(q.minPrice) : undefined,
    maxPriceCents: q.maxPrice !== undefined ? centsFromDollars(q.maxPrice) : undefined,
    minFollowers: q.minFollowers, sort: q.sort, page: q.page, pageSize: q.pageSize,
  }, includeAdmin);
  return jsonOk({ items, meta: pageMeta(total, q.page, q.pageSize) });
});
async function getSessionOptional() { try { return await requireAuth(); } catch { return null; } }
void paginationParams;
