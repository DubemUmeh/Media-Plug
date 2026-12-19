import { describe, it, expect } from "vitest";
import { createHmac } from "node:crypto";
import { verifyBachsSignatureV2 } from "@/lib/payments/bachs";
import { classifyBachsEvent, paymentAmountCheck } from "@/lib/payments/webhook.service";
import { webhooks } from "@bachs/sdk";
import { centsFromDollars, dollarsFromCents, decimalStringFromCents, centsFromDecimalString, encryptSecret, decryptSecret } from "@/lib/crypto";
import { checkoutSchema, depositSchema, walletAdjustSchema, verificationSubmitSchema } from "@/lib/validations";
import { MIN_DEPOSIT_CENTS, MAX_DEPOSIT_CENTS } from "@/lib/wallet/wallet.service";

// --- Bachs webhook verification (documented algorithm) ---
describe("Bachs webhook signature", () => {
  const secret = "whsec_test";
  const body = JSON.stringify({ id: "evt_1", type: "collection.succeeded", data: { amount: "42.00", currency: "USD" } });
  const sign = (b: string, t: number) => `t=${t},v1=${createHmac("sha256", secret).update(`${t}.${b}`).digest("hex")}`;
  it("accepts a valid signature", () => { const t = Math.floor(Date.now() / 1000); expect(verifyBachsSignatureV2(body, sign(body, t), secret, t)).toBe(true); });
  it("rejects tampered body", () => { const t = Math.floor(Date.now() / 1000); expect(verifyBachsSignatureV2(body + "x", sign(body, t), secret, t)).toBe(false); });
  it("rejects replay older than tolerance", () => { const t = Math.floor(Date.now() / 1000) - 3600; expect(verifyBachsSignatureV2(body, sign(body, t), secret, Math.floor(Date.now() / 1000))).toBe(false); });
  it("rejects wrong secret", () => { const t = Math.floor(Date.now() / 1000); expect(verifyBachsSignatureV2(body, sign(body, t), "wrong", t)).toBe(false); });
  it("matches the official SDK verifier (accept + tamper)", () => {
    const t = Math.floor(Date.now() / 1000);
    const envelope = JSON.stringify({ id: "evt_1", type: "collection.succeeded", created_at: new Date().toISOString(), organization_id: "acct_1", data: { amount: "42.00", currency: "USD" } });
    const headers = new Headers({ "X-Bachs-Signature-V2": sign(envelope, t) });
    expect(webhooks.constructEvent(envelope, headers, secret).id).toBe("evt_1");
    expect(() => webhooks.constructEvent(envelope + "x", headers, secret)).toThrow();
  });
});

// --- Bachs event handling rules ---
describe("Bachs event classification & amount checks", () => {
  it("treated collection.succeeded as fulfilment and paid checkout only", () => {
    expect(classifyBachsEvent("collection.succeeded", {})).toBe("success");
    expect(classifyBachsEvent("checkout.completed", { payment_status: "paid" })).toBe("success");
    expect(classifyBachsEvent("checkout.completed", { payment_status: "no_payment_required" })).toBe("ignored");
  });
  it("classifies failures, refunds and record-only events", () => {
    expect(classifyBachsEvent("collection.failed", {})).toBe("failure");
    expect(classifyBachsEvent("checkout.expired", {})).toBe("failure");
    expect(classifyBachsEvent("collection.underpaid", {})).toBe("needs_reconciliation");
    expect(classifyBachsEvent("refund.paid", {})).toBe("refund_paid");
    expect(classifyBachsEvent("payout.paid", {})).toBe("record_only");
    expect(classifyBachsEvent("customer.subscription.created", {})).toBe("record_only");
  });
  it("requires an exact amount + currency before crediting", () => {
    const pay = { amountCents: 4250, currency: "USD" };
    expect(paymentAmountCheck({ amount: "42.50", currency: "USD" }, pay)).toBe("match");
    expect(paymentAmountCheck({ amount: "42.51", currency: "USD" }, pay)).toBe("mismatch");
    expect(paymentAmountCheck({ amount: "42.50", currency: "NGN" }, pay)).toBe("mismatch");
    expect(paymentAmountCheck({ amount: undefined, currency: "USD" }, pay)).toBe("missing");
    expect(paymentAmountCheck({ amount: "42.50" }, pay)).toBe("missing");
  });
});

// --- Money ---
describe("money conversion", () => {
  it("round-trips dollars/cents and decimal strings", () => {
    expect(centsFromDollars(42.5)).toBe(4250);
    expect(dollarsFromCents(4250)).toBe(42.5);
    expect(decimalStringFromCents(4250)).toBe("42.50");
    expect(centsFromDecimalString("42.50")).toBe(4250);
    expect(centsFromDecimalString("0.01")).toBe(1);
  });
  it("deposit limits are sane", () => { expect(MIN_DEPOSIT_CENTS).toBe(2500); expect(MAX_DEPOSIT_CENTS).toBe(1_000_000); });
});

// --- Vault credentials encryption ---
describe("credentials encryption", () => {
  it("round-trips and is not plaintext", () => {
    process.env.CREDENTIALS_ENCRYPTION_KEY = "0".repeat(64);
    const enc = encryptSecret("sekret-password");
    expect(enc).not.toContain("sekret");
    expect(decryptSecret(enc)).toBe("sekret-password");
  });
});

// --- Validation (server-side schemas are the trust boundary for input) ---
describe("zod schemas", () => {
  it("checkout requires items + idempotency key, rejects qty 0", () => {
    expect(checkoutSchema.safeParse({ items: [{ productId: "p1", quantity: 1 }], idempotencyKey: "abc12345" }).success).toBe(true);
    expect(checkoutSchema.safeParse({ items: [{ productId: "p1", quantity: 0 }], idempotencyKey: "abc12345" }).success).toBe(false);
    expect(checkoutSchema.safeParse({ items: [{ productId: "p1", quantity: 1 }] }).success).toBe(false);
  });
  it("deposit requires USD", () => {
    expect(depositSchema.safeParse({ amount: 100, currency: "USD" }).success).toBe(true);
    expect(depositSchema.safeParse({ amount: 100, currency: "EUR" }).success).toBe(false);
  });
  it("wallet adjustment requires reason + idempotency key", () => {
    expect(walletAdjustSchema.safeParse({ userId: "u", amount: 10, direction: "credit", reason: "", idempotencyKey: "x1234567" }).success).toBe(false);
    expect(walletAdjustSchema.safeParse({ userId: "u", amount: 10, direction: "credit", reason: "fix", idempotencyKey: "x1234567" }).success).toBe(true);
  });
  it("verification submission validates doc type/mime", () => {
    const ok = { fullName: "A B", dateOfBirth: "1990-01-01", country: "US", documentType: "passport", documentReference: "k/1", documentMimeType: "image/png", documentSizeBytes: 100 };
    expect(verificationSubmitSchema.safeParse(ok).success).toBe(true);
    expect(verificationSubmitSchema.safeParse({ ...ok, documentMimeType: "text/html" }).success).toBe(false);
  });
});
