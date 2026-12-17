import { handler, jsonOk } from "@/lib/http";
import { requireAdmin } from "@/lib/auth/guard";
import { loadCustomers } from "@/lib/services/marketplace.service";
export const GET = handler(async (req: Request) => {
  await requireAdmin();
  const q = (new URL(req.url).searchParams.get("q") ?? "").toLowerCase();
  const all = await loadCustomers();
  return jsonOk(q ? all.filter((c) => c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q)) : all);
});
