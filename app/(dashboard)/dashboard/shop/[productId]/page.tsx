"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { useMarketplace } from "@/lib/marketplace/store";
import { useCart } from "@/lib/cart/store";
import { formatCurrency } from "@/lib/marketplace/format";
import { PageHeader } from "@/components/dashboard/page-header";
import { PlatformBadge } from "@/components/dashboard/platform-badge";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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

export default function ProductDetailsPage() {
  const params = useParams<{ productId: string }>();
  const router = useRouter();
  const { products, activeCustomer, purchaseProduct } = useMarketplace();
  const addToCart = useCart((state) => state.addToCart);
  const quantityInCart = useCart(
    (state) => state.items.find((item) => item.productId === params.productId)?.quantity ?? 0
  );
  const [purchaseError, setPurchaseError] = useState<string | null>(null);

  const product = products.find((p) => p.id === params.productId);

  if (!product) {
    return (
      <Card className="border border-border/70">
        <CardContent className="space-y-4 py-12 text-center">
          <p className="font-heading text-xl font-semibold">Listing Not Found</p>
          <p className="text-sm text-muted-foreground">
            This account listing may have been removed or unpublished.
          </p>
          <Button render={<Link href="/dashboard/shop" />}>Back to Marketplace</Button>
        </CardContent>
      </Card>
    );
  }

  const canAfford = activeCustomer.walletBalance >= product.price;
  const inStock = product.availability !== "sold_out" && product.stockCount > 0;

  const handleConfirmPurchase = async () => {
    const res = await purchaseProduct(product.id);
    if (!res.ok) {
      setPurchaseError(res.error ?? "Purchase could not be completed.");
      return;
    }
    setPurchaseError(null);
    router.push(`/dashboard/orders/${res.orderId}`);
  };

  const handleAddToCart = () => {
    const res = addToCart(product.id, product.stockCount);
    if (!res.ok) {
      toast.error(res.error ?? "Could not add this account to your cart.");
      return;
    }
    toast.success("Account added to cart", { description: product.title });
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={`Listing · ${product.categoryName}`}
        title={product.title}
        description="Escrow-protected social media asset. Credentials are released only after verified wallet checkout."
        actions={
          <Button variant="outline" render={<Link href="/dashboard/shop" />}>
            <ArrowLeft className="size-3.5" />
            Back to Shop
          </Button>
        }
      />

      {purchaseError ? (
        <Alert variant="destructive" className="bg-card">
          <AlertTitle>Purchase Blocked</AlertTitle>
          <AlertDescription>{purchaseError}</AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="border border-border/70 lg:col-span-2">
          <CardHeader>
            <div className="flex flex-wrap items-center gap-2">
              <PlatformBadge platform={product.platform} size="md" />
              <StatusBadge status={product.availability} />
            </div>
            <CardTitle className="mt-2">Account Overview & Specifications</CardTitle>
            <CardDescription>
              Verified metrics audited by MediaPlugs Operations. Exact handle and credentials are
              kept private until purchase completion.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <p className="text-sm leading-relaxed text-foreground">{product.description}</p>

            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
              {[
                ["Followers / Subs", product.specs.followers],
                ["Engagement Rate", product.specs.engagementRate],
                ["Account Age", product.specs.accountAge],
                ["Primary Audience", product.specs.country],
                ["Niche", product.specs.niche],
                [
                  "Original Email (OGE)",
                  product.specs.originalEmail ? "Included" : "Ownership Transfer",
                ],
                [
                  "Monetization",
                  product.specs.monetizationReady ? "Eligible / Ready" : "Standard Organic",
                ],
                ["Stock Available", `${product.stockCount} unit(s)`],
              ].map(([label, val]) => (
                <div key={label} className="rounded-xl border border-border/70 bg-sand/60 p-3">
                  <span className="text-[10px] font-semibold tracking-widest text-muted-foreground uppercase">
                    {label}
                  </span>
                  <p className="mt-1 text-sm font-semibold text-foreground">{val}</p>
                </div>
              ))}
            </div>

            <div className="flex items-start gap-3 border border-[#4CAF50]/40 bg-[#E6FFEC]/70 p-4 text-xs text-foreground">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-[#128C7E]" />
              <div className="space-y-1">
                <p className="font-semibold">MediaPlugs 48-Hour Escrow Guarantee</p>
                <p className="text-muted-foreground">
                  Account credentials are never exposed in public listings. Upon purchase, login
                  details and backup codes are unlocked exclusively in your Account History vault.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="h-fit border border-border/70">
          <CardHeader>
            <CardTitle>Wallet Checkout</CardTitle>
            <CardDescription>Instant payment from your MediaPlugs wallet</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Listing Price
              </span>
              <span className="font-heading text-3xl font-semibold tabular-nums">
                {formatCurrency(product.price)}
              </span>
            </div>

            <div className="space-y-2 border-y border-border/70 py-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Available Wallet Balance</span>
                <span className="font-semibold tabular-nums">
                  {formatCurrency(activeCustomer.walletBalance)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Balance After Purchase</span>
                <span className="font-semibold tabular-nums">
                  {canAfford
                    ? formatCurrency(activeCustomer.walletBalance - product.price)
                    : "Insufficient"}
                </span>
              </div>
            </div>

            <ul className="space-y-2 text-xs text-muted-foreground">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="size-3.5 text-[#128C7E]" />
                Zero additional buyer escrow fee
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="size-3.5 text-[#128C7E]" />
                Encrypted delivery to Account History
              </li>
            </ul>

            <Button
              variant="outline"
              className="w-full"
              onClick={handleAddToCart}
              disabled={!inStock || quantityInCart >= product.stockCount}
            >
              <Plus className="size-3.5" />
              {quantityInCart >= product.stockCount ? "In Cart" : "Add to Cart"}
            </Button>

            {!canAfford ? (
              <div className="space-y-2">
                <Alert variant="destructive">
                  <AlertTitle>Insufficient Wallet Balance</AlertTitle>
                  <AlertDescription>
                    You need {formatCurrency(product.price - activeCustomer.walletBalance)} more to
                    complete this purchase.
                  </AlertDescription>
                </Alert>
                <Button className="w-full" render={<Link href="/dashboard/wallet/deposit" />}>
                  <Wallet className="size-3.5" />
                  Fund Wallet Now
                </Button>
              </div>
            ) : (
              <AlertDialog>
                <AlertDialogTrigger
                  render={<Button className="w-full" disabled={!inStock} />}
                >
                  <ShoppingBag className="size-3.5" />
                  {inStock ? "Purchase with Wallet" : "Sold Out"}
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Confirm Account Purchase</AlertDialogTitle>
                    <AlertDialogDescription>
                      You are about to purchase <strong>{product.title}</strong> for{" "}
                      <strong>{formatCurrency(product.price)}</strong> using your wallet balance.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleConfirmPurchase}>
                      Confirm & Pay {formatCurrency(product.price)}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
