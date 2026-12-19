"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { MailCheck, RefreshCw, ShieldAlert } from "lucide-react";
import { authClient } from "@/lib/auth/auth-client";
import { apiFetch } from "@/lib/api-client";
import { formatCountdown } from "@/lib/verification";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface Status { emailVerified: boolean; attempts: number; retryAfterSeconds: number; nextAllowedAt: string | null }

/**
 * Resend button with the server-provided cooldown. Re-mounted (key = deadline)
 * whenever the server reports a new cooldown, so the countdown always starts
 * from an authoritative value instead of reading the clock during render.
 */
function ResendButton({ initialSeconds, attempts, pending, onResend }: {
  initialSeconds: number; attempts: number; pending: boolean; onResend: () => void;
}) {
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  const counting = secondsLeft > 0;
  useEffect(() => {
    if (!counting) return;
    const id = window.setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(id);
  }, [counting]);

  return (
    <>
      <Button variant="brand" disabled={counting || pending} onClick={onResend}>
        <MailCheck className="size-3.5" />
        {pending
          ? "Sending…"
          : counting
            ? `Request another link in ${formatCountdown(secondsLeft)}`
            : "Request another verification link"}
      </Button>
      {attempts > 1 ? (
        <p className="text-xs text-muted-foreground">
          You have requested this {attempts} times. The wait doubles with each request, up to 1 hour.
        </p>
      ) : null}
    </>
  );
}

/**
 * Shown on Settings → Profile while the EMAIL is unverified: the only content
 * of that tab until verified. Resend uses the server-enforced escalating
 * cooldown (60s doubling, max 1h) from /api/account/verification-email.
 */
export function VerifyAccountCard() {
  const { data: session, refetch } = authClient.useSession();

  const status = useQuery({
    queryKey: ["verify-email-status"],
    queryFn: () => apiFetch<Status>("/api/account/verification-email"),
    refetchInterval: 30_000,
  });

  useEffect(() => {
    if (status.data?.emailVerified) void refetch({ query: { disableCookieCache: true } });
  }, [status.data?.emailVerified, refetch]);

  const resend = useMutation({
    mutationFn: () => apiFetch<{ nextAllowedAt: string }>("/api/account/verification-email", { method: "POST" }),
    onSuccess: () => {
      toast.success("Verification email sent. Check your inbox and spam folder.");
      void status.refetch();
    },
    onError: (e: Error) => {
      toast.error(e.message);
      void status.refetch(); // resync the countdown with the server
    },
  });

  const email = session?.user?.email ?? "your email address";
  const attempts = status.data?.attempts ?? 0;

  return (
    <Card className="border-[#FF6B00]/30">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldAlert className="size-4 text-[#B45309]" /> Verify your account
        </CardTitle>
        <CardDescription>
          We sent a verification link to <strong>{email}</strong>. Open it to verify your account.
          Check your inbox and spam folder first. Links expire after 30 minutes.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 sm:max-w-xl">
        <ResendButton
          key={status.data?.nextAllowedAt ?? "idle"}
          initialSeconds={status.data?.retryAfterSeconds ?? 0}
          attempts={attempts}
          pending={resend.isPending}
          onResend={() => resend.mutate()}
        />
        <Button variant="outline" size="sm" onClick={() => { void status.refetch(); void refetch({ query: { disableCookieCache: true } }); }}>
          <RefreshCw className="size-3.5" /> I&apos;ve verified — refresh status
        </Button>
      </CardContent>
    </Card>
  );
}
