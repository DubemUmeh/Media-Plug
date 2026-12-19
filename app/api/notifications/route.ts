import { handler, jsonOk, parseBody, unauthenticated } from "@/lib/http";
import { getAreaActor, isAdminRole } from "@/lib/auth/guard";
import { notificationReadSchema } from "@/lib/validations";
import { getDb } from "@/lib/db";
import { notifications } from "@/lib/db/schema";
import { eq, and, or, desc, isNull } from "drizzle-orm";
import { toNotification } from "@/lib/services/marketplace.service";

export const GET = handler(async (req: Request) => {
  // Dual-domain: admins read from the admin session, customers from theirs.
  // Previously this used the customer session only, so the admin bell never
  // received real admin events (it fell back to demo data).
  const user = (await getAreaActor(req)) ?? (() => { throw unauthenticated(); })();
  const db = getDb();
  const aud = isAdminRole(user.role)
    ? or(eq(notifications.userId, user.id), eq(notifications.audience, "admin"), eq(notifications.audience, "all"))
    : or(eq(notifications.userId, user.id), eq(notifications.audience, "customer"), eq(notifications.audience, "all"));
  const rows = await db.select().from(notifications).where(aud).orderBy(desc(notifications.createdAt)).limit(100);
  return jsonOk(rows.map(toNotification));
});

export const PATCH = handler(async (req: Request) => {
  const user = (await getAreaActor(req)) ?? (() => { throw unauthenticated(); })();
  const isAdmin = isAdminRole(user.role);
  const body = await parseBody(req, notificationReadSchema);
  const db = getDb();
  if (body.all) {
    // Admin announcements are shared rows (user_id null): an admin marking
    // all read clears the shared admin/all rows for the whole admin team.
    // Customers only ever clear their own rows.
    const scope = isAdmin
      ? or(eq(notifications.userId, user.id), eq(notifications.audience, "admin"), eq(notifications.audience, "all"))
      : eq(notifications.userId, user.id);
    await db.update(notifications).set({ readAt: new Date() }).where(and(scope, isNull(notifications.readAt)));
  } else if (body.id) {
    const scope = isAdmin
      ? or(eq(notifications.userId, user.id), eq(notifications.audience, "admin"), eq(notifications.audience, "all"))
      : eq(notifications.userId, user.id);
    await db.update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.id, body.id), scope));
  }
  return jsonOk({ ok: true });
});
