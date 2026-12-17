import { handler, jsonOk, parseBody } from "@/lib/http";
import { requireAuth, isAdminRole } from "@/lib/auth/guard";
import { notificationReadSchema } from "@/lib/validations";
import { getDb } from "@/lib/db";
import { notifications } from "@/lib/db/schema";
import { eq, and, or, desc, isNull } from "drizzle-orm";
import { toNotification } from "@/lib/services/marketplace.service";

export const GET = handler(async () => {
  const user = await requireAuth();
  const db = getDb();
  const aud = isAdminRole(user.role) ? or(eq(notifications.userId, user.id), eq(notifications.audience, "admin"), eq(notifications.audience, "all")) : or(eq(notifications.userId, user.id), eq(notifications.audience, "customer"), eq(notifications.audience, "all"));
  const rows = await db.select().from(notifications).where(aud).orderBy(desc(notifications.createdAt)).limit(100);
  return jsonOk(rows.map(toNotification));
});
export const PATCH = handler(async (req: Request) => {
  const user = await requireAuth();
  const body = await parseBody(req, notificationReadSchema);
  const db = getDb();
  if (body.all) {
    await db.update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.userId, user.id), isNull(notifications.readAt)));
  } else if (body.id) {
    // ownership/idempotency: only own notifications (admin announcements are shared rows; marking read is per-user best-effort via userId match)
    await db.update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.id, body.id), eq(notifications.userId, user.id)));
  }
  return jsonOk({ ok: true });
});
