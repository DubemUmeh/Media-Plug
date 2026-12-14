"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, Clock } from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { formatCurrency, formatDateTime } from "@/lib/marketplace/format";
import type { DeliveryStatus, OrderStatus } from "@/lib/marketplace/types";
import { PageHeader } from "@/components/dashboard/page-header";
import { PlatformBadge } from "@/components/dashboard/platform-badge";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export default function AdminOrderDetailPage() {
  const params = useParams<{ orderId: string }>();
  const { orders, updateOrderStatus } = useMarketplace();
  const order = orders.find((o) => o.id === params.orderId);

  const [orderStatus, setOrderStatus] = useState<OrderStatus>(order?.orderStatus ?? "pending");
  const [deliveryStatus, setDeliveryStatus] = useState<DeliveryStatus>(
    order?.deliveryStatus ?? "pending_transfer"
  );
  const [note, setNote] = useState(order?.notes ?? "");

  if (!order) {
    return (
      <Card className="border border-sidebar-border">
        <CardContent className="space-y-4 py-12 text-center">
          <p className="font-heading text-xl font-semibold">Order Not Found</p>
          <Button render={<Link href="/admin/orders" />}>Back to Orders</Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={`Admin Order Review · ${order.reference}`}
        title={order.productTitle}
        description={`Customer: ${order.customerName} (${order.customerEmail}) · ${formatDateTime(order.createdAt)}`}
        actions={
          <Button variant="outline" render={<Link href="/admin/orders" />}>
            <ArrowLeft className="size-3.5" />
            All Orders
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="border border-sidebar-border lg:col-span-2">
          <CardHeader className="border-b border-sidebar-border">
            <CardTitle>Order Timeline & Escrow Audit</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {order.timeline.map((step) => (
              <div
                key={step.id}
                className="flex items-start gap-3 border border-sidebar-border bg-secondary/30 p-3"
              >
                {step.completed ? (
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-700" />
                ) : (
                  <Clock className="mt-0.5 size-4 shrink-0 text-amber-700" />
                )}
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold">{step.title}</p>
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
          <Card className="border border-sidebar-border">
            <CardHeader className="border-b border-sidebar-border">
              <CardTitle>Payment & Customer</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Customer</span>
                <Link
                  href={`/admin/customers/${order.customerId}`}
                  className="font-semibold underline underline-offset-4"
                >
                  {order.customerName}
                </Link>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Platform</span>
                <PlatformBadge platform={order.platform} />
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Amount</span>
                <span className="font-semibold tabular-nums">{formatCurrency(order.amount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Transaction</span>
                <Link
                  href={`/admin/transactions/${order.transactionId}`}
                  className="font-mono font-semibold underline underline-offset-4"
                >
                  {order.transactionReference}
                </Link>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Current Status</span>
                <StatusBadge status={order.orderStatus} />
              </div>
            </CardContent>
          </Card>

          <Card className="border border-sidebar-border">
            <CardHeader className="border-b border-sidebar-border">
              <CardTitle>Process Order & Delivery</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label>Order Status</Label>
                <Select
                  value={orderStatus}
                  onValueChange={(v) => setOrderStatus((v as OrderStatus) ?? orderStatus)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="processing">Processing</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="disputed">Disputed</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Delivery Status</Label>
                <Select
                  value={deliveryStatus}
                  onValueChange={(v) =>
                    setDeliveryStatus((v as DeliveryStatus) ?? deliveryStatus)
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending_transfer">Pending Transfer</SelectItem>
                    <SelectItem value="in_escrow">In Escrow</SelectItem>
                    <SelectItem value="delivered">Delivered</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ord-note">Ops Note</Label>
                <Textarea
                  id="ord-note"
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>

              <div className="flex flex-col gap-2">
                <Button
                  onClick={() => updateOrderStatus(order.id, orderStatus, deliveryStatus, note)}
                >
                  Update Order & Delivery
                </Button>

                {order.orderStatus !== "cancelled" ? (
                  <AlertDialog>
                    <AlertDialogTrigger
                      render={<Button variant="destructive" className="w-full" />}
                    >
                      Cancel Order
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Cancel Order {order.reference}?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Cancelling this order marks payment as refunded and halts credential
                          delivery.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Keep Order</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() =>
                            updateOrderStatus(
                              order.id,
                              "cancelled",
                              "cancelled",
                              note || "Cancelled by administrator."
                            )
                          }
                        >
                          Confirm Cancellation
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                ) : null}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
