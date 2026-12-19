import { handler, jsonOk, paginationParams, badRequest } from "@/lib/http";
import { requireAdmin, requireSuperAdmin } from "@/lib/auth/guard";
import { listBachsWebhookEndpoints, listBachsWebhookEvents, resendBachsWebhookEvent } from "@/lib/payments/bachs-admin";
import { audit } from "@/lib/audit";

/**
 * Bachs-provided webhook delivery history (distinct from our own
 * webhook_events table, which records what our endpoint received).
 */
export const GET = handler(async (req: Request) => {
  await requireAdmin();
  const url = new URL(req.url);
  const { pageSize, offset } = paginationParams(url, 100);
  const [endpoints, events] = await Promise.all([
    offset === 0 ? listBachsWebhookEndpoints() : Promise.resolve({ items: [] }),
    listBachsWebhookEvents({ limit: pageSize, offset }),
  ]);
  return jsonOk({ endpoints: endpoints.items, events: events.items });
});

/** Official replay: resend one past event to a specific endpoint (Bachs POST .../resend). */
export const POST = handler(async (req: Request) => {
  const actor = await requireSuperAdmin();
  const body = (await req.json().catch(() => ({}))) as { endpointId?: unknown; eventId?: unknown };
  const endpointId = typeof body.endpointId === "string" ? body.endpointId.slice(0, 128) : "";
  const eventId = typeof body.eventId === "string" ? body.eventId.slice(0, 128) : "";
  if (!endpointId || !eventId) throw badRequest("endpointId and eventId are required.");
  const result = await resendBachsWebhookEvent(endpointId, eventId);
  await audit(actor.id, actor.email, "bachs.webhook.resend", "bachs_webhook_event", eventId, { endpointId });
  return jsonOk({ result });
});
