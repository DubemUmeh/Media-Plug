"use client";

import { toast } from "sonner";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { PageHeader } from "@/components/dashboard/page-header";
import { ADMIN_SETTINGS_LINKS, SettingsSubnav } from "@/components/dashboard/settings-nav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function AdminNotificationSettingsPage() {
  const { settings, updateSettings } = useMarketplace();
  const [saved, setSaved] = useState(false);

  const toggle = (key: keyof typeof settings.notifications, val: boolean) => {
    updateSettings({
      notifications: { ...settings.notifications, [key]: val },
    });
    toast.success("Changes saved", { id: toast.loading("Saving changes...") }); setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Settings · Notifications"
        title="Platform Notification Settings"
        description="Configure system-wide email notifications and operations alerts."
      />
      <SettingsSubnav items={ADMIN_SETTINGS_LINKS} />

      <Card className="border border-border/70">
        <CardHeader>
          <CardTitle>Email & Ops Alert Rules</CardTitle>
        </CardHeader>
        <CardContent className="max-w-2xl space-y-4">
          {saved ? (
            <Alert className="border-emerald-500/30 bg-emerald-500/5">
              <CheckCircle2 className="size-4 text-emerald-700" />
              <AlertDescription>Notification configuration saved.</AlertDescription>
            </Alert>
          ) : null}

          {[
            {
              key: "emailOrderUpdates" as const,
              title: "Customer Order Email Notifications",
              desc: "Send transactional emails when order statuses change.",
            },
            {
              key: "emailPaymentAlerts" as const,
              title: "Customer Payment Confirmations",
              desc: "Send receipts when wallet deposits are verified by webhook.",
            },
            {
              key: "emailDeliveryAlerts" as const,
              title: "Account Delivery Emails",
              desc: "Notify buyers when credentials unlock in Account History.",
            },
            {
              key: "adminDisputeAlerts" as const,
              title: "Admin Dispute Alerts",
              desc: "Page operations managers when an order is marked disputed.",
            },
            {
              key: "adminFailedWebhookAlerts" as const,
              title: "Failed Payment Webhook Alerts",
              desc: "Alert finance staff on failed Bachs_HQ or Flutterwave callbacks.",
            },
          ].map((item) => (
            <div
              key={item.key}
              className="flex items-center justify-between gap-4 rounded-xl border border-border/70 p-4"
            >
              <div>
                <p className="text-sm font-semibold">{item.title}</p>
                <p className="text-xs text-muted-foreground">{item.desc}</p>
              </div>
              <Switch
                checked={settings.notifications[item.key]}
                onCheckedChange={(c) => toggle(item.key, Boolean(c))}
              />
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
