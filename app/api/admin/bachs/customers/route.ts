import { handler, jsonOk, paginationParams } from "@/lib/http";
import { requireAdmin } from "@/lib/auth/guard";
import { listBachsCustomers } from "@/lib/payments/bachs-admin";


/** Bachs customer records (read-only; email changes happen in the Bachs dashboard). */
export const GET = handler(async (req: Request) => {
  await requireAdmin();
  const url = new URL(req.url);
  const { pageSize, offset } = paginationParams(url, 100);
  const search = url.searchParams.get("search")?.slice(0, 120) || undefined;
  const res = await listBachsCustomers({ limit: pageSize, offset, search });
  return jsonOk({ items: res.items, total: res.pagination.total, hasMore: res.pagination.has_more });
});
