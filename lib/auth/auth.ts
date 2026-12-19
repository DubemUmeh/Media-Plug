import "server-only";
import { betterAuth, type BetterAuthOptions } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
/**
 * CUSTOMER Better Auth instance — marketplace customers only.
 * Administrators are a completely separate identity domain with their own
 * instance/tables/sessions/cookies in lib/auth/admin-auth.ts; there is no
 * admin plugin (and no role field) on this instance.
 */
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { env } from "@/lib/env";
import { sendVerificationEmail, sendPasswordResetEmail } from "@/lib/email";
import { siteBaseUrl, withSiteBase } from "@/lib/site-url";
import { RESET_LINK_TTL_MINUTES, VERIFICATION_LINK_TTL_MINUTES } from "@/lib/verification";
import { eq } from "drizzle-orm";
import { wallets, profiles } from "@/lib/db/schema";
import { randomBytes } from "node:crypto";

let _auth: ReturnType<typeof createAuth> | null = null;
/**
 * Factory kept pure-config: the database adapter is injectable only so tests
 * can drive these exact configurations (cookie prefix, models, basePath)
 * against an in-memory store. Production always uses the Drizzle/Postgres
 * adapter via getAuth().
 */
export function createAuth(database: BetterAuthOptions["database"] = drizzleAdapter(getDb(), { provider: "pg", schema })) {
  const e = env();
  // Every absolute auth URL (verification + reset links, their redirects) is
  // built from SITE_URL. BETTER_AUTH_URL stays trusted so local development on
  // localhost keeps working when SITE_URL points at a tunnel/deployment.
  const siteUrl = siteBaseUrl(e.SITE_URL);
  const trustedOrigins = new Set<string>([siteUrl]);
  try { trustedOrigins.add(new URL(e.BETTER_AUTH_URL).origin); } catch { /* schema already validated it */ }
  return betterAuth({
    appName: "Media Plug",
    baseURL: siteUrl,
    trustedOrigins: [...trustedOrigins],
    secret: e.BETTER_AUTH_SECRET ?? "dev-only-insecure-secret-change-me-32chars!",
    database,
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false, // email verification is supported + sent; KYC verification is separate (lib/auth/guard)
      minPasswordLength: 8, maxPasswordLength: 128,
      resetPasswordTokenExpiresIn: RESET_LINK_TTL_MINUTES * 60, // reset token valid for 1 hour
      revokeSessionsOnPasswordReset: true, // a reset signs every existing session out
      sendResetPassword: async ({ user, url }) => { await sendPasswordResetEmail(user.email, withSiteBase(url, siteUrl)); },
    },
    emailVerification: {
      sendOnSignUp: true, // the verification email was configured but never sent before
      expiresIn: VERIFICATION_LINK_TTL_MINUTES * 60, // verification token valid for 30 minutes
      sendVerificationEmail: async ({ user, url }) => { await sendVerificationEmail(user.email, withSiteBase(url, siteUrl)); },
    },
    session: { expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24, cookieCache: { enabled: true, maxAge: 5 * 60 } },
    advanced: { cookiePrefix: "mediaplug", useSecureCookies: process.env.NODE_ENV === "production" },
    rateLimit: {
      enabled: true, window: 60, max: 100,
      customRules: {
        "/sign-in/email": { window: 60, max: 5 }, "/sign-up/email": { window: 60, max: 5 },
        // Abuse protection for the recovery flows (per IP + path).
        "/request-password-reset": { window: 60, max: 5 },
        "/reset-password": { window: 60, max: 10 }, "/reset-password/*": { window: 60, max: 10 },
        "/send-verification-email": { window: 60, max: 5 },
      },
    },
    databaseHooks: {
      user: { create: { after: async (user) => {
        // Every registered user gets a profile + wallet (server-side, never client-controlled).
        const db = getDb();
        await db.insert(profiles).values({ userId: user.id }).onConflictDoNothing();
        await db.insert(wallets).values({ id: `wal_${randomBytes(9).toString("hex")}`, userId: user.id }).onConflictDoNothing();
        void eq; // keep import tree-shaken friendly
      } } },
    },
  });
}
export function getAuth() { _auth ??= createAuth(); return _auth; }
export const auth = new Proxy({} as ReturnType<typeof createAuth>, {
  get(_t, prop) { const a = getAuth(); const v = Reflect.get(a as object, prop, a); return typeof v === "function" ? v.bind(a) : v; },
});
