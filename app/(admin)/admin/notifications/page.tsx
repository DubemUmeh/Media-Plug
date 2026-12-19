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
import { cn } from "@/lib/utils";

/** CruiseTech palette backgrounds per notification type (unread rows only). */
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
        <Card className="border border-border/70 lg:col-span-2">
          <CardHeader>
            <CardTitle>Notification History ({notifications.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {notifications.map((n) => {
              const tone = !n.read ? TYPE_TONES[n.type] : undefined;
              return (
              <div
                key={n.id}
                className={cn(
                  "flex items-start justify-between gap-3 rounded-xl border p-3 text-xs",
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
              );
            })}
          </CardContent>
        </Card>

        <Card className="h-fit border border-[#FF6B00]/25 bg-[#FFF7ED] dark:bg-[#FF6B00]/10">
          <CardHeader>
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
