import { handler, jsonOk, notFound, paginationParams } from "@/lib/http";
import { requireAdmin } from "@/lib/auth/guard";
import { getBachsPayment, listBachsPayments } from "@/lib/payments/bachs-admin";


/** Bachs payments (the merchant's incoming transactions), paginated. */
export const GET = handler(async (req: Request) => {
  await requireAdmin();
  const url = new URL(req.url);
  const { pageSize, offset } = paginationParams(url, 100);
  const status = url.searchParams.get("status") ?? undefined;
  const id = url.searchParams.get("id");
  if (id) {
    try { return jsonOk({ payment: await getBachsPayment(id) }); } catch { throw notFound("Bachs payment"); }
  }
  const res = await listBachsPayments({ limit: pageSize, offset, status });
  return jsonOk(res);
});
