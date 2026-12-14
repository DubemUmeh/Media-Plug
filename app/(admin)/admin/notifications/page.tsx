"use client";

import { useState } from "react";
import { Bell, CheckCheck, Megaphone } from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { formatDateTime } from "@/lib/marketplace/format";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export default function AdminNotificationsPage() {
  const {
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    sendPlatformAnnouncement,
  } = useMarketplace();

  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");

  const handleBroadcast = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    sendPlatformAnnouncement({
      title: title.trim(),
      message: message.trim(),
      audience: "all",
    });
    setTitle("");
    setMessage("");
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Communications"
        title="Notification Management"
        description="Review system, order, and payment alerts or broadcast platform announcements."
        actions={
          <Button variant="outline" onClick={() => markAllNotificationsRead("admin")}>
            <CheckCheck className="size-3.5" />
            Mark Admin Alerts Read
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="border border-sidebar-border lg:col-span-2">
          <CardHeader className="border-b border-sidebar-border">
            <CardTitle>Notification History ({notifications.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {notifications.map((n) => (
              <div
                key={n.id}
                className="flex items-start justify-between gap-3 border border-sidebar-border p-3 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Bell className="size-3.5 text-muted-foreground" />
                    <span className="font-semibold">{n.title}</span>
                    <StatusBadge status={n.read ? "resolved" : "pending"} />
                  </div>
                  <p className="text-muted-foreground">{n.message}</p>
                  <p className="text-[11px] text-muted-foreground">
                    Audience: {n.audience} · {formatDateTime(n.createdAt)}
                  </p>
                </div>
                {!n.read ? (
                  <Button size="xs" variant="outline" onClick={() => markNotificationRead(n.id)}>
                    Mark Read
                  </Button>
                ) : null}
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="h-fit border border-sidebar-border">
          <CardHeader className="border-b border-sidebar-border">
            <CardTitle>Send Platform Announcement</CardTitle>
            <CardDescription>Broadcasts to all customer and admin notification feeds</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleBroadcast} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="ann-title">Announcement Title</Label>
                <Input
                  id="ann-title"
                  placeholder="e.g., New TikTok Creator Inventory Added"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ann-msg">Message</Label>
                <Textarea
                  id="ann-msg"
                  rows={3}
                  placeholder="Write announcement details..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" className="w-full">
                <Megaphone className="size-3.5" />
                Broadcast Announcement
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
