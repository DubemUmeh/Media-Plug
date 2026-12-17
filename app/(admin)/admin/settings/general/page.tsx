"use client";

import { toast } from "sonner";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { PageHeader } from "@/components/dashboard/page-header";
import { ADMIN_SETTINGS_LINKS, SettingsSubnav } from "@/components/dashboard/settings-nav";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function AdminGeneralSettingsPage() {
  const { settings, updateSettings } = useMarketplace();
  const [form, setForm] = useState(settings.general);
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({ general: form });
    toast.success("Changes saved", { id: toast.loading("Saving changes...") }); setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Settings · General"
        title="General Platform Settings"
        description="Manage MediaPlugs identity, contact channels, and escrow transfer window."
      />
      <SettingsSubnav items={ADMIN_SETTINGS_LINKS} />

      <Card className="border border-border/70">
        <CardHeader>
          <CardTitle>Platform Configuration</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="max-w-xl space-y-4">
            {saved ? (
              <Alert className="border-emerald-500/30 bg-emerald-500/5">
                <CheckCircle2 className="size-4 text-emerald-700" />
                <AlertDescription>General settings saved.</AlertDescription>
              </Alert>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="plat-name">Platform Name</Label>
              <Input
                id="plat-name"
                value={form.platformName}
                onChange={(e) => setForm({ ...form, platformName: e.target.value })}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="plat-tag">Tagline</Label>
              <Input
                id="plat-tag"
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="sup-email">Support Email</Label>
                <Input
                  id="sup-email"
                  type="email"
                  value={form.supportEmail}
                  onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sup-phone">Support Phone</Label>
                <Input
                  id="sup-phone"
                  value={form.supportPhone}
                  onChange={(e) => setForm({ ...form, supportPhone: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="escrow-hrs">Escrow Window (Hours)</Label>
                <Input
                  id="escrow-hrs"
                  type="number"
                  value={form.escrowWindowHours}
                  onChange={(e) =>
                    setForm({ ...form, escrowWindowHours: Number(e.target.value) || 48 })
                  }
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="def-curr">Default Currency</Label>
                <Input
                  id="def-curr"
                  value={form.defaultCurrency}
                  onChange={(e) => setForm({ ...form, defaultCurrency: e.target.value })}
                  required
                />
              </div>
            </div>

            <Button type="submit">Save General Settings</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
