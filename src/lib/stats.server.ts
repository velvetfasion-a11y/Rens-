import { createHmac } from "node:crypto";
import { bareDb } from "@/lib/stats/db-handle";
import { deviceFromUa, isBot, type StatInput } from "@/lib/stats/classify";
import { buildTips } from "@/lib/stats/tips";
import type { CountRow, StatsRange, StatsResult } from "@/lib/stats/types";

const TZ = "Europe/Stockholm";

/* ---------- ingest ---------- */

/** Per-instance limits. Cheap, and enough to stop one client or a script from flooding the table. */
const PER_VISITOR_PER_MINUTE = 90;
const GLOBAL_PER_MINUTE = 4000;
const buckets = new Map<string, { n: number; reset: number }>();
let globalBucket = { n: 0, reset: 0 };

function allow(key: string, now = Date.now()): boolean {
  if (now > globalBucket.reset) globalBucket = { n: 0, reset: now + 60_000 };
  if (++globalBucket.n > GLOBAL_PER_MINUTE) return false;
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (now > v.reset) buckets.delete(k);
    if (buckets.size > 5000) buckets.clear();
  }
  const b = buckets.get(key);
  if (!b || now > b.reset) {
    buckets.set(key, { n: 1, reset: now + 60_000 });
    return true;
  }
  return ++b.n <= PER_VISITOR_PER_MINUTE;
}

function stockholmDay(now = new Date()): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/**
 * Daily-rotating anonymous visitor id. The IP and user agent only exist in memory for this one hash.
 * The key changes every day, so nothing links a person across days, and nothing readable is stored.
 */
export function visitorHash(ip: string, userAgent: string, day = stockholmDay()): string {
  const secret = process.env.STATS_SALT?.trim() || process.env.DISPATCH_KEY?.trim() || "rense-stats";
  return createHmac("sha256", `${secret}:${day}`).update(`${ip}|${userAgent}`).digest("hex").slice(0, 20);
}

function clientIp(headers: Headers): string {
  const fwd = headers.get("x-vercel-forwarded-for") ?? headers.get("x-real-ip") ?? headers.get("x-forwarded-for") ?? "";
  return fwd.split(",")[0]?.trim() || "unknown";
}

export type IngestResult = { ok: boolean; stored: boolean; reason?: string };

export async function recordEvent(headers: Headers, input: StatInput): Promise<IngestResult> {
  const ua = headers.get("user-agent") ?? "";
  if (isBot(ua)) return { ok: true, stored: false, reason: "bot" };
  const visitor = visitorHash(clientIp(headers), ua);
  if (!allow(visitor)) return { ok: false, stored: false, reason: "rate" };

  const countryRaw = headers.get("x-vercel-ip-country")?.trim().toUpperCase() ?? "";
  const country = /^[A-Z]{2}$/.test(countryRaw) ? countryRaw : null;
  const device = deviceFromUa(ua);

  let sql;
  try {
    sql = await bareDb();
  } catch (err) {
    console.error("[stats] storage unavailable", err);
    return { ok: true, stored: false, reason: "storage" };
  }
  try {
    if (input.kind === "purchase") {
      // Only count a purchase that matches a real, paid order in the database.
      const found = await sql`select 1 as ok from orders where id = ${input.refId} limit 1`;
      if (found.length === 0) return { ok: true, stored: false, reason: "no-order" };
    }
    await sql`
      insert into stats_events (kind, visitor, path, landing, is_entry, source, campaign, device, country, ref_id, is_test)
      values (${input.kind}, ${visitor}, ${input.path}, ${input.landing}, ${input.entry}, ${input.source},
        ${input.campaign}, ${device}, ${country}, ${input.refId}, ${input.test})
      on conflict do nothing
    `;
    return { ok: true, stored: true };
  } catch (err) {
    console.error("[stats] insert failed", err);
    return { ok: true, stored: false, reason: "storage" };
  }
}

/* ---------- dashboard ---------- */

type Row = Record<string, unknown>;

async function rows(sql: Awaited<ReturnType<typeof bareDb>>, text: string, params: unknown[] = []): Promise<Row[]> {
  return sql.query<Row>(text, params);
}

function counts(list: Row[], keep = 8): CountRow[] {
  return list.slice(0, keep).map((r) => ({ label: String(r.label), visits: Number(r.visits) }));
}

const DAYS_BACK: Record<Exclude<StatsRange, "all">, number> = { today: 0, "7d": 6, "30d": 29 };

export async function getStats(range: StatsRange): Promise<StatsResult> {
  const empty: StatsResult = {
    range,
    storage: "unavailable",
    trackingSince: null,
    kpis: { visitors: 0, visits: 0, pageViews: 0, orders: null, revenue: null, averageOrder: null, conversion: null, trackedPurchases: 0 },
    trend: { unit: range === "today" ? "hour" : "day", points: [] },
    sources: [],
    campaigns: [],
    devices: [],
    countries: [],
    landing: [],
    funnel: [],
    tips: [],
  };
  let sql;
  try {
    sql = await bareDb();
    await sql.query("select 1 from stats_events limit 1");
  } catch (err) {
    console.error("[stats] dashboard storage unavailable", err);
    return empty;
  }

  // Test events (marked with ?stats_test=1) are only kept for a day.
  await sql.query("delete from stats_events where is_test and ts < now() - interval '1 day'").catch(() => undefined);

  const first = (await rows(sql, "select min(ts)::text as first from stats_events where not is_test"))[0];
  const trackingSince = first?.first ? String(first.first) : null;

  let since: string;
  if (range === "all") {
    since = trackingSince ?? (await rows(sql, "select now()::text as s"))[0].s as string;
  } else {
    since = (
      await rows(
        sql,
        `select ((date_trunc('day', now() at time zone '${TZ}') - make_interval(days => $1::int)) at time zone '${TZ}')::text as s`,
        [DAYS_BACK[range]],
      )
    )[0].s as string;
  }

  const unit = range === "today" ? "hour" : "day";
  const where = "ts >= $1::timestamptz and not is_test";
  const entry = `${where} and kind = 'pageview' and is_entry`;

  const [totals, trend, sources, campaigns, devices, countries, landing, funnel, orders, purchases] = await Promise.all([
    rows(
      sql,
      `select count(*) filter (where kind='pageview') as views,
        count(distinct visitor) filter (where kind='pageview') as visitors,
        count(*) filter (where kind='pageview' and is_entry) as visits
       from stats_events where ${where}`,
      [since],
    ),
    rows(
      sql,
      `with b as (
         select generate_series(
           date_trunc('${unit}', $1::timestamptz at time zone '${TZ}'),
           date_trunc('${unit}', now() at time zone '${TZ}'),
           interval '1 ${unit}') as d)
       select to_char(b.d, '${unit === "hour" ? "HH24" : "YYYY-MM-DD"}') as label,
         count(e.id) as views,
         count(distinct e.visitor) as visitors
       from b left join stats_events e
         on date_trunc('${unit}', e.ts at time zone '${TZ}') = b.d
        and e.kind = 'pageview' and not e.is_test and e.ts >= $1::timestamptz
       group by b.d order by b.d`,
      [since],
    ),
    rows(sql, `select source as label, count(*) as visits from stats_events where ${entry} and source is not null group by 1 order by 2 desc, 1 limit 8`, [since]),
    rows(sql, `select campaign as label, count(*) as visits from stats_events where ${entry} and campaign is not null group by 1 order by 2 desc, 1 limit 8`, [since]),
    rows(sql, `select device as label, count(*) as visits from stats_events where ${entry} and device is not null group by 1 order by 2 desc, 1`, [since]),
    rows(sql, `select country as label, count(*) as visits from stats_events where ${entry} and country is not null group by 1 order by 2 desc, 1 limit 8`, [since]),
    rows(sql, `select landing as label, count(*) as visits from stats_events where ${entry} and landing is not null group by 1 order by 2 desc, 1 limit 8`, [since]),
    rows(sql, `select kind, count(distinct visitor) as visitors from stats_events where ${where} group by kind`, [since]),
    rows(sql, "select count(*) as n, coalesce(sum(total_kr), 0) as revenue from orders where created_at >= $1::timestamptz", [since]).catch(() => null),
    rows(sql, `select count(distinct ref_id) as n from stats_events where ${where} and kind = 'purchase'`, [since]),
  ]);

  const t = totals[0] ?? {};
  const visits = Number(t.visits ?? 0);
  const byKind = new Map(funnel.map((r) => [String(r.kind), Number(r.visitors)]));
  const orderCount = orders ? Number(orders[0]?.n ?? 0) : null;
  const revenue = orders ? Number(orders[0]?.revenue ?? 0) : null;
  const trackedPurchases = Number(purchases[0]?.n ?? 0);

  const result: StatsResult = {
    range,
    storage: "ok",
    trackingSince,
    kpis: {
      visitors: Number(t.visitors ?? 0),
      visits,
      pageViews: Number(t.views ?? 0),
      orders: orderCount,
      revenue,
      averageOrder: orderCount && revenue !== null ? Math.round(revenue / orderCount) : null,
      conversion: orderCount !== null && visits > 0 ? Math.round((orderCount / visits) * 1000) / 10 : null,
      trackedPurchases,
    },
    trend: {
      unit,
      points: trend.map((r) => ({ label: String(r.label), views: Number(r.views), visitors: Number(r.visitors) })),
    },
    sources: counts(sources),
    campaigns: counts(campaigns),
    devices: counts(devices),
    countries: counts(countries),
    landing: counts(landing),
    funnel: [
      { key: "visitors", label: "Visitors", visitors: byKind.get("pageview") ?? 0 },
      { key: "product", label: "Viewed the journal", visitors: byKind.get("view_product") ?? 0 },
      { key: "bag", label: "Added to bag", visitors: byKind.get("add_to_bag") ?? 0 },
      { key: "checkout", label: "Started checkout", visitors: byKind.get("begin_checkout") ?? 0 },
      { key: "purchase", label: "Purchased", visitors: byKind.get("purchase") ?? 0 },
    ],
    tips: [],
  };
  result.tips = buildTips(result);
  return result;
}
