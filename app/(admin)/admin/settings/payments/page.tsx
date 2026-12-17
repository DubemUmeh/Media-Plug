"use client";

import { toast } from "sonner";

import { useState } from "react";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { PageHeader } from "@/components/dashboard/page-header";
import { ADMIN_SETTINGS_LINKS, SettingsSubnav } from "@/components/dashboard/settings-nav";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function AdminPaymentSettingsPage() {
  const { settings, updateSettings } = useMarketplace();
  const [form, setForm] = useState(settings.payments);
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({ payments: form });
    toast.success("Changes saved", { id: toast.loading("Saving changes...") }); setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Settings · Payments"
        title="Payment Provider Settings"
        description="Control Bachs_HQ (primary) and Flutterwave (secondary) public configuration and deposit limits."
      />
      <SettingsSubnav items={ADMIN_SETTINGS_LINKS} />

      <Alert className="border-emerald-500/30 bg-card">
        <ShieldCheck className="size-4 text-emerald-700" />
        <AlertDescription>
          Secret API keys are managed in server environment variables and are intentionally omitted
          from this interface.
        </AlertDescription>
      </Alert>

      <Card className="border border-border/70">
        <CardHeader>
          <CardTitle>Gateway Controls</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="max-w-2xl space-y-5">
            {saved ? (
              <Alert className="border-emerald-500/30 bg-emerald-500/5">
                <CheckCircle2 className="size-4 text-emerald-700" />
                <AlertDescription>Payment provider settings saved.</AlertDescription>
              </Alert>
            ) : null}

            <div className="flex items-center justify-between rounded-xl border border-border/70 p-4">
              <div>
                <p className="text-sm font-semibold">Bachs_HQ (Primary Provider)</p>
                <p className="text-xs text-muted-foreground">Public ID: {form.bachsHqPublicId}</p>
              </div>
              <Switch
                checked={form.bachsHqEnabled}
                onCheckedChange={(c) => setForm({ ...form, bachsHqEnabled: Boolean(c) })}
              />
            </div>

            <div className="flex items-center justify-between rounded-xl border border-border/70 p-4">
              <div>
                <p className="text-sm font-semibold">Flutterwave (Secondary Provider)</p>
                <p className="text-xs text-muted-foreground">
                  Public Key: {form.flutterwavePublicKey}
                </p>
              </div>
              <Switch
                checked={form.flutterwaveEnabled}
                onCheckedChange={(c) => setForm({ ...form, flutterwaveEnabled: Boolean(c) })}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="min-dep">Minimum Deposit (USD)</Label>
                <Input
                  id="min-dep"
                  type="number"
                  value={form.minDepositUsd}
                  onChange={(e) => setForm({ ...form, minDepositUsd: Number(e.target.value) || 10 })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="max-dep">Maximum Deposit (USD)</Label>
                <Input
                  id="max-dep"
                  type="number"
                  value={form.maxDepositUsd}
                  onChange={(e) =>
                    setForm({ ...form, maxDepositUsd: Number(e.target.value) || 10000 })
                  }
                />
              </div>
            </div>

            <Button type="submit">Save Payment Configuration</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
