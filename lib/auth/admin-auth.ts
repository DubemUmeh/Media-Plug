import "server-only";
import { betterAuth, type BetterAuthOptions } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { env } from "@/lib/env";
import { sendPasswordResetEmail } from "@/lib/email";
import { hashPassword } from "better-auth/crypto";
import { admins, adminAccounts } from "@/lib/db/schema";
import { newId } from "@/lib/crypto";
import type { DbAdmin, Role } from "@/lib/db/types";

/**
 * ADMIN Better Auth instance — a genuinely separate identity domain:
 * its own tables (admins/admin_sessions/admin_accounts/admin_verifications
 * via custom modelNames), its own cookie prefix, and NO public sign-up
 * (`disableSignUp: true`). Admin identities are provisioned only by the
 * seed/create-admin scripts or an existing super admin (POST /api/admin/staff),
 * never through a user record with an elevated role.
 */
/**
 * Factory kept pure-config: the database adapter is injectable only so tests
 * can drive these exact configurations (cookie prefix, modelNames, basePath)
 * against an in-memory store. Production always uses the Drizzle/Postgres
 * adapter via getAdminAuth().
 */
export function createAdminAuth(database: BetterAuthOptions["database"] = drizzleAdapter(getDb(), { provider: "pg", schema })) {
  const e = env();
  return betterAuth({
    appName: "Media Plug Admin",
    baseURL: e.BETTER_AUTH_URL,
    basePath: "/api/admin-auth",
    secret: e.BETTER_AUTH_SECRET ?? "dev-only-insecure-secret-change-me-32chars!",
    database,
    user: {
      modelName: "admins",
      additionalFields: {
        role: { type: "string", defaultValue: "admin", input: false },
        disabled: { type: "boolean", defaultValue: false, input: false },
      },
    },
    session: {
      modelName: "adminSessions",
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
      cookieCache: { enabled: true, maxAge: 5 * 60 },
    },
    account: { modelName: "adminAccounts" },
    verification: { modelName: "adminVerifications" },
    emailAndPassword: {
      enabled: true,
      disableSignUp: true, // no public admin registration — provisioning only
      requireEmailVerification: false,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      sendResetPassword: async ({ user, url }) => { await sendPasswordResetEmail(user.email, url); },
    },
    advanced: { cookiePrefix: "mediaplug-admin", useSecureCookies: process.env.NODE_ENV === "production" },
    rateLimit: { enabled: true, window: 60, max: 100, customRules: { "/sign-in/email": { window: 60, max: 5 } } },
  });
}

let _adminAuth: ReturnType<typeof createAdminAuth> | null = null;
export function getAdminAuth() {
  _adminAuth ??= createAdminAuth();
  return _adminAuth;
}
export const adminAuth = new Proxy({} as ReturnType<typeof createAdminAuth>, {
  get(_t, prop) {
    const a = getAdminAuth();
    const v = Reflect.get(a as object, prop, a);
    return typeof v === "function" ? v.bind(a) : v;
  },
});

/**
 * Controlled admin provisioning: inserts the admin identity + credential
 * account directly (password hashed with Better Auth's scrypt), bypassing
 * the public sign-up endpoint which stays disabled. Idempotent by email:
 * existing admins get their role/name refreshed, password untouched.
 */
export async function provisionAdmin(input: {
  name: string;
  email: string;
  password: string;
  role: Extract<Role, "admin" | "super_admin">;
}): Promise<DbAdmin> {
  const db = getDb();
  const email = input.email.trim().toLowerCase();
  const { eq } = await import("drizzle-orm");
  const [existing] = await db.select().from(admins).where(eq(admins.email, email)).limit(1);
  if (existing) {
    await db
      .update(admins)
      .set({ role: input.role, name: input.name, disabled: false, emailVerified: true, updatedAt: new Date() })
      .where(eq(admins.id, existing.id));
    return { ...existing, role: input.role, name: input.name, disabled: false };
  }
  const id = newId("adm");
  await db.insert(admins).values({
    id,
    name: input.name,
    email,
    emailVerified: true,
    role: input.role,
    disabled: false,
  });
  await db.insert(adminAccounts).values({
    id: newId("acc"),
    accountId: id,
    providerId: "credential",
    userId: id,
    password: await hashPassword(input.password),
  });
  const [row] = await db.select().from(admins).where(eq(admins.id, id)).limit(1);
  if (!row) throw new Error("Admin provisioning failed.");
  return row;
}
