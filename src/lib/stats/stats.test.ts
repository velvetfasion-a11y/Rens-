import assert from "node:assert/strict";
import { test } from "node:test";
import { classifySource, cleanPath, deviceFromUa, isBot, readStatInput } from "./classify.ts";
import { buildTips } from "./tips.ts";

const IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";
const DESKTOP =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

test("bots are filtered, people are not", () => {
  assert.equal(isBot(""), true);
  assert.equal(isBot("curl/8.0"), true);
  assert.equal(isBot("Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"), true);
  assert.equal(isBot("facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)"), true);
  assert.equal(isBot(IPHONE), false);
  assert.equal(isBot(DESKTOP), false);
  assert.equal(isBot(IPHONE + " [FBAN/FBIOS;FBAV/450.0]"), false);
});

test("device", () => {
  assert.equal(deviceFromUa(IPHONE), "mobile");
  assert.equal(deviceFromUa(DESKTOP), "desktop");
  assert.equal(deviceFromUa("Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15"), "tablet");
});

test("source", () => {
  assert.deepEqual(classifySource({ fbclid: true, refHost: "l.facebook.com" }).source, "Meta ads");
  assert.equal(classifySource({ refHost: "l.instagram.com" }).source, "Instagram");
  assert.equal(classifySource({ refHost: "www.google.se" }).source, "Google");
  assert.equal(classifySource({ refHost: "www.rense.se" }).source, "Direct");
  assert.equal(classifySource({}).source, "Direct");
  assert.deepEqual(classifySource({ utmSource: "FB", utmCampaign: "Journal <b>" }), {
    source: "Meta ads",
    campaign: "Journal b",
  });
  assert.equal(classifySource({ refHost: "example.org" }).source, "example.org");
});

test("paths", () => {
  assert.equal(cleanPath("/product/?a=1#x"), "/product");
  assert.equal(cleanPath("//evil.com"), null);
  assert.equal(cleanPath("https://x.com"), null);
  assert.equal(cleanPath("/"), "/");
});

test("input validation", () => {
  assert.throws(() => readStatInput({ kind: "nope", path: "/" }));
  assert.throws(() => readStatInput({ kind: "pageview", path: "/dispatch" }));
  assert.throws(() => readStatInput({ kind: "purchase", path: "/order/complete" }));
  const ok = readStatInput({ kind: "purchase", path: "/order/complete", refId: "cs_live_abcdef123456" });
  assert.equal(ok.refId, "cs_live_abcdef123456");
  assert.equal(readStatInput({ kind: "pageview", path: "/", entry: true, test: true }).test, true);
});

test("tips", () => {
  const base = {
    kpis: { visitors: 40, visits: 50, pageViews: 80, orders: 0, revenue: 0, averageOrder: null, conversion: 0, trackedPurchases: 0 },
    sources: [{ label: "Meta ads", visits: 45 }],
    campaigns: [],
    devices: [{ label: "mobile", visits: 40 }],
    countries: [{ label: "SE", visits: 50 }],
    funnel: [
      { key: "visitors", label: "Visitors", visitors: 40 },
      { key: "product", label: "Product", visitors: 10 },
      { key: "bag", label: "Bag", visitors: 5 },
      { key: "checkout", label: "Checkout", visitors: 5 },
      { key: "purchase", label: "Purchase", visitors: 1 },
    ],
  };
  const tips = buildTips(base);
  assert.ok(tips.some((t) => t.includes("phone")));
  assert.ok(tips.length <= 5);
  assert.ok(buildTips({ ...base, kpis: { ...base.kpis, visits: 0 } })[0].includes("No visits"));
});
