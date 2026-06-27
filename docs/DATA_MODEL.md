# Positio — Data model

Canonical schema: `infra/postgres/init.sql` (mirrored by
`pipeline/positio_pipeline/database.py`). All times are UTC.

## Tables

### markets
Reference data for each tradable market.
`id` (PK), `slug` (unique), `name`, `family` (fx|index|metal|energy|rates),
`futures_symbol`, `cot_report_type` (TFF|Disaggregated|Legacy),
`cftc_market_code`, `description`, `macro_sensitivity` (text[]),
`interpretation_sense` (direct|inverse), `methodology_notes`, `active`,
timestamps.

### cot_observations
Raw weekly positioning per reporting group.
Key columns: `market_id`, `report_date`, `report_type`, `group_name`,
`long_positions`, `short_positions`, `spread_positions`, `net_position`,
`open_interest`, `source`.
**Unique:** `(market_id, report_date, report_type, group_name)`.
Index: `(market_id, report_date)`, `(report_date)`.

### price_series
EOD futures prices (Phase 3).
`market_id`, `date`, `open/high/low/close`, `volume`, `source`,
`contract_symbol`, `is_continuous`.
**Unique:** `(market_id, date, source, contract_symbol)`.

### cot_indicators
Computed per market per report date.
Net + change, `percentile_52w/156w/260w`, `zscore`, `weeks_in_regime`,
`price_change_4w/12w`, `divergence_flag`, `crowding_score`,
`data_quality_score`, `price_data_status`, plus Price First fields:
`institutional_bullish_ratio(+_change)`, `zero_line_cross`,
`fifty_percent_cross`, `dominant_flow_type`, `price_cot_alignment`.
**Unique:** `(market_id, report_date)`.

### cot_flow_analysis
Per-group flow decomposition (the FlowDecompositionCard source).
Raw longs/shorts/net + 1w/4w changes, `bullish_ratio(+_change_1w)`,
`zero_line_status`, `bullish_ratio_status`, `dominant_flow_type`,
`price_cot_alignment`, the four flow scores + `participation_score`,
`interpretation`.
**Unique:** `(market_id, report_date, group_name)`.

### cot_regimes
Secondary synthesis label.
`regime`, `confidence`, `trapped_side`, `dominant_risk`, `summary`,
`analyst_note`, `data_warnings` (text[]).
**Unique:** `(market_id, report_date)`. Index: `(regime)`.

### market_narratives
Deterministic text blocks: `summary`, `positioning_read`,
`price_positioning_read`, `trapped_read`, `dominant_risk`,
`what_to_watch_next`, `caution_note`.
**Unique:** `(market_id, report_date)`.

### waitlist
`email`, `profile`, `markets`, `message`, `created_at`.

### ingestion_runs
Job audit: `job_name`, `started_at`, `finished_at`, `status`, `mode`, `source`,
`source_report_date`, `rows_fetched/inserted/updated`, `error_message`.

### Phase 4 scaffolding (unused in Phase 1)
`users`, `subscriptions`, `user_watchlists`, `alerts`.

## Temporal logic

- COT reports are weekly, dated to the **Tuesday** they cover, released Friday.
- Indicators are computed against rolling windows of the **composite net series**
  (52 / 156 / 260 weeks).
- Changes are computed at 1-week (current vs previous report) and 4-week
  (current vs report 4 weeks prior) horizons.
- All upserts are **idempotent** on their natural keys, so re-running a job for
  the same report date updates rather than duplicates.

## Composite groups

- FX / indices / rates (TFF): composite institutional = Asset Managers +
  Leveraged Funds.
- Metals / energy (Disaggregated): composite speculative = Managed Money +
  Other Reportables.
