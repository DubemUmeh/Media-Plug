"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/providers/query-provider";

/**
 * Subscribes to the server-sent message stream for the given area and
 * invalidates the affected queries (thread, thread list, sidebar unread
 * badge, notification bell) whenever a new message arrives for this
 * identity — the other party sees messages instantly, no refresh needed.
 * EventSource reconnects automatically after drops.
 */
export function useMessageEvents(area: "customer" | "admin", enabled: boolean) {
  const qc = useQueryClient();

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;
    const source = new EventSource(`/api/messages/stream?area=${area}`);
    source.onmessage = (event) => {
      try {
        JSON.parse(event.data as string);
      } catch {
        return;
      }
      void qc.invalidateQueries({ queryKey: ["messages", area] });
      void qc.invalidateQueries({ queryKey: ["messages-threads", area] });
      void qc.invalidateQueries({ queryKey: ["messages-unread", area] });
      void qc.invalidateQueries({ queryKey: queryKeys.notifications });
      void qc.invalidateQueries({ queryKey: ["admin-notifications"] });
    };
    return () => source.close();
  }, [area, enabled, qc]);
}
