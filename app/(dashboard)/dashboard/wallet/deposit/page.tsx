"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Clock, CreditCard, ShieldCheck } from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { formatCurrency } from "@/lib/marketplace/format";
import type { PaymentProvider, PaymentRecord } from "@/lib/marketplace/types";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { BachsCheckoutOverlay } from "@/components/payments/bachs-checkout-overlay";
import { cn } from "@/lib/utils";

const QUICK_AMOUNTS = [100, 250, 500, 1000, 2500];

export default function CustomerWalletDepositPage() {
  const { activeCustomer, settings, initiateDeposit } = useMarketplace();
  const [amount, setAmount] = useState<string>("500");
  const [provider, setProvider] = useState<PaymentProvider>("Bachs_HQ");
  const [error, setError] = useState<string | null>(null);
  const [initiatedPayment, setInitiatedPayment] = useState<PaymentRecord | null>(null);
  const [checkoutUrl, setCheckoutUrl] = useState<string | null>(null);
  const [overlayStatus, setOverlayStatus] = useState<string | null>(null);
  const [overlayKey, setOverlayKey] = useState(0);

  const parsedAmount = Number(amount);

  const handleInitiate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await initiateDeposit(parsedAmount, provider);
    if (!res.ok) {
      setError(res.error ?? "Could not initiate deposit.");
      return;
    }
    setError(null);
    setInitiatedPayment(res.payment ?? null);
    setCheckoutUrl(res.checkoutUrl ?? null);
    setOverlayStatus(null);
    setOverlayKey((k) => k + 1);
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Wallet Funding"
        title="Fund Your MediaPlugs Wallet"
        description="Initiate a wallet deposit via Bachs HQ. Funds are credited only after verified provider webhook confirmation."
        actions={
          <Button variant="outline" render={<Link href="/dashboard/wallet" />}>
            <ArrowLeft className="size-3.5" />
            Back to Wallet
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="border border-border/70 lg:col-span-2">
          <CardHeader>
            <CardTitle>Initiate Wallet Deposit</CardTitle>
            <CardDescription>
              Limits: {formatCurrency(settings.payments.minDepositUsd)} –{" "}
              {formatCurrency(settings.payments.maxDepositUsd)} per transaction
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleInitiate} className="space-y-6">
              {error ? (
                <Alert variant="destructive">
                  <AlertTitle>Deposit Validation Error</AlertTitle>
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              ) : null}

              {initiatedPayment ? (
                <Alert className="border-[#015C67]/40 bg-[#0E5E6F]/10">
                  <Clock className="size-4 text-[#015C67]" />
                  <AlertTitle>
                    Deposit Initiated — Awaiting Provider Verification ({initiatedPayment.paymentRef})
                  </AlertTitle>
                  <AlertDescription className="space-y-2">
                    <p>
                      Amount: <strong>{formatCurrency(initiatedPayment.amount)}</strong> via{" "}
                      <strong>{initiatedPayment.provider}</strong>. Provider Ref:{" "}
                      <code className="font-mono text-xs">{initiatedPayment.providerRef}</code>.
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Your wallet balance will update automatically once the signed webhook from{" "}
                      {initiatedPayment.provider} is verified.
                    </p>
                    {checkoutUrl ? (
                      <div className="space-y-2">
                        <BachsCheckoutOverlay
                          key={overlayKey}
                          checkoutUrl={checkoutUrl}
                          paymentRef={initiatedPayment.paymentRef}
                          onStatus={setOverlayStatus}
                        />
                        <p className="text-xs">
                          Checkout status: <strong>{overlayStatus ?? "opening…"}</strong>
                          {overlayStatus === "verified" ? " — payment verified, wallet credited." : null}
                        </p>
                        <div className="flex flex-wrap items-center gap-3">
                          <a className="text-xs underline" href={checkoutUrl} target="_blank" rel="noreferrer">
                            Open the Bachs checkout in a new tab
                          </a>
                          <button type="button" className="text-xs underline" onClick={() => setOverlayKey((k) => k + 1)}>
                            Reopen checkout overlay
                          </button>
                        </div>
                      </div>
                    ) : null}
                  </AlertDescription>
                </Alert>
              ) : null}

              <div className="space-y-2">
                <Label htmlFor="deposit-amount">Deposit Amount (USD)</Label>
                <Input
                  id="deposit-amount"
                  type="number"
                  min={settings.payments.minDepositUsd}
                  max={settings.payments.maxDepositUsd}
                  step="1"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                />
                <div className="flex flex-wrap gap-2 pt-1">
                  {QUICK_AMOUNTS.map((preset) => (
                    <Button
                      key={preset}
                      type="button"
                      size="xs"
                      variant={parsedAmount === preset ? "default" : "outline"}
                      onClick={() => setAmount(String(preset))}
                    >
                      {formatCurrency(preset)}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Select Payment Provider</Label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    disabled={!settings.payments.bachsHqEnabled}
                    onClick={() => setProvider("Bachs_HQ")}
                    className={cn(
                      "flex flex-col gap-1.5 rounded-xl border p-4 text-left transition-colors",
                      provider === "Bachs_HQ"
                        ? "border-foreground bg-sand/80 shadow-card"
                        : "border-border/70 hover:bg-sand/45",
                      !settings.payments.bachsHqEnabled && "cursor-not-allowed opacity-50"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-heading text-sm font-semibold">Bachs_HQ</span>
                      <span className="rounded-full bg-success/15 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-success-foreground uppercase dark:text-success">
                        Primary
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Direct settlement & instant webhook verification.
                    </p>
                  </button>

                  <button
                    type="button"
                    disabled
                    title="Not configured — Bachs HQ is the payment provider"
                    onClick={() => setProvider("Flutterwave")}
                    className={cn(
                      "flex flex-col gap-1.5 rounded-xl border p-4 text-left transition-colors",
                      provider === "Flutterwave"
                        ? "border-foreground bg-sand/80 shadow-card"
                        : "border-border/70 hover:bg-sand/45",
                      !settings.payments.flutterwaveEnabled && "cursor-not-allowed opacity-50"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-heading text-sm font-semibold">Flutterwave</span>
                      <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                        Not configured
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Cards, bank transfer, and international checkout.
                    </p>
                  </button>
                </div>
              </div>

              <Button type="submit" variant="brand" className="w-full sm:w-auto">
                <CreditCard className="size-3.5" />
                Proceed to {provider} Checkout
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="h-fit border border-border/70">
          <CardHeader>
            <CardTitle>Deposit Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Current Balance</span>
              <span className="font-semibold tabular-nums">
                {formatCurrency(activeCustomer.walletBalance)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Deposit Amount</span>
              <span className="font-semibold tabular-nums">
                {Number.isFinite(parsedAmount) ? formatCurrency(parsedAmount) : "$0.00"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Selected Provider</span>
              <span className="font-semibold">{provider}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Initial Status</span>
              <StatusBadge status={initiatedPayment?.status ?? "pending_verification"} />
            </div>

            <div className="border-t border-border/70 pt-3 text-muted-foreground">
              <div className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-[#128C7E]" />
                <p>
                  Only verified provider webhooks credit your wallet. Unverified or failed attempts
                  never alter your available balance.
                </p>
              </div>
            </div>

            {initiatedPayment ? (
              <div className="flex items-center gap-2 rounded-xl bg-success/10 p-2.5 text-success-foreground dark:text-success">
                <CheckCircle2 className="size-4 shrink-0" />
                <span>Recorded in your wallet funding history.</span>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
