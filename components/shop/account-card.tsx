"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import type { InventoryAccount, PlatformId, Product } from "@/lib/marketplace/types";
import { formatCurrency, PLATFORM_LABELS } from "@/lib/marketplace/format";
import { PLATFORM_THEMES } from "@/lib/marketplace/platform-theme";
import { useCart } from "@/lib/cart/store";
import { SocialIcon } from "@/components/landing/social-icon";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Low-shade tint of each platform's icon colour, used as the card
 * background (solid light tint in light mode, translucent deep tint
 * in dark mode so text stays readable).
 */
const CARD_TINTS: Record<PlatformId, string> = {
  instagram: "bg-[#FCE7F3] dark:bg-[#9D174D]/20",
  tiktok: "bg-[#F3F4F6] dark:bg-[#FFFFFF]/10",
  youtube: "bg-[#FEE2E2] dark:bg-[#991B1B]/25",
  x: "bg-[#F3F4F6] dark:bg-[#FFFFFF]/10",
  facebook: "bg-[#DBEAFE] dark:bg-[#1E40AF]/25",
  snapchat: "bg-[#FEF9C3] dark:bg-[#854D0E]/20",
  telegram: "bg-[#E0F2FE] dark:bg-[#075985]/25",
  threads: "bg-[#F3F4F6] dark:bg-[#FFFFFF]/10",
};

function formatCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

/**
 * Vertically stacked shop card: platform icon on top, then the account
 * descriptions (followers, age when set, availability, price), then the
 * Details / add-to-cart actions pinned to the bottom. When `unit` is set
 * the card represents that specific available account (a variant).
 */
export function AccountCard({
  product,
  unit,
}: {
  product: Product;
  unit?: InventoryAccount;
}) {
  const addToCart = useCart((state) => state.addToCart);
  const quantityInCart = useCart(
    (state) => state.items.find((item) => item.productId === product.id)?.quantity ?? 0
  );

  const theme = PLATFORM_THEMES[product.platform];
  const soldOut = product.availability === "sold_out" || product.stockCount <= 0;
  const atMax = quantityInCart >= product.stockCount;
  const followers = unit
    ? `${formatCompact(unit.followersCount)} followers`
    : product.specs.followers?.trim()
      ? `${product.specs.followers.trim()} followers`
      : "";
  const accountAge =
    product.specs.accountAge?.trim() ||
    (unit?.accountAgeYear ? `${unit.accountAgeYear}` : "");

  const handleAddToCart = () => {
    const result = addToCart(product.id, product.stockCount);
    if (!result.ok) {
      toast.error(result.error ?? "Could not add this account to your cart.");
      return;
    }
    toast.success(`${PLATFORM_LABELS[product.platform]} account added to cart`, {
      description: product.title,
    });
  };

  return (
    <article
      aria-label={product.title}
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-xl border border-border/80 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-coral/40 hover:shadow-elegant",
        CARD_TINTS[product.platform]
      )}
    >
      {/* Icon on top */}
      <div
        className="relative flex h-20 shrink-0 items-center justify-center"
        style={{ background: theme.background }}
      >
        <span style={{ color: theme.foreground }} className="drop-shadow-sm">
          <SocialIcon id={product.platform} size={34} />
        </span>
        {soldOut ? (
          <span className="absolute top-2.5 right-2.5 rounded-full bg-black/35 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
            Sold out
          </span>
        ) : null}
      </div>

      {/* Descriptions */}
      <div className="flex flex-col items-center gap-0.5 px-4 pt-4 text-center">
        {unit ? (
          <p className="w-full truncate font-mono text-xs leading-4 text-muted-foreground">
            {unit.handle}
          </p>
        ) : null}
        {followers ? (
          <p className="w-full truncate text-base leading-6 font-semibold text-foreground tabular-nums">
            {followers}
          </p>
        ) : (
          <span aria-hidden="true" className="text-base leading-6">
            &nbsp;
          </span>
        )}
        {accountAge ? (
          <p className="w-full truncate text-sm leading-5 text-muted-foreground">{accountAge}</p>
        ) : (
          <span aria-hidden="true" className="text-sm leading-5">
            &nbsp;
          </span>
        )}
        <p className="w-full truncate text-xs leading-4 text-muted-foreground">
          {product.stockCount} available
        </p>
        <p className="mt-1.5 font-heading text-xl font-bold text-foreground tabular-nums">
          {formatCurrency(product.price)}
        </p>
      </div>

      {/* Actions pinned to the bottom so cards in a row align */}
      <div className="mt-auto flex items-center gap-2 p-4 pt-3">
        <Button
          variant="outline"
          size="sm"
          className="flex-1 bg-white/60 dark:bg-white/5"
          aria-label={`View details for ${product.title}`}
          render={<Link href={`/dashboard/shop/${product.id}`} />}
        >
          Details
        </Button>
        <Button
          size="icon-sm"
          onClick={handleAddToCart}
          disabled={soldOut || atMax}
          aria-label={`Add ${product.title} to cart`}
          className={cn(atMax && "opacity-60")}
        >
          <Plus className="size-4" />
        </Button>
      </div>
    </article>
  );
}
