"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { adminAuthClient } from "@/lib/auth/admin-auth-client";

/**
 * Second-layer admin gate (proxy.ts is the first): renders children only
 * with a valid ADMIN-domain session; otherwise sends the visitor to the
 * dedicated /admin/login route. While the persisted admin session cookie
 * is being restored (hard refresh), shows a checking state instead of
 * flashing the gate.
 */
export function AdminRoleGuard({ children }: { children: React.ReactNode }) {
  const { isAdminAuthenticated } = useMarketplace();
  const { isPending: sessionPending } = adminAuthClient.useSession();
  const router = useRouter();
  const pathname = usePathname();
  const isLoginRoute = pathname === "/admin/login" || pathname.startsWith("/admin/login/");

  useEffect(() => {
    if (!isLoginRoute && !sessionPending && !isAdminAuthenticated) {
      const params = new URLSearchParams({ callbackUrl: pathname });
      router.replace(`/admin/login?${params.toString()}`);
    }
  }, [isLoginRoute, sessionPending, isAdminAuthenticated, pathname, router]);

  if (isLoginRoute || isAdminAuthenticated) {
    return <>{children}</>;
  }

  return (
    <div className="bg-mesh flex min-h-screen items-center justify-center bg-background p-6">
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" />
        Restoring your session...
      </p>
    </div>
  );
}
