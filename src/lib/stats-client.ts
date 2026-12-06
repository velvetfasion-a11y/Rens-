import { trackStatsEvent } from "@/lib/stats";

/**
 * First-party, cookie-free stats. Nothing personal is sent: the page path, the traffic source of this
 * browser tab and an event name. The server turns IP + browser into a daily-rotating hash and drops both.
 * Attribution lives in sessionStorage, so it ends when the tab closes.
 */

const KEY = "rense-stats-session";

type Session = {
  landing: string;
  ref: string;
  utmSource: string;
  utmCampaign: string;
  fbclid: boolean;
  test: boolean;
};

let memory: Session | null = null;

function refHost(): string {
  try {
    return document.referrer ? new URL(document.referrer).hostname : "";
  } catch {
    return "";
  }
}

function readSession(): { session: Session; isNew: boolean } {
  const params = new URLSearchParams(window.location.search);
  try {
    const stored = sessionStorage.getItem(KEY);
    if (stored) {
      const session = JSON.parse(stored) as Session;
      if (params.get("stats_test") === "1" && !session.test) {
        session.test = true;
        sessionStorage.setItem(KEY, JSON.stringify(session));
      }
      return { session, isNew: false };
    }
  } catch {
    if (memory) return { session: memory, isNew: false };
  }
  const session: Session = {
    landing: window.location.pathname,
    ref: refHost(),
    utmSource: (params.get("utm_source") ?? "").slice(0, 40),
    utmCampaign: (params.get("utm_campaign") ?? "").slice(0, 80),
    fbclid: params.has("fbclid"),
    test: params.get("stats_test") === "1",
  };
  memory = session;
  try {
    sessionStorage.setItem(KEY, JSON.stringify(session));
  } catch {
    /* private mode: attribution lives in memory for this page load */
  }
  return { session, isNew: true };
}

function send(kind: string, path: string, extra: { entry?: boolean; refId?: string } = {}) {
  if (typeof window === "undefined") return;
  try {
    const { session, isNew } = readSession();
    void trackStatsEvent({
      data: {
        kind,
        path,
        landing: session.landing,
        entry: extra.entry ?? isNew,
        ref: session.ref,
        utmSource: session.utmSource,
        utmCampaign: session.utmCampaign,
        fbclid: session.fbclid,
        test: session.test,
        refId: extra.refId,
      },
    }).catch(() => undefined);
  } catch {
    /* stats must never break the shop */
  }
}

export function statsPageView(path: string) {
  if (path.startsWith("/dispatch")) return;
  // The first page view of a new tab session is the visit's entry.
  send("pageview", path);
}

const FROM_PIXEL: Record<string, string> = {
  ViewContent: "view_product",
  AddToCart: "add_to_bag",
  InitiateCheckout: "begin_checkout",
  Purchase: "purchase",
};

/** Called for every Meta pixel shop event, so the funnel needs no separate call sites. */
export function statsFromPixel(event: string, eventID?: string) {
  const kind = FROM_PIXEL[event];
  if (!kind || typeof window === "undefined") return;
  if (window.location.pathname.startsWith("/dispatch")) return;
  if (kind === "purchase" && !eventID) return;
  send(kind, window.location.pathname, { entry: false, refId: eventID });
}
