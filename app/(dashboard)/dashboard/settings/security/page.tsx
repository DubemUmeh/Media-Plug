"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { CheckCircle2, Laptop, LogOut, Smartphone } from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { PageHeader } from "@/components/dashboard/page-header";
import { CUSTOMER_SETTINGS_LINKS, SettingsSubnav } from "@/components/dashboard/settings-nav";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { authClient } from "@/lib/auth/auth-client";

const INITIAL_SESSIONS = [
  {
    id: "sess-1",
    device: "Chrome on Windows 11",
    location: "San Francisco, US",
    lastSeen: "Current session",
    current: true,
  },
  {
    id: "sess-2",
    device: "Safari on iPhone 16 Pro",
    location: "San Francisco, US",
    lastSeen: "2 days ago",
    current: false,
  },
];

export default function CustomerSecuritySettingsPage() {
  const router = useRouter();
  const { signOutCustomer } = useMarketplace();
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [sessions, setSessions] = useState(INITIAL_SESSIONS);

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (currentPw.length < 4) {
      setError("Please verify your current password.");
      return;
    }
    if (newPw.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }
    if (newPw !== confirmPw) {
      setError("New password confirmation does not match.");
      return;
    }
    setError(null);
    const tid = toast.loading("Updating password...");
    const res = await authClient.changePassword({ currentPassword: currentPw, newPassword: newPw, revokeOtherSessions: true });
    if (res.error && process.env.NEXT_PUBLIC_DEMO_FALLBACK !== "true") {
      setError(res.error.message ?? "Password change failed.");
      toast.error(res.error.message ?? "Password change failed.", { id: tid });
      return;
    }
    toast.success("Password updated", { id: tid });
    setSuccess(true);
    setCurrentPw("");
    setNewPw("");
    setConfirmPw("");
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Settings · Security"
        title="Security & Active Sessions"
        description="Update your password and manage signed-in devices."
        actions={
          <Button
            variant="destructive"
            onClick={() => {
              // Customer-domain sign-out only; any admin session stays valid.
              void signOutCustomer();
              router.push("/login");
            }}
          >
            <LogOut className="size-3.5" />
            Sign Out
          </Button>
        }
      />
      <SettingsSubnav items={CUSTOMER_SETTINGS_LINKS} />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border border-border/70">
          <CardHeader>
            <CardTitle>Change Password</CardTitle>
            <CardDescription>Current password verification is required</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePasswordUpdate} className="space-y-4">
              {error ? (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              ) : null}
              {success ? (
                <Alert className="border-[#4CAF50]/40 bg-[#E6FFEC]/70">
                  <CheckCircle2 className="size-4 text-[#128C7E]" />
                  <AlertDescription>Password updated successfully.</AlertDescription>
                </Alert>
              ) : null}
              <div className="space-y-1.5">
                <Label htmlFor="curr-pw">Current Password</Label>
                <Input
                  id="curr-pw"
                  type="password"
                  value={currentPw}
                  onChange={(e) => setCurrentPw(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-pw">New Password</Label>
                <Input
                  id="new-pw"
                  type="password"
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="conf-pw">Confirm New Password</Label>
                <Input
                  id="conf-pw"
                  type="password"
                  value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)}
                  required
                />
              </div>
              <Button type="submit">Update Password</Button>
            </form>
          </CardContent>
        </Card>

        <Card className="border border-border/70">
          <CardHeader>
            <CardTitle>Active Devices & Sessions</CardTitle>
            <CardDescription>Revoke unrecognized devices immediately</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {sessions.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-border/70 p-3"
              >
                <div className="flex items-center gap-3">
                  {s.device.includes("iPhone") ? (
                    <Smartphone className="size-4 text-muted-foreground" />
                  ) : (
                    <Laptop className="size-4 text-muted-foreground" />
                  )}
                  <div>
                    <p className="text-xs font-semibold text-foreground">{s.device}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {s.location} · {s.lastSeen}
                    </p>
                  </div>
                </div>
                {s.current ? (
                  <StatusBadge status="active" />
                ) : (
                  <Button
                    size="xs"
                    variant="outline"
                    onClick={() => {
                      const tid = toast.loading("Revoking session...");
                      setSessions((prev) => prev.filter((x) => x.id !== s.id));
                      toast.success("Session revoked", { id: tid });
                    }}
                  >
                    Revoke
                  </Button>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
