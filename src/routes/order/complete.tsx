import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { trackPurchase } from "@/components/meta-pixel";
import { SiteFooter } from "@/components/site-footer";
import { useAtelier } from "@/lib/atelier";
import { fulfillCheckoutSession, type FulfillResult } from "@/lib/orders";

export const Route = createFileRoute("/order/complete")({
  validateSearch: (search: Record<string, unknown>) => ({
    session_id: typeof search.session_id === "string" ? search.session_id : "",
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
    <main className="min-h-screen bg-ink">
      <div className="mx-auto max-w-3xl px-6 py-20">
        <Link to="/" className="text-sm text-ivory underline underline-offset-4">
          RENSÉ
        </Link>
        {result.status === "loading" ? (
          <p className="mt-12 text-lg text-ivory">Confirming your payment…</p>
        ) : null}
        {result.status === "missing" ? (
          <p className="mt-12 text-lg text-ivory">
            The return link has no session_id. No email was sent. Do not pay again.
          </p>
        ) : null}
        {result.status === "failed" ? (
          <>
            <p className="mt-12 text-lg text-ivory">The order could not be confirmed automatically.</p>
            <p className="mt-4 text-base text-mute">{result.message}</p>
          </>
        ) : null}
        {result.status === "unpaid" ? (
          <p className="mt-12 text-lg text-ivory">Payment was not completed. Nothing was charged and no receipt was sent.</p>
        ) : null}
        {(result.status === "paid" || result.status === "already") && "email" in result ? (
          <>
            <p className="mt-12 text-xs tracking-label text-gold uppercase">Thank you</p>
            <h1 className="mt-4 text-4xl text-ivory sm:text-5xl">Payment received</h1>
            <p className="mt-6 text-lg text-ivory">The journal is on its way.</p>
            {result.status === "already" ? (
              <p className="mt-4 text-base text-mute">This order was already confirmed. Do not pay again.</p>
            ) : result.status === "paid" && result.message ? (
              <p className="mt-4 text-base text-mute">
                Your payment was received. The receipt email could not be sent: {result.message}
              </p>
            ) : (
              <p className="mt-4 text-base text-mute">
                A receipt will be sent to {result.email} from hello@rense.se.
              </p>
            )}
          </>
        ) : null}
      </div>
      <SiteFooter />
    </main>
  );
}
