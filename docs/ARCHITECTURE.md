# Positio — Architecture

## Overview

```
                ┌──────────────┐      ┌────────────────────┐
   CFTC Socrata │   pipeline   │      │        web         │  Next.js App Router
   (Phase 2)───▶│  (Python CLI)│─────▶│  (TypeScript/React)│──▶ users
   Prices ─────▶│              │  DB  │                    │
   (Phase 3)    └──────┬───────┘      └─────────┬──────────┘
                       │  writes               │ reads (Phase 2+)
                       ▼                        ▼
                 ┌───────────────── PostgreSQL ─────────────────┐
                 │ markets, cot_observations, price_series,     │
                 │ cot_indicators, cot_flow_analysis,           │
                 │ cot_regimes, market_narratives, ...          │
                 └──────────────────────────────────────────────┘
```

## Web (`/web`)

- **Next.js 14 App Router**, TypeScript strict, Tailwind, shadcn-style UI,
  Recharts, Lucide.
- **Business logic** lives in `lib/cot` (pure functions): `flow.ts` (Price
  First classifiers), `indicators.ts`, `regimes.ts`, `narrative.ts`,
  `special-reads.ts`, `mock.ts` (deterministic engine), `derived.ts`.
- **Data-access layer** `lib/db/index.ts` exposes a `Repository` interface.
  Phase 1 serves the mock engine; Phase 2 adds a Postgres-backed implementation
  behind `DATA_SOURCE=db` without touching the API or UI.
- **UI** is split: `lib` (logic) is separate from `components` (presentation).
  Components are small and reusable; loading/empty/error states are handled.
- **API routes** under `app/api` validate inputs (zod), return typed JSON, and
  never leak stack traces in production.

The web app is **self-contained in Phase 1**: it renders from the mock engine,
so `npm run dev` works with no database and no API key.

## Pipeline (`/pipeline`)

- **Python package** `positio_pipeline`, installed as the `positio` CLI.
- **Pure logic** modules mirror `web/lib/cot` one-to-one and are unit-tested
  with no third-party dependencies.
- **`analysis.py`** turns an observation history into indicators, flow analysis,
  regime and narrative — the same methodology that drives the web demo.
- **`database.py`** (psycopg 3) owns the schema and idempotent upserts.
- **`cftc_client.py`** (Phase 2) reads the CFTC Socrata public API.
- **`price_client.py`** (Phase 3) is a pluggable provider: `none` / `mock` /
  `databento`.

## Data flow (weekly)

`ingest` (mock or CFTC) → `compute` (indicators + flow + regimes) →
`generate-narratives` → `ingestion_runs` recorded. `run-weekly` orchestrates all
of it idempotently (upsert on natural keys).

## Parity contract

The TypeScript and Python implementations of the methodology must stay in sync.
Both have unit tests covering the same cases (bullish ratio, zero-line/50 %
status, flow decomposition, alignment classification). When changing a
classifier, change both and their tests.

## Deployment

Docker Compose: `postgres`, `web` (standalone Next.js), `pipeline` (CLI kept
alive for exec/cron), optional `caddy` reverse proxy. See
[`DEPLOYMENT.md`](DEPLOYMENT.md).
