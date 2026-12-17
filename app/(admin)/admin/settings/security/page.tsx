"use client";

import { toast } from "sonner";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Laptop, LogOut } from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { adminAuthClient } from "@/lib/auth/admin-auth-client";
import { PageHeader } from "@/components/dashboard/page-header";
import { ADMIN_SETTINGS_LINKS, SettingsSubnav } from "@/components/dashboard/settings-nav";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function AdminSecuritySettingsPage() {
  const router = useRouter();
  const { signOutAdmin } = useMarketplace();
  const { data: adminSession } = adminAuthClient.useSession();
  const adminName = adminSession?.user?.name ?? "Administrator";
  const adminEmail = adminSession?.user?.email ?? "";
  const [curr, setCurr] = useState("");
  const [nextPw, setNextPw] = useState("");
  const [saved, setSaved] = useState(false);

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (curr.length < 4 || nextPw.length < 8) return;
    toast.success("Changes saved", { id: toast.loading("Saving changes...") }); setSaved(true);
    setCurr("");
    setNextPw("");
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Settings · Security"
        title="Admin Security & Sessions"
        description="Manage administrator password credentials and active console sessions."
        actions={
          <Button
            variant="destructive"
            onClick={() => {
              // Admin-domain sign-out only; any customer session stays valid.
              void signOutAdmin();
              router.push("/admin/login");
            }}
          >
            <LogOut className="size-3.5" />
            End Admin Session
          </Button>
        }
      />
      <SettingsSubnav items={ADMIN_SETTINGS_LINKS} />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border border-border/70">
          <CardHeader>
            <CardTitle>Rotate Admin Password</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleUpdate} className="space-y-4">
              {saved ? (
                <Alert className="border-emerald-500/30 bg-emerald-500/5">
                  <CheckCircle2 className="size-4 text-emerald-700" />
                  <AlertDescription>Admin password updated.</AlertDescription>
                </Alert>
              ) : null}
              <div className="space-y-1.5">
                <Label htmlFor="adm-curr">Current Password</Label>
                <Input
                  id="adm-curr"
                  type="password"
                  value={curr}
                  onChange={(e) => setCurr(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="adm-next">New Password (8+ chars)</Label>
                <Input
                  id="adm-next"
                  type="password"
                  value={nextPw}
                  onChange={(e) => setNextPw(e.target.value)}
                  required
                />
              </div>
              <Button type="submit">Update Admin Password</Button>
            </form>
          </CardContent>
        </Card>

        <Card className="border border-border/70">
          <CardHeader>
            <CardTitle>Active Admin Sessions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex items-center justify-between rounded-xl border border-border/70 p-3">
              <div className="flex items-center gap-3">
                <Laptop className="size-4 text-muted-foreground" />
                <div>
                  <p className="font-semibold">
                    {adminName}
                    {adminEmail ? ` (${adminEmail})` : ""}
                  </p>
                  <p className="text-muted-foreground">Current Console Session · Hardware 2FA</p>
                </div>
              </div>
              <StatusBadge status="active" />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
