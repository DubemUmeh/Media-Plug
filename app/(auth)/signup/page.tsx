"use client";

import Link from "next/link";
import { useState } from "react";
import { Eye, EyeOff, Lock, Mail, User } from "lucide-react";
import { FaApple, FaGoogle } from "react-icons/fa6";
import { toast } from "sonner";
import { AuthShell } from "@/components/auth/auth-shell";
import { authClient } from "@/lib/auth/auth-client";

export default function SignupPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  // Honor ?callbackUrl= (validated like the login page) so purchase-intent
  // redirects (/dashboard/shop?add=…) survive the sign-up → log-in step.
  const [callbackUrl] = useState(() => {
    if (typeof window === "undefined") return null;
    const raw = new URLSearchParams(window.location.search).get("callbackUrl");
    return raw && raw.startsWith("/") && !raw.startsWith("//") && raw.startsWith("/dashboard") ? raw : null;
  });
  const loginHref = callbackUrl ? `/login?callbackUrl=${encodeURIComponent(callbackUrl)}` : "/login";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    if (!name.trim() || !email.trim() || password.length < 8) {
      setError("Please enter your name, a valid email, and a password of at least 8 characters.");
      return;
    }
    if (!agreed) {
      setError("You must agree to the Terms of Service and Privacy Policy to create an account.");
      return;
    }
    setError(null);
    setLoading(true);
    const toastId = toast.loading("Creating your account...");
    try {
      const res = await authClient.signUp.email({ name: name.trim(), email: email.trim(), password, callbackURL: "/verify-email?flow=verify" });
      if (res.error) {
        const demoOk = process.env.NEXT_PUBLIC_DEMO_FALLBACK === "true";
        if (demoOk && !res.error.status) {
          toast.success("Account created (demo mode)", { id: toastId });
          setSubmitted(true);
          return;
        }
        const msg = res.error.message ?? "Could not create your account.";
        setError(msg);
        toast.error(msg, { id: toastId });
        return;
      }
      toast.success("Account created! Welcome to Media Plug.", { id: toastId });
      setSubmitted(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Something went wrong. Please try again.";
      setError(msg);
      toast.error(msg, { id: toastId });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Create your Media Plug account"
      subtitle="Start with a free account to fund your wallet, purchase verified social accounts, and track orders in real time."
      footerPrompt={
        <>
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-[#141414] underline underline-offset-4 hover:text-[oklch(65.33%_0.2227_34.41)]">
            Log in
          </Link>
        </>
      }
    >
      {submitted ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          <p className="font-semibold">Account created for {email}</p>
          <p className="mt-1 text-emerald-800">
            Welcome to Media Plug, {name}. You can now sign in and access your wallet.
          </p>
          <p className="mt-1 text-xs text-emerald-700">
            We also sent a verification link to {email} to confirm your address.
          </p>
          <Link
            href={loginHref}
            className="mt-3 inline-block text-xs font-semibold underline underline-offset-4"
          >
            Continue to log in
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {error ? (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {error}
            </div>
          ) : null}

          <div className="space-y-1.5">
            <label htmlFor="signup-name" className="block text-xs font-semibold uppercase tracking-wide text-neutral-700">
              Full name
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-neutral-400" />
              <input
                id="signup-name"
                type="text"
                autoComplete="name"
                required
                disabled={loading}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Morgan"
                className="h-11 w-full rounded-lg border border-neutral-300 bg-white pl-9 pr-3 text-sm text-[#141414] placeholder:text-neutral-400 outline-none transition focus:border-[#141414] focus:ring-2 focus:ring-[#141414]/10 disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:opacity-60"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="signup-email" className="block text-xs font-semibold uppercase tracking-wide text-neutral-700">
              Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-neutral-400" />
              <input
                id="signup-email"
                type="email"
                autoComplete="email"
                required
                disabled={loading}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-11 w-full rounded-lg border border-neutral-300 bg-white pl-9 pr-3 text-sm text-[#141414] placeholder:text-neutral-400 outline-none transition focus:border-[#141414] focus:ring-2 focus:ring-[#141414]/10 disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:opacity-60"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="signup-password" className="block text-xs font-semibold uppercase tracking-wide text-neutral-700">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-neutral-400" />
              <input
                id="signup-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={8}
                disabled={loading}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="h-11 w-full rounded-lg border border-neutral-300 bg-white pl-9 pr-10 text-sm text-[#141414] placeholder:text-neutral-400 outline-none transition focus:border-[#141414] focus:ring-2 focus:ring-[#141414]/10 disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:opacity-60"
              />
              <button
                type="button"
                disabled={loading}
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-neutral-500 hover:text-[#141414] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>

          {/* Required Terms & Privacy Checkbox */}
          <div className="flex items-start gap-2.5 pt-1">
            <input
              id="signup-terms"
              type="checkbox"
              required
              disabled={loading}
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="mt-0.5 size-4 shrink-0 rounded border-neutral-300 accent-[#141414] cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
            />
            <label htmlFor="signup-terms" className="text-xs leading-relaxed text-neutral-600 cursor-pointer">
              I agree to Media Plug&apos;s{" "}
              <Link href="/terms" className="font-semibold text-[#141414] underline underline-offset-2 hover:text-[oklch(65.33%_0.2227_34.41)]">
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link href="/privacy" className="font-semibold text-[#141414] underline underline-offset-2 hover:text-[oklch(65.33%_0.2227_34.41)]">
                Privacy Policy
              </Link>
              .
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="h-11 w-full rounded-lg bg-[#141414] text-sm font-semibold text-white transition hover:bg-[#2a2a2a] active:translate-y-px cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Creating account..." : "Create account"}
          </button>

          <div className="relative py-2">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-neutral-200" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-2.5 text-neutral-400">Or</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={loading}
              onClick={() => setError("Connect your Google OAuth provider to sign up with Google.")}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-neutral-300 bg-white px-3 text-xs font-semibold text-[#141414] transition hover:bg-neutral-50 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
            >
              <FaGoogle className="size-3.5" />
              Google
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => setError("Connect your Apple OAuth provider to sign up with Apple.")}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-neutral-300 bg-white px-3 text-xs font-semibold text-[#141414] transition hover:bg-neutral-50 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
            >
              <FaApple className="size-4" />
              Apple
            </button>
          </div>
        </form>
      )}
    </AuthShell>
  );
}
