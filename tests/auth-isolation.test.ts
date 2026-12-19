import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { memoryAdapter } from "better-auth/adapters/memory";
import { hashPassword } from "better-auth/crypto";
import { createAuth } from "@/lib/auth/auth";
import { createAdminAuth } from "@/lib/auth/admin-auth";

/**
 * Dual-domain authentication isolation (customer vs administrator).
 *
 * These tests drive the REAL Better Auth factory configurations
 * (lib/auth/auth.ts + lib/auth/admin-auth.ts — same cookie prefixes,
 * modelNames, basePaths, cookieCache and shared secret as production)
 * against in-memory adapters, through a browser-like cookie jar that
 * sends ALL cookies on every request — exactly like one browser running
 * the customer portal in one tab and the admin console in another.
 *
 * Scenarios run SEQUENTIALLY against one shared setup (declared order),
 * like one browser session: A simultaneous login + refresh, F cookie
 * contract, B customer sign-out isolation, C admin sign-out isolation,
 * D cross-domain rejection, E session-refresh isolation. (Sequential
 * because Better Auth's in-memory rate limiter uses a shared per-path
 * bucket — repeated fresh sign-ins across tests would trip 429s.)
 */

const BASE = "http://localhost:3000";
// Customer auth builds its absolute URLs from SITE_URL (see lib/auth/auth.ts);
// the test app is served at BASE.
process.env.SITE_URL = BASE;
const CUSTOMER = { name: "Customer One", email: "customer@example.com", password: "customer-pass-1" };
const ADMIN = { name: "Admin One", email: "admin@example.com", password: "admin-pass-123" };
const DAY_MS = 24 * 60 * 60 * 1000;

// The customer factory's user-create hook inserts profile+wallet rows via
// getDb(); stub the cached Drizzle handle so sign-up can run without a DB.
const fakeDb = {
  insert: () => ({ values: () => ({ onConflictDoNothing: async () => [] }) }),
};
beforeAll(() => {
  (globalThis as unknown as { __mpDb?: unknown }).__mpDb = fakeDb;
});
afterAll(() => {
  delete (globalThis as unknown as { __mpDb?: unknown }).__mpDb;
});

/** Minimal browser cookie jar: stores Set-Cookie values, honours expiry. */
class Jar {
  cookies = new Map<string, string>();

  apply(res: Response): string[] {
    const raw = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
    for (const sc of raw) {
      const [pair, ...attrs] = sc.split(";");
      const eq = pair.indexOf("=");
      const name = pair.slice(0, eq).trim();
      const value = pair.slice(eq + 1).trim();
      const a = attrs.join(";").toLowerCase();
      const expired = value === "" || /max-age=0/.test(a) || /expires=thu, 01 jan 1970/.test(a);
      if (expired) this.cookies.delete(name);
      else this.cookies.set(name, value);
    }
    return raw;
  }

  header(filter?: (name: string) => boolean): string {
    return [...this.cookies.entries()]
      .filter(([k]) => !filter || filter(k))
      .map(([k, v]) => `${k}=${v}`)
      .join("; ");
  }

  /** Cookie names with any `__Secure-` prefix stripped (production adds it). */
  names(): string[] {
    return [...this.cookies.keys()].map((k) => k.replace(/^__Secure-/, ""));
  }

  hasCookieNamed(suffix: string): boolean {
    return this.names().some((n) => n === suffix || n.startsWith(`${suffix}.`));
  }

  deleteBySuffix(suffix: string) {
    for (const k of [...this.cookies.keys()]) {
      if (k.replace(/^__Secure-/, "") === suffix) this.cookies.delete(k);
    }
  }
}

/** Structural view shared by both factory instances (handler + getSession). */
type AnyAuth = {
  handler: (req: Request) => Promise<Response>;
  api: { getSession: (args: { headers: Headers }) => Promise<{ user?: { email?: string } | null } | null> };
};

type ApiJson = { user?: { email?: string } | null } & Record<string, unknown>;
type SessionRow = { userId: string; expiresAt: string | Date; updatedAt: string | Date };

async function call(
  auth: AnyAuth,
  jar: Jar,
  method: string,
  path: string,
  body?: unknown,
  filter?: (name: string) => boolean,
): Promise<{ res: Response; json: ApiJson | null; setCookie: string[] }> {
  const res = await auth.handler(
    new Request(`${BASE}${path}`, {
      method,
      headers: {
        "content-type": "application/json",
        origin: BASE,
        cookie: jar.header(filter),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  );
  const json = (await res.json().catch(() => null)) as ApiJson | null;
  const setCookie = jar.apply(res);
  return { res, json, setCookie };
}

async function setup() {
  const customerDb: Record<string, unknown[]> = { user: [], session: [], account: [], verification: [] };
  const adminDb: Record<string, unknown[]> = {
    admins: [],
    adminSessions: [],
    adminAccounts: [],
    adminVerifications: [],
  };
  const customer = createAuth(memoryAdapter(customerDb)) as unknown as AnyAuth;
  const admin = createAdminAuth(memoryAdapter(adminDb)) as unknown as AnyAuth;

  // Provision the administrator exactly like provisionAdmin() does
  // (public admin sign-up is disabled by configuration).
  const adminId = "adm_test_admin";
  adminDb.admins.push({
    id: adminId,
    name: ADMIN.name,
    email: ADMIN.email,
    emailVerified: true,
    image: null,
    role: "super_admin",
    disabled: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  adminDb.adminAccounts.push({
    id: "acc_test_admin",
    accountId: adminId,
    providerId: "credential",
    userId: adminId,
    password: await hashPassword(ADMIN.password),
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  const jar = new Jar();
  const signUpCustomer = () =>
    call(customer, jar, "POST", "/api/auth/sign-up/email", {
      name: CUSTOMER.name,
      email: CUSTOMER.email,
      password: CUSTOMER.password,
    });
  const signInCustomer = () =>
    call(customer, jar, "POST", "/api/auth/sign-in/email", {
      email: CUSTOMER.email,
      password: CUSTOMER.password,
      rememberMe: true,
    });
  const signInAdmin = () =>
    call(admin, jar, "POST", "/api/admin-auth/sign-in/email", {
      email: ADMIN.email,
      password: ADMIN.password,
      rememberMe: true,
    });
  const customerSession = (filter?: (n: string) => boolean) =>
    call(customer, jar, "GET", "/api/auth/get-session", undefined, filter);
  const adminSession = (filter?: (n: string) => boolean) =>
    call(admin, jar, "GET", "/api/admin-auth/get-session", undefined, filter);

  return { customer, admin, customerDb, adminDb, jar, signUpCustomer, signInCustomer, signInAdmin, customerSession, adminSession };
}

const stripSecure = (n: string) => n.replace(/^__Secure-/, "");
const customerOnly = (n: string) => stripSecure(n).startsWith("mediaplug.");
const adminOnly = (n: string) => stripSecure(n).startsWith("mediaplug-admin.");
const cookieNameOf = (setCookieEntry: string) => stripSecure(setCookieEntry.split(";")[0].split("=")[0] ?? "");

let s: Awaited<ReturnType<typeof setup>>;
let customerSignInCookies: string[];
let adminSignInCookies: string[];

beforeAll(async () => {
  s = await setup();
  const signUp = await s.signUpCustomer();
  expect(signUp.res.status).toBe(200);
  const c = await s.signInCustomer();
  expect(c.res.status).toBe(200);
  customerSignInCookies = c.setCookie;
  const a = await s.signInAdmin();
  expect(a.res.status).toBe(200);
  adminSignInCookies = a.setCookie;
}, 60000);

describe("dual customer/admin auth isolation", () => {
  it("A: both domains stay signed in simultaneously, across refreshes", async () => {
    // Both session_token cookies coexist in the one browser jar.
    expect(s.jar.hasCookieNamed("mediaplug.session_token")).toBe(true);
    expect(s.jar.hasCookieNamed("mediaplug-admin.session_token")).toBe(true);

    // Simulated hard refresh of each tab (full cookie jar on every request).
    for (let i = 0; i < 2; i++) {
      const c = await s.customerSession();
      const a = await s.adminSession();
      expect(c.json?.user?.email).toBe(CUSTOMER.email);
      expect(a.json?.user?.email).toBe(ADMIN.email);
    }

    // Server-side session retrieval resolves each domain correctly.
    const headers = new Headers({ cookie: s.jar.header() });
    const serverCustomer = await s.customer.api.getSession({ headers });
    const serverAdmin = await s.admin.api.getSession({ headers });
    expect(serverCustomer?.user?.email).toBe(CUSTOMER.email);
    expect(serverAdmin?.user?.email).toBe(ADMIN.email);
  }, 30000);

  it("F: each domain issues only its own distinctly-named secure cookies", async () => {
    const customerCookies = customerSignInCookies.map(cookieNameOf);
    const adminCookies = adminSignInCookies.map(cookieNameOf);
    expect(customerCookies).toContain("mediaplug.session_token");
    expect(adminCookies).toContain("mediaplug-admin.session_token");
    // No cross-domain cookies are issued by either sign-in.
    for (const n of customerCookies) expect(n.startsWith("mediaplug.")).toBe(true);
    for (const n of adminCookies) expect(n.startsWith("mediaplug-admin.")).toBe(true);
    // Cookie attributes: HttpOnly + Path=/ + SameSite=Lax on session tokens.
    for (const raw of [...customerSignInCookies, ...adminSignInCookies]) {
      if (!raw.includes("session_token=")) continue;
      expect(raw).toMatch(/HttpOnly/i);
      expect(raw).toMatch(/Path=\//i);
      expect(raw).toMatch(/SameSite=Lax/i);
    }
  }, 30000);

  it("B: customer sign-out invalidates only the customer session", async () => {
    const out = await call(s.customer, s.jar, "POST", "/api/auth/sign-out", {});
    expect(out.res.status).toBe(200);
    // Only customer cookies were expired by the response.
    const expiredNames = out.setCookie.filter((c) => /max-age=0/i.test(c)).map(cookieNameOf);
    expect(expiredNames.length).toBeGreaterThan(0);
    for (const n of expiredNames) expect(n.startsWith("mediaplug.")).toBe(true);
    expect(s.jar.hasCookieNamed("mediaplug.session_token")).toBe(false);
    expect(s.jar.hasCookieNamed("mediaplug-admin.session_token")).toBe(true);

    const c = await s.customerSession();
    const a = await s.adminSession();
    expect(c.json?.user ?? null).toBeNull();
    expect(a.json?.user?.email).toBe(ADMIN.email);

    // Restore the customer session for the following scenarios.
    const again = await s.signInCustomer();
    expect(again.res.status).toBe(200);
  }, 30000);

  it("C: admin sign-out invalidates only the admin session", async () => {
    const out = await call(s.admin, s.jar, "POST", "/api/admin-auth/sign-out", {});
    expect(out.res.status).toBe(200);
    const expiredNames = out.setCookie.filter((c) => /max-age=0/i.test(c)).map(cookieNameOf);
    expect(expiredNames.length).toBeGreaterThan(0);
    for (const n of expiredNames) expect(n.startsWith("mediaplug-admin.")).toBe(true);
    expect(s.jar.hasCookieNamed("mediaplug-admin.session_token")).toBe(false);
    expect(s.jar.hasCookieNamed("mediaplug.session_token")).toBe(true);

    const a = await s.adminSession();
    const c = await s.customerSession();
    expect(a.json?.user ?? null).toBeNull();
    expect(c.json?.user?.email).toBe(CUSTOMER.email);

    // Restore the admin session for the following scenarios.
    const again = await s.signInAdmin();
    expect(again.res.status).toBe(200);
  }, 30000);

  it("D: each domain rejects the other domain's sessions and credentials", async () => {
    // Customer cookies alone must not authenticate an admin session…
    const a = await s.adminSession(customerOnly);
    expect(a.json?.user ?? null).toBeNull();
    // …and admin cookies alone must not authenticate a customer session.
    const c = await s.customerSession(adminOnly);
    expect(c.json?.user ?? null).toBeNull();

    // Credentials are not interchangeable across domains.
    const adminWithCustomerCreds = await call(s.admin, new Jar(), "POST", "/api/admin-auth/sign-in/email", {
      email: CUSTOMER.email,
      password: CUSTOMER.password,
    });
    expect(adminWithCustomerCreds.res.status).not.toBe(200);
    expect(adminWithCustomerCreds.json?.user).toBeUndefined();

    const customerWithAdminCreds = await call(s.customer, new Jar(), "POST", "/api/auth/sign-in/email", {
      email: ADMIN.email,
      password: ADMIN.password,
    });
    expect(customerWithAdminCreds.res.status).not.toBe(200);

    // No public admin registration.
    const adminSignUp = await call(s.admin, new Jar(), "POST", "/api/admin-auth/sign-up/email", {
      name: "Intruder",
      email: "intruder@example.com",
      password: "intruder-pass-1",
    });
    expect(adminSignUp.res.ok).toBe(false);
    expect(adminSignUp.setCookie.map(cookieNameOf).some((n) => n.includes("session_token"))).toBe(false);
  }, 30000);

  it("E: refreshing one domain's session does not disturb the other's", async () => {
    const adminRowsBefore = (s.adminDb.adminSessions as unknown as SessionRow[]).map((r) => ({ ...r }));
    // Use the CURRENT customer session row (latest sign-in from scenario B).
    const rows = s.customerDb.session as unknown as SessionRow[];
    const current = rows[rows.length - 1];
    expect(current).toBeTruthy();
    const customerExpiryBefore = new Date(current.expiresAt).getTime();
    // Age the customer session beyond updateAge and drop its cookie-cache,
    // forcing the next get-session to refresh/rotate it from the database.
    current.updatedAt = new Date(Date.now() - 2 * DAY_MS);
    s.jar.deleteBySuffix("mediaplug.session_data");

    const c = await s.customerSession();
    expect(c.json?.user?.email).toBe(CUSTOMER.email);
    const customerExpiryAfter = new Date((s.customerDb.session as unknown as SessionRow[]).at(-1)!.expiresAt).getTime();
    expect(customerExpiryAfter).toBeGreaterThanOrEqual(customerExpiryBefore);

    // Admin session row and validity are untouched by the customer refresh.
    const adminRowsAfter = s.adminDb.adminSessions as unknown as SessionRow[];
    expect(adminRowsAfter).toHaveLength(adminRowsBefore.length);
    expect(new Date(adminRowsAfter.at(-1)!.expiresAt).getTime()).toBe(
      new Date(adminRowsBefore.at(-1)!.expiresAt).getTime(),
    );
    const a = await s.adminSession();
    expect(a.json?.user?.email).toBe(ADMIN.email);
  }, 30000);
});
