import { handler, jsonOk, parseBody, notFound, conflict } from "@/lib/http";
import { requireAdmin } from "@/lib/auth/guard";
import { verificationReviewSchema } from "@/lib/validations";
import { getDb } from "@/lib/db";
import { verificationSubmissions, profiles } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { audit, notify } from "@/lib/audit";

export const PATCH = handler(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const admin = await requireAdmin();
  const { id } = await ctx.params;
  const body = await parseBody(req, verificationReviewSchema);
  const db = getDb();
  return db.transaction(async (tx) => {
    const rows = await tx.select().from(verificationSubmissions).where(eq(verificationSubmissions.id, id)).for("update");
    const sub = rows[0]; if (!sub) throw notFound("Verification submission");
    if (sub.status !== "pending") throw conflict("Submission already reviewed.", "ALREADY_REVIEWED");
    const approved = body.decision === "approved";
    await tx.update(verificationSubmissions).set({ status: body.decision, rejectionReason: approved ? null : body.reason, reviewedBy: admin.id, reviewedAt: new Date() }).where(eq(verificationSubmissions.id, id));
    await tx.update(profiles).set({
      verificationStatus: approved ? "verified" : "rejected",
      verificationRejectionReason: approved ? null : body.reason,
      verifiedAt: approved ? new Date() : null, updatedAt: new Date(),
    }).where(eq(profiles.userId, sub.userId));
    await audit(admin.id, admin.email, approved ? "verification.approved" : "verification.rejected", "verification_submission", id, { userId: sub.userId, reason: body.reason });
    await notify({ audience: "customer", userId: sub.userId, type: "announcement", title: approved ? "Identity verified" : "Verification needs attention", message: approved ? "Your identity verification was approved. Marketplace and wallet features are unlocked." : `Your verification was rejected: ${body.reason ?? "Please resubmit with clearer documents."}`, link: "/dashboard/settings/profile" });
    return jsonOk({ ok: true, status: body.decision });
  });
});
