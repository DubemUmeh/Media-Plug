import "server-only";
import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { getAuth } from "./auth";
import { getAdminAuth } from "./admin-auth";
import { getDb } from "@/lib/db";
import { profiles, user as userTable } from "@/lib/db/schema";
import { ApiError, unauthenticated, forbidden, verificationRequired, notFound } from "@/lib/http";
import type {
  AdminSessionUser,
  AuthUser,
  DbUser,
  SessionUser,
  VerificationStatus,
} from "@/lib/db/types";

// Re-exported for compatibility — canonical definitions live in lib/db/types.ts.
export type { AuthUser, Role, VerificationStatus } from "@/lib/db/types";

/** Customer session (user Better Auth instance). Role is always "user" —
 *  admins are never resolved from this domain. */
export async function getSessionUser(): Promise<AuthUser | null> {
  try {
    const s = await getAuth().api.getSession({ headers: await headers() });
    if (!s?.user) return null;
    const u = s.user as unknown as SessionUser;
    const suspended = (await getVerificationStatus(String(u.id))) === "suspended";
    if (suspended) return null;
    return {
      id: String(u.id),
      email: String(u.email),
      name: String(u.name ?? ""),
      role: "user",
      emailVerified: u.emailVerified === true,
      banned: false,
    };
  } catch { return null; }
}
export async function requireAuth(): Promise<AuthUser> {
  const u = await getSessionUser(); if (!u) throw unauthenticated(); return u;
}
export const isAdminRole = (r: string) => r === "admin" || r === "super_admin";

/** Admin session (admin Better Auth instance — separate tables/cookies).
 *  A customer session can never satisfy this, and vice versa. */
export async function getAdminSessionUser(): Promise<AuthUser | null> {
  try {
    const s = await getAdminAuth().api.getSession({ headers: await headers() });
    if (!s?.user) return null;
    const u = s.user as unknown as AdminSessionUser;
    if (u.disabled === true) return null;
    return {
      id: String(u.id),
      email: String(u.email),
      name: String(u.name ?? ""),
      role: u.role === "super_admin" ? "super_admin" : "admin",
      emailVerified: u.emailVerified === true,
      banned: false,
    };
  } catch { return null; }
}
export async function requireAdmin(): Promise<AuthUser> {
  const u = await getAdminSessionUser(); if (!u) throw unauthenticated(); return u;
}
export async function requireSuperAdmin(): Promise<AuthUser> {
  const u = await requireAdmin(); if (u.role !== "super_admin") throw forbidden("Super Admin access required."); return u;
}
/**
 * Resolve the acting identity for dual-domain endpoints (messages,
 * notifications). Customer and admin sessions are separate Better Auth
 * domains whose cookies coexist in one browser, so the client states which
 * area it is acting from (`x-mp-area` header) and we verify THAT domain's
 * session — the header only selects which session to check, it can never
 * grant access on its own. Without the header we fall back to admin-first.
 */
export async function getAreaActor(req: Request): Promise<AuthUser | null> {
  const area = req.headers.get("x-mp-area");
  if (area === "admin") return getAdminSessionUser();
  if (area === "customer") return getSessionUser();
  return (await getAdminSessionUser()) ?? (await getSessionUser());
}
export async function getVerificationStatus(userId: string): Promise<VerificationStatus> {
  const db = getDb();
  const [p] = await db.select({ s: profiles.verificationStatus }).from(profiles).where(eq(profiles.userId, userId));
  return (p?.s as VerificationStatus) ?? "unverified";
}
/**
 * Central verification guard for CUSTOMERS. Admins are exempt (they operate
 * the platform and resolve through the admin domain, never this one);
 * every marketplace/financial operation calls this server-side — never a
 * frontend-only check. Suspended customers (profile status) are blocked here.
 */
export async function requireVerified(user: AuthUser): Promise<AuthUser> {
  if (isAdminRole(user.role)) return user;
  if ((await getVerificationStatus(user.id)) !== "verified") throw verificationRequired();
  return user;
}
export async function requireUserRow(userId: string): Promise<DbUser> {
  const [row] = await getDb().select().from(userTable).where(eq(userTable.id, userId));
  if (!row) throw notFound("User"); return row;
}
export { ApiError };
