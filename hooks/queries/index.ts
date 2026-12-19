"use client";
import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api-client";
import { queryKeys } from "@/providers/query-provider";
import { useSession } from "@/lib/auth/auth-client";

export function useSessionQuery() { return useSession(); }
export function useMeQuery(enabled = true) {
  const { data: session } = useSession();
  return useQuery({ queryKey: queryKeys.me, enabled: enabled && Boolean(session?.user), queryFn: () => apiFetch("/api/wallet") });
}
export function useWalletQuery(enabled = true) {
  const { data: session } = useSession();
  return useQuery({ queryKey: queryKeys.wallet, enabled: enabled && Boolean(session?.user), queryFn: () => apiFetch("/api/wallet") });
}
export function useProductsQuery(filters: Record<string, string | number | undefined> = {}, enabled = true) {
  const qs = new URLSearchParams(Object.entries(filters).filter(([, v]) => v !== undefined && v !== "").map(([k, v]) => [k, String(v)]));
  return useQuery({ queryKey: queryKeys.products(filters), enabled, queryFn: () => apiFetch(`/api/shop/products?${qs}`) as Promise<{ items: unknown[]; meta: unknown }> });
}
export function useProductQuery(id: string, enabled = true) {
  return useQuery({ queryKey: queryKeys.product(id), enabled: enabled && Boolean(id), queryFn: () => apiFetch(`/api/shop/products/${id}`) });
}
export function useCategoriesQuery(enabled = true) { return useQuery({ queryKey: queryKeys.categories, enabled, queryFn: () => apiFetch("/api/shop/categories") }); }
export function useOrdersQuery(enabled = true) {
  const { data: session } = useSession();
  return useQuery({ queryKey: queryKeys.orders, enabled: enabled && Boolean(session?.user), queryFn: () => apiFetch("/api/orders") });
}
export function useOrderQuery(id: string, enabled = true) {
  const { data: session } = useSession();
  return useQuery({ queryKey: queryKeys.order(id), enabled: enabled && Boolean(id) && Boolean(session?.user), queryFn: () => apiFetch(`/api/orders/${id}`) });
}
export function useVerificationQuery(enabled = true) {
  const { data: session } = useSession();
  return useQuery({ queryKey: queryKeys.verification, enabled: enabled && Boolean(session?.user), queryFn: () => apiFetch("/api/verification") });
}
export function useNotificationsQuery(enabled = true) {
  const { data: session } = useSession();
  // x-mp-area selects the customer identity domain server-side (both
  // sessions' cookies coexist in one browser).
  return useQuery({ queryKey: queryKeys.notifications, enabled: enabled && Boolean(session?.user), queryFn: () => apiFetch("/api/notifications", { headers: { "x-mp-area": "customer" } }) });
}
export function useAdminNotificationsQuery(enabled = true) {
  return useQuery({ queryKey: ["admin-notifications"], enabled, queryFn: () => apiFetch("/api/notifications", { headers: { "x-mp-area": "admin" } }) });
}
export function useAdminStatsQuery(enabled = true) { return useQuery({ queryKey: queryKeys.adminStats, enabled, queryFn: () => apiFetch("/api/admin/stats") }); }
export function useAdminUsersQuery(enabled = true) { return useQuery({ queryKey: queryKeys.adminUsers, enabled, queryFn: () => apiFetch("/api/admin/users") }); }
export function useAdminOrdersQuery(enabled = true) { return useQuery({ queryKey: queryKeys.adminOrders, enabled, queryFn: () => apiFetch("/api/admin/orders") }); }
export function useAdminPaymentsQuery(enabled = true) { return useQuery({ queryKey: queryKeys.adminPayments, enabled, queryFn: () => apiFetch("/api/admin/payments") }); }
export function useAdminTransactionsQuery(enabled = true) { return useQuery({ queryKey: queryKeys.adminTransactions, enabled, queryFn: () => apiFetch("/api/admin/transactions") }); }
export function useAdminInventoryQuery(enabled = true) { return useQuery({ queryKey: queryKeys.adminInventory, enabled, queryFn: () => apiFetch("/api/admin/inventory") }); }
export function useAdminVerificationQuery(enabled = true) { return useQuery({ queryKey: queryKeys.adminVerification, enabled, queryFn: () => apiFetch("/api/admin/verification") }); }
export function useAdminStaffQuery(enabled = true) { return useQuery({ queryKey: ["admin-staff"], enabled, queryFn: () => apiFetch("/api/admin/staff") }); }
