import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { readStatInput } from "@/lib/stats/classify";
import type { StatsRange } from "@/lib/stats/types";

/** Public ingest. Validated, rate limited, bots dropped. Never throws, so tracking cannot break the shop. */
export const trackStatsEvent = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => {
    try {
      return { event: readStatInput(input) };
    } catch {
      return { event: null };
    }
  })
  .handler(async ({ data }) => {
    if (!data.event) return { ok: false, stored: false, reason: "invalid" };
    try {
      const { recordEvent } = await import("@/lib/stats.server");
      return await recordEvent(getRequest().headers, data.event);
    } catch (err) {
      console.error("[stats] ingest failed", err);
      return { ok: false, stored: false, reason: "error" };
    }
  });

function readRange(value: unknown): StatsRange {
  return value === "today" || value === "7d" || value === "30d" || value === "all" ? value : "7d";
}

/** Dashboard data. Protected by the same code as the rest of /dispatch. */
export const getDispatchStats = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => {
    if (!input || typeof input !== "object") throw new Error("Enter the code.");
    const raw = input as { key?: unknown; range?: unknown };
    const key = String(raw.key ?? "").trim();
    if (!key) throw new Error("Enter the code.");
    return { key, range: readRange(raw.range) };
  })
  .handler(async ({ data }) => {
    const { assertDispatchKey } = await import("@/lib/dispatch.server");
    assertDispatchKey(data.key);
    const { getStats } = await import("@/lib/stats.server");
    return getStats(data.range);
  });
