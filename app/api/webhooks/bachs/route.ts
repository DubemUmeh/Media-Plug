import { verifyBachsWebhook } from "@/lib/payments/bachs";
import { processBachsEvent } from "@/lib/payments/webhook.service";
import { ApiError } from "@/lib/http";

/** Bachs webhook: verify signature on RAW body first; 400 invalid signature, 5xx on processing failure (retry). */
export async function POST(req: Request) {
  const raw = await req.text(); // raw bytes before any JSON parsing
  try {
    const event = verifyBachsWebhook(raw, req.headers) as unknown as { id: string; type: string; created_at?: string; data?: Record<string, unknown> };
    await processBachsEvent(event);
    return new Response(null, { status: 200 });
  } catch (e) {
    if (e instanceof ApiError) return Response.json({ ok: false, error: { code: e.code, message: e.message } }, { status: e.status });
    console.error("[bachs-webhook]", e);
    return Response.json({ ok: false, error: { code: "PROCESSING_FAILED", message: "Webhook processing failed; will retry." } }, { status: 500 });
  }
}
