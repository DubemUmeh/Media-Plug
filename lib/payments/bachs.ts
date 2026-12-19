import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { Bachs, BachsWebhookError, webhooks } from "@bachs/sdk";
import { ApiError } from "@/lib/http";
import { env } from "@/lib/env";
import { decimalStringFromCents } from "@/lib/crypto";

/**
 * Bachs HQ integration (docs.bachs.io):
 * - POST /v1/checkout-sessions via SDK `checkoutSessions.create`, Bearer secret key server-side.
 * - Raw-amount wallet funding uses `pricing: { currency, amount: "42.00" }` (decimal string, never minor units).
 * - `reference` = our server-generated paymentRef (unique per org), `metadata` carries paymentId/userId.
 * - Returns hosted `checkout_url`; fulfilment ONLY via signed webhook or server-side session re-fetch.
 * - Webhook: HMAC-SHA256("{timestamp}.{rawBody}") in X-Bachs-Signature-V2 `t=…,v1=…`, 300s tolerance (SDK constructEvent).
 */
let client: Bachs | null = null;
export function getBachs(): Bachs {
  // The API client only needs the secret API key. The webhook signing secret is
  // checked separately in verifyBachsWebhook, so a missing webhook secret does
  // not take down checkout creation (and vice versa).
  if (!env().BACHS_API_KEY) throw new ApiError(503, "PAYMENT_PROVIDER_NOT_CONFIGURED", "Bachs HQ is not configured on the server (BACHS_API_KEY).");
  client ??= new Bachs({ apiKey: env().BACHS_API_KEY!, logLevel: "off" });
  return client;
}
/** Environment implied by the configured key prefix (same rule the SDK uses). */
export function bachsEnvironment(): "sandbox" | "production" {
  return (env().BACHS_API_KEY ?? "").startsWith("sk_sandbox_") ? "sandbox" : "production";
}
/** REST base for documented endpoints the SDK has no resource for (verified against docs.bachs.io). */
export function bachsRestBaseUrl(): string {
  return bachsEnvironment() === "sandbox" ? "https://sandbox-api.bachs.io/v1" : "https://api.bachs.io/v1";
}
export interface InitiateInput { paymentId: string; paymentRef: string; userId: string; email: string; name: string; amountCents: number; currency: string; }
export async function createWalletFundingCheckout(input: InitiateInput) {
  const base = env().BETTER_AUTH_URL.replace(/\/$/, "");
  const sdk = getBachs();
  const session = await sdk.checkoutSessions.create({
    pricing: { currency: input.currency, amount: decimalStringFromCents(input.amountCents) },
    customer: { email: input.email, name: input.name || input.email },
    customer_creation: "always", // keep deposits on file as customers for the admin wallet
    reference: input.paymentRef,
    metadata: { paymentId: input.paymentId, paymentRef: input.paymentRef, userId: input.userId, purpose: "wallet_funding" },
    success_url: `${base}/dashboard/wallet?deposit=success&paymentRef=${encodeURIComponent(input.paymentRef)}`,
    cancel_url: `${base}/dashboard/wallet/deposit?deposit=cancelled&paymentRef=${encodeURIComponent(input.paymentRef)}`,
    expires_in_minutes: 60,
  }, { idempotencyKey: `wallet-funding-${input.paymentId}` });
  return { checkoutId: session.checkout_id, checkoutUrl: session.checkout_url, expiresAt: session.expires_at, status: session.status };
}
export async function fetchCheckoutSession(checkoutId: string) {
  return getBachs().checkoutSessions.get(checkoutId);
}
/** Verify a Bachs delivery. Uses the official SDK verifier (raw body + headers + endpoint signing secret). */
export function verifyBachsWebhook(rawBody: string, headers: Headers) {
  const secret = env().BACHS_WEBHOOK_SECRET;
  if (!secret || secret === "replace-me") throw new ApiError(503, "PAYMENT_PROVIDER_NOT_CONFIGURED", "Bachs webhook secret is not configured (still set to the .env.example placeholder).");
  try { return webhooks.constructEvent(rawBody, headers, secret); }
  catch (e) { if (e instanceof BachsWebhookError) throw new ApiError(400, "INVALID_WEBHOOK_SIGNATURE", "Invalid Bachs webhook signature."); throw e; }
}
/** Pure documented-algorithm verifier (X-Bachs-Signature-V2), exported for tests / fallback review. */
export function verifyBachsSignatureV2(rawBody: string, header: string, secret: string, nowSeconds = Math.floor(Date.now() / 1000), toleranceSeconds = 300): boolean {
  const parts = header.split(",").map((s) => s.split("=") as [string, string?]);
  const t = parts.find(([k]) => k.trim() === "t")?.[1];
  if (!t) return false;
  const ts = Number.parseInt(t, 10);
  if (!Number.isFinite(ts) || Math.abs(nowSeconds - ts) > toleranceSeconds) return false;
  const expected = createHmac("sha256", secret).update(`${ts}.`).update(rawBody).digest("hex");
  return parts.filter(([k]) => k.trim() === "v1").some(([, v]) => {
    if (!v) return false; const a = Buffer.from(expected), b = Buffer.from(v.trim());
    return a.length === b.length && timingSafeEqual(a, b);
  });
}
