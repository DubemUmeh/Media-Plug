"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { useUrlState } from "@/hooks/use-url-state";
import { formatCurrency, formatDate } from "@/lib/marketplace/format";
import { PageHeader } from "@/components/dashboard/page-header";
import { PlatformBadge } from "@/components/dashboard/platform-badge";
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

// Captured once at module load (render must stay pure); date filters only need day granularity.
const ORDERS_NOW_MS = Date.now();

export default function CustomerOrdersPage() {
  const { orders, activeCustomer } = useMarketplace();
  const [search, setSearch] = useUrlState("q", "");
  const [statusFilter, setStatusFilter] = useUrlState("status", "all");
  const [dateFilter, setDateFilter] = useUrlState("date", "all");

  const customerOrders = useMemo(
    () => orders.filter((o) => o.customerId === activeCustomer.id),
    [orders, activeCustomer.id]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const now = ORDERS_NOW_MS;
    return customerOrders.filter((o) => {
      if (statusFilter !== "all" && o.orderStatus !== statusFilter) return false;
      if (dateFilter === "7d") {
        const diffDays = (now - new Date(o.createdAt).getTime()) / (1000 * 60 * 60 * 24);
        if (diffDays > 7) return false;
      } else if (dateFilter === "30d") {
        const diffDays = (now - new Date(o.createdAt).getTime()) / (1000 * 60 * 60 * 24);
        if (diffDays > 30) return false;
      }
      if (
        q &&
        !o.reference.toLowerCase().includes(q) &&
        !o.productTitle.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [customerOrders, search, statusFilter, dateFilter]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Order Management"
        title="My Orders"
        description="Track every social media account purchase, escrow progress, and credential delivery."
        actions={
          <Button render={<Link href="/dashboard/shop" />}>Browse Marketplace</Button>
        }
      />

      <Card size="sm" className="border border-border/70">
        <CardContent className="grid gap-3 md:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by order reference or product..."
              className="pl-8"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v ?? "all")}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Order Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="processing">Processing</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
              <SelectItem value="disputed">Disputed</SelectItem>
            </SelectContent>
          </Select>
          <Select value={dateFilter} onValueChange={(v) => setDateFilter(v ?? "all")}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Date Range" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Dates</SelectItem>
              <SelectItem value="7d">Last 7 Days</SelectItem>
              <SelectItem value="30d">Last 30 Days</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <Card className="border border-[#0B4B5A]/25 bg-[#0B4B5A]/10">
        <CardHeader>
          <CardTitle>Orders ({filtered.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {filtered.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No orders match your current filters.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-foreground/5 hover:bg-foreground/5">
                  <TableHead>Order Ref</TableHead>
                  <TableHead>Product Purchased</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Amount Paid</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead>Order Status</TableHead>
                  <TableHead>Delivery</TableHead>
                  <TableHead className="text-right">Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((order, i) => (
                  <TableRow key={order.id} className={i % 2 === 1 ? "bg-foreground/[0.04]" : undefined}>
                    <TableCell className="font-mono text-xs font-semibold">
                      {order.reference}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <PlatformBadge platform={order.platform} />
                        <span className="max-w-xs truncate text-xs font-medium">
                          {order.productTitle}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDate(order.createdAt)}
                    </TableCell>
                    <TableCell className="font-semibold tabular-nums">
                      {formatCurrency(order.amount)}
                    </TableCell>
                    <TableCell className="text-xs">{order.paymentMethod}</TableCell>
                    <TableCell>
                      <StatusBadge status={order.orderStatus} />
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={order.deliveryStatus} />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="xs"
                        variant="outline"
                        render={<Link href={`/dashboard/orders/${order.id}`} />}
                      >
                        Details
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
