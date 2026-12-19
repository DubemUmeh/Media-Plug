"use client";

import { useEffect, useState } from "react";
import { loadBachs } from "@bachs/js";
import { apiFetch } from "@/lib/api-client";

/**
 * Opens the official Bachs overlay checkout (bachs.js via @bachs/js) for a
 * checkout URL minted server-side. The overlay event is UX only: success is
 * decided by our webhook / server-side reconciliation, so on completion we ask
 * the server for the final status instead of trusting the browser.
 */
export function BachsCheckoutOverlay({
  checkoutUrl,
  paymentRef,
  onStatus,
}: {
  checkoutUrl: string;
  paymentRef: string;
  onStatus: (status: "completed" | "closed" | "failed" | "expired" | "verified") => void;
}) {
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let closeOverlay: (() => void) | null = null;

    (async () => {
      try {
        // The script origin follows the session's environment (sandbox vs live),
        // so derive it from the server-minted checkout URL instead of hardcoding.
        let baseUrl: string | undefined;
        try { baseUrl = new URL(checkoutUrl).origin; } catch { baseUrl = undefined; }
        const bachs = await loadBachs(baseUrl ? { baseUrl } : undefined);
        if (cancelled) return;
        bachs.Initialize();
        const handle = await bachs.Checkout.open({
          checkoutUrl,
          onEvent: async (event) => {
            switch (event.type) {
              case "checkout.completed": {
                onStatus("completed");
                // Never trust the overlay event: ask the server, which re-verifies with Bachs.
                try {
                  const res = await apiFetch<{ payment: { status: string }; recovered?: boolean }>(
                    `/api/wallet/deposit?paymentRef=${encodeURIComponent(paymentRef)}`,
                  );
                  if (res.payment.status === "verified" || res.recovered) onStatus("verified");
                } catch { /* webhook will settle it; user sees pending */ }
                break;
              }
              case "checkout.failed": onStatus("failed"); break;
              case "checkout.expired": onStatus("expired"); break;
              case "checkout.closed": onStatus("closed"); break;
              case "checkout.error": setError("The Bachs checkout hit an error. You can retry or use the hosted checkout link."); break;
            }
          },
          options: { autoCloseOnComplete: true, showCloseButton: true },
        });
        closeOverlay = () => handle.close();
      } catch {
        setError("The Bachs checkout could not load in the overlay. Use the hosted checkout link instead.");
      }
    })();

    return () => { cancelled = true; closeOverlay?.(); };
  }, [checkoutUrl, paymentRef, onStatus]);

  if (!error) return null;
  return (
    <p className="text-xs text-destructive">
      {error}{" "}
      <a className="underline" href={checkoutUrl} target="_blank" rel="noreferrer">
        Open hosted checkout
      </a>
    </p>
  );
}
