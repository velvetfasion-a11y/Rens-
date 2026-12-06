import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { trackPurchase } from "@/components/meta-pixel";
import { SiteChrome } from "@/components/site-chrome";
import { useAtelier } from "@/lib/atelier";
import { fulfillCheckoutSession, type FulfillResult } from "@/lib/orders";

export const Route = createFileRoute("/order/complete")({
  validateSearch: (search: Record<string, unknown>) => ({
    session_id: typeof search.session_id === "string" ? search.session_id : "",
  }),
  head: () => ({
    meta: [
      { title: "Order complete | RENSÉ" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: OrderCompletePage,
});

function sessionIdFromLocation(routerSearch: string) {
  if (routerSearch.trim()) return routerSearch.trim();
  if (typeof window === "undefined") return "";
  return new URLSearchParams(window.location.search).get("session_id")?.trim() ?? "";
}

/** One Purchase per Stripe session in this browser. The session id is also the Meta eventID. */
function reportPurchase(sessionId: string, qty: number, value: number) {
  const key = `rense-purchase-${sessionId}`;
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
  } catch {
    /* private mode: the eventID still prevents double counting */
  }
  trackPurchase(sessionId, qty, value);
}

function OrderCompletePage() {
  const routerSessionId = Route.useSearch().session_id;
  const setQty = useAtelier((state) => state.setQty);
  const [result, setResult] = useState<FulfillResult | { status: "loading" }>({ status: "loading" });

  useEffect(() => {
    const session_id = sessionIdFromLocation(routerSessionId);
    if (!session_id) {
      setResult({ status: "missing" });
      return;
    }
    void fulfillCheckoutSession({ data: { sessionId: session_id } })
      .then((next) => {
        setResult(next);
        if (next.status === "paid" || next.status === "already") {
          setQty(0);
          reportPurchase(session_id, next.qty, next.value);
        }
      })
      .catch((err: unknown) => {
        const message = err instanceof Error && err.message.trim() ? err.message.trim() : "Could not reach the server.";
        setResult({ status: "failed", message });
      });
  }, [routerSessionId, setQty]);

  return (
    <SiteChrome>
      <main className="bg-cream">
        <div className="mx-auto max-w-lg px-8 pt-32 pb-24 text-center">
          {result.status === "loading" ? (
            <p className="font-serif text-xl text-ink">Confirming your payment…</p>
          ) : null}
          {result.status === "missing" ? (
            <p className="font-serif text-xl leading-relaxed text-ink">
              The return link has no session_id. No email was sent. Do not pay again.
            </p>
          ) : null}
          {result.status === "failed" ? (
            <>
              <p className="font-serif text-xl leading-relaxed text-ink">
                The order could not be confirmed automatically.
              </p>
              <p className="mt-4 text-[15px] text-mute">{result.message}</p>
            </>
          ) : null}
          {result.status === "unpaid" ? (
            <p className="font-serif text-xl leading-relaxed text-ink">
              Payment was not completed. Nothing was charged and no receipt was sent.
            </p>
          ) : null}
          {(result.status === "paid" || result.status === "already") && "email" in result ? (
            <>
              <p className="eyebrow">Thank you</p>
              <h1 className="mt-5 text-[2.75rem] leading-[1.05] font-light text-ink lg:text-6xl">
                Payment received
              </h1>
              <p className="mt-6 font-serif text-xl text-ink">The journal is on its way.</p>
              {result.status === "already" ? (
                <p className="mt-4 text-[15px] text-mute">This order was already confirmed. Do not pay again.</p>
              ) : result.status === "paid" && result.message ? (
                <p className="mt-4 text-[15px] text-mute">
                  Your payment was received. The receipt email could not be sent: {result.message}
                </p>
              ) : (
                <p className="mt-4 text-[15px] text-mute">
                  A receipt will be sent to {result.email} from hello@rense.se.
                </p>
              )}
            </>
          ) : null}
        </div>
      </main>
    </SiteChrome>
  );
}
