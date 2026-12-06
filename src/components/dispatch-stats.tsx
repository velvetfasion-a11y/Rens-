import { useEffect, useState } from "react";
import { getDispatchStats } from "@/lib/stats";
import type { CountRow, StatsRange, StatsResult } from "@/lib/stats/types";

const RANGES: Array<{ id: StatsRange; label: string }> = [
  { id: "today", label: "Today" },
  { id: "7d", label: "7 days" },
  { id: "30d", label: "30 days" },
  { id: "all", label: "All" },
];

const nf = new Intl.NumberFormat("sv-SE");
const kr = (n: number) => `${nf.format(n)} kr`;

function Card({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`border border-wine/15 bg-white/60 p-5 sm:p-6 ${className}`}>
      <h2 className="font-sans text-[11px] tracking-label text-wine uppercase">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Kpi({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="border border-wine/15 bg-white/60 p-4 sm:p-5">
      <p className="font-sans text-[11px] tracking-label text-mute uppercase">{label}</p>
      <p className="mt-2 font-serif text-[2.1rem] leading-none font-light lining-nums text-wine sm:text-4xl">{value}</p>
      {note ? <p className="mt-2 text-xs text-mute">{note}</p> : null}
    </div>
  );
}

function Bars({ rows, empty = "No data yet." }: { rows: CountRow[]; empty?: string }) {
  if (rows.length === 0) return <p className="text-sm text-mute">{empty}</p>;
  const total = rows.reduce((sum, r) => sum + r.visits, 0) || 1;
  const max = Math.max(...rows.map((r) => r.visits), 1);
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.label}>
          <div className="flex items-baseline justify-between gap-3 text-sm text-ink">
            <span className="min-w-0 truncate">{r.label}</span>
            <span className="shrink-0 tabular-nums text-mute">
              {nf.format(r.visits)} · {Math.round((r.visits / total) * 100)}%
            </span>
          </div>
          <div className="mt-1.5 h-1 bg-wine/10">
            <div className="h-1 bg-wine" style={{ width: `${Math.max(4, (r.visits / max) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function Trend({ data }: { data: StatsResult["trend"] }) {
  const pts = data.points;
  if (pts.length === 0 || pts.every((p) => p.views === 0)) return <p className="text-sm text-mute">No visits in this period yet.</p>;
  const max = Math.max(...pts.map((p) => p.views), 1);
  const W = 600;
  const H = 160;
  const gap = pts.length > 40 ? 1 : 3;
  const bw = Math.max(1, (W - gap * (pts.length - 1)) / pts.length);
  const tick = (label: string) => (data.unit === "hour" ? `${label}:00` : label.slice(5));
  const every = Math.max(1, Math.ceil(pts.length / 6));
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H + 22}`} className="w-full" role="img" aria-label="Page views per period">
        {pts.map((p, i) => {
          const h = (p.views / max) * H;
          const hv = (p.visitors / max) * H;
          const x = i * (bw + gap);
          return (
            <g key={p.label}>
              <rect x={x} y={H - h} width={bw} height={Math.max(h, p.views ? 1.5 : 0)} fill="#5a2c33" opacity={0.25} />
              <rect x={x} y={H - hv} width={bw} height={Math.max(hv, p.visitors ? 1.5 : 0)} fill="#5a2c33" />
              {i % every === 0 ? (
                <text x={x + bw / 2} y={H + 16} textAnchor="middle" fontSize="11" fill="#6b6258">
                  {tick(p.label)}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
      <p className="mt-2 flex gap-4 text-xs text-mute">
        <span className="inline-flex items-center gap-1.5">
          <i className="inline-block h-2 w-2 bg-wine" /> Visitors
        </span>
        <span className="inline-flex items-center gap-1.5">
          <i className="inline-block h-2 w-2 bg-wine/25" /> Page views
        </span>
      </p>
    </div>
  );
}

function Funnel({ steps }: { steps: StatsResult["funnel"] }) {
  const top = steps[0]?.visitors ?? 0;
  return (
    <ol className="space-y-4">
      {steps.map((s, i) => {
        const prev = i === 0 ? null : steps[i - 1].visitors;
        const ofTop = top > 0 ? Math.round((s.visitors / top) * 100) : 0;
        const step = prev && prev > 0 ? Math.round((s.visitors / prev) * 100) : null;
        return (
          <li key={s.key}>
            <div className="flex items-baseline justify-between gap-3 text-sm text-ink">
              <span>{s.label}</span>
              <span className="shrink-0 tabular-nums text-mute">
                {nf.format(s.visitors)} · {ofTop}%{step !== null ? ` · ${step}% of previous` : ""}
              </span>
            </div>
            <div className="mt-1.5 h-2 bg-wine/10">
              <div className="h-2 bg-wine" style={{ width: `${s.visitors > 0 ? Math.max(2, ofTop) : 0}%` }} />
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function DispatchStats({ code }: { code: string }) {
  const [range, setRange] = useState<StatsRange>("7d");
  const [data, setData] = useState<StatsResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    getDispatchStats({ data: { key: code, range } })
      .then((next) => alive && setData(next))
      .catch((err: unknown) => alive && setError(err instanceof Error ? err.message : "The stats could not be loaded."))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [code, range]);

  const k = data?.kpis;
  const since = data?.trackingSince
    ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Europe/Stockholm" }).format(new Date(data.trackingSince))
    : null;

  return (
    <div className="mt-8 text-ink">
      <div role="tablist" aria-label="Period" className="flex gap-1 overflow-x-auto">
        {RANGES.map((r) => (
          <button
            key={r.id}
            type="button"
            role="tab"
            aria-selected={range === r.id}
            onClick={() => setRange(r.id)}
            className={`press h-10 shrink-0 border px-4 text-sm ${
              range === r.id ? "border-wine bg-wine text-ivory" : "border-wine/30 text-wine"
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>

      {error ? <p className="mt-6 text-sm text-wine">{error}</p> : null}
      {data?.storage === "unavailable" ? (
        <p className="mt-6 border border-wine/30 p-4 text-sm text-wine">
          Stats storage is not connected, so nothing can be counted yet. The shop database (DATABASE_URL) must be set on the server.
        </p>
      ) : null}

      {data && k && data.storage === "ok" ? (
        <div className={`mt-6 space-y-4 transition-opacity ${loading ? "opacity-50" : ""}`}>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Kpi label="Visitors" value={nf.format(k.visitors)} note="Unique people" />
            <Kpi label="Visits" value={nf.format(k.visits)} note="Sessions" />
            <Kpi label="Page views" value={nf.format(k.pageViews)} />
            <Kpi label="Orders" value={k.orders === null ? "–" : nf.format(k.orders)} note="Real paid orders" />
            <Kpi label="Revenue" value={k.revenue === null ? "–" : kr(k.revenue)} note="Incl. delivery" />
            <Kpi label="Avg. order" value={k.averageOrder === null ? "–" : kr(k.averageOrder)} />
          </div>
          <Kpi
            label="Conversion rate"
            value={k.conversion === null ? "–" : `${String(k.conversion).replace(".", ",")}%`}
            note={`Orders divided by visits (${nf.format(k.visits)})`}
          />

          {data.tips.length > 0 ? (
            <Card title="What to do next">
              <ul className="space-y-3">
                {data.tips.map((tip) => (
                  <li key={tip} className="flex gap-3 font-serif text-lg leading-snug text-ink">
                    <span aria-hidden className="mt-2.5 h-1.5 w-1.5 shrink-0 bg-wine" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}

          <Card title={data.trend.unit === "hour" ? "Today, by hour" : "Per day"}>
            <Trend data={data.trend} />
          </Card>

          <Card title="From shop visit to purchase">
            <Funnel steps={data.funnel} />
            <p className="mt-4 text-xs text-mute">
              Unique visitors per step. Purchases are only counted when they match a real paid order.
            </p>
          </Card>

          <div className="grid gap-4 sm:grid-cols-2">
            <Card title="Where visitors come from">
              <Bars rows={data.sources} />
            </Card>
            <Card title="Campaigns">
              <Bars rows={data.campaigns} empty="No campaign tags yet. Add utm_campaign to ad links." />
            </Card>
            <Card title="Devices">
              <Bars rows={data.devices} />
            </Card>
            <Card title="Countries">
              <Bars rows={data.countries} empty="No country data yet." />
            </Card>
          </div>
          <Card title="Top landing pages">
            <Bars rows={data.landing} />
          </Card>

          <p className="pb-4 text-xs leading-relaxed text-mute">
            Counted by this site itself: no cookies, no IP addresses saved, bots left out.
            {since ? ` Counting started ${since}, so earlier visits are not included.` : " Counting starts with the first visit."}
          </p>
        </div>
      ) : null}
      {!data && !error ? <p className="mt-8 text-sm text-mute">Loading</p> : null}
    </div>
  );
}
