"use client";

import { toast } from "sonner";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { PageHeader } from "@/components/dashboard/page-header";
import { CUSTOMER_SETTINGS_LINKS, SettingsSubnav } from "@/components/dashboard/settings-nav";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function CustomerNotificationSettingsPage() {
  const { customerPrefs, updateCustomerPrefs } = useMarketplace();
  const [savedMsg, setSavedMsg] = useState(false);

  const togglePref = (
    key: "emailOrderUpdates" | "emailPaymentAlerts" | "emailDeliveryAlerts",
    val: boolean
  ) => {
    updateCustomerPrefs({ [key]: val });
    toast.success("Preferences saved", { id: toast.loading("Saving changes...") }); setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 2000);
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Settings · Notifications"
        title="Notification Preferences"
        description="Choose which email and account alerts MediaPlugs sends to your inbox."
      />
      <SettingsSubnav items={CUSTOMER_SETTINGS_LINKS} />

      <Card className="border border-border/70">
        <CardHeader>
          <CardTitle>Email Notification Channels</CardTitle>
          <CardDescription>Changes take effect immediately</CardDescription>
        </CardHeader>
        <CardContent className="max-w-2xl space-y-4">
          {savedMsg ? (
            <Alert className="border-[#4CAF50]/40 bg-[#E6FFEC]/70">
              <CheckCircle2 className="size-4 text-[#128C7E]" />
              <AlertDescription>Notification preferences saved.</AlertDescription>
            </Alert>
          ) : null}

          {[
            {
              key: "emailOrderUpdates" as const,
              title: "Order Status Updates",
              desc: "Receive emails when orders move from pending to processing or completed.",
              checked: customerPrefs.emailOrderUpdates,
            },
            {
              key: "emailPaymentAlerts" as const,
              title: "Payment & Wallet Deposit Alerts",
              desc: "Get notified when Bachs_HQ or Flutterwave deposits are verified.",
              checked: customerPrefs.emailPaymentAlerts,
            },
            {
              key: "emailDeliveryAlerts" as const,
              title: "Account Delivery Notifications",
              desc: "Immediate alert when social media account credentials unlock in your vault.",
              checked: customerPrefs.emailDeliveryAlerts,
            },
          ].map((row) => (
            <div
              key={row.key}
              className="flex items-center justify-between gap-4 rounded-xl border border-border/70 p-4"
            >
              <div className="space-y-0.5">
                <p className="text-sm font-semibold">{row.title}</p>
                <p className="text-xs text-muted-foreground">{row.desc}</p>
              </div>
              <Switch
                checked={row.checked}
                onCheckedChange={(checked) => togglePref(row.key, Boolean(checked))}
              />
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
