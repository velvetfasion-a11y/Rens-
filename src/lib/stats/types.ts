export type StatsRange = "today" | "7d" | "30d" | "all";

export type CountRow = { label: string; visits: number };

export type FunnelStep = { key: string; label: string; visitors: number };

export type StatsResult = {
  range: StatsRange;
  /** True when tracking storage is working. */
  storage: "ok" | "unavailable";
  trackingSince: string | null;
  kpis: {
    visitors: number;
    visits: number;
    pageViews: number;
    orders: number | null;
    revenue: number | null;
    averageOrder: number | null;
    /** Orders divided by visits, in percent. */
    conversion: number | null;
    trackedPurchases: number;
  };
  trend: { unit: "hour" | "day"; points: Array<{ label: string; views: number; visitors: number }> };
  sources: CountRow[];
  campaigns: CountRow[];
  devices: CountRow[];
  countries: CountRow[];
  landing: CountRow[];
  funnel: FunnelStep[];
  tips: string[];
};
