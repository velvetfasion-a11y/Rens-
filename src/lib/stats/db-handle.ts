import type { Sql } from "@/lib/db";
// Applies the stats migration idempotently the first time a server instance touches it.
// The deploy-time migrator normally has done this already; this keeps stats working if it was skipped.
import statsMigration from "../../../migrations/0005_stats.sql?raw";

const g = globalThis as typeof globalThis & { __statsSchema__?: Promise<void> };

export async function bareDb(): Promise<Sql> {
  const { getSql, dbSource } = await import("@/lib/db");
  const sql = await getSql();
  // The embedded dev database applies migrations/ itself at startup.
  if (dbSource === "pglite") return sql;
  g.__statsSchema__ ??= sql
    .query(statsMigration)
    .then(() => undefined)
    .catch((err) => {
      g.__statsSchema__ = undefined;
      throw err;
    });
  await g.__statsSchema__;
  return sql;
}
