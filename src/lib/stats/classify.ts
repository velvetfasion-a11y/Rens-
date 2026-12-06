/** Pure helpers for the first-party stats. No imports, so they run under node --test as well. */

export const STAT_KINDS = ["pageview", "view_product", "add_to_bag", "begin_checkout", "purchase"] as const;
export type StatKind = (typeof STAT_KINDS)[number];

export type Device = "mobile" | "tablet" | "desktop";

const BOT_PATTERN =
  /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|gtmetrix|facebookexternalhit|facebookcatalog|meta-externalagent|preview|monitor|uptime|pingdom|curl|wget|python|node-fetch|axios|go-http|java\/|okhttp|libwww|scrapy|httpclient|phantom|selenium|puppeteer|playwright|vercel-|chrome-lighthouse|bytespider|semrush|ahrefs/i;

export function isBot(userAgent: string | null | undefined): boolean {
  const ua = (userAgent ?? "").trim();
  if (ua.length < 20) return true;
  return BOT_PATTERN.test(ua);
}

export function deviceFromUa(userAgent: string | null | undefined): Device {
  const ua = userAgent ?? "";
  if (/ipad|tablet|playbook|silk/i.test(ua) || (/android/i.test(ua) && !/mobile/i.test(ua))) return "tablet";
  if (/mobi|iphone|ipod|android|windows phone|opera mini|fban|fbav|instagram/i.test(ua)) return "mobile";
  return "desktop";
}

const SEARCH_AND_SOCIAL: Array<[RegExp, string]> = [
  [/(^|\.)instagram\.com$/, "Instagram"],
  [/(^|\.)(facebook|fb)\.com$|(^|\.)fb\.me$|(^|\.)messenger\.com$/, "Facebook"],
  [/(^|\.)google\.[a-z.]+$/, "Google"],
  [/(^|\.)bing\.com$/, "Bing"],
  [/(^|\.)duckduckgo\.com$/, "DuckDuckGo"],
  [/(^|\.)ecosia\.org$/, "Ecosia"],
  [/(^|\.)tiktok\.com$/, "TikTok"],
  [/(^|\.)(youtube\.com|youtu\.be)$/, "YouTube"],
  [/(^|\.)pinterest\.[a-z.]+$/, "Pinterest"],
  [/(^|\.)(twitter\.com|x\.com|t\.co)$/, "X"],
  [/(^|\.)linkedin\.com$|(^|\.)lnkd\.in$/, "LinkedIn"],
  [/(^|\.)(snapchat\.com)$/, "Snapchat"],
  [/(^|\.)(mail\.google\.com|outlook\.live\.com|mail\.yahoo\.com)$/, "Email"],
];

/** Lowercase hostname without www, or null when it is empty, invalid or the shop itself. */
export function cleanHost(value: unknown): string | null {
  if (typeof value !== "string") return null;
  let host = value.trim().toLowerCase();
  if (!host || host.length > 120) return null;
  try {
    if (host.includes("/") || host.includes(":")) host = new URL(host.includes("://") ? host : `https://${host}`).hostname;
  } catch {
    return null;
  }
  host = host.replace(/^www\./, "");
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(host)) return null;
  if (host === "rense.se" || host.endsWith(".rense.se") || host.endsWith(".vercel.app")) return null;
  return host;
}

function cleanLabel(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const v = value
    .trim()
    .replace(/[^\p{L}\p{N} _.:|+\-/]/gu, "")
    .slice(0, max);
  return v || null;
}

export type SourceInput = { refHost?: unknown; utmSource?: unknown; utmCampaign?: unknown; fbclid?: unknown };

/** Traffic source label. A Meta click id means Meta ads. A utm_source wins over the referrer. */
export function classifySource(input: SourceInput): { source: string; campaign: string | null } {
  const campaign = cleanLabel(input.utmCampaign, 80);
  if (input.fbclid === true) return { source: "Meta ads", campaign };
  const utm = cleanLabel(input.utmSource, 40);
  if (utm) {
    const lower = utm.toLowerCase();
    if (["fb", "facebook", "ig", "instagram", "meta"].includes(lower)) {
      return { source: "Meta ads", campaign };
    }
    return { source: lower, campaign };
  }
  const host = cleanHost(input.refHost);
  if (!host) return { source: "Direct", campaign };
  for (const [pattern, label] of SEARCH_AND_SOCIAL) if (pattern.test(host)) return { source: label, campaign };
  return { source: host, campaign };
}

/** Pathname only: no query, no hash, max 120 chars. Returns null when it is not a usable path. */
export function cleanPath(value: unknown): string | null {
  if (typeof value !== "string") return null;
  let p = value.trim().split("?")[0].split("#")[0];
  if (!p.startsWith("/") || p.startsWith("//")) return null;
  p = p.slice(0, 120).replace(/[^A-Za-z0-9/_\-.~%]/g, "");
  if (p.length > 1) p = p.replace(/\/+$/, "");
  if (!p.startsWith("/")) return null;
  return p;
}

export type StatInput = {
  kind: StatKind;
  path: string;
  landing: string;
  entry: boolean;
  source: string;
  campaign: string | null;
  refId: string | null;
  test: boolean;
};

/** Validates the raw ingest payload. Throws on anything that is not one of the known shapes. */
export function readStatInput(raw: unknown): StatInput {
  if (!raw || typeof raw !== "object") throw new Error("bad");
  const r = raw as Record<string, unknown>;
  const kind = r.kind;
  if (typeof kind !== "string" || !(STAT_KINDS as readonly string[]).includes(kind)) throw new Error("bad");
  const path = cleanPath(r.path);
  if (!path || path.startsWith("/dispatch")) throw new Error("bad");
  const landing = cleanPath(r.landing) ?? path;
  const { source, campaign } = classifySource({
    refHost: r.ref,
    utmSource: r.utmSource,
    utmCampaign: r.utmCampaign,
    fbclid: r.fbclid === true,
  });
  let refId: string | null = null;
  if (kind === "purchase") {
    const id = typeof r.refId === "string" ? r.refId.trim() : "";
    if (!/^[A-Za-z0-9_]{8,200}$/.test(id)) throw new Error("bad");
    refId = id;
  }
  return {
    kind: kind as StatKind,
    path,
    landing,
    entry: kind === "pageview" && r.entry === true,
    source,
    campaign,
    refId,
    test: r.test === true,
  };
}
