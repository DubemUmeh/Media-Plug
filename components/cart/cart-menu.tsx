"use client";

import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import { useCartCount } from "@/lib/cart/store";
import { Button } from "@/components/ui/button";

export function CartMenu() {
  const count = useCartCount();

  return (
    <Button
      variant="outline"
      size="icon-sm"
      className="relative"
      aria-label={`Shopping cart${count > 0 ? ` (${count} item${count === 1 ? "" : "s"})` : ""}`}
      render={<Link href="/dashboard/cart" />}
    >
      <ShoppingCart className="size-4" />
      {count > 0 ? (
        <span className="absolute -top-1 -right-1 flex min-w-4 items-center justify-center rounded-full bg-coral px-1 text-[10px] font-bold text-coral-foreground tabular-nums">
          {count > 9 ? "9+" : count}
        </span>
      ) : null}
    </Button>
  );
}
