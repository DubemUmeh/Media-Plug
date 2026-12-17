"use client";

import Link from "next/link";
import {
  ArrowRight,
  Clock,
  History,
  Plus,
  ShoppingBag,
  Store,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { useMarketplace } from "@/lib/marketplace/store";
import { formatCurrency, formatDate } from "@/lib/marketplace/format";
import { PageHeader } from "@/components/dashboard/page-header";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { PlatformBadge } from "@/components/dashboard/platform-badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

const ACTIVITY_SERIES = [
  { label: "Jul", deposits: 400, spend: 0 },
  { label: "Aug", deposits: 600, spend: 240 },
  { label: "Sep", deposits: 500, spend: 310 },
  { label: "Oct", deposits: 800, spend: 490 },
  { label: "Nov", deposits: 1200, spend: 490 },
  { label: "Dec", deposits: 1400, spend: 1720 },
];

const chartConfig = {
  deposits: { label: "Wallet Deposits", color: "var(--chart-2)" },
  spend: { label: "Account Purchases", color: "var(--chart-5)" },
} satisfies ChartConfig;

export default function CustomerHomePage() {
  const { activeCustomer, orders, transactions, inventory } = useMarketplace();

  const customerOrders = orders.filter((o) => o.customerId === activeCustomer.id);
  const pendingOrders = customerOrders.filter(
    (o) => o.orderStatus === "pending" || o.orderStatus === "processing"
  );
  const customerAccounts = inventory.filter(
    (a) => a.ownerCustomerId === activeCustomer.id && a.status !== "available"
  );
  const customerTxns = transactions.filter((t) => t.customerId === activeCustomer.id);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={`Customer Account · ${activeCustomer.country}`}
        title={`Welcome back, ${activeCustomer.name}`}
        // description={`${activeCustomer.email} · Verified Escrow Buyer since ${formatDate(activeCustomer.registeredAt)}`}
        description=""
        actions={
          <>
            <Button variant="outline" render={<Link href="/dashboard/orders" />}>
              <ShoppingBag className="size-3.5" />
              View Orders
            </Button>
            <Button variant="outline" render={<Link href="/dashboard/wallet/deposit" />}>
              <Plus className="size-3.5" />
              Fund Wallet
            </Button>
            <Button variant="brand" render={<Link href="/dashboard/shop" />}>
              <Store className="size-3.5" />
              Browse Accounts
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Wallet Balance"
          value={activeCustomer.walletBalance}
          format="currency"
          icon={Wallet}
          tone="orange"
          hint={`Total deposited: ${formatCurrency(activeCustomer.totalDeposits)}`}
          accent={activeCustomer.walletStatus}
        />
        <KpiCard
          label="Purchased Accounts"
          value={customerAccounts.length}
          icon={History}
          tone="teal"
          hint="Delivered & in-escrow assets"
        />
        <KpiCard
          label="Total Orders"
          value={customerOrders.length}
          icon={ShoppingBag}
          tone="main"
          hint={`Lifetime spend: ${formatCurrency(activeCustomer.totalSpending)}`}
        />
        <KpiCard
          label="Pending Orders"
          value={pendingOrders.length}
          icon={Clock}
          tone="amber"
          hint="Awaiting transfer completion"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-7">
        <Card className="border border-border/70 lg:col-span-4">
          <CardHeader>
            <CardTitle>Wallet & Purchase Activity</CardTitle>
            <CardDescription>
              Monthly wallet funding vs. social account acquisitions
            </CardDescription>
            <CardAction>
              <Button variant="ghost" size="sm" render={<Link href="/dashboard/wallet" />}>
                Wallet Details
                <ArrowRight className="size-3.5" />
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent>
            <ChartContainer config={chartConfig} className="h-65 w-full">
              <AreaChart data={ACTIVITY_SERIES} margin={{ left: 0, right: 12, top: 10 }}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `$${v}`}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Area
                  type="monotone"
                  dataKey="deposits"
                  stroke="var(--color-deposits)"
                  fill="var(--color-deposits)"
                  fillOpacity={0.18}
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="spend"
                  stroke="var(--color-spend)"
                  fill="var(--color-spend)"
                  fillOpacity={0.12}
                  strokeWidth={2}
                />
              </AreaChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-4 lg:col-span-3">
        <Card className="border-[#FDE68A]/60 bg-[#FFF7ED] dark:bg-[#FF6B00]/10">
          <CardHeader>
            <CardTitle>Recently Purchased Accounts</CardTitle>
            <CardDescription>
              Quick access to your delivered & escrow-protected social handles
            </CardDescription>
            <CardAction>
              <Button
                variant="ghost"
                size="sm"
                render={<Link href="/dashboard/account-history" />}
              >
                All Accounts
                <ArrowRight className="size-3.5" />
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {customerAccounts.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No purchased accounts yet.
              </p>
            ) : (
              customerAccounts.slice(0, 4).map((acc) => (
                <Link
                  key={acc.id}
                  href={`/dashboard/account-history/${acc.id}`}
                  className="flex items-center justify-between gap-3 rounded-xl p-3 transition-colors hover:bg-sand/45"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <PlatformBadge platform={acc.platform} />
                      <span className="truncate font-mono text-xs font-semibold text-foreground">
                        {acc.handle}
                      </span>
                    </div>
                    <p className="truncate text-xs text-muted-foreground">
                      {acc.specsSummary}
                    </p>
                  </div>
                  <StatusBadge status={acc.status === "sold" ? "delivered" : "in_escrow"} />
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="border-0 bg-linear-to-br from-[#FF6B00] to-[#FA5A15] text-white shadow-elegant">
          <CardContent className="p-5">
            <TrendingUp className="mb-3 size-8 opacity-80" />
            <h3 className="mb-1 font-semibold text-white">Escrow-protected marketplace</h3>
            <p className="mb-4 text-sm text-white/80">
              Every account purchase is held in escrow until credentials are delivered and verified.
            </p>
            <Button
              variant="secondary"
              size="sm"
              className="w-full border-0 bg-white text-[#1A1A1A] hover:bg-[#FFF7ED]"
              render={<Link href="/dashboard/shop" />}
            >
              Browse Accounts
            </Button>
          </CardContent>
        </Card>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border border-[#015C67]/25 bg-[#0B4B5A]/10">
          <CardHeader>
            <CardTitle>Recent Orders</CardTitle>
            <CardDescription>Latest account orders and escrow delivery states</CardDescription>
            <CardAction>
              <Button variant="ghost" size="sm" render={<Link href="/dashboard/orders" />}>
                All Orders
                <ArrowRight className="size-3.5" />
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order</TableHead>
                  <TableHead>Platform</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {customerOrders.slice(0, 5).map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-mono text-xs font-semibold">
                      <Link
                        href={`/dashboard/orders/${order.id}`}
                        className="underline underline-offset-4 hover:text-primary"
                      >
                        {order.reference}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <PlatformBadge platform={order.platform} />
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {formatCurrency(order.amount)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={order.orderStatus} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="border border-[#FDE68A] bg-[#FFFBEB] dark:bg-[#FDE68A]/15">
          <CardHeader>
            <CardTitle>Recent Transactions</CardTitle>
            <CardDescription>Wallet deposits, account purchases, and refunds</CardDescription>
            <CardAction>
              <Button
                variant="ghost"
                size="sm"
                render={<Link href="/dashboard/transactions" />}
              >
                All Transactions
                <ArrowRight className="size-3.5" />
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Reference</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {customerTxns.slice(0, 5).map((txn) => (
                  <TableRow key={txn.id}>
                    <TableCell className="font-mono text-xs font-semibold">
                      <Link
                        href={`/dashboard/transactions/${txn.id}`}
                        className="underline underline-offset-4 hover:text-primary"
                      >
                        {txn.reference}
                      </Link>
                    </TableCell>
                    <TableCell className="text-xs capitalize">
                      {txn.type.replace(/_/g, " ")}
                    </TableCell>
                    <TableCell
                      className={
                        txn.direction === "credit"
                          ? "font-medium text-[#128C7E] tabular-nums"
                          : "font-medium text-foreground tabular-nums"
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
