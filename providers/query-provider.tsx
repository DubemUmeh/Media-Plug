"use client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";

export const queryKeys = {
  session: ["session"] as const,
  me: ["me"] as const,
  wallet: ["wallet"] as const,
  transactions: ["wallet-transactions"] as const,
  products: (f: Record<string, unknown>) => ["products", f] as const,
  product: (id: string) => ["product", id] as const,
  categories: ["categories"] as const,
  orders: ["orders"] as const,
  order: (id: string) => ["order", id] as const,
  notifications: ["notifications"] as const,
  verification: ["verification"] as const,
  adminStats: ["admin-stats"] as const,
  adminUsers: ["admin-users"] as const,
  adminOrders: ["admin-orders"] as const,
  adminPayments: ["admin-payments"] as const,
  adminTransactions: ["admin-transactions"] as const,
  adminInventory: ["admin-inventory"] as const,
  adminCategories: ["admin-categories"] as const,
  adminVerification: ["admin-verification"] as const,
  adminAudit: ["admin-audit"] as const,
  adminSettings: ["admin-settings"] as const,
};

export function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30_000, gcTime: 5 * 60_000, retry: (count, err) => {
        const status = (err as { status?: number })?.status;
        if (status && status >= 400 && status < 500) return false;
        return count < 2;
      }, refetchOnWindowFocus: false },
      mutations: { retry: 0 },
    },
  });
}
export function QueryProvider({ children }: { children: ReactNode }) {
  const [client] = useState(makeQueryClient);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
