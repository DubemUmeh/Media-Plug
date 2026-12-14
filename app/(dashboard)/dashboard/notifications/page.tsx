"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { formatDateTime } from "@/lib/marketplace/format";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function CustomerNotificationsPage() {
  const { notifications, markNotificationRead, markAllNotificationsRead } = useMarketplace();
  const [filter, setFilter] = useState("all");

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
        <TabsList className="bg-card">
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="unread">Unread</TabsTrigger>
          <TabsTrigger value="order">Orders</TabsTrigger>
          <TabsTrigger value="payment">Payments</TabsTrigger>
          <TabsTrigger value="delivery">Deliveries</TabsTrigger>
          <TabsTrigger value="announcement">Announcements</TabsTrigger>
        </TabsList>
      </Tabs>

      <Card className="border border-sidebar-border">
        <CardHeader className="border-b border-sidebar-border">
          <CardTitle>Inbox ({visible.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {visible.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No notifications in this view.
            </p>
          ) : (
            visible.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-3 border border-sidebar-border p-4 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Bell className="size-3.5 text-muted-foreground" />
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
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
