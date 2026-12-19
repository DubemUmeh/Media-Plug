import "server-only";
import { getBachs, bachsRestBaseUrl } from "@/lib/payments/bachs";
import { env } from "@/lib/env";
import { ApiError } from "@/lib/http";

/**
 * Server-side Bachs merchant-account access for the admin wallet.
 * - The official SDK (@bachs/sdk) covers balances, payments, payouts, payout
 *   destinations, payout quotes and subscriptions.
 * - The SDK has no resource for customers, refunds or webhook logs, so those
 *   use the documented REST endpoints from docs.bachs.io via bachsRest().
 * Never import this from client code: it reads the secret API key.
 */

export interface BachsBalance { currency: string; available_balance: string; pending_balance: string; held_for_disputes?: string }
export interface BachsBalances { account_id: string; balances: BachsBalance[]; total_balance_usd: string }
export interface BachsPage<T> { items: T[]; total: number; hasMore: boolean }

export async function getBachsAccountInfo() {
  const sdk = getBachs();
  // Account metadata (name, currencies, capabilities) is only on the REST account object.
  const account = await bachsRest<Record<string, unknown>>("/accounts/" + (await getBachsBalances()).account_id);
  return { account, environment: sdk.environment };
}

export async function getBachsBalances(): Promise<BachsBalances> {
  return (await getBachs().balances.get()) as unknown as BachsBalances;
}

export async function listBachsPayments(p: { limit?: number; offset?: number; status?: string }) {
  const res = await getBachs().payments.list({
    limit: p.limit ?? 20, offset: p.offset ?? 0,
    ...(p.status ? { status_filter: p.status as never } : {}),
  });
  return { items: res.items, total: res.pagination.total, hasMore: res.pagination.has_more };
}

export async function getBachsPayment(id: string) {
  return getBachs().payments.get(id);
}

export async function listBachsPayouts(p: { limit?: number; offset?: number; status?: string }) {
  const res = await getBachs().payouts.list({ limit: p.limit ?? 20, offset: p.offset ?? 0, ...(p.status ? { status_filter: p.status as never } : {}) });
  return { items: res.items, total: res.total, hasMore: (p.offset ?? 0) + res.items.length < res.total };
}

export async function listBachsSubscriptions(p: { limit?: number; offset?: number; status?: string }) {
  const res = await getBachs().subscriptions.list({ limit: p.limit ?? 20, offset: p.offset ?? 0, ...(p.status ? { status: p.status as never } : {}) });
  return { items: res.items, total: res.pagination.total, hasMore: res.pagination.has_more };
}

export async function listBachsPayoutDestinations() {
  const res = await getBachs().payoutDestinations.list({ limit: 100 });
  return res.destinations;
}

export async function createBachsPayoutQuote(from: string, to: string, amount: string) {
  return getBachs().payoutQuotes.create({ from_currency: from, to_currency: to, amount });
}

/** Payout initiation: only via the official SDK; amount is what the destination receives. */
export async function createBachsPayout(input: { destination: string; amount?: string; quote_id?: string; reference?: string }, idempotencyKey: string) {
  const sdk = getBachs();
  const args = input.quote_id ? { destination: input.destination, quote_id: input.quote_id, reference: input.reference } : { destination: input.destination, amount: input.amount!, reference: input.reference };
  return sdk.payouts.create(args, { idempotencyKey });
}

/* ---------- REST-only resources (no SDK resource exists) ---------- */

export async function bachsRest<T>(path: string, init?: { method?: string; body?: unknown; idempotencyKey?: string }): Promise<T> {
  const key = env().BACHS_API_KEY;
  if (!key) throw new ApiError(503, "PAYMENT_PROVIDER_NOT_CONFIGURED", "BACHS_API_KEY is not configured.");
  const headers: Record<string, string> = { Authorization: `Bearer ${key}` };
  if (init?.body !== undefined) headers["Content-Type"] = "application/json";
  if (init?.idempotencyKey) headers["Idempotency-Key"] = init.idempotencyKey;
  const res = await fetch(`${bachsRestBaseUrl()}${path}`, {
    method: init?.method ?? "GET", headers, cache: "no-store",
    body: init?.body === undefined ? undefined : JSON.stringify(init.body),
  });
  const text = await res.text();
  let parsed: unknown = null;
  try { parsed = text ? JSON.parse(text) : null; } catch { parsed = text; }
  if (!res.ok) {
    const err = parsed as { detail?: string; error_code?: string } | null;
    // Provider-side errors surface with their own code; nothing is retried blindly.
    throw new ApiError(res.status >= 500 ? 502 : res.status, err?.error_code ?? "BACHS_API_ERROR", err?.detail ?? `Bachs request failed (${res.status}).`);
  }
  return parsed as T;
}

export function listBachsCustomers(p: { limit?: number; offset?: number; search?: string }) {
  const qs = new URLSearchParams({ limit: String(p.limit ?? 20), offset: String(p.offset ?? 0) });
  if (p.search) qs.set("search", p.search);
  return bachsRest<{ items: Record<string, unknown>[]; pagination: { total: number; has_more: boolean } }>(`/customers?${qs}`);
}

export function listBachsRefunds(p: { limit?: number; offset?: number; status?: string }) {
  const qs = new URLSearchParams({ limit: String(p.limit ?? 20), offset: String(p.offset ?? 0) });
  if (p.status) qs.set("status", p.status);
  return bachsRest<{ items: Record<string, unknown>[]; total: number }>(`/refunds?${qs}`);
}

/** Create a refund for a completed payment. Bachs validates refundability and reserves the balance itself. */
export function createBachsRefund(input: { chargeId: string; reference: string; amount?: string; reason?: string }, idempotencyKey: string) {
  return bachsRest<Record<string, unknown>>("/refunds", {
    method: "POST", idempotencyKey,
    body: { charge_id: input.chargeId, reference: input.reference, ...(input.amount ? { amount: input.amount } : {}), ...(input.reason ? { reason: input.reason } : {}) },
  });
}

export function listBachsWebhookEndpoints() {
  return bachsRest<{ items: Record<string, unknown>[] }>("/webhooks/endpoints?limit=50");
}

export function listBachsWebhookEvents(p: { limit?: number; offset?: number }) {
  return bachsRest<{ items: Record<string, unknown>[]; pagination?: { total?: number } }>(`/webhooks/events?limit=${p.limit ?? 20}&offset=${p.offset ?? 0}`);
}

export function getBachsWebhookEvent(eventId: string) {
  return bachsRest<Record<string, unknown>>(`/webhooks/events/${encodeURIComponent(eventId)}`);
}

/** Official replay is supported at the endpoint-event level (POST .../resend, scope webhooks:write). */
export function resendBachsWebhookEvent(endpointId: string, eventId: string) {
  return bachsRest<Record<string, unknown>>(`/webhooks/endpoints/${encodeURIComponent(endpointId)}/events/${encodeURIComponent(eventId)}/resend`, { method: "POST" });
}

export function listBachsRequestLogs(p: { limit?: number; offset?: number }) {
  return bachsRest<{ items: Record<string, unknown>[] }>(`/request_logs?limit=${p.limit ?? 20}&offset=${p.offset ?? 0}`);
}
