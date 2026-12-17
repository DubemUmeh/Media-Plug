import { handler, jsonOk, parseBody, conflict } from "@/lib/http";
import { requireAuth, getVerificationStatus } from "@/lib/auth/guard";
import { verificationSubmitSchema } from "@/lib/validations";
import { getDb } from "@/lib/db";
import { verificationSubmissions, profiles } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";
import { newId } from "@/lib/crypto";
import { audit, notify } from "@/lib/audit";
import { rateLimit, clientIp } from "@/lib/rate-limit";

export const GET = handler(async () => {
  const user = await requireAuth();
  const db = getDb();
  const [latest] = await db.select().from(verificationSubmissions).where(eq(verificationSubmissions.userId, user.id)).orderBy(desc(verificationSubmissions.createdAt)).limit(1);
  return jsonOk({ status: await getVerificationStatus(user.id), latestSubmission: latest ? { id: latest.id, status: latest.status, rejectionReason: latest.rejectionReason, createdAt: latest.createdAt } : null });
});
export const POST = handler(async (req: Request) => {
  const user = await requireAuth();
  rateLimit(`verify:${user.id}`, 5, 3_600_000); rateLimit(`verify:ip:${clientIp(req)}`, 20, 3_600_000);
  const status = await getVerificationStatus(user.id);
  if (status === "verified") throw conflict("Your account is already verified.", "ALREADY_VERIFIED");
  if (status === "pending") throw conflict("A verification submission is already pending.", "VERIFICATION_PENDING");
  const body = await parseBody(req, verificationSubmitSchema);
  const db = getDb();
  const id = newId("vsub");
  await db.insert(verificationSubmissions).values({ id, userId: user.id, ...body, status: "pending" });
  await db.update(profiles).set({ verificationStatus: "pending", updatedAt: new Date() }).where(eq(profiles.userId, user.id));
  await audit(user.id, user.email, "verification.submitted", "verification_submission", id, { documentType: body.documentType });
  await notify({ audience: "admin", type: "verification", title: "New verification submission", message: `${user.email} submitted identity verification for review.`, link: "/admin/customers" });
  return jsonOk({ id, status: "pending" }, 201);
});
