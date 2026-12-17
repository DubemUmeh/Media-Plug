import "server-only";
import nodemailer from "nodemailer";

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
export async function sendEmail(to: string, subject: string, text: string) {
  const from = process.env.SMTP_FROM ?? "Media Plug <no-reply@mediaplug.local>";
  const t = getTransport();
  if (!t) { console.warn(`[email:dev-noop] to=${to} subject=${subject}`); return; }
  await t.sendMail({ from, to, subject, text });
}
export const sendVerificationEmail = (to: string, url: string) =>
  sendEmail(to, "Verify your Media Plug email", `Confirm your email to activate your account:\n${url}\n\nIgnore this if you did not sign up.`);
export const sendPasswordResetEmail = (to: string, url: string) =>
  sendEmail(to, "Reset your Media Plug password", `Reset your password:\n${url}\n\nIgnore this if you did not request it.`);
