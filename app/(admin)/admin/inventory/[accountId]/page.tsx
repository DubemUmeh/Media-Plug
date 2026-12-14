"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Edit, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { formatDateTime } from "@/lib/marketplace/format";
import { PageHeader } from "@/components/dashboard/page-header";
import { PlatformBadge } from "@/components/dashboard/platform-badge";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function AdminInventoryDetailPage() {
  const params = useParams<{ accountId: string }>();
  const { inventory } = useMarketplace();
  const [reveal, setReveal] = useState(false);

  const unit = inventory.find((a) => a.id === params.accountId);

  if (!unit) {
    return (
      <Card className="border border-sidebar-border">
        <CardContent className="space-y-4 py-12 text-center">
          <p className="font-heading text-xl font-semibold">Inventory Unit Not Found</p>
          <Button render={<Link href="/admin/inventory" />}>Back to Inventory</Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={`Vault Unit · ${unit.id}`}
        title={unit.handle}
        description={unit.productTitle}
        actions={
          <>
            <Button variant="outline" render={<Link href="/admin/inventory" />}>
              <ArrowLeft className="size-3.5" />
              Inventory
            </Button>
            <Button render={<Link href={`/admin/inventory/${unit.id}/edit`} />}>
              <Edit className="size-3.5" />
              Edit Account
            </Button>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="border border-sidebar-border lg:col-span-2">
          <CardHeader className="border-b border-sidebar-border">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <PlatformBadge platform={unit.platform} size="md" />
                <StatusBadge status={unit.status} />
              </div>
              <Button size="sm" variant="outline" onClick={() => setReveal((v) => !v)}>
                {reveal ? (
                  <>
                    <EyeOff className="size-3.5" />
                    Mask Secrets
                  </>
                ) : (
                  <>
                    <Eye className="size-3.5" />
                    Reveal Secrets
                  </>
                )}
              </Button>
            </div>
            <CardTitle className="mt-2">Protected Admin Credential Vault</CardTitle>
            <CardDescription>
              Authorized administrator access only. Never share outside verified escrow transfer.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                ["Username", unit.credentials.username, false],
                ["Login Email", unit.credentials.loginEmail, false],
                ["Password", unit.credentials.password, true],
                ["Original Email (OGE)", unit.credentials.originalEmail, false],
                ["OGE Password", unit.credentials.originalEmailPassword, true],
              ].map(([label, val, isSecret]) => (
                <div
                  key={String(label)}
                  className="border border-sidebar-border bg-secondary/40 p-3"
                >
                  <span className="text-[10px] font-semibold tracking-widest text-muted-foreground uppercase">
                    {label}
                  </span>
                  <p className="mt-1 font-mono text-xs font-semibold">
                    {isSecret && !reveal ? "••••••••••••••••" : val}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2 border border-emerald-500/30 bg-emerald-500/5 p-3 text-xs">
              <ShieldCheck className="size-4 shrink-0 text-emerald-700" />
              <span>{unit.credentials.recoveryNotes}</span>
            </div>
          </CardContent>
        </Card>

        <Card className="h-fit border border-sidebar-border">
          <CardHeader className="border-b border-sidebar-border">
            <CardTitle>Assignment & Metadata</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Followers</span>
              <span className="font-semibold">{unit.followersCount.toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Vintage Year</span>
              <span className="font-semibold">{unit.accountAgeYear}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Region</span>
              <span className="font-semibold">{unit.country}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Added At</span>
              <span className="font-semibold">{formatDateTime(unit.addedAt)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Assigned Order</span>
              <span className="font-mono font-semibold">
                {unit.assignedOrderId ? (
                  <Link
                    href={`/admin/orders/${unit.assignedOrderId}`}
                    className="underline underline-offset-4"
                  >
                    {unit.assignedOrderId}
                  </Link>
                ) : (
                  "Unassigned"
                )}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
