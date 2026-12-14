"use client";

import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export default function AdminPaymentProvidersPage() {
  const { settings, updateSettings } = useMarketplace();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Payment Providers"
        title="Provider Configuration & Status"
        description="Manage Bachs_HQ (primary) and Flutterwave (secondary) public integration settings."
        actions={
          <Button variant="outline" render={<Link href="/admin/payments" />}>
            <ArrowLeft className="size-3.5" />
            Payment Records
          </Button>
        }
      />

      <Alert className="border-emerald-500/30 bg-card">
        <ShieldCheck className="size-4 text-emerald-700" />
        <AlertTitle>Secret Keys Protected</AlertTitle>
        <AlertDescription>
          Private API keys and webhook signing secrets are stored strictly server-side and are never
          exposed in the administrative UI or client bundle.
        </AlertDescription>
      </Alert>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="border border-sidebar-border">
          <CardHeader className="border-b border-sidebar-border">
            <div className="flex items-center justify-between">
              <CardTitle>Bachs_HQ (Primary)</CardTitle>
              <StatusBadge status={settings.payments.bachsHqEnabled ? "active" : "suspended"} />
            </div>
            <CardDescription>Primary settlement & instant webhook gateway</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div className="flex items-center justify-between border border-sidebar-border p-3">
              <span className="font-semibold">Provider Enabled</span>
              <Switch
                checked={settings.payments.bachsHqEnabled}
                onCheckedChange={(c) =>
                  updateSettings({
                    payments: { ...settings.payments, bachsHqEnabled: Boolean(c) },
                  })
                }
              />
            </div>
            <div className="space-y-1">
              <span className="text-muted-foreground">Public Merchant ID</span>
              <p className="font-mono font-semibold">{settings.payments.bachsHqPublicId}</p>
            </div>
            <div className="space-y-1">
              <span className="text-muted-foreground">Webhook Endpoint</span>
              <p className="font-mono text-muted-foreground">
                {settings.payments.bachsHqWebhookUrl}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="border border-sidebar-border">
          <CardHeader className="border-b border-sidebar-border">
            <div className="flex items-center justify-between">
              <CardTitle>Flutterwave (Secondary)</CardTitle>
              <StatusBadge
                status={settings.payments.flutterwaveEnabled ? "active" : "suspended"}
              />
            </div>
            <CardDescription>Secondary international cards & bank transfer gateway</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div className="flex items-center justify-between border border-sidebar-border p-3">
              <span className="font-semibold">Provider Enabled</span>
              <Switch
                checked={settings.payments.flutterwaveEnabled}
                onCheckedChange={(c) =>
                  updateSettings({
                    payments: { ...settings.payments, flutterwaveEnabled: Boolean(c) },
                  })
                }
              />
            </div>
            <div className="space-y-1">
              <span className="text-muted-foreground">Public Key</span>
              <p className="font-mono font-semibold">{settings.payments.flutterwavePublicKey}</p>
            </div>
            <div className="space-y-1">
              <span className="text-muted-foreground">Webhook Endpoint</span>
              <p className="font-mono text-muted-foreground">
                {settings.payments.flutterwaveWebhookUrl}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
