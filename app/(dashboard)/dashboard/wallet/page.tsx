"use client";

import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, Plus, Wallet } from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { formatCurrency, formatDateTime } from "@/lib/marketplace/format";
import { PageHeader } from "@/components/dashboard/page-header";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function CustomerWalletPage() {
  const { activeCustomer, transactions, payments } = useMarketplace();

  const myTxns = transactions.filter((t) => t.customerId === activeCustomer.id);
  const myPayments = payments.filter((p) => p.customerId === activeCustomer.id);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Customer Wallet"
        title="Wallet & Funding"
        description="Manage your MediaPlugs escrow balance. Only webhook-verified deposits are credited to your available balance."
        actions={
          <Button variant="brand" render={<Link href="/dashboard/wallet/deposit" />}>
            <Plus className="size-3.5" />
            Fund Wallet
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <KpiCard
          label="Available Balance"
          value={activeCustomer.walletBalance}
          format="currency"
          icon={Wallet}
          tone="orange"
          accent={activeCustomer.walletStatus}
          hint="Ready for instant account checkout"
        />
        <KpiCard
          label="Total Wallet Deposits"
          value={activeCustomer.totalDeposits}
          format="currency"
          icon={ArrowDownLeft}
          tone="main"
          hint="Verified deposits credited"
        />
        <KpiCard
          label="Total Wallet Spending"
          value={activeCustomer.totalSpending}
          format="currency"
          icon={ArrowUpRight}
          tone="quaternary"
          hint="Account purchases & escrow"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border border-[#FF6B00]/25 bg-[#FFF7ED] dark:bg-[#FF6B00]/10">
          <CardHeader>
            <CardTitle>Wallet Funding History</CardTitle>
            <CardDescription>
              Deposit attempts via Bachs_HQ and Flutterwave with verification status
            </CardDescription>
            <CardAction>
              <Button size="sm" variant="outline" render={<Link href="/dashboard/wallet/deposit" />}>
                New Deposit
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow className="bg-foreground/5 hover:bg-foreground/5">
                  <TableHead>Payment Ref</TableHead>
                  <TableHead>Provider</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {myPayments.map((pay, i) => (
                  <TableRow key={pay.id} className={i % 2 === 1 ? "bg-foreground/[0.04]" : undefined}>
                    <TableCell className="font-mono text-xs font-semibold">
                      {pay.paymentRef}
                    </TableCell>
                    <TableCell className="text-xs font-medium">{pay.provider}</TableCell>
                    <TableCell className="font-semibold tabular-nums">
                      {formatCurrency(pay.amount)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={pay.status} />
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDateTime(pay.createdAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="border border-border/70">
          <CardHeader>
            <CardTitle>Recent Wallet Activity</CardTitle>
            <CardDescription>Credits, debits, and pending funding entries</CardDescription>
            <CardAction>
              <Button size="sm" variant="ghost" render={<Link href="/dashboard/transactions" />}>
                Full Ledger
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow className="bg-foreground/5 hover:bg-foreground/5">
                  <TableHead>Reference</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {myTxns.slice(0, 6).map((txn, i) => (
                  <TableRow key={txn.id} className={i % 2 === 1 ? "bg-foreground/[0.04]" : undefined}>
                    <TableCell className="font-mono text-xs font-semibold">
                      <Link
                        href={`/dashboard/transactions/${txn.id}`}
                        className="underline underline-offset-4"
                      >
                        {txn.reference}
                      </Link>
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate text-xs">
                      {txn.description}
                    </TableCell>
                    <TableCell
                      className={
                        txn.direction === "credit"
                          ? "font-semibold text-[#128C7E] tabular-nums"
                          : "font-semibold text-foreground tabular-nums"
                      }
                    >
                      {txn.direction === "credit" ? "+" : "-"}
                      {formatCurrency(txn.amount)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={txn.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
