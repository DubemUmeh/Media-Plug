"use client";

import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { formatDateTime } from "@/lib/marketplace/format";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { useUrlState } from "@/hooks/use-url-state";

/** CruiseTech palette backgrounds per notification type (unread rows only —
 *  read rows stay on the plain main surface, like the mixed cards on Home). */
const TYPE_TONES: Record<string, { row: string; chip: string }> = {
  order: {
    row: "border-[#0B4B5A]/25 bg-[#0B4B5A]/10",
    chip: "bg-[#0B4B5A]/15 text-[#0B4B5A]",
  },
  payment: {
    row: "border-[#4CAF50]/40 bg-[#E6FFEC]/70 dark:bg-[#4CAF50]/15",
    chip: "bg-[#4CAF50]/20 text-[#128C7E]",
  },
  deposit: {
    row: "border-[#015C67]/25 bg-[#015C67]/10",
    chip: "bg-[#015C67]/15 text-[#015C67]",
  },
  delivery: {
    row: "border-[#FF6B00]/30 bg-[#FFF7ED] dark:bg-[#FF6B00]/15",
    chip: "bg-[#FF6B00]/15 text-[#FF6B00]",
  },
  announcement: {
    row: "border-[#FDE68A] bg-[#FFFBEB] dark:bg-[#FDE68A]/15",
    chip: "bg-[#FEF3C7] text-[#B45309]",
  },
  message: {
    row: "border-[#FF6B00]/30 bg-[#FFF7ED] dark:bg-[#FF6B00]/10",
    chip: "bg-[#FF6B00]/15 text-[#FF6B00]",
  },
};

export default function CustomerNotificationsPage() {
  const { notifications, markNotificationRead, markAllNotificationsRead } = useMarketplace();
  // Tab state lives in the URL (?tab=…) so it's encoded, shareable, and restorable.
  const [filter, setFilter] = useUrlState("tab", "all");

  const customerNotifications = notifications.filter(
    (n) => n.audience === "customer" || n.audience === "all"
  );

  const visible = customerNotifications.filter((n) => {
    if (filter === "unread") return !n.read;
    if (filter !== "all") return n.type === filter;
    return true;
  });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Activity & Alerts"
        title="Notifications"
        description="Order updates, wallet deposit confirmations, credential deliveries, and platform announcements."
        actions={
          <Button
            variant="outline"
            onClick={() => markAllNotificationsRead("customer")}
          >
            <CheckCheck className="size-3.5" />
            Mark All as Read
          </Button>
        }
      />

      <Tabs value={filter} onValueChange={(v) => setFilter(v ?? "all")}>
        <TabsList className="bg-[#0B4B5A]/10">
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="unread">Unread</TabsTrigger>
          <TabsTrigger value="order">Orders</TabsTrigger>
          <TabsTrigger value="payment">Payments</TabsTrigger>
          <TabsTrigger value="delivery">Deliveries</TabsTrigger>
          <TabsTrigger value="announcement">Announcements</TabsTrigger>
          <TabsTrigger value="message">Messages</TabsTrigger>
        </TabsList>
      </Tabs>

      <Card className="border border-border/70">
        <CardHeader>
          <CardTitle>Inbox ({visible.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {visible.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No notifications in this view.
            </p>
          ) : (
            visible.map((item) => {
              const tone = !item.read ? TYPE_TONES[item.type] : undefined;
              return (
              <div
                key={item.id}
                className={cn(
                  "flex flex-col justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center",
                  tone?.row ?? "border-border/70"
                )}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={cn(
                        "flex size-8 shrink-0 items-center justify-center rounded-lg",
                        tone?.chip ?? "bg-muted text-muted-foreground"
                      )}
                    >
                      <Bell className="size-4" />
                    </span>
                    <span className="text-sm font-semibold text-foreground">{item.title}</span>
                    <StatusBadge status={item.read ? "resolved" : "pending"} />
                  </div>
                  <p className="text-xs text-muted-foreground">{item.message}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {formatDateTime(item.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {item.link ? (
                    <Button size="xs" variant="outline" render={<Link href={item.link} />}>
                      Open
                    </Button>
                  ) : null}
                  {!item.read ? (
                    <Button size="xs" onClick={() => markNotificationRead(item.id)}>
                      Mark Read
                    </Button>
                  ) : null}
                </div>
              </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
