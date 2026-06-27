# Positio — Operations

Day-to-day running of Positio. `C` below is shorthand for
`docker compose -f infra/docker-compose.yml`.

## Is the data fresh?

```bash
$C exec pipeline positio healthcheck         # row counts
# Latest report date seen by the web layer:
curl -s http://localhost:3000/api/health | jq .
# Inspect ingestion jobs (admin):
curl -s -H "x-admin-secret: $ADMIN_SECRET" http://localhost:3000/api/admin/ingestion-runs | jq .
```

A healthy weekly cadence shows a fresh `run-weekly` row in `ingestion_runs` each
Friday/Saturday with `status=success`.

## Re-run a job

```bash
$C exec pipeline positio run-weekly            # full weekly (real)
$C exec pipeline positio run-weekly --mock     # demo data
$C exec pipeline positio compute               # recompute indicators/regimes
$C exec pipeline positio generate-narratives   # regenerate text
```

All jobs are idempotent (upsert on natural keys): re-running for the same report
date updates rather than duplicates.

## Read ingestion_runs

```sql
SELECT job_name, status, mode, source_report_date, rows_inserted, rows_updated,
       started_at, finished_at, error_message
FROM ingestion_runs ORDER BY started_at DESC LIMIT 20;
```

`rows_inserted` should be > 0 only when a genuinely new report date arrives;
otherwise expect `rows_updated`.

## Restore a backup

```bash
scripts/restore-db.sh backups/positio-YYYYmmdd-HHMMSS.sql.gz
```

## Add a market

1. Add the market to `web/lib/constants/markets.ts` **and**
   `pipeline/positio_pipeline/markets.py` (keep them in sync).
2. `$C exec pipeline positio db seed-markets`
3. Ingest + compute + generate-narratives (or `run-weekly`).
4. The radar, screener and `/fr/cot/<slug>` pick it up automatically.

## Switch mock → CFTC (Phase 1 → 2)

1. In `.env`: `CFTC_USE_PUBLIC_API=true` (optionally set `CFTC_APP_TOKEN`).
2. Backfill history, then compute:
   ```bash
   $C exec pipeline positio ingest-cot-history
   $C exec pipeline positio compute
   $C exec pipeline positio generate-narratives
   ```
3. Set the web `DATA_SOURCE=db` once the Postgres repository is enabled
   (Phase 2). Until then the web serves the mock engine.
4. Install the weekly cron (see DEPLOYMENT §8).

## Switch CFTC → CFTC+prices (Phase 2 → 3)

1. In `.env`: `PRICE_PROVIDER=mock` (or `databento` with `DATABENTO_API_KEY`),
   `ENABLE_PRICE_PROVIDER=true`.
2. Ingest prices and recompute:
   ```bash
   $C exec pipeline positio ingest-prices
   $C exec pipeline positio compute
   ```
3. `price_data_status` flips to `available`; the price/COT alignment leaves the
   `incomplete` state, and Price vs Positioning renders the price line.
4. Add the daily price cron (see DEPLOYMENT §8).

## Activate a price provider

`PRICE_PROVIDER` selects the implementation in
`pipeline/positio_pipeline/price_client.py`:
- `none` — no prices (alignment stays `incomplete`, honest).
- `mock` — deterministic synthetic EOD (good for demo/dev).
- `databento` — real EOD; implement the documented hook with your API key.

## Troubleshooting

- **Web up, no data:** ensure `db migrate` + `seed-markets` + an ingest ran.
- **CFTC errors:** Socrata rate limits — set `CFTC_APP_TOKEN`; the job skips and
  logs per-market failures without aborting the run.
- **Stale data:** check the cron logs (`/var/log/positio-weekly.log`) and the
  latest `ingestion_runs` row.
