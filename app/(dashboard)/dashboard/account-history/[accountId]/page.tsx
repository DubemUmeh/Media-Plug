"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Copy,
  Eye,
  EyeOff,
  Lock,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { formatDateTime } from "@/lib/marketplace/format";
import { PageHeader } from "@/components/dashboard/page-header";
import { PlatformBadge } from "@/components/dashboard/platform-badge";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export default function AccountHistoryDetailsPage() {
  const params = useParams<{ accountId: string }>();
  const { inventory, orders, activeCustomer } = useMarketplace();
  const [revealSecrets, setRevealSecrets] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const account = inventory.find((a) => a.id === params.accountId);

  // Strict ownership check: never expose another customer's or unsold account credentials
  if (!account || account.ownerCustomerId !== activeCustomer.id) {
    return (
      <Card className="border border-sidebar-border">
        <CardContent className="space-y-4 py-12 text-center">
          <ShieldAlert className="mx-auto size-8 text-destructive" />
          <p className="font-heading text-xl font-semibold">Protected Account Resource</p>
          <p className="text-sm text-muted-foreground">
            This account does not belong to your customer session or does not exist.
          </p>
          <Button render={<Link href="/dashboard/account-history" />}>
            Back to Purchased Accounts
          </Button>
        </CardContent>
      </Card>
    );
  }

  const order = orders.find((o) => o.id === account.assignedOrderId);
  const isDelivered = order?.deliveryStatus === "delivered" || account.status === "sold";

  const copyValue = (key: string, val: string) => {
    navigator.clipboard?.writeText(val);
    setCopiedField(key);
    setTimeout(() => setCopiedField(null), 1500);
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Protected Asset Record"
        title={account.handle}
        description={account.productTitle}
        actions={
          <Button variant="outline" render={<Link href="/dashboard/account-history" />}>
            <ArrowLeft className="size-3.5" />
            Back to Vault
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="border border-sidebar-border lg:col-span-2">
          <CardHeader className="border-b border-sidebar-border">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <PlatformBadge platform={account.platform} size="md" />
                <StatusBadge status={order?.deliveryStatus ?? "delivered"} />
              </div>
              {isDelivered ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setRevealSecrets((v) => !v)}
                >
                  {revealSecrets ? (
                    <>
                      <EyeOff className="size-3.5" />
                      Hide Credentials
                    </>
                  ) : (
                    <>
                      <Eye className="size-3.5" />
                      Reveal Credentials
                    </>
                  )}
                </Button>
              ) : null}
            </div>
            <CardTitle className="mt-2">Delivered Account Credentials</CardTitle>
            <CardDescription>
              Keep these credentials confidential. Rotate passwords and 2FA recovery codes
              immediately after verifying access.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {!isDelivered ? (
              <Alert>
                <Lock className="size-4" />
                <AlertTitle>Escrow Transfer In Progress</AlertTitle>
                <AlertDescription>
                  Credentials will unlock automatically once the transfer window completes. Check{" "}
                  <Link
                    href={`/dashboard/orders/${order?.id}`}
                    className="font-semibold underline underline-offset-4"
                  >
                    order {order?.reference}
                  </Link>{" "}
                  for live timeline updates.
                </AlertDescription>
              </Alert>
            ) : (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  {[
                    { key: "username", label: "Account Handle / Username", value: account.credentials.username, secret: false },
                    { key: "loginEmail", label: "Login Email", value: account.credentials.loginEmail, secret: false },
                    { key: "password", label: "Account Password", value: account.credentials.password, secret: true },
                    { key: "oge", label: "Original Email (OGE)", value: account.credentials.originalEmail, secret: false },
                    { key: "ogePass", label: "OGE Password", value: account.credentials.originalEmailPassword, secret: true },
                  ].map((item) => {
                    const shown = item.secret && !revealSecrets ? "••••••••••••••••" : item.value;
                    return (
                      <div
                        key={item.key}
                        className="flex items-center justify-between gap-2 border border-sidebar-border bg-secondary/40 p-3"
                      >
                        <div className="min-w-0">
                          <span className="text-[10px] font-semibold tracking-widest text-muted-foreground uppercase">
                            {item.label}
                          </span>
                          <p className="truncate font-mono text-xs font-semibold text-foreground">
                            {shown}
                          </p>
                        </div>
                        <Button
                          size="icon-xs"
                          variant="ghost"
                          onClick={() => copyValue(item.key, item.value)}
                          title="Copy"
                        >
                          {copiedField === item.key ? (
                            <Check className="size-3.5 text-emerald-700" />
                          ) : (
                            <Copy className="size-3.5" />
                          )}
                        </Button>
                      </div>
                    );
                  })}
                </div>

                <div className="border border-sidebar-border bg-secondary/30 p-4">
                  <p className="text-[11px] font-semibold tracking-widest text-muted-foreground uppercase">
                    2FA Backup Recovery Codes
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {account.credentials.twoFactorBackupCodes.map((code) => (
                      <code
                        key={code}
                        className="border border-sidebar-border bg-card px-2.5 py-1.5 text-center font-mono text-xs"
                      >
                        {revealSecrets ? code : "••••-••••"}
                      </code>
                    ))}
                  </div>
                </div>

                <Alert className="border-emerald-500/30 bg-emerald-500/5">
                  <ShieldCheck className="size-4 text-emerald-700" />
                  <AlertTitle>Transfer & Security Guidance</AlertTitle>
                  <AlertDescription>{account.credentials.recoveryNotes}</AlertDescription>
                </Alert>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="h-fit border border-sidebar-border">
          <CardHeader className="border-b border-sidebar-border">
            <CardTitle>Asset Metadata</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Account ID</span>
              <span className="font-mono font-semibold">{account.id}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Order Reference</span>
              <span className="font-mono font-semibold">{order?.reference ?? "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Followers</span>
              <span className="font-semibold">{account.followersCount.toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Account Vintage</span>
              <span className="font-semibold">{account.accountAgeYear}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Region</span>
              <span className="font-semibold">{account.country}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">OGE Included</span>
              <span className="font-semibold">{account.ogeIncluded ? "Yes" : "No"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Delivered At</span>
              <span className="font-semibold">
                {order?.deliveredAt ? formatDateTime(order.deliveredAt) : "Pending"}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
