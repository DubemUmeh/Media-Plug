import "server-only";
import nodemailer from "nodemailer";
import { renderTransactionalEmail } from "@/lib/email/templates";
import { siteBaseUrl } from "@/lib/site-url";
import { RESET_LINK_TTL_MINUTES, VERIFICATION_LINK_TTL_MINUTES } from "@/lib/verification";

/** Modular email sender (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS). No-op with console log when unset (dev only). */
let transporter: ReturnType<typeof nodemailer.createTransport> | null = null;
function getTransport() {
  if (transporter) return transporter;
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) return null;
  const port = Number(process.env.SMTP_PORT ?? 587);
  const secure = process.env.SMTP_SECURE === "true" || port === 465;
  transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
  });
  return transporter;
}
export async function sendEmail(to: string, subject: string, text: string, html?: string) {
  const from = process.env.SMTP_FROM ?? "Media Plug <no-reply@mediaplug.local>";
  const t = getTransport();
  if (!t) { console.warn(`[email:dev-noop] to=${to} subject=${subject}`); return; }
  await t.sendMail({ from, to, subject, text, ...(html ? { html } : {}) });
}

/** The public site URL, or undefined when SITE_URL is unset (footer link is then omitted). */
function optionalSiteUrl(): string | undefined {
  try { return siteBaseUrl(); } catch { return undefined; }
}

export const sendVerificationEmail = async (to: string, url: string) => {
  const { html, text } = renderTransactionalEmail({
    heading: "Verify your email address",
    intro: "Confirm this address to finish setting up your Media Plug account. We only use it for account security, order updates and receipts.",
    ctaLabel: "Verify email",
    ctaUrl: url,
    expiresIn: `${VERIFICATION_LINK_TTL_MINUTES} minutes`,
    spamHint: true,
    siteUrl: optionalSiteUrl(),
  });
  await sendEmail(to, "Verify your email address · Media Plug", text, html);
};

export const sendPasswordResetEmail = async (to: string, url: string) => {
  const { html, text } = renderTransactionalEmail({
    heading: "Reset your password",
    intro: "We received a request to reset the password for your Media Plug account. Choose a new password with the button below.",
    ctaLabel: "Reset password",
    ctaUrl: url,
    expiresIn: `${RESET_LINK_TTL_MINUTES} minutes`,
    spamHint: true,
    siteUrl: optionalSiteUrl(),
  });
  await sendEmail(to, "Reset your Media Plug password", text, html);
};
