"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock, Mail } from "lucide-react";
import { toast } from "sonner";
import { AuthShell } from "@/components/auth/auth-shell";
import { useMarketplace } from "@/lib/marketplace/store";

/**
 * Dedicated ADMIN login — same design as the user login page, with admin
 * copy throughout and only email + password inputs (no social sign-in,
 * no public registration). Authenticates against the separate admin
 * Better Auth instance (admins table / admin sessions), never the users table.
 */
export default function AdminLoginPage() {
  const router = useRouter();
  const { signInAsAdmin } = useMarketplace();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    if (!email.trim() || !password) {
      setError("Please enter both your admin email and password.");
      return;
    }
    setError(null);
    setLoading(true);
    const toastId = toast.loading("Logging in as administrator...");
    try {
      const res = await signInAsAdmin(email.trim(), password);
      if (!res.ok) {
        const msg = res.error ?? "Invalid administrator credentials.";
        setError(msg);
        toast.error(msg, { id: toastId });
        return;
      }
      toast.success("Logged in successfully!", { id: toastId });
      const callbackUrl = new URLSearchParams(window.location.search).get("callbackUrl");
      const safeCallback =
        callbackUrl &&
        callbackUrl.startsWith("/admin") &&
        !callbackUrl.startsWith("//") &&
        callbackUrl !== "/admin/login"
          ? callbackUrl
          : null;
      router.push(safeCallback ?? "/admin");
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
      title="Admin Log in to Media Plug"
      subtitle="Access the administrator dashboard to manage listings, orders, wallets, and platform settings."
      footerPrompt={
        <>
          Not an administrator?{" "}
          <Link href="/login" className="font-semibold text-[#141414] underline underline-offset-4 hover:text-[oklch(65.33%_0.2227_34.41)]">
            Customer login
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {error ? (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
            {error}
          </div>
        ) : null}

        <div className="space-y-1.5">
          <label htmlFor="admin-login-email" className="block text-xs font-semibold uppercase tracking-wide text-neutral-700">
            Admin Email
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-neutral-400" />
            <input
              id="admin-login-email"
              type="email"
              autoComplete="email"
              required
              disabled={loading}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@mediaplugs.io"
              className="h-11 w-full rounded-lg border border-neutral-300 bg-white pl-9 pr-3 text-sm text-[#141414] placeholder:text-neutral-400 outline-none transition focus:border-[#141414] focus:ring-2 focus:ring-[#141414]/10 disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:opacity-60"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="admin-login-password" className="block text-xs font-semibold uppercase tracking-wide text-neutral-700">
            Admin Password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-neutral-400" />
            <input
              id="admin-login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              disabled={loading}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your admin password"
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
      </form>
    </AuthShell>
  );
}
