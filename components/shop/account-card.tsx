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
        "group flex h-full flex-col overflow-hidden rounded-lg border border-border/80 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-coral/40 hover:shadow-elegant sm:rounded-xl",
        CARD_TINTS[product.platform]
      )}
    >
      {/* Icon on top */}
      <div
        className="relative flex h-14 shrink-0 items-center justify-center sm:h-20"
        style={{ background: theme.background }}
      >
        <span style={{ color: theme.foreground }} className="drop-shadow-sm [&_svg]:size-6 sm:[&_svg]:size-[34px]">
          <SocialIcon id={product.platform} size={34} />
        </span>
        {soldOut ? (
          <span className="absolute top-1.5 right-1.5 rounded-full bg-black/35 px-1.5 py-0.5 text-[9px] font-semibold text-white backdrop-blur-sm sm:top-2.5 sm:right-2.5 sm:px-2 sm:text-[10px]">
            Sold out
          </span>
        ) : null}
      </div>

      {/* Descriptions */}
      <div className="flex flex-col items-center gap-0.5 px-2 pt-2 text-center sm:px-4 sm:pt-4">
        {unit ? (
          <p className="w-full truncate font-mono text-[10px] leading-4 text-muted-foreground sm:text-xs">
            {unit.handle}
          </p>
        ) : null}
        {followers ? (
          <p className="w-full truncate text-xs leading-5 font-semibold text-foreground tabular-nums sm:text-base sm:leading-6">
            {followers}
          </p>
        ) : (
          <span aria-hidden="true" className="text-xs leading-5 sm:text-base sm:leading-6">
            &nbsp;
          </span>
        )}
        {accountAge ? (
          <p className="w-full truncate text-[11px] leading-4 text-muted-foreground sm:text-sm sm:leading-5">{accountAge}</p>
        ) : (
          <span aria-hidden="true" className="text-[11px] leading-4 sm:text-sm sm:leading-5">
            &nbsp;
          </span>
        )}
        <p className="w-full truncate text-[10px] leading-4 text-muted-foreground sm:text-xs">
          {product.stockCount} available
        </p>
        <p className="mt-1 font-heading text-sm font-bold text-foreground tabular-nums sm:mt-1.5 sm:text-xl">
          {formatCurrency(product.price)}
        </p>
      </div>

      {/* Actions pinned to the bottom so cards in a row align */}
      <div className="mt-auto flex items-center gap-1.5 p-2 pt-2 sm:gap-2 sm:p-4 sm:pt-3">
        <Button
          variant="outline"
          size="sm"
          className="min-w-0 flex-1 bg-white/60 px-2 text-xs dark:bg-white/5 sm:px-3"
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
          className={cn("shrink-0", atMax && "opacity-60")}
        >
          <Plus className="size-4" />
        </Button>
      </div>
    </article>
  );
}
