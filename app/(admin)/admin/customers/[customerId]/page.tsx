"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, ShieldAlert, Wallet } from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/marketplace/format";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { PlatformBadge } from "@/components/dashboard/platform-badge";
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

export default function AdminCustomerDetailPage() {
  const params = useParams<{ customerId: string }>();
  const { customers, orders, transactions, inventory, toggleCustomerStatus } = useMarketplace();

  const customer = customers.find((c) => c.id === params.customerId);

  if (!customer) {
    return (
      <Card className="border border-sidebar-border">
        <CardContent className="space-y-4 py-12 text-center">
          <p className="font-heading text-xl font-semibold">Customer Not Found</p>
          <Button render={<Link href="/admin/customers" />}>Back to Customers</Button>
        </CardContent>
      </Card>
    );
  }

  const custOrders = orders.filter((o) => o.customerId === customer.id);
  const custTxns = transactions.filter((t) => t.customerId === customer.id);
  const custAccounts = inventory.filter((a) => a.ownerCustomerId === customer.id);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={`Customer Profile · ${customer.id}`}
        title={customer.name}
        description={`${customer.email} · ${customer.phone} · Registered ${formatDate(customer.registeredAt)}`}
        actions={
          <>
            <Button variant="outline" render={<Link href="/admin/customers" />}>
              <ArrowLeft className="size-3.5" />
              All Customers
            </Button>
            <Button variant="outline" render={<Link href={`/admin/wallets/${customer.id}`} />}>
              <Wallet className="size-3.5" />
              Manage Wallet
            </Button>
            <AlertDialog>
              <AlertDialogTrigger
                render={
                  <Button
                    variant={customer.status === "active" ? "destructive" : "default"}
                  />
                }
              >
                <ShieldAlert className="size-3.5" />
                {customer.status === "active" ? "Suspend Account" : "Reactivate Account"}
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>
                    {customer.status === "active" ? "Suspend Customer?" : "Reactivate Customer?"}
                  </AlertDialogTitle>
                  <AlertDialogDescription>
                    {customer.status === "active"
                      ? `Suspending ${customer.name} will freeze their wallet and prevent new purchases.`
                      : `Reactivating ${customer.name} restores marketplace and wallet access.`}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={() => toggleCustomerStatus(customer.id)}>
                    Confirm
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-4">
        <Card size="sm" className="border border-sidebar-border">
          <CardContent>
            <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
              Account Status
            </p>
            <div className="mt-2">
              <StatusBadge status={customer.status} />
            </div>
          </CardContent>
        </Card>
        <Card size="sm" className="border border-sidebar-border">
          <CardContent>
            <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
              Wallet Balance
            </p>
            <p className="mt-1 font-heading text-2xl font-semibold tabular-nums">
              {formatCurrency(customer.walletBalance)}
            </p>
          </CardContent>
        </Card>
        <Card size="sm" className="border border-sidebar-border">
          <CardContent>
            <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
              Total Deposits
            </p>
            <p className="mt-1 font-heading text-2xl font-semibold tabular-nums">
              {formatCurrency(customer.totalDeposits)}
            </p>
          </CardContent>
        </Card>
        <Card size="sm" className="border border-sidebar-border">
          <CardContent>
            <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
              Total Orders
            </p>
            <p className="mt-1 font-heading text-2xl font-semibold tabular-nums">
              {custOrders.length}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border border-sidebar-border">
          <CardHeader className="border-b border-sidebar-border">
            <CardTitle>Customer Orders ({custOrders.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ref</TableHead>
                  <TableHead>Platform</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {custOrders.map((o) => (
                  <TableRow key={o.id}>
                    <TableCell className="font-mono text-xs font-semibold">
                      <Link href={`/admin/orders/${o.id}`} className="underline underline-offset-4">
                        {o.reference}
                      </Link>
                    </TableCell>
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
            <CardTitle>Purchased Accounts ({custAccounts.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {custAccounts.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No accounts purchased by this customer yet.
              </p>
            ) : (
              custAccounts.map((a) => (
                <Link
                  key={a.id}
                  href={`/admin/inventory/${a.id}`}
                  className="flex items-center justify-between border border-sidebar-border p-3 text-xs hover:bg-muted/50"
                >
                  <div>
                    <p className="font-mono font-semibold">{a.handle}</p>
                    <p className="text-muted-foreground">{a.productTitle}</p>
                  </div>
                  <StatusBadge status={a.status} />
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="border border-sidebar-border">
        <CardHeader className="border-b border-sidebar-border">
          <CardTitle>Customer Transactions ({custTxns.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Ref</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {custTxns.map((t) => (
                <TableRow key={t.id}>
                  <TableCell className="font-mono text-xs font-semibold">{t.reference}</TableCell>
                  <TableCell className="text-xs capitalize">
                    {t.type.replace(/_/g, " ")}
                  </TableCell>
                  <TableCell className="text-xs">{t.description}</TableCell>
                  <TableCell className="font-semibold tabular-nums">
                    {formatCurrency(t.amount)}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatDateTime(t.date)}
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
  );
}
