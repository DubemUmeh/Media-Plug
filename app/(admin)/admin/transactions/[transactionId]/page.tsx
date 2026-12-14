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

export default function AdminTransactionDetailPage() {
  const params = useParams<{ transactionId: string }>();
  const { transactions } = useMarketplace();
  const txn = transactions.find((t) => t.id === params.transactionId);

  if (!txn) {
    return (
      <Card className="border border-sidebar-border">
        <CardContent className="space-y-4 py-12 text-center">
          <p className="font-heading text-xl font-semibold">Transaction Not Found</p>
          <Button render={<Link href="/admin/transactions" />}>Back to Transactions</Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={`Ledger Audit · ${txn.reference}`}
        title={txn.description}
        description={`Customer: ${txn.customerName} · ${formatDateTime(txn.date)}`}
        actions={
          <Button variant="outline" render={<Link href="/admin/transactions" />}>
            <ArrowLeft className="size-3.5" />
            All Transactions
          </Button>
        }
      />

      <Card className="border border-sidebar-border">
        <CardHeader className="border-b border-sidebar-border">
          <CardTitle>Transaction Audit Details</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 text-xs sm:grid-cols-2">
          <div className="space-y-3">
            <div className="flex justify-between border-b border-sidebar-border pb-2">
              <span className="text-muted-foreground">Reference</span>
              <span className="font-mono font-semibold">{txn.reference}</span>
            </div>
            <div className="flex justify-between border-b border-sidebar-border pb-2">
              <span className="text-muted-foreground">Customer</span>
              <Link
                href={`/admin/customers/${txn.customerId}`}
                className="font-semibold underline underline-offset-4"
              >
                {txn.customerName}
              </Link>
            </div>
            <div className="flex justify-between border-b border-sidebar-border pb-2">
              <span className="text-muted-foreground">Type</span>
              <span className="font-semibold capitalize">{txn.type.replace(/_/g, " ")}</span>
            </div>
            <div className="flex justify-between border-b border-sidebar-border pb-2">
              <span className="text-muted-foreground">Provider</span>
              <span className="font-semibold">{txn.provider ?? "Internal Wallet"}</span>
            </div>
          </div>

          <div className="space-y-3">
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
            {txn.authorizedBy ? (
              <div className="flex justify-between border-b border-sidebar-border pb-2">
                <span className="text-muted-foreground">Authorized By</span>
                <span className="font-mono font-semibold">{txn.authorizedBy}</span>
              </div>
            ) : null}
            {txn.auditReason ? (
              <div className="flex justify-between border-b border-sidebar-border pb-2">
                <span className="text-muted-foreground">Audit Reason</span>
                <span className="font-medium">{txn.auditReason}</span>
              </div>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
