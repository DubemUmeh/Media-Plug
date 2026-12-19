"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { KeyRound, Loader2, MessageSquare, Send, Trash2 } from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import type { OrderMessage } from "@/lib/marketplace/types";
import { formatCurrency, formatDateTime } from "@/lib/marketplace/format";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { useUrlState } from "@/hooks/use-url-state";

/**
 * Per-order message threads for paid accounts. Admins send login details
 * and handover instructions here after payment; customers reply in the
 * same thread. Selected order lives in the URL (?order=…).
 */
type ThreadPreview = {
  orderId: string;
  reference: string;
  lastMessage: OrderMessage | null;
  unreadCount: number;
};

export function MessagesPage({ area }: { area: "customer" | "admin" }) {
  const {
    orders, messages, activeCustomer, sendMessage, deleteThreadMessages,
    isAdminAuthenticated, isBackendMode,
  } = useMarketplace();
  const qc = useQueryClient();
  const [selectedOrderId, setSelectedOrderId] = useUrlState("order", "");
  const [draft, setDraft] = useState("");
  const [credentialsMode, setCredentialsMode] = useState(false);
  const [sending, setSending] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletingThread, setDeletingThread] = useState(false);
  const isAdminView = area === "admin";
  // The acting identity depends on the area: admins act on the admin-domain
  // session, customers on the customer-domain one (both may coexist).
  const backendEnabled = isAdminView ? isAdminAuthenticated : isBackendMode;
  const areaHeaders = { "x-mp-area": area };

  const paidOrders = orders.filter(
    (o) =>
      o.paymentStatus === "paid" &&
      (isAdminView || o.customerId === activeCustomer.id)
  );
  const selected =
    paidOrders.find((o) => o.id === selectedOrderId) ?? paidOrders[0];

  // Real threads from the database. Previously messages lived only in local
  // state (never fetched), so they appeared on send, then vanished on
  // refresh — and the other side never saw them at all.
  const threadsQuery = useQuery({
    queryKey: ["messages-threads", area],
    enabled: backendEnabled,
    refetchOnWindowFocus: true,
    queryFn: () =>
      apiFetch<{ threads: ThreadPreview[] }>("/api/messages", { headers: areaHeaders }),
  });
  const threadQuery = useQuery({
    queryKey: ["messages", area, selected?.id],
    enabled: backendEnabled && Boolean(selected),
    refetchOnWindowFocus: true,
    queryFn: () =>
      apiFetch<OrderMessage[]>(`/api/messages?orderId=${selected!.id}`, { headers: areaHeaders }),
  });
  const threadPreviews = new Map(
    (threadsQuery.data?.threads ?? []).map((t) => [t.orderId, t.lastMessage])
  );
  const unreadByOrder = new Map(
    (threadsQuery.data?.threads ?? []).map((t) => [t.orderId, t.unreadCount ?? 0])
  );

  // The server marks the selected thread read when it serves it; refresh
  // the thread list + sidebar unread badge so counts clear immediately.
  const threadDataUpdatedAt = threadQuery.dataUpdatedAt;
  useEffect(() => {
    if (!backendEnabled || !selected || threadDataUpdatedAt === 0) return;
    void qc.invalidateQueries({ queryKey: ["messages-threads", area] });
    void qc.invalidateQueries({ queryKey: ["messages-unread", area] });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [threadDataUpdatedAt]);

  const localThread = selected
    ? messages
        .filter((m) => m.orderId === selected.id)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    : [];
  const thread = backendEnabled ? (threadQuery.data ?? []) : localThread;

  const handleSend = async () => {
    if (!selected || !draft.trim() || sending) return;
    const body = draft.trim();
    const asCredentials = isAdminView && credentialsMode;
    if (!backendEnabled) {
      sendMessage(selected.id, body, asCredentials, area);
      setDraft("");
      setCredentialsMode(false);
      return;
    }
    setSending(true);
    const tid = toast.loading("Sending message...");
    try {
      await apiFetch<OrderMessage>("/api/messages", {
        method: "POST",
        headers: areaHeaders,
        body: JSON.stringify({ orderId: selected.id, body, isCredentials: asCredentials }),
      });
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["messages", area, selected.id] }),
        qc.invalidateQueries({ queryKey: ["messages-threads", area] }),
        qc.invalidateQueries({ queryKey: ["messages-unread", area] }),
      ]);
      toast.success("Message sent", { id: tid });
      setDraft("");
      setCredentialsMode(false);
    } catch (e) {
      toast.error(e instanceof ApiClientError ? e.message : "Message could not be sent.", {
        id: tid,
      });
    } finally {
      setSending(false);
    }
  };

  // Delete the WHOLE conversation for this order — from this side's view
  // only. The other party keeps seeing the thread; new messages from them
  // start a fresh thread here.
  const handleDeleteThread = async () => {
    if (!selected || deletingThread) return;
    if (!backendEnabled) {
      deleteThreadMessages(selected.id);
      setDeleteOpen(false);
      toast.success("Conversation deleted from your view");
      return;
    }
    setDeletingThread(true);
    const tid = toast.loading("Deleting conversation...");
    try {
      await apiFetch(`/api/messages?orderId=${selected.id}`, {
        method: "DELETE",
        headers: areaHeaders,
      });
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["messages", area, selected.id] }),
        qc.invalidateQueries({ queryKey: ["messages-threads", area] }),
        qc.invalidateQueries({ queryKey: ["messages-unread", area] }),
      ]);
      toast.success("Conversation deleted from your view", { id: tid });
      setDeleteOpen(false);
    } catch (e) {
      toast.error(e instanceof ApiClientError ? e.message : "Could not delete the conversation.", {
        id: tid,
      });
    } finally {
      setDeletingThread(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={isAdminView ? "Order Communications" : "Account Messages"}
        title="Messages"
        description={
          isAdminView
            ? "Send login details and handover instructions once an order is paid. Credential messages are encrypted at rest."
            : "Login details and transfer instructions for your purchased accounts, sent by our team after payment."
        }
      />

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <Card className="border border-[#0B4B5A]/25 bg-[#0B4B5A]/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <MessageSquare className="size-4 text-[#0B4B5A]" />
              Paid orders ({paidOrders.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {paidOrders.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                {isAdminView
                  ? "No paid orders yet."
                  : "No paid orders yet — login details will appear here after checkout."}
              </p>
            ) : (
              paidOrders.map((order) => {
                const orderMessages = messages.filter((m) => m.orderId === order.id);
                const last = backendEnabled
                  ? order.id === selected?.id
                    ? (thread[thread.length - 1] ?? threadPreviews.get(order.id) ?? null)
                    : (threadPreviews.get(order.id) ?? null)
                  : orderMessages[orderMessages.length - 1];
                const active = selected?.id === order.id;
                return (
                  <button
                    key={order.id}
                    type="button"
                    onClick={() => setSelectedOrderId(order.id)}
                    className={cn(
                      "flex w-full flex-col gap-1 rounded-xl border p-3 text-left transition-colors",
                      active
                        ? "border-[#FF6B00]/40 bg-white shadow-card dark:bg-[#FF6B00]/10"
                        : "border-transparent hover:bg-white/60 dark:hover:bg-white/5"
                    )}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5">
                        <span className="font-mono text-xs font-semibold">{order.reference}</span>
                        {backendEnabled && (unreadByOrder.get(order.id) ?? 0) > 0 ? (
                          <span
                            className="flex min-w-5 items-center justify-center rounded-full bg-[#FF6B00] px-1 py-px text-[10px] font-bold text-white tabular-nums"
                            title={`${unreadByOrder.get(order.id)} unread message(s)`}
                          >
                            {unreadByOrder.get(order.id)}
                          </span>
                        ) : null}
                      </span>
                      <span className="text-xs font-semibold tabular-nums">
                        {formatCurrency(order.amount)}
                      </span>
                    </span>
                    <span className="truncate text-xs text-muted-foreground">
                      {isAdminView ? `${order.customerName} · ` : ""}
                      {order.productTitle}
                    </span>
                    <span className="truncate text-xs text-muted-foreground">
                      {last
                        ? last.isCredentials
                          ? "Login details sent"
                          : last.body
                        : "No messages yet"}
                    </span>
                  </button>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          {selected ? (
            <>
              <CardHeader className="flex flex-row items-center justify-between gap-2">
                <div>
                  <CardTitle className="font-mono text-base">{selected.reference}</CardTitle>
                  <p className="text-xs text-muted-foreground">
                    {selected.productTitle}
                    {isAdminView ? ` · ${selected.customerName}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={selected.deliveryStatus} />
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-destructive hover:text-destructive"
                    disabled={deletingThread || sending}
                    onClick={() => setDeleteOpen(true)}
                    title="Delete this conversation from your view only"
                  >
                    <Trash2 className="size-3.5" />
                    Delete conversation
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    render={
                      <Link
                        href={
                          isAdminView
                            ? `/admin/orders/${selected.id}`
                            : `/dashboard/orders/${selected.id}`
                        }
                      />
                    }
                  >
                    Details
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="scrollbar-cruise max-h-[50vh] space-y-3 overflow-y-auto pr-1">
                  {backendEnabled && threadQuery.isLoading ? (
                    <p className="py-8 text-center text-sm text-muted-foreground">
                      Loading messages…
                    </p>
                  ) : thread.length === 0 ? (
                    <p className="py-8 text-center text-sm text-muted-foreground">
                      {isAdminView
                        ? "No messages yet — send the login details and instructions for this paid order below."
                        : "No messages yet. Our team will post your login details and instructions here after payment is confirmed."}
                    </p>
                  ) : (
                    thread.map((m) => {
                      const fromAdmin = m.senderRole !== "customer";
                      const mine = isAdminView ? fromAdmin : !fromAdmin;
                      return (
                        <div
                          key={m.id}
                          className={cn(
                            "max-w-[85%] rounded-2xl border p-3",
                            mine
                              ? "ml-auto border-[#0B4B5A]/25 bg-[#0B4B5A]/10"
                              : "border-[#FF6B00]/25 bg-[#FFF7ED] dark:bg-[#FF6B00]/10"
                          )}
                        >
                          {m.isCredentials ? (
                            <span className="mb-1.5 inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-bold tracking-wider text-[#B45309] uppercase">
                              <KeyRound className="size-3" />
                              Login details
                            </span>
                          ) : null}
                          <p
                            className={cn(
                              "whitespace-pre-wrap",
                              m.isCredentials
                                ? "font-mono text-xs leading-relaxed"
                                : "text-sm leading-relaxed"
                            )}
                          >
                            {m.body}
                          </p>
                          <p className="mt-1 text-right text-[11px] text-muted-foreground">
                            {fromAdmin ? "MediaPlugs Team" : selected.customerName} ·{" "}
                            {formatDateTime(m.createdAt)}
                          </p>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="space-y-2 border-t border-border/70 pt-3">
                  {isAdminView ? (
                    <label className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                      <input
                        type="checkbox"
                        checked={credentialsMode}
                        disabled={sending}
                        onChange={(e) => setCredentialsMode(e.target.checked)}
                        className="size-3.5 accent-[#FF6B00] disabled:opacity-50"
                      />
                      This message contains login details (encrypted at rest)
                    </label>
                  ) : null}
                  <div className="flex items-start gap-2">
                    <Textarea
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      disabled={sending}
                      rows={3}
                      placeholder={
                        isAdminView
                          ? credentialsMode
                            ? "Paste the login details and handover instructions…"
                            : "Message the customer about this order…"
                          : "Reply to the MediaPlugs team…"
                      }
                      className="flex-1"
                    />
                    <Button onClick={() => void handleSend()} disabled={!draft.trim() || sending}>
                      {sending ? <Loader2 className="size-3.5 animate-spin" /> : <Send className="size-3.5" />}
                      {sending ? "Sending…" : "Send"}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </>
          ) : (
            <CardContent className="py-14 text-center text-sm text-muted-foreground">
              Select a paid order to view its messages.
            </CardContent>
          )}
        </Card>
      </div>

      <AlertDialog
        open={deleteOpen}
        onOpenChange={(next) => {
          if (deletingThread) return;
          setDeleteOpen(next);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete this conversation{selected ? ` (${selected.reference})` : ""}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This removes the whole message thread for this order from your
              view only. The other party will still see the conversation,
              and any new message they send will start a fresh thread here.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletingThread}>Keep conversation</AlertDialogCancel>
            <AlertDialogAction
              disabled={deletingThread}
              onClick={(e) => {
                e.preventDefault();
                void handleDeleteThread();
              }}
            >
              {deletingThread ? "Deleting…" : "Delete conversation"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
