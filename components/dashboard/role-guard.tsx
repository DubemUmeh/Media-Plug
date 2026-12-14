"use client";

import { useState } from "react";
import Link from "next/link";
import { LockKeyhole, ShieldAlert } from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export function AdminRoleGuard({ children }: { children: React.ReactNode }) {
  const { isAdminAuthenticated, signInAsAdmin } = useMarketplace();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (isAdminAuthenticated) {
    return <>{children}</>;
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = signInAsAdmin(email, password);
    if (!res.ok) {
      setError(res.error ?? "Authentication failed.");
      return;
    }
    setError(null);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-6">
      <Card className="w-full max-w-md border border-sidebar-border bg-card shadow-lg">
        <CardHeader className="border-b border-sidebar-border">
          <div className="mb-2 flex items-center gap-2 text-destructive">
            <ShieldAlert className="size-5" />
            <span className="text-xs font-semibold tracking-widest uppercase">
              403 · Restricted Access
            </span>
          </div>
          <CardTitle>Administrator Clearance Required</CardTitle>
          <CardDescription>
            Customer sessions cannot access MediaPlugs administrative routes. Sign in with an
            authorized <code className="font-mono text-xs">@MediaPlugs.io</code> administrator
            account to continue.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form id="admin-gate-form" onSubmit={handleSubmit} className="space-y-4">
            {error ? (
              <Alert variant="destructive">
                <AlertTitle>Access Denied</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : null}
            <div className="space-y-1.5">
              <Label htmlFor="admin-email">Admin Email</Label>
              <Input
                id="admin-email"
                type="email"
                placeholder="admin@MediaPlugs.io"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="admin-password">Admin Password</Label>
              <Input
                id="admin-password"
                type="password"
                placeholder="Enter admin password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Authorized staff: <span className="font-mono">admin@MediaPlugs.io</span> (any 4+ char
              passphrase in local preview).
            </p>
          </form>
        </CardContent>
        <CardFooter className="flex flex-col gap-2 border-t border-sidebar-border sm:flex-row sm:justify-between">
          <Button variant="outline" render={<Link href="/dashboard/home" />}>
            Customer Dashboard
          </Button>
          <Button type="submit" form="admin-gate-form">
            <LockKeyhole className="size-3.5" />
            Verify Admin Access
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
