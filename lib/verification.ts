/**
 * Email-verification policy shared by the auth server, the resend endpoint,
 * the email templates and the UI. Pure functions only (unit-testable).
 *
 * Resend cooldown: 60s after the 1st resend, then doubling (120, 240, …)
 * capped at 1 hour. A cooldown record older than 24h resets the counter.
 */
export const VERIFICATION_LINK_TTL_MINUTES = 30;
export const RESET_LINK_TTL_MINUTES = 60;
export const VERIFICATION_BASE_COOLDOWN_SECONDS = 60;
export const VERIFICATION_MAX_COOLDOWN_SECONDS = 60 * 60;
export const VERIFICATION_COOLDOWN_WINDOW_HOURS = 24;

/** Cooldown applied after the n-th resend (n >= 1): 60, 120, 240 … max 3600. */
export function verificationCooldownSeconds(attempt: number): number {
  const n = Number.isFinite(attempt) ? Math.max(1, Math.floor(attempt)) : 1;
  // 2 ** n overflows to Infinity beyond ~1024, which Math.min handles fine.
  return Math.min(VERIFICATION_BASE_COOLDOWN_SECONDS * 2 ** (n - 1), VERIFICATION_MAX_COOLDOWN_SECONDS);
}

export interface CooldownState { attempts: number; lastSentAt: string | null }

/** Parse the JSON stored in the verification row; malformed data means "no cooldown". */
export function parseCooldownState(value: string | null | undefined): CooldownState {
  try {
    const v = JSON.parse(value ?? "{}") as { attempts?: unknown; lastSentAt?: unknown };
    return {
      attempts: typeof v.attempts === "number" && Number.isFinite(v.attempts) ? Math.max(0, Math.floor(v.attempts)) : 0,
      lastSentAt: typeof v.lastSentAt === "string" ? v.lastSentAt : null,
    };
  } catch {
    return { attempts: 0, lastSentAt: null };
  }
}

/** Seconds the user must still wait (0 = may request now). */
export function retryAfterSeconds(state: CooldownState, now = Date.now()): number {
  if (!state.lastSentAt || state.attempts < 1) return 0;
  const sentAt = new Date(state.lastSentAt).getTime();
  if (!Number.isFinite(sentAt)) return 0;
  if (now - sentAt > VERIFICATION_COOLDOWN_WINDOW_HOURS * 60 * 60 * 1000) return 0; // stale: counter resets
  const allowedAt = sentAt + verificationCooldownSeconds(state.attempts) * 1000;
  return Math.max(0, Math.ceil((allowedAt - now) / 1000));
}

/** mm:ss for countdown labels. */
export function formatCountdown(totalSeconds: number): string {
  const s = Math.max(0, Math.ceil(totalSeconds));
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}
