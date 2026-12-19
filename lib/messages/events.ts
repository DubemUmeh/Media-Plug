import "server-only";
import type { OrderMessage } from "@/lib/marketplace/types";

/**
 * In-process pub/sub for real-time message delivery.
 *
 * Next.js route handlers have no long-lived WebSocket server (that would
 * require a custom Node server and break serverless deployments), so new
 * messages are pushed to subscribed browsers over Server-Sent Events
 * (GET /api/messages/stream) — the client experience is the same: the other
 * party sees the message immediately, no refresh or re-send needed.
 *
 * `recipientUserId` is the customer who should receive the push, or null
 * when the recipients are the admins (customer-authored message).
 */
export interface MessageEvent {
  orderId: string;
  recipientUserId: string | null;
  message: OrderMessage;
}

type Listener = (event: MessageEvent) => void;

const listeners = new Set<Listener>();

export function publishMessageEvent(event: MessageEvent) {
  for (const listener of listeners) {
    try {
      listener(event);
    } catch {
      /* a broken subscriber must never break message sending */
    }
  }
}

export function subscribeMessageEvents(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
