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

export default function CustomerTransactionDetailPage() {
  const params = useParams<{ transactionId: string }>();
  const { transactions, activeCustomer } = useMarketplace();

  const txn = transactions.find(
    (t) => t.id === params.transactionId && t.customerId === activeCustomer.id
  );

  if (!txn) {
    return (
      <Card className="border border-sidebar-border">
        <CardContent className="space-y-4 py-12 text-center">
          <p className="font-heading text-xl font-semibold">Transaction Not Found</p>
          <Button render={<Link href="/dashboard/transactions" />}>
            Back to Transactions
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={`Transaction · ${txn.reference}`}
        title={txn.description}
        description={`Recorded on ${formatDateTime(txn.date)}`}
        actions={
          <Button variant="outline" render={<Link href="/dashboard/transactions" />}>
            <ArrowLeft className="size-3.5" />
            All Transactions
          </Button>
        }
      />

      <Card className="border border-sidebar-border">
        <CardHeader className="border-b border-sidebar-border">
          <CardTitle>Transaction Receipt</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-3 text-xs">
            <div className="flex justify-between border-b border-sidebar-border pb-2">
              <span className="text-muted-foreground">Reference</span>
              <span className="font-mono font-semibold">{txn.reference}</span>
            </div>
            <div className="flex justify-between border-b border-sidebar-border pb-2">
              <span className="text-muted-foreground">Transaction Type</span>
              <span className="font-semibold capitalize">{txn.type.replace(/_/g, " ")}</span>
            </div>
            <div className="flex justify-between border-b border-sidebar-border pb-2">
              <span className="text-muted-foreground">Payment Provider</span>
              <span className="font-semibold">{txn.provider ?? "Internal Wallet"}</span>
            </div>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex justify-between border-b border-sidebar-border pb-2">
              <span className="text-muted-foreground">Amount</span>
              <span className="font-heading text-lg font-semibold tabular-nums">
                {txn.direction === "credit" ? "+" : "-"}
                {formatCurrency(txn.amount)}
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-sidebar-border pb-2">
              <span className="text-muted-foreground">Status</span>
              <StatusBadge status={txn.status} />
            </div>
            {txn.orderId ? (
              <div className="flex justify-between border-b border-sidebar-border pb-2">
                <span className="text-muted-foreground">Linked Order</span>
                <Link
                  href={`/dashboard/orders/${txn.orderId}`}
                  className="font-mono font-semibold underline underline-offset-4"
                >
                  View Order
                </Link>
              </div>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
