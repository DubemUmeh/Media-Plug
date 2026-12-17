"use client";
export class ApiClientError extends Error {
  constructor(public status: number, public code: string, message: string, public extra?: Record<string, unknown>) { super(message); }
}
export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, { headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) }, ...init });
  const body = await res.json().catch(() => ({} as Record<string, unknown>));
  if (!res.ok || (body as { ok?: boolean }).ok === false) {
    const e = (body as { error?: { code?: string; message?: string } }).error ?? {};
    throw new ApiClientError(res.status, e.code ?? "HTTP_ERROR", e.message ?? res.statusText, body as Record<string, unknown>);
  }
  return (body as { data: T }).data;
}
export const newIdempotencyKey = () => `idem_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
