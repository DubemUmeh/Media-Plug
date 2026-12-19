"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Minus,
  Plus,
  ShoppingCart,
  Trash2,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { useMarketplace } from "@/lib/marketplace/store";
import { useCart } from "@/lib/cart/store";
import { formatCurrency, PLATFORM_LABELS } from "@/lib/marketplace/format";
import { PLATFORM_THEMES } from "@/lib/marketplace/platform-theme";
import { SocialIcon } from "@/components/landing/social-icon";
import { PageHeader } from "@/components/dashboard/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export default function CartPage() {
  const router = useRouter();
  const { products, activeCustomer, purchaseCart } = useMarketplace();
  const items = useCart((state) => state.items);
  const hydrated = useCart((state) => state.hydrated);
  const removeFromCart = useCart((state) => state.removeFromCart);
  const updateQuantity = useCart((state) => state.updateQuantity);
  const clearCart = useCart((state) => state.clearCart);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [checkingOut, setCheckingOut] = useState(false);

  const lines = useMemo(
    () =>
      items.map((item) => ({
        ...item,
        product: products.find((product) => product.id === item.productId) ?? null,
      })),
    [items, products]
  );

  const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0);
  const subtotal = lines.reduce(
    (sum, line) => sum + (line.product ? line.product.price * line.quantity : 0),
    0
  );
  const total = subtotal;
  const canAfford = activeCustomer.walletBalance >= total;
  const hasUnavailable = lines.some(
    (line) =>
      !line.product ||
      line.product.availability === "sold_out" ||
      line.product.stockCount < line.quantity
  );

  const handleRemove = (productId: string, title?: string) => {
    removeFromCart(productId);
    toast.success("Removed from cart", {
      description: title ?? "The account was removed from your cart.",
    });
  };

  const handleCheckout = async () => {
    setCheckoutError(null);
    setCheckingOut(true);
    // The marketplace store re-checks availability and prices before charging.
    const result = await purchaseCart(
      items.map((item) => ({ productId: item.productId, quantity: item.quantity }))
    );
    setCheckingOut(false);

    if (!result.ok) {
      // Loading/completion/error toasts are handled by the store action.
      setCheckoutError(result.error ?? "Checkout could not be completed.");
      return;
    }

    clearCart();
    const orderIds = result.orderIds ?? [];
    router.push(
      orderIds.length === 1 ? `/dashboard/orders/${orderIds[0]}` : "/dashboard/orders"
    );
  };

  if (!hydrated) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader
          eyebrow="Shopping"
          title="Your Cart"
          description="Review selected accounts before wallet checkout."
        />
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="flex flex-col gap-4 lg:col-span-2">
            <Skeleton className="h-24 w-full rounded-2xl" />
            <Skeleton className="h-24 w-full rounded-2xl" />
          </div>
          <Skeleton className="h-72 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Shopping"
        title="Your Cart"
        description="Review selected accounts before wallet checkout. Availability and prices are verified again when you pay."
        actions={
          <Button variant="outline" render={<Link href="/dashboard/shop" />}>
            Continue Shopping
          </Button>
        }
      />

      {checkoutError ? (
        <Alert variant="destructive" className="bg-card">
          <AlertTitle>Checkout Blocked</AlertTitle>
          <AlertDescription>{checkoutError}</AlertDescription>
        </Alert>
      ) : null}

      {lines.length === 0 ? (
        <Card className="border border-[#FF6B00]/25 bg-[#FFF7ED] py-14 text-center dark:bg-[#FF6B00]/10">
          <CardContent className="flex flex-col items-center gap-3">
            <span className="flex size-12 items-center justify-center rounded-full bg-accent text-accent-foreground">
              <ShoppingCart className="size-5" />
            </span>
            <p className="font-heading text-lg font-semibold">Your cart is empty</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Browse the marketplace and add verified social media accounts to check out in one
              place.
            </p>
            <Button render={<Link href="/dashboard/shop" />}>Back to the Shop</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-3">
          <div className="flex flex-col gap-4 lg:col-span-2">
            {lines.map((line, lineIndex) => {
              if (!line.product) {
                return (
                  <Card key={line.productId} className="border-[#FDE68A] bg-[#FFFBEB] dark:bg-[#FDE68A]/15">
                    <CardContent className="flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold">Listing no longer available</p>
                        <p className="text-xs text-muted-foreground">
                          This account was removed from the marketplace.
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Remove unavailable listing"
                        onClick={() => handleRemove(line.productId)}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </CardContent>
                  </Card>
                );
              }

              const product = line.product;
              const theme = PLATFORM_THEMES[product.platform];
              const outOfStock =
                product.availability === "sold_out" || product.stockCount < line.quantity;

              return (
                <Card
                  key={line.productId}
                  className={cn(
                    "border-border/70",
                    lineIndex % 2 === 1 && "border-[#0B4B5A]/25 bg-[#0B4B5A]/10"
                  )}
                >
                  <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <span
                        className="flex size-12 shrink-0 items-center justify-center rounded-xl"
                        style={{ background: theme.background, color: theme.foreground }}
                      >
                        <SocialIcon id={product.platform} size={22} />
                      </span>
                      <div className="min-w-0 space-y-1">
                        <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                          {PLATFORM_LABELS[product.platform]}
                        </p>
                        <p className="truncate text-sm font-semibold text-foreground">
                          {product.title}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {product.specs.accountAge} · {product.specs.followers} followers
                        </p>
                        {outOfStock ? (
                          <p className="text-xs font-medium text-destructive">
                            Only {product.stockCount} unit(s) left. Reduce quantity or remove.
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex w-full flex-wrap items-center justify-between gap-2 sm:w-auto sm:justify-end sm:gap-3">
                      <div className="flex shrink-0 items-center gap-1">
                        <Button
                          variant="outline"
                          size="icon-xs"
                          aria-label="Decrease quantity"
                          onClick={() =>
                            updateQuantity(
                              product.id,
                              line.quantity - 1,
                              product.stockCount
                            )
                          }
                          disabled={line.quantity <= 1}
                        >
                          <Minus className="size-3" />
                        </Button>
                        <span className="w-6 text-center text-sm font-semibold tabular-nums">
                          {line.quantity}
                        </span>
                        <Button
                          variant="outline"
                          size="icon-xs"
                          aria-label="Increase quantity"
                          onClick={() =>
                            updateQuantity(
                              product.id,
                              line.quantity + 1,
                              product.stockCount
                            )
                          }
                          disabled={line.quantity >= product.stockCount}
                        >
                          <Plus className="size-3" />
                        </Button>
                      </div>

                      <div className="min-w-0 text-right sm:min-w-20">
                        <p className="font-heading text-sm font-bold tabular-nums sm:text-base">
                          {formatCurrency(product.price * line.quantity)}
                        </p>
                        <p className="truncate text-[10px] text-muted-foreground">
                          {formatCurrency(product.price)} each
                        </p>
                      </div>

                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Remove ${product.title} from cart`}
                        onClick={() => handleRemove(product.id, product.title)}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <Card className="h-fit border border-[#FF6B00]/25 bg-[#FFF7ED] dark:bg-[#FF6B00]/10 lg:sticky lg:top-24">
            <CardHeader>
              <CardTitle>Order Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">
                    Subtotal ({itemCount} item{itemCount === 1 ? "" : "s"})
                  </span>
                  <span className="font-semibold tabular-nums">{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Escrow protection</span>
                  <span className="font-medium text-success-foreground dark:text-success">
                    Included
                  </span>
                </div>
                <Separator />
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-semibold">Total</span>
                  <span className="font-heading text-xl font-bold tabular-nums sm:text-2xl">
                    {formatCurrency(total)}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#E6FFEC]/70 px-3 py-2.5 text-xs dark:bg-[#4CAF50]/15">
                <span className="text-muted-foreground">Wallet balance</span>
                <span className="font-semibold tabular-nums">
                  {formatCurrency(activeCustomer.walletBalance)}
                </span>
              </div>

              {!canAfford ? (
                <Button
                  variant="outline"
                  className="w-full"
                  render={<Link href="/dashboard/wallet/deposit" />}
                >
                  <Wallet className="size-3.5" />
                  Fund Wallet
                </Button>
              ) : null}

              <Button
                className="w-full"
                onClick={handleCheckout}
                disabled={checkingOut || hasUnavailable || !canAfford || lines.length === 0}
              >
                Proceed to Checkout
                <ArrowRight className="size-3.5" />
              </Button>

              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Cart totals are for review only. Account availability and current prices are
                validated before your wallet is charged.
              </p>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
