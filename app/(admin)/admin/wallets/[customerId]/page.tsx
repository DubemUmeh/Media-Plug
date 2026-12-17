"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, ShieldCheck } from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { adminAuthClient } from "@/lib/auth/admin-auth-client";
import { formatCurrency, formatDateTime } from "@/lib/marketplace/format";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { Alert, AlertDescription } from "@/components/ui/alert";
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

export default function AdminWalletDetailPage() {
  const params = useParams<{ customerId: string }>();
  const { customers, transactions, adjustCustomerWallet } = useMarketplace();
  const customer = customers.find((c) => c.id === params.customerId);

  const [direction, setDirection] = useState<"credit" | "debit">("credit");
  const [amount, setAmount] = useState("50");
  const [reason, setReason] = useState("");
  const { data: adminSession } = adminAuthClient.useSession();
  const [authorizedBy, setAuthorizedBy] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  if (!customer) {
    return (
      <Card className="border border-border/70">
        <CardContent className="space-y-4 py-12 text-center">
          <p className="font-heading text-xl font-semibold">Customer Wallet Not Found</p>
          <Button render={<Link href="/admin/wallets" />}>Back to Wallets</Button>
        </CardContent>
      </Card>
    );
  }

  const walletLedger = transactions.filter((t) => t.customerId === customer.id);

  const handleAdjust = async () => {
    const res = await adjustCustomerWallet({
      customerId: customer.id,
      amount: Number(amount),
      direction,
      reason,
      authorizedBy: authorizedBy.trim() || adminSession?.user?.email || "",
    });
    if (!res.ok) {
      setError(res.error ?? "Adjustment failed.");
      setSuccess(false);
      return;
    }
    setError(null);
    setSuccess(true);
    setReason("");
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={`Wallet Ledger · ${customer.id}`}
        title={customer.name}
        description={`${customer.email} · Current Balance: ${formatCurrency(customer.walletBalance)}`}
        actions={
          <Button variant="outline" render={<Link href="/admin/wallets" />}>
            <ArrowLeft className="size-3.5" />
            All Wallets
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="border border-border/70 lg:col-span-2">
          <CardHeader>
            <CardTitle>Wallet Ledger ({walletLedger.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ref</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {walletLedger.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="font-mono text-xs font-semibold">
                      <Link
                        href={`/admin/transactions/${t.id}`}
                        className="underline underline-offset-4"
                      >
                        {t.reference}
                      </Link>
                    </TableCell>
                    <TableCell className="text-xs capitalize">
                      {t.type.replace(/_/g, " ")}
                    </TableCell>
                    <TableCell className="max-w-xs truncate text-xs">{t.description}</TableCell>
                    <TableCell
                      className={
                        t.direction === "credit"
                          ? "font-semibold text-emerald-700 tabular-nums"
                          : "font-semibold tabular-nums"
                      }
                    >
                      {t.direction === "credit" ? "+" : "-"}
                      {formatCurrency(t.amount)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={t.status} />
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDateTime(t.date)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="h-fit border border-border/70">
          <CardHeader>
            <div className="flex items-center gap-2 text-emerald-700">
              <ShieldCheck className="size-4" />
              <span className="text-[11px] font-semibold tracking-wider uppercase">
                Audited Operation
              </span>
            </div>
            <CardTitle>Manual Wallet Adjustment</CardTitle>
            <CardDescription>
              Requires authorization identity, reason, and creates an immutable audit record.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {error ? (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : null}
            {success ? (
              <Alert className="border-emerald-500/30 bg-emerald-500/5">
                <CheckCircle2 className="size-4 text-emerald-700" />
                <AlertDescription>Auditable wallet adjustment recorded.</AlertDescription>
              </Alert>
            ) : null}

            <div className="space-y-1.5">
              <Label>Adjustment Type</Label>
              <Select
                value={direction}
                onValueChange={(v) => setDirection((v as "credit" | "debit") ?? "credit")}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="credit">Credit (+)</SelectItem>
                  <SelectItem value="debit">Debit (-)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="adj-amount">Amount (USD)</Label>
              <Input
                id="adj-amount"
                type="number"
                min={1}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="adj-auth">Authorizing Administrator</Label>
              <Input
                id="adj-auth"
                value={authorizedBy}
                onChange={(e) => setAuthorizedBy(e.target.value)}
                placeholder={adminSession?.user?.email ?? "Authorizing administrator email"}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="adj-reason">Audit Reason</Label>
              <Textarea
                id="adj-reason"
                rows={2}
                placeholder="e.g., Verified escrow dispute resolution KM-ORD-9005"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                required
              />
            </div>

            <AlertDialog>
              <AlertDialogTrigger render={<Button className="w-full" />}>
                Submit Audited Adjustment
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Confirm Manual Wallet Adjustment</AlertDialogTitle>
                  <AlertDialogDescription>
                    {direction === "credit" ? "Credit" : "Debit"} {formatCurrency(Number(amount) || 0)}{" "}
                    for {customer.name}. This action will be permanently logged in the financial
                    ledger.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleAdjust}>Confirm Adjustment</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
