import { handler, unauthenticated } from "@/lib/http";
import { getAreaActor, isAdminRole } from "@/lib/auth/guard";
import { subscribeMessageEvents } from "@/lib/messages/events";

/**
 * Server-Sent Events stream of newly arrived order messages for the acting
 * identity. EventSource cannot set headers, so the area is passed as a
 * query param; the server still verifies that domain's session (via
 * getAreaActor) — the param only selects which session to check.
 * Events are filtered to the subscriber: admins receive customer-authored
 * messages, customers receive messages on their own orders.
 */
export const GET = handler(async (req: Request) => {
  const url = new URL(req.url);
  const area = url.searchParams.get("area") === "admin" ? "admin" : "customer";
  const actor = await getAreaActor(new Request(url, { headers: { "x-mp-area": area } }));
  if (!actor) throw unauthenticated();
  const actorIsAdmin = isAdminRole(actor.role);

  const encoder = new TextEncoder();
  let unsubscribe: (() => void) | null = null;
  let heartbeat: ReturnType<typeof setInterval> | null = null;

  const stream = new ReadableStream({
    start(controller) {
      const send = (data: string) => {
        try {
          controller.enqueue(encoder.encode(data));
        } catch {
          /* client gone — cleanup runs on abort */
        }
      };
      send(": connected\n\n");
      unsubscribe = subscribeMessageEvents((event) => {
        const forMe = actorIsAdmin
          ? event.recipientUserId === null
          : event.recipientUserId === actor.id;
        if (forMe) send(`data: ${JSON.stringify(event)}\n\n`);
      });
      heartbeat = setInterval(() => send(": ping\n\n"), 25_000);
      req.signal.addEventListener("abort", () => {
        if (heartbeat) clearInterval(heartbeat);
        unsubscribe?.();
        try {
          controller.close();
        } catch {
          /* already closed */
        }
      });
    },
    cancel() {
      if (heartbeat) clearInterval(heartbeat);
      unsubscribe?.();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
});
