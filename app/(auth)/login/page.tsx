"use client";

import Link from "next/link";
import { useState } from "react";
import { Eye, EyeOff, Lock, Mail } from "lucide-react";
import { FaApple, FaGoogle } from "react-icons/fa6";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AuthShell } from "@/components/auth/auth-shell";
import { authClient } from "@/lib/auth/auth-client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    if (!email.trim() || !password) {
      setError("Please enter both your email address and password.");
      return;
    }
    setError(null);
    setLoading(true);
    const toastId = toast.loading("Logging in...");
    try {
      const res = await authClient.signIn.email({ email: email.trim(), password, rememberMe: true });
      if (res.error) {
        const demoOk = process.env.NEXT_PUBLIC_DEMO_FALLBACK === "true";
        if (demoOk && !res.error.status) {
          toast.success("Signed in (demo mode)", { id: toastId });
          setSubmitted(true);
          return;
        }
        const msg = res.error.message ?? "Invalid email or password.";
        setError(msg);
        toast.error(msg, { id: toastId });
        return;
      }
      // This endpoint is the CUSTOMER domain only: a session created here is
      // never an administrator session (admins use /admin/login against the
      // separate admin instance). Honor ?callbackUrl= set by proxy.ts for
      // deep links — same-origin paths into the customer area only.
      const callbackUrl = new URLSearchParams(window.location.search).get("callbackUrl");
      const safeCallback =
        callbackUrl &&
        callbackUrl.startsWith("/") &&
        !callbackUrl.startsWith("//") &&
        callbackUrl.startsWith("/dashboard")
          ? callbackUrl
          : null;
      toast.success("Logged in successfully!", { id: toastId });
      router.push(safeCallback ?? "/dashboard/home");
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
      title="Log in to Media Plug"
      subtitle="Access your wallet, track active account transfers, and manage your listings."
      footerPrompt={
        <>
          Don&apos;t have an account?{" "}
          <Link href="/signup" className="font-semibold text-[#141414] underline underline-offset-4 hover:text-[oklch(65.33%_0.2227_34.41)]">
            Sign up
          </Link>
        </>
      }
    >
      {submitted ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          <p className="font-semibold">Signed in as {email}</p>
          <p className="mt-1 text-emerald-800">
            Your session is ready. Connect your authentication backend to redirect to the dashboard.
          </p>
          <button
            type="button"
            onClick={() => setSubmitted(false)}
            className="mt-3 text-xs font-semibold underline underline-offset-4"
          >
            Use another account
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {error ? (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {error}
            </div>
          ) : null}

          <div className="space-y-1.5">
            <label htmlFor="login-email" className="block text-xs font-semibold uppercase tracking-wide text-neutral-700">
              Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-neutral-400" />
              <input
                id="login-email"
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
            <div className="flex items-center justify-between">
              <label htmlFor="login-password" className="block text-xs font-semibold uppercase tracking-wide text-neutral-700">
                Password
              </label>
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-neutral-600 hover:text-[#141414] underline underline-offset-4"
              >
                Forgot your password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-neutral-400" />
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                disabled={loading}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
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

          <button
            type="submit"
            disabled={loading}
            className="h-11 w-full rounded-lg bg-[#141414] text-sm font-semibold text-white transition hover:bg-[#2a2a2a] active:translate-y-px cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Logging in..." : "Log in"}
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
              onClick={() => setError("Connect your Google OAuth provider to sign in with Google.")}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-neutral-300 bg-white px-3 text-xs font-semibold text-[#141414] transition hover:bg-neutral-50 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
            >
              <FaGoogle className="size-3.5" />
              Google
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => setError("Connect your Apple OAuth provider to sign in with Apple.")}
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
