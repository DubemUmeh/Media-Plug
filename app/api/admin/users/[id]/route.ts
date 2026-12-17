import { handler, jsonOk, parseBody, badRequest } from "@/lib/http";
import { requireAdmin } from "@/lib/auth/guard";
import { getDb } from "@/lib/db";
import { wallets, profiles } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { audit, notify } from "@/lib/audit";

const schema = z.object({ banned: z.boolean().optional(), walletFrozen: z.boolean().optional(), verificationStatus: z.enum(["verified", "suspended", "unverified"]).optional(), reason: z.string().max(500).optional() });
export const PATCH = handler(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const admin = await requireAdmin();
  const { id } = await ctx.params;
  if (id === admin.id) throw badRequest("You cannot modify your own account status here.");
  const body = await parseBody(req, schema);
  const db = getDb();
  if (body.banned !== undefined) {
    // Customers have no role/ban fields in this domain — suspension is
    // expressed through the profile verification status.
    if (body.banned) {
      await db.update(profiles).set({ verificationStatus: "suspended", suspendedAt: new Date(), updatedAt: new Date() }).where(eq(profiles.userId, id));
    } else {
      const [p] = await db.select({ s: profiles.verificationStatus }).from(profiles).where(eq(profiles.userId, id)).limit(1);
      if (p?.s === "suspended") {
        await db.update(profiles).set({ verificationStatus: "verified", suspendedAt: null, verifiedAt: new Date(), updatedAt: new Date() }).where(eq(profiles.userId, id));
      }
    }
    await audit(admin.id, admin.email, body.banned ? "user.suspended" : "user.reactivated", "user", id, { reason: body.reason });
    await notify({ audience: "customer", userId: id, type: "announcement", title: body.banned ? "Account suspended" : "Account reactivated", message: body.reason ?? "Your account status was changed by an administrator.", link: "/dashboard/home" });
  }
  if (body.walletFrozen !== undefined) {
    await db.update(wallets).set({ status: body.walletFrozen ? "frozen" : "active", updatedAt: new Date() }).where(eq(wallets.userId, id));
    await audit(admin.id, admin.email, body.walletFrozen ? "wallet.frozen" : "wallet.unfrozen", "wallet", id, {});
  }
  if (body.verificationStatus) {
    await db.update(profiles).set({ verificationStatus: body.verificationStatus, verifiedAt: body.verificationStatus === "verified" ? new Date() : null, suspendedAt: body.verificationStatus === "suspended" ? new Date() : null, updatedAt: new Date() }).where(eq(profiles.userId, id));
    await audit(admin.id, admin.email, "verification.admin_override", "user", id, { status: body.verificationStatus, reason: body.reason });
  }
  return jsonOk({ ok: true });
});
