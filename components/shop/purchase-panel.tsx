"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, ShieldCheck, ShoppingCart } from "lucide-react";
import { authClient } from "@/lib/auth/auth-client";
import { formatCurrency } from "@/lib/marketplace/format";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/**
 * Purchase call-to-action on the public product page.
 * - Signed in (customer session): go to the dashboard shop with
 *   ?add=<productId>, which adds the account to the cart there.
 * - Signed out: pop up a dialog offering sign-in / account creation,
 *   carrying a callbackUrl back to that same dashboard-shop add URL so the
 *   intent survives authentication (login honors ?callbackUrl=, and the
 *   sign-up page propagates it to its log-in step).
 */
export function PurchasePanel({
  productId,
  price,
  stockCount,
  soldOut,
}: {
  productId: string;
  price: number;
  stockCount: number;
  soldOut: boolean;
}) {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [dialogOpen, setDialogOpen] = useState(false);
  const signedIn = Boolean(session?.user);
  const callbackUrl = `/dashboard/shop?add=${productId}`;

  const handlePurchase = () => {
    if (soldOut || isPending) return;
    if (signedIn) {
      router.push(callbackUrl);
    } else {
      setDialogOpen(true);
    }
  };

  return (
    <div>
      <div className="flex items-baseline gap-2">
        <span className="text-[28px] font-bold tabular-nums">{formatCurrency(price)}</span>
        <span className="text-[13px] text-[#8a7d94]">one-time · escrow protected</span>
      </div>
      <p className="mt-1 text-[13px] text-[#6d6078]">
        {soldOut ? "This listing is sold out." : `${stockCount} available now`}
      </p>

      <Button className="mt-4 w-full" size="lg" disabled={soldOut || isPending} onClick={handlePurchase}>
        {isPending ? <Loader2 className="size-4 animate-spin" /> : <ShoppingCart className="size-4" />}
        {soldOut ? "Sold out" : isPending ? "Checking session…" : "Purchase account"}
      </Button>

      <ul className="mt-4 space-y-1.5 text-[12.5px] text-[#6d6078]">
        <li className="flex items-center gap-1.5">
          <ShieldCheck size={14} className="text-[#128C7E]" /> Original email (OGE) transfer via escrow
        </li>
        <li className="flex items-center gap-1.5">
          <ShieldCheck size={14} className="text-[#128C7E]" /> 48-hour replacement warranty included
        </li>
        <li className="flex items-center gap-1.5">
          <ShieldCheck size={14} className="text-[#128C7E]" /> Credentials released in your dashboard after payment
        </li>
      </ul>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Sign in to purchase</DialogTitle>
            <DialogDescription>
              You need a Media Plug account to buy this account. Sign in — or
              create a free account — and we&apos;ll bring you right back here
              with it in your cart.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              variant="outline"
              render={<Link href={`/signup?callbackUrl=${encodeURIComponent(callbackUrl)}`} />}
            >
              Create account
            </Button>
            <Button render={<Link href={`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`} />}>
              Sign in
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
