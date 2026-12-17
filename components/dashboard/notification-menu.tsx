"use client";

import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { formatDateTime } from "@/lib/marketplace/format";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

export function NotificationMenu({ area }: { area: "customer" | "admin" }) {
  const { notifications, markNotificationRead, markAllNotificationsRead } =
    useMarketplace();

  const items = notifications
    .filter((n) => n.audience === area || n.audience === "all")
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const unread = items.filter((n) => !n.read).length;
  const href = area === "admin" ? "/admin/notifications" : "/dashboard/notifications";

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="icon-sm"
          className="relative"
          aria-label={`Notifications${unread ? ` (${unread} unread)` : ""}`}
        >
          <Bell className="size-4" />
          {unread > 0 ? (
            <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-coral text-[10px] font-bold text-coral-foreground">
              {unread}
            </span>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[22rem] max-w-[calc(100vw-2rem)] gap-0 p-0">
        <div className="flex items-center justify-between border-b border-border/60 px-4 py-3">
          <p className="text-sm font-semibold text-foreground">Notifications</p>
          {unread > 0 ? (
            <button
              type="button"
              onClick={() => markAllNotificationsRead(area)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand transition-colors hover:text-brand/80"
            >
              <CheckCheck className="size-3.5" />
              Mark all read
            </button>
          ) : null}
        </div>

        <div className="scrollbar-cruise max-h-80 overflow-y-auto">
          {items.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
              <span className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <Bell className="size-5" />
              </span>
              <p className="text-sm font-medium text-foreground">You&apos;re all caught up</p>
              <p className="text-xs text-muted-foreground">
                New order, wallet, and delivery updates will appear here.
              </p>
            </div>
          ) : (
            items.map((item) => {
              const body = (
                <>
                  <span
                    className={cn(
                      "mt-1.5 size-2 shrink-0 rounded-full",
                      item.read ? "bg-border" : "bg-coral"
                    )}
                  />
                  <span className="min-w-0 flex-1 space-y-0.5">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-medium text-foreground">
                        {item.title}
                      </span>
                      <span className="shrink-0 text-[10px] text-muted-foreground">
                        {formatDateTime(item.createdAt)}
                      </span>
                    </span>
                    <span className="line-clamp-2 block text-xs text-muted-foreground">
                      {item.message}
                    </span>
                  </span>
                </>
              );

              const rowClass = cn(
                "flex w-full items-start gap-3 border-b border-border/50 px-4 py-3 text-left transition-colors last:border-0 hover:bg-sand/45",
                !item.read && "bg-brand-soft/40"
              );

              if (item.link) {
                return (
                  <Link
                    key={item.id}
                    href={item.link}
                    onClick={() => markNotificationRead(item.id)}
                    className={rowClass}
                  >
                    {body}
                  </Link>
                );
              }

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => markNotificationRead(item.id)}
                  className={rowClass}
                >
                  {body}
                </button>
              );
            })
          )}
        </div>

        <Link
          href={href}
          className="block border-t border-border/60 py-2.5 text-center text-xs font-semibold text-brand transition-colors hover:bg-sand/45"
        >
          View all notifications
        </Link>
      </PopoverContent>
    </Popover>
  );
}
