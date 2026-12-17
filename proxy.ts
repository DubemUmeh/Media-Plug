import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

/**
 * Next.js 16 Proxy (formerly middleware.ts — renamed in v16, see
 * node_modules/next/dist/docs/app/api-reference/file-conventions/proxy.md).
 *
 * Two independent identity domains, enforced by distinct session cookies:
 * - Customers: Better Auth user instance (cookiePrefix "mediaplug")
 *   → /dashboard/*, /login, /signup
 * - Admins: separate Better Auth admin instance (cookiePrefix
 *   "mediaplug-admin", own admins/sessions tables) → /admin/*, /admin/login
 *
 * This is a coarse cookie-presence gate only; real session/role validation
 * happens server-side (lib/auth/guard.ts) against the correct domain.
 * A customer session can never satisfy an admin route and vice versa.
 */
const USER_PREFIX = "/dashboard";
const ADMIN_PREFIX = "/admin";
const ADMIN_LOGIN = "/admin/login";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const userCookie = getSessionCookie(request, { cookiePrefix: "mediaplug" });
  const adminCookie = getSessionCookie(request, { cookiePrefix: "mediaplug-admin" });

  const isUserArea =
    pathname === USER_PREFIX || pathname.startsWith(`${USER_PREFIX}/`);
  const isAdminArea =
    pathname === ADMIN_PREFIX || pathname.startsWith(`${ADMIN_PREFIX}/`);
  const isAdminLogin = pathname === ADMIN_LOGIN;
  const isUserAuthRoute = pathname === "/login" || pathname === "/signup";

  // Admin area without an admin session → dedicated admin login.
  if (isAdminArea && !isAdminLogin && !adminCookie) {
    const url = request.nextUrl.clone();
    url.pathname = ADMIN_LOGIN;
    url.search = "";
    url.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(url);
  }

  // Already an admin → straight into the admin dashboard.
  if (isAdminLogin && adminCookie) {
    const url = request.nextUrl.clone();
    const callback = request.nextUrl.searchParams.get("callbackUrl");
    url.pathname =
      callback && callback.startsWith("/admin") && !callback.startsWith("//")
        ? callback
        : "/admin";
    url.search = "";
    return NextResponse.redirect(url);
  }

  // Customer area without a user session → user login.
  if (isUserArea && !userCookie) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    url.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(url);
  }

  // Already a customer → no reason to show user auth pages again.
  if (isUserAuthRoute && userCookie) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard/home";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/admin/:path*",
    "/admin/login",
    "/login",
    "/signup",
  ],
};
