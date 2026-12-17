import "server-only";
import { ApiError } from "@/lib/http";

/**
 * In-process sliding-window limiter.
 * NOTE: per-instance only — for multi-instance production use Redis/Upstash behind the same interface.
 * Better Auth also applies its own rate limiting to auth endpoints.
 */
const buckets = new Map<string, number[]>();
export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now(); const arr = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (arr.length >= limit) throw new ApiError(429, "RATE_LIMITED", "Too many requests. Please try again shortly.");
  arr.push(now); buckets.set(key, arr);
}
export function clientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
}
