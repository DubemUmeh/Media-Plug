import { describe, it, expect, beforeAll, vi } from "vitest";
import { memoryAdapter } from "better-auth/adapters/memory";

/**
 * Email verification + password reset through the REAL customer auth factory
 * (lib/auth/auth.ts) on an in-memory adapter.
 *
 * Email sending is mocked only to INSPECT the generated URL; delivery itself
 * is not claimed to work (see the dev SMTP no-op in lib/email).
 */
const SITE = "https://mediaplugs.example";
const BASE = "http://localhost:3000";
process.env.SITE_URL = SITE;
process.env.BETTER_AUTH_URL = BASE;

const emailMocks = vi.hoisted(() => ({ sendVerificationEmail: vi.fn(), sendPasswordResetEmail: vi.fn() }));
vi.mock("@/lib/email", () => emailMocks);

import { createAuth } from "@/lib/auth/auth";

type Auth = { handler: (req: Request) => Promise<Response> };
type VerificationRow = { identifier: string; value: string; expiresAt: Date | string };
type UserRow = { id: string; email: string; emailVerified: boolean };

const db: Record<string, unknown[]> = { user: [], session: [], account: [], verification: [] };
const USER = { name: "Reset User", email: "reset@example.com", password: "old-password-1", newPassword: "new-password-2" };
let auth: Auth;

const call = (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) =>
  auth.handler(new Request(`${BASE}${path}`, {
    method,
    headers: { "content-type": "application/json", origin: BASE, ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  }));

beforeAll(() => {
  (globalThis as unknown as { __mpDb?: unknown }).__mpDb = {
    insert: () => ({ values: () => ({ onConflictDoNothing: async () => [] }) }),
  };
  auth = createAuth(memoryAdapter(db)) as unknown as Auth;
});

const resetRows = () => (db.verification as VerificationRow[]).filter((r) => r.identifier.startsWith("reset-password:"));
const resetRow = () => resetRows().at(-1)!;
const resetToken = () => resetRow().identifier.slice("reset-password:".length);
const requestReset = () => call("POST", "/api/auth/request-password-reset", { email: USER.email, redirectTo: "/forgot-password" });

describe("email verification", () => {
  it("emails a SITE_URL link on sign-up, verifies it once, and reports bad tokens as an error redirect", async () => {
    const res = await call("POST", "/api/auth/sign-up/email", { ...USER, callbackURL: "/verify-email?flow=verify" });
    expect(res.status).toBe(200);

    const [to, link] = emailMocks.sendVerificationEmail.mock.lastCall as [string, string];
    expect(to).toBe(USER.email);
    expect(link.startsWith(`${SITE}/api/auth/verify-email?token=`)).toBe(true);
    expect(link).toContain(`callbackURL=${encodeURIComponent("/verify-email?flow=verify")}`);
    expect(link).not.toContain("localhost");

    const user = (db.user as UserRow[]).find((u) => u.email === USER.email)!;
    expect(user.emailVerified).toBe(false);

    const url = new URL(link);
    const ok = await call("GET", `${url.pathname}${url.search}`);
    expect(ok.status).toBe(302);
    const location = ok.headers.get("location") ?? "";
    expect(location).toContain("/verify-email?flow=verify");
    expect(location).not.toContain("localhost");
    expect((db.user as UserRow[]).find((u) => u.email === USER.email)!.emailVerified).toBe(true);

    // Tampered token → error redirect to the page, never a 200.
    const bad = await call("GET", "/api/auth/verify-email?token=not.a.jwt&callbackURL=%2Fverify-email%3Fflow%3Dverify");
    expect(bad.status).toBe(302);
    expect(bad.headers.get("location")).toContain("error=INVALID_TOKEN");
  });
});

describe("forgot password", () => {
  it("responds generically for unknown emails and creates no token", async () => {
    const before = resetRows().length;
    const res = await call("POST", "/api/auth/request-password-reset", { email: "nobody@example.com" });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ status: true });
    expect(resetRows().length).toBe(before);
    expect(emailMocks.sendPasswordResetEmail).not.toHaveBeenCalled();
  });

  it("creates a 1-hour token and emails a SITE_URL link to the existing reset page", async () => {
    expect((await requestReset()).status).toBe(200);
    const [to, link] = emailMocks.sendPasswordResetEmail.mock.lastCall as [string, string];
    expect(to).toBe(USER.email);
    expect(link.startsWith(`${SITE}/api/auth/reset-password/`)).toBe(true);
    expect(link).toContain(`callbackURL=${encodeURIComponent("/forgot-password")}`);
    expect(link).not.toContain("localhost");
    const ttlMs = new Date(resetRow().expiresAt).getTime() - Date.now();
    expect(ttlMs).toBeGreaterThan(50 * 60 * 1000);
    expect(ttlMs).toBeLessThanOrEqual(60 * 60 * 1000);
  });

  it("redirects a valid link to the reset page with the token, and rejects it once expired", async () => {
    const token = resetToken();
    const ok = await call("GET", `/api/auth/reset-password/${token}?callbackURL=%2Fforgot-password`);
    expect(ok.status).toBe(302);
    expect(ok.headers.get("location")).toBe(`${SITE}/forgot-password?token=${token}`);

    resetRow().expiresAt = new Date(Date.now() - 1000);
    const expired = await call("GET", `/api/auth/reset-password/${token}?callbackURL=%2Fforgot-password`);
    expect(expired.status).toBe(302);
    expect(expired.headers.get("location")).toContain("error=INVALID_TOKEN");

    // Expired token is also refused on submit.
    const res = await call("POST", "/api/auth/reset-password", { token, newPassword: "should-not-apply-1" });
    expect(res.status).toBe(400);
  });
});

describe("reset password", () => {
  it("updates the password, revokes sessions and consumes the token once", async () => {
    // Fresh token (the expired one above is unusable).
    expect((await requestReset()).status).toBe(200);
    const token = resetToken();

    // A signed-in session that the reset must revoke.
    const signIn = await call("POST", "/api/auth/sign-in/email", { email: USER.email, password: USER.password });
    expect(signIn.status).toBe(200);
    expect((db.session as unknown[]).length).toBeGreaterThan(0);

    const res = await call("POST", "/api/auth/reset-password", { token, newPassword: USER.newPassword });
    expect(res.status).toBe(200);
    expect((db.session as unknown[]).length).toBe(0); // revokeSessionsOnPasswordReset

    // Single use: replaying the same token fails.
    const replay = await call("POST", "/api/auth/reset-password", { token, newPassword: "another-pass-3" });
    expect(replay.status).toBe(400);

    // Old password no longer works; the new one does.
    const oldLogin = await call("POST", "/api/auth/sign-in/email", { email: USER.email, password: USER.password });
    expect(oldLogin.status).not.toBe(200);
    const newLogin = await call("POST", "/api/auth/sign-in/email", { email: USER.email, password: USER.newPassword });
    expect(newLogin.status).toBe(200);
  });

  it("rejects an invalid token with 400", async () => {
    const res = await call("POST", "/api/auth/reset-password", { token: "bogus-token", newPassword: "whatever-1" });
    expect(res.status).toBe(400);
  });
});
