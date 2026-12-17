"use client";

import { useEffect } from "react";
import { useCart } from "@/lib/cart/store";

/**
 * Rehydrates the persisted cart after mount so the first client render matches
 * the server render (see `skipHydration` in the cart store).
 */
export function CartHydrator() {
  useEffect(() => {
    void useCart.persist.rehydrate();
  }, []);

  return null;
}
