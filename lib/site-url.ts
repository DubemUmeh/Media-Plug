/**
 * Public site URL for authentication links (email verification, password reset).
 *
 * SITE_URL is the single source of truth: never localhost, never a hardcoded
 * domain, never another variable. Missing or invalid configuration throws an
 * explicit error instead of silently producing a broken link.
 *
 * Pure string helpers (no server-only guard) so they are unit-testable.
 */

const CONFIG_HINT = "Set SITE_URL to the public origin of this app, e.g. https://mediaplugs.example";

/** Validate and normalize SITE_URL (trailing slashes removed, query/hash dropped). */
export function siteBaseUrl(raw: string | undefined = process.env.SITE_URL): string {
  const value = raw?.trim();
  if (!value) throw new Error(`SITE_URL is not configured. ${CONFIG_HINT}`);
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`SITE_URL is not a valid absolute URL ("${value}"). ${CONFIG_HINT}`);
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error(`SITE_URL must use http or https (got "${url.protocol}"). ${CONFIG_HINT}`);
  }
  const path = url.pathname.replace(/\/+$/, "");
  return `${url.origin}${path}`;
}

/** Join a base path and a target path without duplicating or dropping segments. */
export function joinUrlPaths(basePath: string, targetPath: string): string {
  const base = basePath.replace(/\/+$/, "");
  const target = targetPath.replace(/\/{2,}/g, "/").replace(/^\/?/, "/");
  if (!base) return target;
  if (target === base || target.startsWith(`${base}/`)) return target; // already prefixed
  return `${base}${target}`;
}

/**
 * Rebase an absolute (or root-relative) link onto SITE_URL while preserving
 * its path, query string and hash. Used on the links Better Auth generates so
 * the URL in the email always uses SITE_URL.
 *
 * Error messages never include the link itself: it carries a one-time token.
 */
export function withSiteBase(link: string, rawSite: string | undefined = process.env.SITE_URL): string {
  const base = siteBaseUrl(rawSite);
  let target: URL;
  try {
    target = new URL(link, `${base}/`);
  } catch {
    throw new Error("Could not build an authentication link: the generated link is malformed.");
  }
  const baseUrl = new URL(base);
  const out = new URL(baseUrl.origin);
  out.pathname = joinUrlPaths(baseUrl.pathname, target.pathname);
  out.search = target.search;
  out.hash = target.hash;
  return out.toString();
}
