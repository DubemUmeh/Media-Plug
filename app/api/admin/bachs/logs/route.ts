import { handler, jsonOk, paginationParams } from "@/lib/http";
import { requireAdmin } from "@/lib/auth/guard";
import { listBachsRequestLogs } from "@/lib/payments/bachs-admin";


/** Bachs-provided API request logs (method, path, status, duration, request id) for the merchant key. */
export const GET = handler(async (req: Request) => {
  await requireAdmin();
  const url = new URL(req.url);
  const { pageSize, offset } = paginationParams(url, 100);
  const res = await listBachsRequestLogs({ limit: pageSize, offset });
  return jsonOk(res);
});
