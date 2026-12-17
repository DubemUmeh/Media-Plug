import "server-only";
import { getDb } from "@/lib/db";
import { auditLogs, notifications } from "@/lib/db/schema";
import { randomBytes } from "node:crypto";

const id = () => `aud_${randomBytes(9).toString("hex")}`;
/** Append-only audit trail. Never include passwords, tokens, secrets, or identity documents. */
export async function audit(actorId: string | null, actorEmail: string | null, action: string, resourceType?: string, resourceId?: string, metadata?: Record<string, unknown>, outcome = "success") {
  try {
    await getDb().insert(auditLogs).values({ id: id(), actorId, actorEmail, action, resourceType, resourceId, metadata: metadata ?? {}, outcome });
  } catch (e) { console.error("[audit] failed", action, e); }
}
export async function notify(opts: { audience: "customer" | "admin" | "all"; userId?: string | null; type: string; title: string; message: string; link?: string }) {
  try {
    await getDb().insert(notifications).values({
      id: `notif_${randomBytes(9).toString("hex")}`, audience: opts.audience, userId: opts.userId ?? null,
      type: opts.type, title: opts.title, message: opts.message, link: opts.link ?? null,
    });
  } catch (e) { console.error("[notify] failed", e); }
}
