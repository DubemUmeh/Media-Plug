"use client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiFetch, newIdempotencyKey } from "@/lib/api-client";
import { queryKeys } from "@/providers/query-provider";

const invalidateWallet = (qc: ReturnType<typeof useQueryClient>) => {
  void qc.invalidateQueries({ queryKey: queryKeys.wallet });
  void qc.invalidateQueries({ queryKey: queryKeys.me });
  void qc.invalidateQueries({ queryKey: queryKeys.transactions });
  void qc.invalidateQueries({ queryKey: ["products"] });
};

type ToastCtx = { tid: string | number } | undefined;

/** Standard mutation toasts: loading → completion / error (sonner). */
const mutationToasts = (loading: string, success: string) => ({
  onMutate: async (): Promise<{ tid: string | number }> =>
    ({ tid: toast.loading(loading) }),
  onSuccess: (_data: unknown, _vars: unknown, ctx: ToastCtx) => {
    toast.success(success, { id: ctx?.tid });
  },
  onError: (err: unknown, _vars: unknown, ctx: ToastCtx) => {
    toast.error(err instanceof Error ? err.message : "Action failed. Please try again.", { id: ctx?.tid });
  },
});

export function useCheckoutMutation() {
  const qc = useQueryClient();
  const toasts = mutationToasts("Processing checkout...", "Checkout completed");
  return useMutation({
    mutationFn: (items: { productId: string; quantity: number }[]) => apiFetch("/api/checkout", { method: "POST", body: JSON.stringify({ items, idempotencyKey: newIdempotencyKey() }) }),
    onMutate: toasts.onMutate,
    onError: toasts.onError,
    onSuccess: (data, vars, ctx) => {
      toasts.onSuccess(data, vars, ctx);
      invalidateWallet(qc);
      void qc.invalidateQueries({ queryKey: queryKeys.orders });
      void qc.invalidateQueries({ queryKey: queryKeys.notifications });
    },
  });
}
export function useDepositMutation() {
  const qc = useQueryClient();
  const toasts = mutationToasts("Initiating deposit...", "Deposit initiated");
  return useMutation({
    mutationFn: (amount: number) => apiFetch<{ checkoutUrl?: string; payment: unknown }>("/api/wallet/deposit", { method: "POST", body: JSON.stringify({ amount, currency: "USD", idempotencyKey: newIdempotencyKey() }) }),
    onMutate: toasts.onMutate,
    onError: toasts.onError,
    onSuccess: (data, vars, ctx) => { toasts.onSuccess(data, vars, ctx); invalidateWallet(qc); },
  });
}
export function useRecoverDepositMutation() {
  const qc = useQueryClient();
  const toasts = mutationToasts("Checking deposit status...", "Deposit status updated");
  return useMutation({
    mutationFn: (paymentRef: string) => apiFetch(`/api/wallet/deposit?paymentRef=${encodeURIComponent(paymentRef)}`),
    onMutate: toasts.onMutate,
    onError: toasts.onError,
    onSuccess: (data, vars, ctx) => { toasts.onSuccess(data, vars, ctx); invalidateWallet(qc); },
  });
}
export function useSubmitVerificationMutation() {
  const qc = useQueryClient();
  const toasts = mutationToasts("Submitting verification...", "Verification submitted");
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiFetch("/api/verification", { method: "POST", body: JSON.stringify(data) }),
    onMutate: toasts.onMutate,
    onError: toasts.onError,
    onSuccess: (data, vars, ctx) => {
      toasts.onSuccess(data, vars, ctx);
      void qc.invalidateQueries({ queryKey: queryKeys.verification });
      void qc.invalidateQueries({ queryKey: queryKeys.me });
    },
  });
}
export function useAdminReviewVerificationMutation() {
  const qc = useQueryClient();
  const toasts = mutationToasts("Reviewing verification...", "Verification reviewed");
  return useMutation({
    mutationFn: (v: { id: string; decision: "approved" | "rejected"; reason?: string }) => apiFetch(`/api/admin/verification/${v.id}`, { method: "PATCH", body: JSON.stringify({ decision: v.decision, reason: v.reason }) }),
    onMutate: toasts.onMutate,
    onError: toasts.onError,
    onSuccess: (data, vars, ctx) => {
      toasts.onSuccess(data, vars, ctx);
      void qc.invalidateQueries({ queryKey: queryKeys.adminVerification });
      void qc.invalidateQueries({ queryKey: queryKeys.adminUsers });
      void qc.invalidateQueries({ queryKey: queryKeys.adminStats });
    },
  });
}
export function useAdminWalletAdjustMutation() {
  const qc = useQueryClient();
  const toasts = mutationToasts("Adjusting wallet...", "Wallet adjusted");
  return useMutation({
    mutationFn: (v: { userId: string; amount: number; direction: "credit" | "debit"; reason: string }) => apiFetch("/api/admin/wallets", { method: "POST", body: JSON.stringify({ ...v, idempotencyKey: newIdempotencyKey() }) }),
    onMutate: toasts.onMutate,
    onError: toasts.onError,
    onSuccess: (data, vars, ctx) => {
      toasts.onSuccess(data, vars, ctx);
      void qc.invalidateQueries({ queryKey: queryKeys.adminTransactions });
      void qc.invalidateQueries({ queryKey: queryKeys.adminUsers });
      void qc.invalidateQueries({ queryKey: queryKeys.wallet });
    },
  });
}
export function useAdminRefundMutation() {
  const qc = useQueryClient();
  const toasts = mutationToasts("Processing refund...", "Refund processed");
  return useMutation({
    mutationFn: (v: { orderId: string; reason: string; amount?: number }) => apiFetch("/api/admin/refunds", { method: "POST", body: JSON.stringify({ ...v, idempotencyKey: newIdempotencyKey() }) }),
    onMutate: toasts.onMutate,
    onError: toasts.onError,
    onSuccess: (data, vars, ctx) => {
      toasts.onSuccess(data, vars, ctx);
      void qc.invalidateQueries({ queryKey: queryKeys.adminOrders });
      void qc.invalidateQueries({ queryKey: queryKeys.adminTransactions });
    },
  });
}
export function useMarkNotificationsReadMutation() {
  const qc = useQueryClient();
  const toasts = mutationToasts("Updating notifications...", "Notifications updated");
  return useMutation({
    mutationFn: (v: { all?: boolean; id?: string }) => apiFetch("/api/notifications", { method: "PATCH", body: JSON.stringify(v) }),
    onMutate: toasts.onMutate,
    onError: toasts.onError,
    onSuccess: (data, vars, ctx) => { toasts.onSuccess(data, vars, ctx); void qc.invalidateQueries({ queryKey: queryKeys.notifications }); },
  });
}
