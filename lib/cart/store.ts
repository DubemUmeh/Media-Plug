"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Product } from "@/lib/marketplace/types";

export interface CartLine {
  productId: string;
  quantity: number;
}

const noopStorage: Storage = {
  getItem: () => null,
  setItem: () => undefined,
  removeItem: () => undefined,
  clear: () => undefined,
  key: () => null,
  length: 0,
};

interface CartState {
  items: CartLine[];
  hydrated: boolean;
  addToCart: (
    productId: string,
    maxQuantity?: number
  ) => { ok: boolean; error?: string };
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number, maxQuantity?: number) => void;
  clearCart: () => void;
  getCartCount: () => number;
  getSubtotal: (products: Product[]) => number;
  setHydrated: (hydrated: boolean) => void;
}

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      hydrated: false,

      addToCart: (productId, maxQuantity = Number.POSITIVE_INFINITY) => {
        const items = get().items;
        const existing = items.find((item) => item.productId === productId);
        if (existing) {
          if (existing.quantity >= maxQuantity) {
            return {
              ok: false,
              error: "You already have the maximum available quantity of this account in your cart.",
            };
          }
          set({
            items: items.map((item) =>
              item.productId === productId
                ? { ...item, quantity: item.quantity + 1 }
                : item
            ),
          });
          return { ok: true };
        }
        set({ items: [...items, { productId, quantity: 1 }] });
        return { ok: true };
      },

      removeFromCart: (productId) =>
        set({ items: get().items.filter((item) => item.productId !== productId) }),

      updateQuantity: (productId, quantity, maxQuantity = Number.POSITIVE_INFINITY) => {
        if (quantity <= 0) {
          set({ items: get().items.filter((item) => item.productId !== productId) });
          return;
        }
        const next = Math.min(Math.max(1, Math.floor(quantity)), maxQuantity);
        set({
          items: get().items.map((item) =>
            item.productId === productId ? { ...item, quantity: next } : item
          ),
        });
      },

      clearCart: () => set({ items: [] }),

      getCartCount: () => get().items.reduce((count, item) => count + item.quantity, 0),

      getSubtotal: (products) =>
        get().items.reduce((sum, item) => {
          const product = products.find((p) => p.id === item.productId);
          return sum + (product ? product.price * item.quantity : 0);
        }, 0),

      setHydrated: (hydrated) => set({ hydrated }),
    }),
    {
      name: "mediaplugs-cart",
      version: 1,
      storage: createJSONStorage(() =>
        typeof window === "undefined" ? noopStorage : window.localStorage
      ),
      partialize: (state) => ({ items: state.items }),
      // Avoid reading localStorage during SSR / the first client render.
      skipHydration: true,
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    }
  )
);

/** Live cart quantity that stays 0 until persisted state has rehydrated. */
export function useCartCount() {
  return useCart((state) =>
    state.hydrated
      ? state.items.reduce((count, item) => count + item.quantity, 0)
      : 0
  );
}
