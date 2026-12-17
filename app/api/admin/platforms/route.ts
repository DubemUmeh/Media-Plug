import { handler, jsonOk, parseBody, notFound } from "@/lib/http";
import { requireAdmin } from "@/lib/auth/guard";
import { getDb } from "@/lib/db";
import { platforms } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { audit } from "@/lib/audit";
export const GET = handler(async () => { await requireAdmin(); return jsonOk(await getDb().select().from(platforms)); });
export const PATCH = handler(async (req: Request) => {
  const admin = await requireAdmin();
  const body = await parseBody(req, z.object({ id: z.string().min(1), active: z.boolean() }));
  const [row] = await getDb().update(platforms).set({ active: body.active }).where(eq(platforms.id, body.id)).returning();
  if (!row) throw notFound("Platform");
  await audit(admin.id, admin.email, "platform.toggled", "platform", body.id, { active: body.active });
  return jsonOk(row);
});
