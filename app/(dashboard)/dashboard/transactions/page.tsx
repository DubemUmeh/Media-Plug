"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { useUrlState } from "@/hooks/use-url-state";
import { formatCurrency, formatDateTime } from "@/lib/marketplace/format";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function CustomerTransactionsPage() {
  const { transactions, activeCustomer } = useMarketplace();
  const [search, setSearch] = useUrlState("q", "");
  const [typeFilter, setTypeFilter] = useUrlState("type", "all");
  const [statusFilter, setStatusFilter] = useUrlState("status", "all");

  const myTxns = useMemo(
    () => transactions.filter((t) => t.customerId === activeCustomer.id),
    [transactions, activeCustomer.id]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return myTxns.filter((t) => {
      if (typeFilter !== "all" && t.type !== typeFilter) return false;
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if (
        q &&
        !t.reference.toLowerCase().includes(q) &&
        !t.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [myTxns, search, typeFilter, statusFilter]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Financial Ledger"
        title="Transaction History"
        description="Complete audit log of your wallet deposits, account purchases, and refunds."
      />

      <Card size="sm" className="border border-border/70">
        <CardContent className="grid gap-3 md:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search reference or description..."
              className="pl-8"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v ?? "all")}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="wallet_deposit">Wallet Deposits</SelectItem>
              <SelectItem value="account_purchase">Account Purchases</SelectItem>
              <SelectItem value="refund">Refunds & Reversals</SelectItem>
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v ?? "all")}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="successful">Successful</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="failed">Failed</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <Card className="border border-[#FDE68A] bg-[#FDE68A]/25">
        <CardHeader>
          <CardTitle>Transactions ({filtered.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow className="bg-foreground/5 hover:bg-foreground/5">
                <TableHead>Reference</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Provider</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((txn, i) => (
                <TableRow key={txn.id} className={i % 2 === 1 ? "bg-foreground/[0.04]" : undefined}>
                  <TableCell className="font-mono text-xs font-semibold">
                    {txn.reference}
                  </TableCell>
                  <TableCell className="text-xs capitalize">
                    {txn.type.replace(/_/g, " ")}
                  </TableCell>
                  <TableCell className="max-w-xs truncate text-xs">
                    {txn.description}
                  </TableCell>
                  <TableCell className="text-xs">{txn.provider ?? "—"}</TableCell>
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
                  <TableCell className="text-xs text-muted-foreground">
                    {formatDateTime(txn.date)}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={txn.status} />
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="xs"
                      variant="outline"
                      render={<Link href={`/dashboard/transactions/${txn.id}`} />}
                    >
                      Details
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
