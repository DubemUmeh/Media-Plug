"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { formatCurrency, formatDateTime } from "@/lib/marketplace/format";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function AdminWalletsPage() {
  const { customers } = useMarketplace();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Custodial Ledger"
        title="Customer Wallet Management"
        description="Inspect customer wallet balances, deposit totals, spending history, and auditable manual adjustments."
      />

      <Card className="border border-sidebar-border">
        <CardHeader className="border-b border-sidebar-border">
          <CardTitle>Customer Wallets ({customers.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead>Available Balance</TableHead>
                <TableHead>Total Deposits</TableHead>
                <TableHead>Total Spending</TableHead>
                <TableHead>Wallet Status</TableHead>
                <TableHead>Last Activity</TableHead>
                <TableHead className="text-right">Ledger</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {customers.map((c) => (
                <TableRow key={c.id}>
                  <TableCell>
                    <p className="font-medium">{c.name}</p>
                    <p className="text-xs text-muted-foreground">{c.email}</p>
                  </TableCell>
                  <TableCell className="font-semibold tabular-nums">
                    {formatCurrency(c.walletBalance)}
                  </TableCell>
                  <TableCell className="tabular-nums">{formatCurrency(c.totalDeposits)}</TableCell>
                  <TableCell className="tabular-nums">{formatCurrency(c.totalSpending)}</TableCell>
                  <TableCell>
                    <StatusBadge status={c.walletStatus} />
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatDateTime(c.lastWalletActivity)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="xs"
                      variant="outline"
                      render={<Link href={`/admin/wallets/${c.id}`} />}
                    >
                      Inspect
                      <ArrowRight className="size-3" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
