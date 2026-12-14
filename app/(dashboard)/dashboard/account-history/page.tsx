"use client";

import Link from "next/link";
import { ArrowRight, KeyRound, Lock, ShieldCheck } from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { formatDate } from "@/lib/marketplace/format";
import { PageHeader } from "@/components/dashboard/page-header";
import { PlatformBadge } from "@/components/dashboard/platform-badge";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function AccountHistoryPage() {
  const { inventory, orders, activeCustomer } = useMarketplace();

  const myAccounts = inventory.filter(
    (a) => a.ownerCustomerId === activeCustomer.id && a.status !== "available"
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Encrypted Asset Vault"
        title="Purchased Accounts"
        description="Access social media accounts you have purchased. Credentials are protected and visible only to your authenticated session."
        actions={
          <Button render={<Link href="/dashboard/shop" />}>Browse More Accounts</Button>
        }
      />

      <Card className="border border-sidebar-border">
        <CardHeader className="border-b border-sidebar-border">
          <div className="flex items-center gap-2 text-emerald-700">
            <ShieldCheck className="size-4" />
            <span className="text-xs font-semibold tracking-wider uppercase">
              Private Customer Vault
            </span>
          </div>
          <CardTitle>Your Acquired Social Accounts ({myAccounts.length})</CardTitle>
          <CardDescription>
            Select an account to view its delivered login credentials, Original Email (OGE), and
            2FA recovery backup codes.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {myAccounts.length === 0 ? (
            <div className="space-y-3 py-10 text-center">
              <p className="text-sm text-muted-foreground">
                You have not purchased any social media accounts yet.
              </p>
              <Button render={<Link href="/dashboard/shop" />}>Explore Marketplace</Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Platform</TableHead>
                  <TableHead>Listing / Handle</TableHead>
                  <TableHead>Order Ref</TableHead>
                  <TableHead>Purchase Date</TableHead>
                  <TableHead>Delivery Status</TableHead>
                  <TableHead>Credentials</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {myAccounts.map((acc) => {
                  const linkedOrder = orders.find((o) => o.id === acc.assignedOrderId);
                  const delivered = linkedOrder?.deliveryStatus === "delivered" || acc.status === "sold";
                  return (
                    <TableRow key={acc.id}>
                      <TableCell>
                        <PlatformBadge platform={acc.platform} />
                      </TableCell>
                      <TableCell>
                        <div className="max-w-xs">
                          <p className="truncate font-medium text-foreground">{acc.productTitle}</p>
                          <p className="font-mono text-xs text-muted-foreground">{acc.handle}</p>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {linkedOrder ? (
                          <Link
                            href={`/dashboard/orders/${linkedOrder.id}`}
                            className="underline underline-offset-4"
                          >
                            {linkedOrder.reference}
                          </Link>
                        ) : (
                          "—"
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {formatDate(linkedOrder?.createdAt ?? acc.addedAt)}
                      </TableCell>
                      <TableCell>
                        <StatusBadge
                          status={linkedOrder?.deliveryStatus ?? (delivered ? "delivered" : "in_escrow")}
                        />
                      </TableCell>
                      <TableCell>
                        {delivered ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                            <KeyRound className="size-3.5" />
                            Available in Vault
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                            <Lock className="size-3.5" />
                            Pending Transfer
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="xs"
                          variant="outline"
                          render={<Link href={`/dashboard/account-history/${acc.id}`} />}
                        >
                          View Details
                          <ArrowRight className="size-3" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
