"use client";

import Link from "next/link";
import {
  ArrowRight,
  Boxes,
  CheckCircle2,
  Clock,
  DollarSign,
  Package,
  ShoppingCart,
  Users,
  Wallet,
  XCircle,
} from "lucide-react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { MONTHLY_REVENUE_SERIES } from "@/lib/marketplace/data";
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

const chartConfig = {
  sales: { label: "Sales ($)", color: "var(--chart-2)" },
  deposits: { label: "Wallet Deposits ($)", color: "var(--chart-5)" },
} satisfies ChartConfig;

export default function AdminOverviewPage() {
  const { customers, products, inventory, orders, transactions, payments } = useMarketplace();

  const availableInventory = inventory.filter((i) => i.status === "available").length;
  const reservedInventory = inventory.filter((i) => i.status === "reserved").length;
  const soldInventory = inventory.filter((i) => i.status === "sold").length;

  const pendingOrders = orders.filter(
    (o) => o.orderStatus === "pending" || o.orderStatus === "processing"
  ).length;
  const completedOrders = orders.filter((o) => o.orderStatus === "completed").length;
  const cancelledOrders = orders.filter((o) => o.orderStatus === "cancelled").length;

  const totalSales = orders
    .filter((o) => o.orderStatus !== "cancelled")
    .reduce((sum, o) => sum + o.amount, 0);
  const totalWalletDeposits = payments
    .filter((p) => p.status === "verified")
    .reduce((sum, p) => sum + p.amount, 0);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="MediaPlugs Operations"
        title="Admin Overview"
        description="Real-time marketplace metrics across customer growth, inventory vault capacity, orders, and verified payments."
        actions={
          <>
            <Button variant="outline" render={<Link href="/admin/inventory/new" />}>
              Add Inventory
            </Button>
            <Button render={<Link href="/admin/products/new" />}>New Product</Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <KpiCard label="Total Customers" value={customers.length} icon={Users} />
        <KpiCard label="Product Listings" value={products.length} icon={Package} />
        <KpiCard label="Available Inventory" value={availableInventory} icon={Boxes} />
        <KpiCard label="Total Sales" value={totalSales} format="currency" icon={DollarSign} />
        <KpiCard
          label="Verified Deposits"
          value={totalWalletDeposits}
          format="currency"
          icon={Wallet}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Total Orders" value={orders.length} icon={ShoppingCart} />
        <KpiCard label="Pending / Processing" value={pendingOrders} icon={Clock} />
        <KpiCard label="Completed Orders" value={completedOrders} icon={CheckCircle2} />
        <KpiCard label="Cancelled Orders" value={cancelledOrders} icon={XCircle} />
      </div>

      <div className="grid gap-6 lg:grid-cols-7">
        <Card className="border border-sidebar-border lg:col-span-4">
          <CardHeader className="border-b border-sidebar-border">
            <CardTitle>Sales & Wallet Deposit Volume</CardTitle>
            <CardDescription>Monthly marketplace sales vs. verified deposits</CardDescription>
            <CardAction>
              <Button size="sm" variant="ghost" render={<Link href="/admin/reports" />}>
                Full Reports
                <ArrowRight className="size-3.5" />
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent>
            <ChartContainer config={chartConfig} className="h-[260px] w-full">
              <BarChart data={MONTHLY_REVENUE_SERIES} margin={{ left: 0, right: 12, top: 10 }}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="month" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} tickFormatter={(v) => `$${v}`} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="sales" fill="var(--color-sales)" radius={0} />
                <Bar dataKey="deposits" fill="var(--color-deposits)" radius={0} />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card className="border border-sidebar-border lg:col-span-3">
          <CardHeader className="border-b border-sidebar-border">
            <CardTitle>Inventory & Customer Snapshot</CardTitle>
            <CardDescription>Vault stock health & latest signups</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-3 gap-2 border border-[#E5DDD1] bg-[#F7F3EC] p-3 text-center">
              <div className="border border-emerald-200 bg-emerald-50/70 p-2">
                <p className="text-[10px] font-semibold tracking-wider text-emerald-800 uppercase">
                  Available
                </p>
                <p className="font-heading text-xl font-semibold text-emerald-700">
                  {availableInventory}
                </p>
              </div>
              <div className="border border-amber-200 bg-amber-50/70 p-2">
                <p className="text-[10px] font-semibold tracking-wider text-amber-800 uppercase">
                  Reserved
                </p>
                <p className="font-heading text-xl font-semibold text-amber-700">
                  {reservedInventory}
                </p>
              </div>
              <div className="border border-[#F3CFC0] bg-[#FFF2EC] p-2">
                <p className="text-[10px] font-semibold tracking-wider text-[oklch(55%_0.20_34.41)] uppercase">
                  Sold
                </p>
                <p className="font-heading text-xl font-semibold text-[oklch(56%_0.20_34.41)]">
                  {soldInventory}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                  Recent Registrations
                </span>
                <Link
                  href="/admin/customers"
                  className="text-xs font-medium underline underline-offset-4"
                >
                  All Customers
                </Link>
              </div>
              {customers.slice(0, 4).map((c) => (
                <Link
                  key={c.id}
                  href={`/admin/customers/${c.id}`}
                  className="flex items-center justify-between border border-sidebar-border p-2.5 text-xs hover:bg-muted/50"
                >
                  <div>
                    <p className="font-semibold text-foreground">{c.name}</p>
                    <p className="text-[11px] text-muted-foreground">{c.email}</p>
                  </div>
                  <StatusBadge status={c.status} />
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border border-sidebar-border">
          <CardHeader className="border-b border-sidebar-border">
            <CardTitle>Recent Orders</CardTitle>
            <CardAction>
              <Button size="sm" variant="ghost" render={<Link href="/admin/orders" />}>
                Manage Orders
                <ArrowRight className="size-3.5" />
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ref</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Platform</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.slice(0, 5).map((o) => (
                  <TableRow key={o.id}>
                    <TableCell className="font-mono text-xs font-semibold">
                      <Link href={`/admin/orders/${o.id}`} className="underline underline-offset-4">
                        {o.reference}
                      </Link>
                    </TableCell>
                    <TableCell className="text-xs">{o.customerName}</TableCell>
                    <TableCell>
                      <PlatformBadge platform={o.platform} />
                    </TableCell>
                    <TableCell className="tabular-nums">{formatCurrency(o.amount)}</TableCell>
                    <TableCell>
                      <StatusBadge status={o.orderStatus} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="border border-sidebar-border">
          <CardHeader className="border-b border-sidebar-border">
            <CardTitle>Recent Financial Transactions</CardTitle>
            <CardAction>
              <Button size="sm" variant="ghost" render={<Link href="/admin/transactions" />}>
                All Transactions
                <ArrowRight className="size-3.5" />
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ref</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.slice(0, 5).map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="font-mono text-xs font-semibold">
                      <Link
                        href={`/admin/transactions/${t.id}`}
                        className="underline underline-offset-4"
                      >
                        {t.reference}
                      </Link>
                    </TableCell>
                    <TableCell className="text-xs">{t.customerName}</TableCell>
                    <TableCell className="font-semibold tabular-nums">
                      {formatCurrency(t.amount)}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDate(t.date)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={t.status} />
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
