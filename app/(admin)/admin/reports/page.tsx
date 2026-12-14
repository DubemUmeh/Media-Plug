"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { MONTHLY_REVENUE_SERIES } from "@/lib/marketplace/data";
import { useMarketplace } from "@/lib/marketplace/store";
import { formatCurrency, PLATFORM_LABELS } from "@/lib/marketplace/format";
import { PageHeader } from "@/components/dashboard/page-header";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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

export default function AdminReportsPage() {
  const { orders, customers, products, inventory, payments } = useMarketplace();
  const [range, setRange] = useState("6m");

  const series = range === "3m" ? MONTHLY_REVENUE_SERIES.slice(-3) : MONTHLY_REVENUE_SERIES;
  const totalSales = orders
    .filter((o) => o.orderStatus !== "cancelled")
    .reduce((sum, o) => sum + o.amount, 0);
  const totalDeposits = payments
    .filter((p) => p.status === "verified")
    .reduce((sum, p) => sum + p.amount, 0);

  const exportCsv = () => {
    const rows = [
      ["Month", "Sales_USD", "Deposits_USD", "Orders"],
      ...series.map((r) => [r.month, String(r.sales), String(r.deposits), String(r.orders)]),
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `MediaPlugs-report-${range}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Executive Analytics"
        title="Reports & Analytics"
        description="Sales velocity, customer growth, platform performance, and inventory turnover."
        actions={
          <>
            <Select value={range} onValueChange={(v) => setRange(v ?? "6m")}>
              <SelectTrigger className="w-36 bg-card">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="3m">Last 3 Months</SelectItem>
                <SelectItem value="6m">Last 6 Months</SelectItem>
              </SelectContent>
            </Select>
            <Button onClick={exportCsv}>
              <Download className="size-3.5" />
              Export CSV
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Total Sales" value={totalSales} format="currency" />
        <KpiCard label="Verified Deposits" value={totalDeposits} format="currency" />
        <KpiCard label="Registered Customers" value={customers.length} />
        <KpiCard
          label="Inventory Sold"
          value={inventory.filter((i) => i.status === "sold").length}
          hint={`Out of ${inventory.length} total vault units`}
        />
      </div>

      <Card className="border border-sidebar-border">
        <CardHeader className="border-b border-sidebar-border">
          <CardTitle>Sales & Deposits Over Time</CardTitle>
          <CardDescription>Filtered period: {range === "3m" ? "Last 3 months" : "Last 6 months"}</CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer config={chartConfig} className="h-[280px] w-full">
            <AreaChart data={series} margin={{ left: 0, right: 12, top: 10 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="month" tickLine={false} axisLine={false} />
              <YAxis tickLine={false} axisLine={false} tickFormatter={(v) => `$${v}`} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Area
                type="monotone"
                dataKey="sales"
                stroke="var(--color-sales)"
                fill="var(--color-sales)"
                fillOpacity={0.2}
              />
              <Area
                type="monotone"
                dataKey="deposits"
                stroke="var(--color-deposits)"
                fill="var(--color-deposits)"
                fillOpacity={0.12}
              />
            </AreaChart>
          </ChartContainer>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="border border-sidebar-border">
          <CardHeader className="border-b border-sidebar-border">
            <CardTitle>Platform Performance</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            {(["instagram", "tiktok", "youtube", "x", "telegram", "facebook"] as const).map(
              (pid) => {
                const pOrders = orders.filter((o) => o.platform === pid);
                const rev = pOrders.reduce((s, o) => s + o.amount, 0);
                return (
                  <div
                    key={pid}
                    className="flex items-center justify-between border border-sidebar-border p-3"
                  >
                    <span className="font-semibold">{PLATFORM_LABELS[pid]}</span>
                    <span className="tabular-nums">
                      {pOrders.length} orders · <strong>{formatCurrency(rev)}</strong>
                    </span>
                  </div>
                );
              }
            )}
          </CardContent>
        </Card>

        <Card className="border border-sidebar-border">
          <CardHeader className="border-b border-sidebar-border">
            <CardTitle>Top Performing Listings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            {products.slice(0, 5).map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-2 border border-sidebar-border p-3"
              >
                <span className="truncate font-medium">{p.title}</span>
                <span className="shrink-0 font-semibold tabular-nums">
                  {formatCurrency(p.price)}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
