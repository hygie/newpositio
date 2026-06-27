# Positio — Roadmap

The project is built to evolve cleanly from a free MVP to a Pro product. Each
phase keeps the foundations of the next.

## Phase 1 — Free MVP / premium demo  ✅ (this release)

Goal: validate the product, design and logic.

- Full Next.js app (homepage, radar, market sheets, screener, method, waitlist).
- Deterministic, credible mock data engine — no DB, no API key required.
- Price First methodology fully implemented (web + pipeline), unit-tested.
- PostgreSQL schema, Python pipeline, Docker, deployment docs.

No dependency on any paid API.

## Phase 2 — Real free CFTC

Goal: replace mocks with real COT data.

- CFTC Socrata ingestion: `ingest-cot-history`, `ingest-cot-latest`.
- Market mapping, `cot_observations` storage, idempotent upserts.
- Percentiles, weekly changes, regimes, real narratives, `ingestion_runs`.
- Weekly cron; web `DATA_SOURCE=db` Postgres repository.

## Phase 3 — Futures prices / Price vs Positioning

Goal: enrich the COT read with price.

- Abstract `price_provider` (none / mock / databento), EOD ingestion,
  `price_series`, `price_data_status`.
- Price vs Positioning, divergence, confirmation / non-confirmation, warnings
  when price is unavailable.

## Phase 4 — Pro

Goal: a commercialisable offer (scaffolded now, disabled by feature flags).

- Accounts, auth, free/pro separation, watchlist, regime-change alerts.
- PDF exports, weekly notes, account area, pricing page, Stripe billing.
- Feature flags, future private API.

See [`PRO_PLAN.md`](PRO_PLAN.md).

## Guiding trade-offs

- Legibility over spectacle.
- Prudence over strong conviction.
- Context over signal.
- Sound architecture over a fast feature.
