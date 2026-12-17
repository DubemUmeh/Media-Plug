"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, Clock, KeyRound, MessageSquare } from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { formatCurrency, formatDateTime } from "@/lib/marketplace/format";
import { PageHeader } from "@/components/dashboard/page-header";
import { PlatformBadge } from "@/components/dashboard/platform-badge";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function CustomerOrderDetailsPage() {
  const params = useParams<{ orderId: string }>();
  const { orders, activeCustomer } = useMarketplace();

  const order = orders.find(
    (o) => o.id === params.orderId && o.customerId === activeCustomer.id
  );

  if (!order) {
    return (
      <Card className="border border-border/70">
        <CardContent className="space-y-4 py-12 text-center">
          <p className="font-heading text-xl font-semibold">Order Not Found</p>
          <Button render={<Link href="/dashboard/orders" />}>Back to Orders</Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={`Order Reference · ${order.reference}`}
        title={order.productTitle}
        description={`Placed on ${formatDateTime(order.createdAt)} · Paid via ${order.paymentMethod}`}
        actions={
          <>
            {order.inventoryAccountId ? (
              <Button
                render={
                  <Link href={`/dashboard/account-history/${order.inventoryAccountId}`} />
                }
              >
                <KeyRound className="size-3.5" />
                Open Account Vault
              </Button>
            ) : null}
            <Button variant="outline" render={<Link href={`/dashboard/messages?order=${order.id}`} />}>
              <MessageSquare className="size-3.5" />
              Messages
            </Button>
            <Button variant="outline" render={<Link href="/dashboard/orders" />}>
              <ArrowLeft className="size-3.5" />
              All Orders
            </Button>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="border border-border/70 lg:col-span-2">
          <CardHeader>
            <CardTitle>Order & Delivery Timeline</CardTitle>
            <CardDescription>
              Step-by-step escrow and credential transfer log
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {order.timeline.map((step) => (
              <div
                key={step.id}
                className="flex items-start gap-3 rounded-xl border border-border/70 bg-sand/60 p-4"
              >
                {step.completed ? (
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#128C7E]" />
                ) : (
                  <Clock className="mt-0.5 size-4 shrink-0 text-[#B45309]" />
                )}
                <div className="flex-1 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-foreground">{step.title}</p>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {formatDateTime(step.timestamp)}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">{step.description}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="flex flex-col gap-6">
          <Card className="border border-border/70">
            <CardHeader>
              <CardTitle>Order Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Platform</span>
                <PlatformBadge platform={order.platform} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Order Status</span>
                <StatusBadge status={order.orderStatus} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Delivery Status</span>
                <StatusBadge status={order.deliveryStatus} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Amount Paid</span>
                <span className="font-heading text-base font-semibold tabular-nums">
                  {formatCurrency(order.amount)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Payment Method</span>
                <span className="font-semibold">{order.paymentMethod}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Transaction Ref</span>
                <Link
                  href={`/dashboard/transactions/${order.transactionId}`}
                  className="font-mono font-semibold underline underline-offset-4"
                >
                  {order.transactionReference}
                </Link>
              </div>
            </CardContent>
          </Card>

          <Card className="border border-border/70">
            <CardHeader>
              <CardTitle>Delivery Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs text-muted-foreground">
              <p>
                {order.notes ??
                  "Delivered credentials are encrypted inside your Account History vault."}
              </p>
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                render={<Link href="/dashboard/settings/support" />}
              >
                Need Transfer Support?
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
