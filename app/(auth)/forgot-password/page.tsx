"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ArrowLeft, CheckCircle2, Eye, EyeOff, KeyRound, Lock, Mail } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { authClient } from "@/lib/auth/auth-client";

function ForgotPasswordContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const magicToken = searchParams.get("token");
  // /api/auth/reset-password/:token redirects back with ?error=INVALID_TOKEN when
  // the link is expired or already used, and ?token=... when it is valid.
  const linkError = searchParams.get("error");

  // Step 1: Request magic URL
  const [email, setEmail] = useState("");
  const [magicSent, setMagicSent] = useState(false);

  // Step 2: Enter new password (via magic URL ?token=...)
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [resetDone, setResetDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRequestMagic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError("Please enter the email address associated with your account.");
      return;
    }
    setError(null);
    const res = await authClient.requestPasswordReset({ email: email.trim(), redirectTo: "/forgot-password" });
    if (res.error && process.env.NEXT_PUBLIC_DEMO_FALLBACK !== "true") { setError(res.error.message ?? "Could not send reset email."); return; }
    setMagicSent(true);
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      setError("Your new password must be at least 8 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match. Please re-enter them.");
      return;
    }
    setError(null);
    const res = await authClient.resetPassword({ token: magicToken ?? "", newPassword });
    if (res.error && process.env.NEXT_PUBLIC_DEMO_FALLBACK !== "true") { setError(res.error.message ?? "This reset link is invalid or expired."); return; }
    setResetDone(true);
  };

  if (magicToken) {
    return (
      <AuthShell
        title="Set a new password"
        subtitle="Your magic reset link is verified. Choose a strong new password for your Media Plug account."
        footerPrompt={
          <Link href="/login" className="inline-flex items-center gap-1.5 font-semibold text-[#141414] hover:text-[oklch(65.33%_0.2227_34.41)]">
            <ArrowLeft className="size-3.5" /> Back to log in
          </Link>
        }
      >
        {resetDone ? (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="size-4 text-emerald-600" />
              Password updated
            </div>
            <p className="mt-1 text-emerald-800">
              Your password has been reset. You can now log in with your new credentials.
            </p>
            <Link
              href="/login"
              className="mt-4 inline-flex h-10 w-full items-center justify-center rounded-lg bg-[#141414] text-xs font-semibold text-white hover:bg-[#2a2a2a]"
            >
              Return to log in
            </Link>
          </div>
        ) : (
          <form onSubmit={handleResetPassword} className="space-y-4" noValidate>
            {error ? (
              <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                <p>{error}</p>
                <button
                  type="button"
                  onClick={() => router.replace("/forgot-password")}
                  className="mt-2 font-semibold underline underline-offset-4"
                >
                  Request a new reset link
                </button>
              </div>
            ) : null}

            <div className="space-y-1.5">
              <label htmlFor="new-password" className="block text-xs font-semibold uppercase tracking-wide text-neutral-700">
                New password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-neutral-400" />
                <input
                  id="new-password"
                  type={showNew ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="h-11 w-full rounded-lg border border-neutral-300 bg-white pl-9 pr-10 text-sm text-[#141414] placeholder:text-neutral-400 outline-none transition focus:border-[#141414] focus:ring-2 focus:ring-[#141414]/10"
                />
                <button
                  type="button"
                  onClick={() => setShowNew((s) => !s)}
                  aria-label={showNew ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-neutral-500 hover:text-[#141414]"
                >
                  {showNew ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="confirm-password" className="block text-xs font-semibold uppercase tracking-wide text-neutral-700">
                Confirm new password
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-neutral-400" />
                <input
                  id="confirm-password"
                  type={showConfirm ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your new password"
                  className="h-11 w-full rounded-lg border border-neutral-300 bg-white pl-9 pr-10 text-sm text-[#141414] placeholder:text-neutral-400 outline-none transition focus:border-[#141414] focus:ring-2 focus:ring-[#141414]/10"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((s) => !s)}
                  aria-label={showConfirm ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-neutral-500 hover:text-[#141414]"
                >
                  {showConfirm ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="h-11 w-full rounded-lg bg-[#141414] text-sm font-semibold text-white transition hover:bg-[#2a2a2a] active:translate-y-px cursor-pointer"
            >
              Update password
            </button>
          </form>
        )}
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Reset your password"
      subtitle="Enter the email address for your Media Plug account and we will send you a magic URL to set a new password."
      footerPrompt={
        <Link href="/login" className="inline-flex items-center gap-1.5 font-semibold text-[#141414] hover:text-[oklch(65.33%_0.2227_34.41)]">
          <ArrowLeft className="size-3.5" /> Back to log in
        </Link>
      }
    >
      {magicSent ? (
        <div className="space-y-4">
          <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-4 text-sm text-[#141414]">
            <p className="font-semibold">Check your inbox</p>
            <p className="mt-1 text-neutral-600">
              We sent a one-time magic URL to <span className="font-medium text-[#141414]">{email}</span>. Open the link
              in that email to enter your new password.
            </p>
          </div>


          <button
            type="button"
            onClick={() => setMagicSent(false)}
            className="w-full text-center text-xs text-neutral-500 hover:text-[#141414] underline underline-offset-4 cursor-pointer"
          >
            Try a different email address
          </button>
        </div>
      ) : (
        <form onSubmit={handleRequestMagic} className="space-y-4" noValidate>
          {linkError ? (
            <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
              <p className="font-semibold">This reset link is no longer valid</p>
              <p className="mt-1">It may have expired or already been used. Enter your email below to request a new one.</p>
            </div>
          ) : null}
          {error ? (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {error}
            </div>
          ) : null}

          <div className="space-y-1.5">
            <label htmlFor="reset-email" className="block text-xs font-semibold uppercase tracking-wide text-neutral-700">
              Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-neutral-400" />
              <input
                id="reset-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-11 w-full rounded-lg border border-neutral-300 bg-white pl-9 pr-3 text-sm text-[#141414] placeholder:text-neutral-400 outline-none transition focus:border-[#141414] focus:ring-2 focus:ring-[#141414]/10"
              />
            </div>
          </div>

          <button
            type="submit"
            className="h-11 w-full rounded-lg bg-[#141414] text-sm font-semibold text-white transition hover:bg-[#2a2a2a] active:translate-y-px cursor-pointer"
          >
            Send magic link
          </button>
        </form>
      )}
    </AuthShell>
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense
      fallback={
        <AuthShell title="Reset your password" subtitle="Loading password reset form...">
          <div className="h-32 animate-pulse rounded-lg bg-neutral-100" />
        </AuthShell>
      }
    >
      <ForgotPasswordContent />
    </Suspense>
  );
}
