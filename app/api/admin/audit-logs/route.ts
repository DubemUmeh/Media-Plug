import { handler, jsonOk } from "@/lib/http";
import { requireSuperAdmin } from "@/lib/auth/guard";
import { getDb } from "@/lib/db";
import { auditLogs } from "@/lib/db/schema";
import { desc } from "drizzle-orm";
export const GET = handler(async () => { await requireSuperAdmin(); const rows = await getDb().select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(200); return jsonOk(rows); });
