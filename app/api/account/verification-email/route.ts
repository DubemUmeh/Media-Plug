import { handler, jsonOk, ApiError } from "@/lib/http";
import { requireAuth } from "@/lib/auth/guard";
import { getDb } from "@/lib/db";
import { verification, user as userTable } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { getAuth } from "@/lib/auth/auth";
import { newId } from "@/lib/crypto";
import { parseCooldownState, retryAfterSeconds, verificationCooldownSeconds, type CooldownState } from "@/lib/verification";
import { rateLimit } from "@/lib/rate-limit";

/**
 * Per-user verification email resend with an escalating cooldown (60s,
 * doubling, max 1h). The state lives in the existing `verification` table
 * (identifier `email-verify-cooldown:<userId>`, 24h window) so no schema
 * change is needed; the Better Auth send endpoint stays the only sender.
 */
const identifierFor = (userId: string) => `email-verify-cooldown:${userId}`;
const COOLDOWN_TTL_MS = 24 * 60 * 60 * 1000;

async function isEmailVerified(userId: string): Promise<boolean> {
  const [row] = await getDb().select({ v: userTable.emailVerified }).from(userTable).where(eq(userTable.id, userId));
  return row?.v === true;
}

async function readCooldown(userId: string): Promise<CooldownState> {
  const [row] = await getDb().select().from(verification).where(eq(verification.identifier, identifierFor(userId))).limit(1);
  if (!row || row.expiresAt < new Date()) return { attempts: 0, lastSentAt: null };
  return parseCooldownState(row.value);
}

/** Current state for the UI (fresh from the DB, never the cookie cache). */
export const GET = handler(async () => {
  const user = await requireAuth();
  const verified = await isEmailVerified(user.id);
  const state = await readCooldown(user.id);
  const retry = retryAfterSeconds(state);
  return jsonOk({
    emailVerified: verified,
    attempts: state.attempts,
    retryAfterSeconds: retry,
    nextAllowedAt: retry > 0 ? new Date(Date.now() + retry * 1000).toISOString() : null,
  });
});

export const POST = handler(async (req: Request) => {
  const user = await requireAuth();
  rateLimit(`verify-email:${user.id}`, 10, 60_000);
  if (await isEmailVerified(user.id)) return jsonOk({ alreadyVerified: true, emailVerified: true });

  const db = getDb();
  // Claim the slot atomically: check + increment under FOR UPDATE so two
  // concurrent requests cannot both send.
  const claim = await db.transaction(async (tx) => {
    const [row] = await tx.select().from(verification).where(eq(verification.identifier, identifierFor(user.id))).for("update");
    const state = row && row.expiresAt >= new Date() ? parseCooldownState(row.value) : { attempts: 0, lastSentAt: null };
    const retry = retryAfterSeconds(state);
    if (retry > 0) return { locked: retry, attempts: state.attempts, previous: state, rowId: row?.id ?? null };
    const attempts = state.attempts + 1;
    const value = JSON.stringify({ attempts, lastSentAt: new Date().toISOString() });
    const expiresAt = new Date(Date.now() + COOLDOWN_TTL_MS);
    if (row) await tx.update(verification).set({ value, expiresAt, updatedAt: new Date() }).where(eq(verification.id, row.id));
    else await tx.insert(verification).values({ id: newId("ver"), identifier: identifierFor(user.id), value, expiresAt, createdAt: new Date(), updatedAt: new Date() });
    return { locked: 0, attempts, previous: state, rowId: row?.id ?? null };
  });

  if (claim.locked > 0) {
    throw new ApiError(429, "VERIFICATION_COOLDOWN", `Please wait ${claim.locked}s before requesting another verification email.`, {
      retryAfterSeconds: claim.locked, attempts: claim.attempts,
    });
  }

  try {
    await getAuth().api.sendVerificationEmail({
      body: { email: user.email, callbackURL: "/verify-email?flow=verify" },
      headers: req.headers,
    });
  } catch (e) {
    // Sending failed: give the slot back so the user is not punished for it.
    const previous = claim.previous;
    if (claim.rowId) {
      await db.update(verification).set({ value: JSON.stringify(previous), updatedAt: new Date() }).where(eq(verification.id, claim.rowId)).catch(() => {});
    }
    throw e;
  }

  const cooldown = verificationCooldownSeconds(claim.attempts);
  return jsonOk({
    sent: true, attempts: claim.attempts, cooldownSeconds: cooldown,
    nextAllowedAt: new Date(Date.now() + cooldown * 1000).toISOString(),
  });
});
