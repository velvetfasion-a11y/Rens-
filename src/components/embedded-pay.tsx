import { useEffect, useRef, useState } from "react";
import {
  createEmbeddedCheckout,
  createStripeCheckout,
  type OrderInput,
} from "@/lib/orders";
import { stripePublishableKey } from "@/lib/stripe-public";

/**
 * Stripe's embedded checkout form, mounted inside the site's payment sheet.
 * Card, Apple Pay (Safari/iOS), Klarna and Link come from the Stripe account's payment method settings.
 * If the embedded form can't load, it falls back to the hosted Stripe page so a sale is never blocked.
 */
export function EmbeddedPay({ order }: { order: OrderInput }) {
  const host = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "fallback">(
    "loading",
  );
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    let checkout: { destroy: () => void } | null = null;

    async function fallback(reason: unknown) {
      console.error("[EmbeddedPay] falling back to hosted checkout", reason);
      if (cancelled) return;
      setState("fallback");
      try {
        const { url } = await createStripeCheckout({ data: order });
        if (!cancelled) window.location.href = url;
      } catch (err) {
        if (!cancelled)
          setError(
            err instanceof Error
              ? err.message
              : "The checkout could not be started. Try again.",
          );
      }
    }

    (async () => {
      try {
        const [{ loadStripe }, { clientSecret }] = await Promise.all([
          import("@stripe/stripe-js"),
          createEmbeddedCheckout({ data: order }),
        ]);
        const stripe = await loadStripe(stripePublishableKey());
        if (!stripe) throw new Error("Stripe.js did not load.");
        const instance = await stripe.createEmbeddedCheckoutPage({
          clientSecret,
        });
        if (cancelled || !host.current) {
          instance.destroy();
          return;
        }
        checkout = instance;
        instance.mount(host.current);
        setState("ready");
      } catch (err) {
        void fallback(err);
      }
    })();

    return () => {
      cancelled = true;
      checkout?.destroy();
    };
  }, [order]);

  return (
    <div>
      {state === "loading" ? (
        <p
          className="py-10 text-center text-[13px] tracking-wide text-mute"
          aria-live="polite"
        >
          Loading secure payment…
        </p>
      ) : null}
      {state === "fallback" ? (
        <p
          className="py-10 text-center text-[13px] text-mute"
          aria-live="polite"
        >
          {error || "Opening secure checkout…"}
        </p>
      ) : null}
      <div ref={host} id="stripe-embedded-checkout" className="min-h-[1px]" />
    </div>
  );
}
