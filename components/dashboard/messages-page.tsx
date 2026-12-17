"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { KeyRound, MessageSquare, Send } from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { formatCurrency, formatDateTime } from "@/lib/marketplace/format";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { useUrlState } from "@/hooks/use-url-state";

/**
 * Per-order message threads for paid accounts. Admins send login details
 * and handover instructions here after payment; customers reply in the
 * same thread. Selected order lives in the URL (?order=…).
 */
export function MessagesPage({ area }: { area: "customer" | "admin" }) {
  const { orders, messages, activeCustomer, sendMessage } = useMarketplace();
  const [selectedOrderId, setSelectedOrderId] = useUrlState("order", "");
  const [draft, setDraft] = useState("");
  const [credentialsMode, setCredentialsMode] = useState(false);
  const isAdminView = area === "admin";

  const paidOrders = orders.filter(
    (o) =>
      o.paymentStatus === "paid" &&
      (isAdminView || o.customerId === activeCustomer.id)
  );
  const selected =
    paidOrders.find((o) => o.id === selectedOrderId) ?? paidOrders[0];
  const thread = selected
    ? messages
        .filter((m) => m.orderId === selected.id)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    : [];

  const handleSend = () => {
    if (!selected || !draft.trim()) return;
    const tid = toast.loading("Sending message...");
    sendMessage(selected.id, draft.trim(), isAdminView && credentialsMode);
    toast.success("Message sent", { id: tid });
    setDraft("");
    setCredentialsMode(false);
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
                const last = orderMessages[orderMessages.length - 1];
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
                      <span className="font-mono text-xs font-semibold">{order.reference}</span>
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
                  {thread.length === 0 ? (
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
                        onChange={(e) => setCredentialsMode(e.target.checked)}
                        className="size-3.5 accent-[#FF6B00]"
                      />
                      This message contains login details (encrypted at rest)
                    </label>
                  ) : null}
                  <div className="flex items-start gap-2">
                    <Textarea
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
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
                    <Button onClick={handleSend} disabled={!draft.trim()}>
                      <Send className="size-3.5" />
                      Send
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
    </div>
  );
}
