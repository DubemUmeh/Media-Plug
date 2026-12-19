import { handler, jsonOk, paginationParams } from "@/lib/http";
import { requireAdmin } from "@/lib/auth/guard";
import { listBachsSubscriptions } from "@/lib/payments/bachs-admin";


/** Bachs subscriptions, paginated. */
export const GET = handler(async (req: Request) => {
  await requireAdmin();
  const url = new URL(req.url);
  const { pageSize, offset } = paginationParams(url, 100);
  const status = url.searchParams.get("status") ?? undefined;
  const res = await listBachsSubscriptions({ limit: pageSize, offset, status });
  return jsonOk(res);
});
