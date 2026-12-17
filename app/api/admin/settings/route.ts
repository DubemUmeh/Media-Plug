import { handler, jsonOk, parseBody } from "@/lib/http";
import { requireAdmin, requireSuperAdmin } from "@/lib/auth/guard";
import { getDb } from "@/lib/db";
import { platformSettings } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { INITIAL_SETTINGS } from "@/lib/marketplace/data";
import { audit } from "@/lib/audit";

export const GET = handler(async () => {
  await requireAdmin();
  const db = getDb();
  const [row] = await db.select().from(platformSettings).where(eq(platformSettings.key, "platform")).limit(1).catch(() => [undefined] as never[]);
  const stored = (row?.value ?? {}) as Record<string, unknown>;
  return jsonOk({ ...INITIAL_SETTINGS, ...(stored as object) });
});
const ALLOWED_KEYS = new Set(["general", "payments", "notifications", "maintenance"]);
export const PATCH = handler(async (req: Request) => {
  const admin = await requireSuperAdmin();
  const raw = await parseBody(req, z.record(z.string(), z.unknown()));
  // Mass-assignment guard: only known settings sections, and never secret keys (secrets live in env only).
  const SECRET_KEY = /secret|password|api[_-]?key|token/i;
  const body: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (!ALLOWED_KEYS.has(k)) continue;
    if (v && typeof v === "object") {
      body[k] = Object.fromEntries(Object.entries(v as Record<string, unknown>).filter(([sk]) => !SECRET_KEY.test(sk)));
    }
  }
  const db = getDb();
  await db.insert(platformSettings).values({ key: "platform", value: body as Record<string, unknown> }).onConflictDoUpdate({ target: platformSettings.key, set: { value: body as Record<string, unknown>, updatedAt: new Date() } });
  await audit(admin.id, admin.email, "settings.updated", "platform_settings", "platform", { keys: Object.keys(body) });
  return jsonOk({ ok: true });
});
