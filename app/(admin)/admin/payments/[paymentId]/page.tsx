"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { formatCurrency, formatDateTime } from "@/lib/marketplace/format";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export default function AdminPaymentDetailPage() {
  const params = useParams<{ paymentId: string }>();
  const { payments } = useMarketplace();
  const payment = payments.find((p) => p.id === params.paymentId);

  if (!payment) {
    return (
      <Card className="border border-sidebar-border">
        <CardContent className="space-y-4 py-12 text-center">
          <p className="font-heading text-xl font-semibold">Payment Record Not Found</p>
          <Button render={<Link href="/admin/payments" />}>Back to Payments</Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={`Payment Audit · ${payment.paymentRef}`}
        title={`${payment.provider} — ${formatCurrency(payment.amount)}`}
        description={`Customer: ${payment.customerName} · Created ${formatDateTime(payment.createdAt)}`}
        actions={
          <Button variant="outline" render={<Link href="/admin/payments" />}>
            <ArrowLeft className="size-3.5" />
            All Payments
          </Button>
        }
      />

      {payment.failureReason ? (
        <Alert variant="destructive" className="bg-card">
          <AlertTitle>Payment Verification Failed</AlertTitle>
          <AlertDescription>{payment.failureReason}</AlertDescription>
        </Alert>
      ) : null}

      <Card className="border border-sidebar-border">
        <CardHeader className="border-b border-sidebar-border">
          <CardTitle>Gateway & Webhook Details</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 text-xs sm:grid-cols-2">
          <div className="space-y-3">
            <div className="flex justify-between border-b border-sidebar-border pb-2">
              <span className="text-muted-foreground">Payment Reference</span>
              <span className="font-mono font-semibold">{payment.paymentRef}</span>
            </div>
            <div className="flex justify-between border-b border-sidebar-border pb-2">
              <span className="text-muted-foreground">Provider Reference</span>
              <span className="font-mono font-semibold">{payment.providerRef}</span>
            </div>
            <div className="flex justify-between border-b border-sidebar-border pb-2">
              <span className="text-muted-foreground">Provider</span>
              <span className="font-semibold">{payment.provider}</span>
            </div>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-sidebar-border pb-2">
              <span className="text-muted-foreground">Payment Status</span>
              <StatusBadge status={payment.status} />
            </div>
            <div className="flex items-center justify-between border-b border-sidebar-border pb-2">
              <span className="text-muted-foreground">Webhook Verification</span>
              <StatusBadge status={payment.webhookStatus} />
            </div>
            <div className="flex justify-between border-b border-sidebar-border pb-2">
              <span className="text-muted-foreground">Verified At</span>
              <span className="font-semibold">
                {payment.verifiedAt ? formatDateTime(payment.verifiedAt) : "Not Verified"}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
