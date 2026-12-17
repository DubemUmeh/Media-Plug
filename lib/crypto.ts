import "server-only";
import { createCipheriv, createDecipheriv, randomBytes, createHmac, timingSafeEqual } from "node:crypto";

/** AES-256-GCM for vault credentials at rest. Key: CREDENTIALS_ENCRYPTION_KEY (64 hex chars or base64 32 bytes). */
function key(): Buffer {
  const raw = process.env.CREDENTIALS_ENCRYPTION_KEY ?? "";
  if (!raw) throw new Error("CREDENTIALS_ENCRYPTION_KEY is not configured (32 bytes hex/base64). See BACKEND.md.");
  const buf = /^[0-9a-fA-F]{64}$/.test(raw) ? Buffer.from(raw, "hex") : Buffer.from(raw, "base64");
  if (buf.length !== 32) throw new Error("CREDENTIALS_ENCRYPTION_KEY must decode to exactly 32 bytes.");
  return buf;
}
export function encryptSecret(plaintext: string): string {
  const iv = randomBytes(12); const c = createCipheriv("aes-256-gcm", key(), iv);
  const enc = Buffer.concat([c.update(plaintext, "utf8"), c.final()]);
  return `v1.${iv.toString("base64")}.${c.getAuthTag().toString("base64")}.${enc.toString("base64")}`;
}
export function decryptSecret(payload: string): string {
  const [v, ivB, tagB, dataB] = payload.split(".");
  if (v !== "v1" || !ivB || !tagB || !dataB) throw new Error("Malformed encrypted secret.");
  const d = createDecipheriv("aes-256-gcm", key(), Buffer.from(ivB, "base64"));
  d.setAuthTag(Buffer.from(tagB, "base64"));
  return Buffer.concat([d.update(Buffer.from(dataB, "base64")), d.final()]).toString("utf8");
}
/** Constant-time compare helper (also used by webhook verifier tests). */
export function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a), bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}
export { createHmac };
export const newId = (prefix: string) => `${prefix}_${randomBytes(9).toString("hex")}`; // server-generated ids/refs base
export const centsFromDollars = (n: number) => Math.round(n * 100);
export const dollarsFromCents = (c: number) => Math.round(c) / 100;
export const decimalStringFromCents = (c: number) => (c / 100).toFixed(2);
export const centsFromDecimalString = (s: string) => Math.round(Number.parseFloat(s) * 100);
