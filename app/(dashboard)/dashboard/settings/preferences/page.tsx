"use client";

import { toast } from "sonner";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { PLATFORM_LABELS } from "@/lib/marketplace/format";
import type { PlatformId } from "@/lib/marketplace/types";
import { PageHeader } from "@/components/dashboard/page-header";
import { CUSTOMER_SETTINGS_LINKS, SettingsSubnav } from "@/components/dashboard/settings-nav";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function CustomerPreferencesPage() {
  const { customerPrefs, updateCustomerPrefs } = useMarketplace();
  const [saved, setSaved] = useState(false);

  const update = (patch: Partial<typeof customerPrefs>) => {
    updateCustomerPrefs(patch);
    toast.success("Changes saved", { id: toast.loading("Saving changes...") }); setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Settings · Preferences"
        title="Account & Display Preferences"
        description="Customize your marketplace browsing defaults and table density."
      />
      <SettingsSubnav items={CUSTOMER_SETTINGS_LINKS} />

      <Card className="border border-border/70">
        <CardHeader>
          <CardTitle>Display & Marketplace Defaults</CardTitle>
          <CardDescription>Saved to your MediaPlugs customer profile</CardDescription>
        </CardHeader>
        <CardContent className="max-w-2xl space-y-4">
          {saved ? (
            <Alert className="border-[#4CAF50]/40 bg-[#E6FFEC]/70">
              <CheckCircle2 className="size-4 text-[#128C7E]" />
              <AlertDescription>Preferences updated.</AlertDescription>
            </Alert>
          ) : null}

          <div className="flex items-center justify-between gap-4 rounded-xl border border-border/70 p-4">
            <div className="space-y-0.5">
              <Label>Default Marketplace Platform</Label>
              <p className="text-xs text-muted-foreground">
                Pre-filter `/dashboard/shop` when opening the marketplace.
              </p>
            </div>
            <Select
              value={customerPrefs.defaultPlatformFilter}
              onValueChange={(v) =>
                update({ defaultPlatformFilter: (v as PlatformId | "all") ?? "all" })
              }
            >
              <SelectTrigger className="w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Platforms</SelectItem>
                {(Object.keys(PLATFORM_LABELS) as PlatformId[]).map((pid) => (
                  <SelectItem key={pid} value={pid}>
                    {PLATFORM_LABELS[pid]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between gap-4 rounded-xl border border-border/70 p-4">
            <div className="space-y-0.5">
              <p className="text-sm font-semibold">Show Escrow Verification Badges</p>
              <p className="text-xs text-muted-foreground">
                Display OGE & 48h protection badges in product cards.
              </p>
            </div>
            <Switch
              checked={customerPrefs.showVerificationBadges}
              onCheckedChange={(c) => update({ showVerificationBadges: Boolean(c) })}
            />
          </div>

          <div className="flex items-center justify-between gap-4 rounded-xl border border-border/70 p-4">
            <div className="space-y-0.5">
              <p className="text-sm font-semibold">Compact Table Rows</p>
              <p className="text-xs text-muted-foreground">
                Use tighter row spacing in orders and transaction tables.
              </p>
            </div>
            <Switch
              checked={customerPrefs.compactTables}
              onCheckedChange={(c) => update({ compactTables: Boolean(c) })}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
