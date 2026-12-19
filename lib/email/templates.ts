/**
 * Transactional email rendering for Media Plug. Pure functions (no
 * server-only imports) so the markup can be unit-tested. Table-based layout
 * with inline styles for email-client compatibility; no external images.
 */

export interface TransactionalEmailInput {
  heading: string;
  intro: string;
  ctaLabel: string;
  ctaUrl: string;
  expiresIn: string;
  spamHint?: boolean;
  siteUrl?: string;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const BRAND = "#FF6B00";
const INK = "#141414";
const MUTED = "#6B7280";
const BORDER = "#E7E2DA";
const CANVAS = "#F4F1EC";

export function renderTransactionalEmail(input: TransactionalEmailInput): { html: string; text: string } {
  const url = escapeHtml(input.ctaUrl);
  const site = input.siteUrl ? escapeHtml(input.siteUrl) : "";
  const year = new Date().getFullYear();
  const spam = input.spamHint
    ? " If you don't see this email, check your spam or junk folder."
    : "";

  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(input.heading)}</title></head>
<body style="margin:0;padding:0;background:${CANVAS};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${CANVAS};padding:32px 16px;">
  <tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FFFFFF;border:1px solid ${BORDER};border-radius:14px;overflow:hidden;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
      <tr><td style="height:4px;background:${BRAND};font-size:0;line-height:0;">&nbsp;</td></tr>
      <tr><td style="padding:28px 32px 8px;">
        <span style="font-size:18px;font-weight:800;letter-spacing:-0.4px;color:${INK};">Media<span style="color:${BRAND};">Plug</span></span>
      </td></tr>
      <tr><td style="padding:8px 32px 0;">
        <h1 style="margin:0 0 12px;font-size:22px;line-height:1.3;color:${INK};font-weight:700;">${escapeHtml(input.heading)}</h1>
        <p style="margin:0 0 20px;font-size:14px;line-height:1.65;color:#374151;">${escapeHtml(input.intro)}${spam}</p>
      </td></tr>
      <tr><td style="padding:0 32px 8px;">
        <a href="${url}" style="display:inline-block;background:${INK};color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:600;padding:12px 22px;border-radius:10px;">${escapeHtml(input.ctaLabel)}</a>
      </td></tr>
      <tr><td style="padding:16px 32px 0;">
        <p style="margin:0 0 8px;font-size:12px;line-height:1.6;color:${MUTED};">
          This link expires in <strong style="color:#374151;">${escapeHtml(input.expiresIn)}</strong>. If the button doesn't work, copy this address into your browser:
        </p>
        <p style="margin:0;font-size:11px;line-height:1.6;word-break:break-all;"><a href="${url}" style="color:${BRAND};text-decoration:underline;">${url}</a></p>
      </td></tr>
      <tr><td style="padding:24px 32px 28px;">
        <p style="margin:0;font-size:12px;line-height:1.6;color:${MUTED};">
          If you didn't request this, you can safely ignore this email.
        </p>
      </td></tr>
      <tr><td style="padding:18px 32px;background:#FAF8F5;border-top:1px solid ${BORDER};">
        <p style="margin:0;font-size:11px;line-height:1.6;color:${MUTED};">
          Media Plug · Verified social media accounts${site ? ` · <a href="${site}" style="color:${MUTED};text-decoration:underline;">${site}</a>` : ""}
        </p>
        <p style="margin:4px 0 0;font-size:11px;color:#9CA3AF;">© ${year} Media Plug. All rights reserved.</p>
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;

  const text = [
    input.heading,
    "",
    `${input.intro}${spam}`,
    "",
    `${input.ctaLabel}: ${input.ctaUrl}`,
    "",
    `This link expires in ${input.expiresIn}.`,
    "If you didn't request this, you can safely ignore this email.",
    "",
    "Media Plug · Verified social media accounts",
    site ? site : "",
  ].filter((line) => line !== null).join("\n").trimEnd();

  return { html, text };
}
