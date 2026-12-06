import type { StatsResult } from "./types.ts";

type TipInput = Pick<StatsResult, "kpis" | "sources" | "campaigns" | "devices" | "countries" | "funnel">;

function pct(part: number, whole: number) {
  return whole > 0 ? Math.round((part / whole) * 100) : 0;
}

/** Plain-language tips from the numbers. At most five, most useful first. */
export function buildTips(data: TipInput): string[] {
  const tips: string[] = [];
  const { kpis, sources, campaigns, devices, countries, funnel } = data;
  const visits = kpis.visits;

  if (visits === 0) {
    return ["No visits recorded in this period yet. Counting started when this feature went live, so the numbers fill in from now."];
  }

  if (kpis.visitors < 100) {
    tips.push(
      `Still early: only ${kpis.visitors} visitor${kpis.visitors === 1 ? "" : "s"} so far, so percentages swing a lot. Judge the funnel once you pass about 100 visitors.`,
    );
  }

  const [visitorsStep, productStep, bagStep, checkoutStep, buyStep] = funnel;
  if (visitorsStep && productStep && visitorsStep.visitors >= 20) {
    const gone = 100 - pct(productStep.visitors, visitorsStep.visitors);
    if (gone >= 50) {
      tips.push(
        `${gone}% of visitors never scroll to the journal itself. A stronger first screen (price and Add to bag higher up) should help.`,
      );
    }
  }
  if (productStep && bagStep && productStep.visitors >= 20) {
    const gone = 100 - pct(bagStep.visitors, productStep.visitors);
    if (gone >= 90) {
      tips.push(
        `${gone}% of people who look at the journal do not add it to the bag. Photos, reviews from real buyers and a clear offer are the levers here.`,
      );
    }
  }
  if (bagStep && checkoutStep && bagStep.visitors >= 5) {
    const gone = 100 - pct(checkoutStep.visitors, bagStep.visitors);
    if (gone >= 40) tips.push(`${gone}% drop between the bag and checkout. Check that the shipping cost is clear before they open the bag.`);
  }
  if (checkoutStep && buyStep && checkoutStep.visitors >= 5) {
    const gone = 100 - pct(buyStep.visitors, checkoutStep.visitors);
    if (gone >= 40) tips.push(`${gone}% drop at checkout. Try a test purchase yourself and look at what the payment step asks for.`);
  }

  const mobile = devices.find((d) => d.label === "mobile");
  if (mobile && pct(mobile.visits, visits) >= 60) {
    tips.push(`Most visitors (${pct(mobile.visits, visits)}%) are on a phone. Always check changes on a phone first.`);
  }

  const top = sources[0];
  if (top && visits >= 10 && pct(top.visits, visits) >= 60) {
    tips.push(`${pct(top.visits, visits)}% of visits come from ${top.label}. Add a second source so you are not relying on one.`);
  }

  const meta = sources.find((s) => s.label === "Meta ads");
  if (meta && meta.visits >= 5 && campaigns.length === 0) {
    tips.push("Your Meta ad links have no campaign tag. Add utm_campaign to the ad link to see which ad brings buyers.");
  }

  const [firstCountry] = countries;
  if (firstCountry && visits >= 20 && firstCountry.label !== "SE" && pct(firstCountry.visits, visits) >= 40) {
    tips.push(`Many visitors come from ${firstCountry.label}. Check that the shipping and language fit them.`);
  }

  if (kpis.orders !== null && kpis.orders > kpis.trackedPurchases) {
    tips.push(
      `${kpis.orders - kpis.trackedPurchases} order${kpis.orders - kpis.trackedPurchases === 1 ? " was" : "s were"} not seen as a purchase in the funnel (an ad blocker or closed tab). The order and revenue numbers come from real orders, so they are right.`,
    );
  }

  return tips.slice(0, 5);
}
