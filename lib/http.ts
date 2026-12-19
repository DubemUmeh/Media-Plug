import "server-only";
import { unstable_rethrow } from "next/navigation";
import { ZodError, type ZodType } from "zod";

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public extra?: Record<string, unknown>) {
    super(message); this.name = "ApiError";
  }
}
export const unauthenticated = () => new ApiError(401, "UNAUTHENTICATED", "Authentication required.");
export const forbidden = (msg = "Forbidden.") => new ApiError(403, "FORBIDDEN", msg);
export const verificationRequired = () =>
  new ApiError(403, "VERIFICATION_REQUIRED", "Your account must be verified before this operation. Complete identity verification first.", { redirectTo: "/dashboard/settings/profile" });
export const notFound = (what = "Resource") => new ApiError(404, "NOT_FOUND", `${what} not found.`);
export const conflict = (msg: string, code = "CONFLICT") => new ApiError(409, code, msg);
export const badRequest = (msg: string, code = "VALIDATION_ERROR") => new ApiError(400, code, msg);

export function jsonOk(data: unknown, status = 200) {
  return Response.json({ ok: true, data }, { status });
}
export function errorResponse(err: unknown): Response {
  if (err instanceof ApiError)
    return Response.json({ ok: false, error: { code: err.code, message: err.message, ...(err.extra ?? {}) } }, { status: err.status });
  if (err instanceof ZodError)
    return Response.json({ ok: false, error: { code: "VALIDATION_ERROR", message: "Invalid request.", issues: err.issues.map((i) => ({ path: i.path.join("."), message: i.message })) } }, { status: 400 });
  console.error("[api] unhandled", err);
  return Response.json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Internal server error." } }, { status: 500 });
}
/** Wrap a route handler with consistent error responses.
 *  Framework signals (prerender bailout, redirect, notFound) are rethrown so
 *  Next can handle them; only real application errors become JSON responses. */
export function handler<F extends (...a: never[]) => Promise<Response>>(fn: F): F {
  return (async (...args: never[]) => {
    try { return await fn(...args); }
    catch (e) { unstable_rethrow(e); return errorResponse(e); }
  }) as F;
}
export async function parseBody<T>(req: Request, schema: ZodType<T>): Promise<T> {
  let body: unknown;
  try { body = await req.json(); } catch { throw badRequest("Request body must be valid JSON."); }
  return schema.parse(body); // ZodError -> 400 via handler
}
export function paginationParams(url: URL, maxPageSize = 100) {
  const page = Math.max(1, Number.parseInt(url.searchParams.get("page") ?? "1", 10) || 1);
  const pageSize = Math.min(maxPageSize, Math.max(1, Number.parseInt(url.searchParams.get("pageSize") ?? "20", 10) || 20));
  return { page, pageSize, offset: (page - 1) * pageSize };
}
export const pageMeta = (total: number, page: number, pageSize: number) => ({ total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) });
