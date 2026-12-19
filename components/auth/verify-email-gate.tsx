"use client";

import { useEffect, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { MailCheck, ShieldAlert } from "lucide-react";
import { authClient } from "@/lib/auth/auth-client";
import { apiFetch } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";

const DISMISS_KEY = "mediaplug:verify-email-dismissed";
const DISMISS_EVENT = "mediaplug:verify-email-dismissed";

// The dismissal flag is external state (sessionStorage), read via
// useSyncExternalStore so there is no setState-in-effect and no hydration
// mismatch (the server snapshot is always "not dismissed").
function subscribeDismissed(onChange: () => void) {
  window.addEventListener(DISMISS_EVENT, onChange);
  return () => window.removeEventListener(DISMISS_EVENT, onChange);
}
const isDismissed = () => window.sessionStorage.getItem(DISMISS_KEY) === "1";
const isDismissedOnServer = () => false;

/**
 * Global nudge for signed-in customers whose EMAIL is not verified yet.
 * Shown once per browser session (dismiss = "remind me later"); it never
 * blocks the app. The dashboard settings page carries the full verify UI.
 */
export function VerifyEmailGate() {
  const { data: session, isPending, refetch } = authClient.useSession();
  const router = useRouter();
  const pathname = usePathname();
  const dismissed = useSyncExternalStore(subscribeDismissed, isDismissed, isDismissedOnServer);

  const unverified = Boolean(session?.user && session.user.emailVerified === false);
  // Fresh server-side status (the session cookie cache can lag after verification).
  const status = useQuery({
    queryKey: ["verify-email-status"],
    enabled: unverified,
    refetchInterval: 60_000,
    queryFn: () => apiFetch<{ emailVerified: boolean }>("/api/account/verification-email"),
  });

  useEffect(() => {
    if (status.data?.emailVerified) void refetch({ query: { disableCookieCache: true } });
  }, [status.data?.emailVerified, refetch]);

  const dismiss = () => { window.sessionStorage.setItem(DISMISS_KEY, "1"); window.dispatchEvent(new Event(DISMISS_EVENT)); };
  const hideOnPage = pathname.startsWith("/dashboard/settings") || pathname.startsWith("/verify-email");
  const open = !isPending && unverified && !dismissed && !hideOnPage && !status.data?.emailVerified;

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) dismiss(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldAlert className="size-4 text-[#B45309]" /> Verify your email address
          </DialogTitle>
          <DialogDescription>
            We sent a verification link to <strong>{session?.user?.email}</strong>. Click it to
            activate your account — the link expires in 30 minutes. If you don&apos;t see the
            email, check your spam folder before requesting a new one.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={dismiss}>Remind me later</Button>
          <Button
            variant="brand"
            onClick={() => { dismiss(); router.push("/dashboard/settings?tab=profile"); }}
          >
            <MailCheck className="size-3.5" /> Verify account
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
