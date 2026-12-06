-- First-party, privacy-friendly site stats. No cookies, no IP addresses, no user agents stored.
-- `visitor` is a hash that rotates every day, so a person cannot be followed across days.
create table if not exists stats_events (
  id bigserial primary key,
  ts timestamptz not null default now(),
  kind text not null,
  visitor text not null,
  path text not null,
  landing text,
  is_entry boolean not null default false,
  source text,
  campaign text,
  device text,
  country text,
  ref_id text,
  is_test boolean not null default false
);
create index if not exists stats_events_ts_idx on stats_events (ts);
create index if not exists stats_events_kind_ts_idx on stats_events (kind, ts);
create unique index if not exists stats_events_purchase_once on stats_events (ref_id) where kind = 'purchase';
