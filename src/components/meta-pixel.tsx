import { useEffect } from "react";
import { useRouter } from "@tanstack/react-router";
import { statsFromPixel, statsPageView } from "@/lib/stats-client";

const PLACEHOLDER_ID = "YOUR_PIXEL_ID";
const DEFAULT_PIXEL_ID = "1659205962354122";

/** Meta Pixel IDs are numeric. The placeholder and empty values fall back to the Rensé dataset ID. */
export function getMetaPixelId(): string | undefined {
  const fromEnv = import.meta.env.VITE_META_PIXEL_ID?.trim();
  const id = !fromEnv || fromEnv === PLACEHOLDER_ID ? DEFAULT_PIXEL_ID : fromEnv;
  if (!/^\d+$/.test(id)) return undefined;
  return id;
}

export function metaPixelBootstrapScript(pixelId: string): string {
  return [
    "!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?",
    "n.callMethod.apply(n,arguments):n.queue.push(arguments)};",
    "if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';",
    "n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];",
    "s.parentNode.insertBefore(t,s)}(window, document,'script',",
    "'https://connect.facebook.net/en_US/fbevents.js');",
    `fbq('init', '${pixelId}');`,
    "fbq('track', 'PageView');",
  ].join("");
}

type Fbq = (...args: unknown[]) => void;

/** Product details sent with every shop event. Matches the Stripe checkout line item. */
export const PIXEL_PRODUCT = {
  id: "guided-healing-journal",
  name: "Guided Healing Journal",
  price: 249,
  currency: "SEK",
} as const;

/** Safe no-op on the server, when the pixel is blocked, or when it has not loaded yet. */
export function pixelTrack(event: string, params?: Record<string, unknown>, options?: { eventID?: string }) {
  if (typeof window === "undefined") return;
  statsFromPixel(event, options?.eventID);
  try {
    const fbq = (window as unknown as { fbq?: Fbq }).fbq;
    if (typeof fbq !== "function") return;
    if (options?.eventID) fbq("track", event, params ?? {}, { eventID: options.eventID });
    else if (params) fbq("track", event, params);
    else fbq("track", event);
  } catch {
    /* tracking must never break the shop */
  }
}

function productParams(qty: number, value: number) {
  return {
    content_ids: [PIXEL_PRODUCT.id],
    content_name: PIXEL_PRODUCT.name,
    content_type: "product",
    contents: [{ id: PIXEL_PRODUCT.id, quantity: qty, item_price: PIXEL_PRODUCT.price }],
    num_items: qty,
    value,
    currency: PIXEL_PRODUCT.currency,
  };
}

export function trackViewContent() {
  pixelTrack("ViewContent", productParams(1, PIXEL_PRODUCT.price));
}

export function trackAddToCart(qty = 1) {
  pixelTrack("AddToCart", productParams(qty, PIXEL_PRODUCT.price * qty));
}

export function trackInitiateCheckout(qty: number, value: number) {
  pixelTrack("InitiateCheckout", productParams(qty, value));
}

/** The Stripe session id is the eventID, so a reload or a server-side event cannot count the sale twice. */
export function trackPurchase(sessionId: string, qty: number, value: number) {
  pixelTrack("Purchase", productParams(qty, value), { eventID: sessionId });
}

/** Noscript fallback for the Meta Pixel. Renders on the page itself, not behind a login gate. */
export function MetaPixelNoscript() {
  const pixelId = getMetaPixelId();
  if (!pixelId) return null;
  return (
    <noscript>
      <img
        height={1}
        width={1}
        style={{ display: "none" }}
        src={`https://www.facebook.com/tr?id=${pixelId}&ev=PageView&noscript=1`}
        alt=""
      />
    </noscript>
  );
}

/**
 * The bootstrap script already tracks the first PageView. This fires one more PageView
 * each time the visitor moves to a different page without a full reload.
 */
export function MetaPixelRouteTracker() {
  const router = useRouter();
  useEffect(() => {
    let lastPath = router.state.location.pathname;
    return router.subscribe("onResolved", () => {
      const next = router.state.location.pathname;
      if (next === lastPath) return;
      lastPath = next;
      pixelTrack("PageView");
    });
  }, [router]);
  return null;
}

/** First-party stats page views (no cookies). Fires for the first page and on each in-app navigation. */
export function StatsRouteTracker() {
  const router = useRouter();
  useEffect(() => {
    let last = "";
    const fire = () => {
      const path = router.state.location.pathname;
      if (path === last) return;
      last = path;
      statsPageView(path);
    };
    fire();
    return router.subscribe("onResolved", fire);
  }, [router]);
  return null;
}
