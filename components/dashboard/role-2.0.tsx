"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, Lock, Mail, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { AuthShell } from "@/components/auth/auth-shell";
import { useMarketplace } from "@/lib/marketplace/store";
import { adminAuthClient } from "@/lib/auth/admin-auth-client";
import { Loader2 } from "lucide-react";

function AdminRoleGuard({ children }: { children: React.ReactNode }) {
  const { isAdminAuthenticated, signInAsAdmin } = useMarketplace();
  const { isPending: sessionPending } = adminAuthClient.useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (isAdminAuthenticated) {
    return <>{children}</>;
  }

  // While the persisted session cookie is being restored (e.g. hard refresh),
  // show a checking state instead of flashing the restricted-access gate.
  if (sessionPending) {
    return (
      <div className="bg-mesh flex min-h-screen items-center justify-center bg-background p-6">
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          Restoring your session...
        </p>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    if (!email.trim() || !password) {
      setError("Please enter both your admin email and password.");
      return;
    }
    setError(null);
    setLoading(true);
    const toastId = toast.loading("Verifying admin access...");
    try {
      const res = await signInAsAdmin(email.trim(), password);
      if (!res.ok) {
        const msg = res.error ?? "Authentication failed.";
        setError(msg);
        toast.error(msg, { id: toastId });
        return;
      }
      toast.success("Admin access verified!", { id: toastId });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Authentication failed.";
      setError(msg);
      toast.error(msg, { id: toastId });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <AuthShell
        title="Administrator Clearance Required"
        subtitle="Customer sessions cannot access MediaPlugs administrative routes. Sign in with an authorized @MediaPlugs.io administrator account to continue."
        footerPrompt={
          <>
            Not an administrator?{" "}
            <Link
              href="/dashboard/home"
              className="font-semibold text-[#141414] underline underline-offset-4 hover:text-[oklch(65.33%_0.2227_34.41)]"
            >
              Customer Dashboard
            </Link>
          </>
        }
      >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-red-600">
          <ShieldAlert className="size-4 shrink-0" />
          <span>403 · Restricted Access</span>
        </div>

        {error ? (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
          >
            {error}
          </div>
        ) : null}

        <div className="space-y-1.5">
          <label
            htmlFor="admin-email"
            className="block text-xs font-semibold uppercase tracking-wide text-neutral-700"
          >
            Admin Email
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-neutral-400" />
            <input
              id="admin-email"
              type="email"
              autoComplete="email"
              required
              disabled={loading}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@MediaPlugs.io"
              className="h-11 w-full rounded-lg border border-neutral-300 bg-white pl-9 pr-3 text-sm text-[#141414] placeholder:text-neutral-400 outline-none transition focus:border-[#141414] focus:ring-2 focus:ring-[#141414]/10 disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:opacity-60"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="admin-password"
            className="block text-xs font-semibold uppercase tracking-wide text-neutral-700"
          >
            Admin Password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-neutral-400" />
            <input
              id="admin-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              disabled={loading}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter admin password"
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

        <p className="rounded-lg border border-neutral-200 bg-neutral-50 p-3 text-xs text-neutral-600">
          Sign in with a staff account whose server-side role is{" "}
          <strong className="text-[#141414]">admin</strong> or{" "}
          <strong className="text-[#141414]">super_admin</strong>. Roles are assigned by an
          existing super admin — never from the browser.
        </p>

        <button
          type="submit"
          disabled={loading}
          className="h-11 w-full rounded-lg bg-[#141414] text-sm font-semibold text-white transition hover:bg-[#2a2a2a] active:translate-y-px cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Verifying admin access..." : "Verify Admin Access"}
        </button>
      </form>
    </AuthShell>
    <div className="hidden" aria-hidden="true">
      {children}
    </div>
  </>
  );
}
