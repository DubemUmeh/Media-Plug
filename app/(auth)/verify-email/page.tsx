"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ArrowLeft, CheckCircle2, Mail, ShieldAlert } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { authClient } from "@/lib/auth/auth-client";

/** Better Auth error codes appended to the callback URL by /api/auth/verify-email. */
const ERROR_MESSAGES: Record<string, string> = {
  TOKEN_EXPIRED: "This verification link has expired. Request a new one below.",
  INVALID_TOKEN: "This verification link is invalid. Request a new one below.",
  USER_NOT_FOUND: "No account matches this verification link.",
  INVALID_USER: "This verification link belongs to a different account.",
};

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const error = searchParams.get("error");
  const cameFromLink = searchParams.get("flow") === "verify";
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const resend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || busy) return;
    setBusy(true);
    // Same generic response whether or not the address exists (no account enumeration).
    await authClient.sendVerificationEmail({ email: email.trim(), callbackURL: "/verify-email?flow=verify" });
    setBusy(false);
    setSent(true);
  };

  const verified = cameFromLink && !error;

  return (
    <AuthShell
      title="Email verification"
      subtitle="Confirm the email address on your Media Plug account."
      footerPrompt={
        <Link href="/login" className="inline-flex items-center gap-1.5 font-semibold text-[#141414] hover:text-[oklch(65.33%_0.2227_34.41)]">
          <ArrowLeft className="size-3.5" /> Back to log in
        </Link>
      }
    >
      <div className="space-y-4">
        {verified ? (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="size-4 text-emerald-600" /> Email verified
            </div>
            <p className="mt-1 text-emerald-800">Your email address is confirmed. You can continue using your account.</p>
            <Link href="/login" className="mt-3 inline-block text-xs font-semibold underline underline-offset-4">
              Continue to log in
            </Link>
          </div>
        ) : error ? (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
            <div className="flex items-center gap-2 font-semibold">
              <ShieldAlert className="size-4" /> Verification failed
            </div>
            <p className="mt-1">{ERROR_MESSAGES[error] ?? "This verification link could not be used. Request a new one below."}</p>
          </div>
        ) : (
          <p className="text-sm text-neutral-600">Open the verification link from your email. If you did not receive it, request a new one.</p>
        )}

        {sent ? (
          <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-4 text-sm text-[#141414]">
            <p className="font-semibold">Check your inbox</p>
            <p className="mt-1 text-neutral-600">If an account exists for {email}, a new verification email is on its way.</p>
          </div>
        ) : (
          <form onSubmit={resend} className="space-y-3 noValidate">
            <label htmlFor="verify-email" className="block text-xs font-semibold uppercase tracking-wide text-neutral-700">
              Resend verification email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-neutral-400" />
              <input
                id="verify-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-11 w-full rounded-lg border border-neutral-300 bg-white pl-9 pr-3 text-sm text-[#141414] placeholder:text-neutral-400 outline-none transition focus:border-[#141414] focus:ring-2 focus:ring-[#141414]/10"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="h-11 w-full rounded-lg bg-[#141414] text-sm font-semibold text-white transition hover:bg-[#2a2a2a] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? "Sending..." : "Send verification email"}
            </button>
          </form>
        )}
      </div>
    </AuthShell>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <AuthShell title="Email verification" subtitle="Checking your verification link...">
          <div className="h-32 animate-pulse rounded-lg bg-neutral-100" />
        </AuthShell>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
