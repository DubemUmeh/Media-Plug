import { handler, jsonOk } from "@/lib/http";
import { requireAdmin } from "@/lib/auth/guard";
import { loadOrders } from "@/lib/services/marketplace.service";
export const GET = handler(async () => { await requireAdmin(); return jsonOk(await loadOrders(undefined, 200)); });
