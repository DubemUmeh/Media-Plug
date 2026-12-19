import { describe, it, expect } from "vitest";
import {
  VERIFICATION_MAX_COOLDOWN_SECONDS,
  formatCountdown,
  parseCooldownState,
  retryAfterSeconds,
  verificationCooldownSeconds,
} from "@/lib/verification";
import { escapeHtml, renderTransactionalEmail } from "@/lib/email/templates";

describe("verification resend cooldown", () => {
  it("starts at 60s, doubles, and caps at 1 hour", () => {
    expect(verificationCooldownSeconds(1)).toBe(60);
    expect(verificationCooldownSeconds(2)).toBe(120);
    expect(verificationCooldownSeconds(3)).toBe(240);
    expect(verificationCooldownSeconds(4)).toBe(480);
    expect(verificationCooldownSeconds(5)).toBe(960);
    expect(verificationCooldownSeconds(6)).toBe(1920);
    expect(verificationCooldownSeconds(7)).toBe(VERIFICATION_MAX_COOLDOWN_SECONDS);
    expect(verificationCooldownSeconds(8)).toBe(VERIFICATION_MAX_COOLDOWN_SECONDS);
    expect(verificationCooldownSeconds(5000)).toBe(VERIFICATION_MAX_COOLDOWN_SECONDS);
    expect(verificationCooldownSeconds(0)).toBe(60); // defensive
  });

  it("computes the remaining wait and lets the user retry after it", () => {
    const now = Date.now();
    const sentAt = new Date(now - 30_000).toISOString();
    expect(retryAfterSeconds({ attempts: 1, lastSentAt: sentAt }, now)).toBe(30);
    expect(retryAfterSeconds({ attempts: 2, lastSentAt: sentAt }, now)).toBe(90); // 120s total
    expect(retryAfterSeconds({ attempts: 1, lastSentAt: new Date(now - 61_000).toISOString() }, now)).toBe(0);
    expect(retryAfterSeconds({ attempts: 0, lastSentAt: sentAt }, now)).toBe(0);
    expect(retryAfterSeconds({ attempts: 1, lastSentAt: null }, now)).toBe(0);
  });

  it("resets the counter after the 24h window", () => {
    const stale = new Date(Date.now() - 25 * 60 * 60 * 1000).toISOString();
    expect(retryAfterSeconds({ attempts: 6, lastSentAt: stale })).toBe(0);
  });

  it("parses stored state defensively", () => {
    expect(parseCooldownState(JSON.stringify({ attempts: 3, lastSentAt: "2026-01-01T00:00:00.000Z" }))).toEqual({ attempts: 3, lastSentAt: "2026-01-01T00:00:00.000Z" });
    expect(parseCooldownState("not json")).toEqual({ attempts: 0, lastSentAt: null });
    expect(parseCooldownState(null)).toEqual({ attempts: 0, lastSentAt: null });
    expect(parseCooldownState(JSON.stringify({ attempts: -2 }))).toEqual({ attempts: 0, lastSentAt: null });
  });

  it("formats the countdown as mm:ss", () => {
    expect(formatCountdown(0)).toBe("00:00");
    expect(formatCountdown(65)).toBe("01:05");
    expect(formatCountdown(3600)).toBe("60:00");
  });
});

describe("transactional email template", () => {
  const url = "https://mediaplugs.example/api/auth/verify-email?token=a.b-c&callbackURL=%2Fverify-email%3Fflow%3Dverify";

  it("renders a branded HTML email with an escaped CTA link and a plain-text fallback", () => {
    const { html, text } = renderTransactionalEmail({
      heading: "Verify your email address",
      intro: "Confirm this address to finish setting up your Media Plug account.",
      ctaLabel: "Verify email",
      ctaUrl: url,
      expiresIn: "30 minutes",
      spamHint: true,
      siteUrl: "https://mediaplugs.example",
    });
    expect(html).toContain("Media<span style=\"color:#FF6B00;\">Plug</span>");
    expect(html).toContain(`href="${escapeHtml(url)}"`); // & becomes &amp; in the attribute
    expect(html).toContain("This link expires in <strong");
    expect(html).toContain("spam or junk folder");
    expect(html).not.toContain("<img");
    expect(text).toContain("Verify email: " + url);
    expect(text).toContain("30 minutes");
  });

  it("escapes user-controlled values", () => {
    expect(escapeHtml(`<script>"x"&'`)).toBe("&lt;script&gt;&quot;x&quot;&amp;&#39;");
    const { html, text } = renderTransactionalEmail({
      heading: "<b>Hi</b>", intro: "<script>alert(1)</script>", ctaLabel: "Go", ctaUrl: "https://x.example/?a=1&b=2", expiresIn: "1 hour",
    });
    expect(html).not.toContain("<script>alert");
    expect(html).not.toContain("<b>Hi</b>");
    expect(text).toContain("<script>alert(1)</script>"); // plain text keeps the raw value
  });
});
