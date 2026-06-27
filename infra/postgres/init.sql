-- Positio database schema.
-- Applied automatically by the postgres container on first init, and also by
-- `positio db migrate`. Keep in sync with pipeline/positio_pipeline/database.py.

SET TIME ZONE 'UTC';

CREATE TABLE IF NOT EXISTS markets (
    id                   TEXT PRIMARY KEY,
    slug                 TEXT UNIQUE NOT NULL,
    name                 TEXT NOT NULL,
    family               TEXT NOT NULL,
    futures_symbol       TEXT NOT NULL,
    cot_report_type      TEXT NOT NULL,
    cftc_market_code     TEXT NOT NULL,
    description          TEXT,
    macro_sensitivity    TEXT[],
    interpretation_sense TEXT,
    methodology_notes    TEXT,
    active               BOOLEAN NOT NULL DEFAULT TRUE,
    created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_markets_family ON markets(family);

CREATE TABLE IF NOT EXISTS cot_observations (
    id               BIGSERIAL PRIMARY KEY,
    market_id        TEXT NOT NULL REFERENCES markets(id),
    report_date      DATE NOT NULL,
    report_type      TEXT NOT NULL,
    group_name       TEXT NOT NULL,
    long_positions   BIGINT NOT NULL,
    short_positions  BIGINT NOT NULL,
    spread_positions BIGINT NOT NULL DEFAULT 0,
    net_position     BIGINT NOT NULL,
    open_interest    BIGINT NOT NULL DEFAULT 0,
    source           TEXT NOT NULL,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (market_id, report_date, report_type, group_name)
);
CREATE INDEX IF NOT EXISTS idx_obs_market_date ON cot_observations(market_id, report_date);
CREATE INDEX IF NOT EXISTS idx_obs_report_date ON cot_observations(report_date);

CREATE TABLE IF NOT EXISTS price_series (
    id              BIGSERIAL PRIMARY KEY,
    market_id       TEXT NOT NULL REFERENCES markets(id),
    date            DATE NOT NULL,
    open            NUMERIC,
    high            NUMERIC,
    low             NUMERIC,
    close           NUMERIC,
    volume          BIGINT,
    source          TEXT NOT NULL,
    contract_symbol TEXT NOT NULL DEFAULT '',
    is_continuous   BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (market_id, date, source, contract_symbol)
);
CREATE INDEX IF NOT EXISTS idx_price_market_date ON price_series(market_id, date);

CREATE TABLE IF NOT EXISTS cot_indicators (
    id                                 BIGSERIAL PRIMARY KEY,
    market_id                          TEXT NOT NULL REFERENCES markets(id),
    report_date                        DATE NOT NULL,
    net_position                       BIGINT NOT NULL,
    net_position_change                BIGINT NOT NULL DEFAULT 0,
    percentile_52w                     NUMERIC,
    percentile_156w                    NUMERIC,
    percentile_260w                    NUMERIC,
    zscore                             NUMERIC,
    weeks_in_regime                    INT,
    price_change_4w                    NUMERIC,
    price_change_12w                   NUMERIC,
    divergence_flag                    BOOLEAN NOT NULL DEFAULT FALSE,
    crowding_score                     INT,
    data_quality_score                 INT,
    price_data_status                  TEXT,
    institutional_bullish_ratio        NUMERIC,
    institutional_bullish_ratio_change NUMERIC,
    zero_line_cross                    TEXT,
    fifty_percent_cross                TEXT,
    dominant_flow_type                 TEXT,
    price_cot_alignment                TEXT,
    created_at                         TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (market_id, report_date)
);

CREATE TABLE IF NOT EXISTS cot_regimes (
    id            BIGSERIAL PRIMARY KEY,
    market_id     TEXT NOT NULL REFERENCES markets(id),
    report_date   DATE NOT NULL,
    regime        TEXT NOT NULL,
    confidence    TEXT NOT NULL,
    trapped_side  TEXT,
    dominant_risk TEXT,
    summary       TEXT,
    analyst_note  TEXT,
    data_warnings TEXT[],
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (market_id, report_date)
);
CREATE INDEX IF NOT EXISTS idx_regimes_regime ON cot_regimes(regime);

CREATE TABLE IF NOT EXISTS cot_flow_analysis (
    id                      BIGSERIAL PRIMARY KEY,
    market_id               TEXT NOT NULL REFERENCES markets(id),
    report_date             DATE NOT NULL,
    group_name              TEXT NOT NULL,
    long_positions          BIGINT,
    short_positions         BIGINT,
    net_position            BIGINT,
    long_change_1w          NUMERIC,
    short_change_1w         NUMERIC,
    net_change_1w           NUMERIC,
    long_change_4w          NUMERIC,
    short_change_4w         NUMERIC,
    net_change_4w           NUMERIC,
    bullish_ratio           NUMERIC,
    bullish_ratio_change_1w NUMERIC,
    zero_line_status        TEXT,
    bullish_ratio_status    TEXT,
    dominant_flow_type      TEXT,
    price_cot_alignment     TEXT,
    true_buying_score       INT,
    true_selling_score      INT,
    short_covering_score    INT,
    deleveraging_score      INT,
    participation_score     INT,
    interpretation          TEXT,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (market_id, report_date, group_name)
);

CREATE TABLE IF NOT EXISTS market_narratives (
    id                     BIGSERIAL PRIMARY KEY,
    market_id              TEXT NOT NULL REFERENCES markets(id),
    report_date            DATE NOT NULL,
    summary                TEXT,
    positioning_read       TEXT,
    price_positioning_read TEXT,
    trapped_read           TEXT,
    dominant_risk          TEXT,
    what_to_watch_next     TEXT,
    caution_note           TEXT,
    created_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (market_id, report_date)
);

CREATE TABLE IF NOT EXISTS waitlist (
    id         BIGSERIAL PRIMARY KEY,
    email      TEXT NOT NULL,
    profile    TEXT,
    markets    TEXT,
    message    TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ingestion_runs (
    id                 BIGSERIAL PRIMARY KEY,
    job_name           TEXT NOT NULL,
    started_at         TIMESTAMPTZ NOT NULL,
    finished_at        TIMESTAMPTZ,
    status             TEXT NOT NULL,
    mode               TEXT,
    source             TEXT,
    source_report_date DATE,
    rows_fetched       INT DEFAULT 0,
    rows_inserted      INT DEFAULT 0,
    rows_updated       INT DEFAULT 0,
    error_message      TEXT,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Phase 4 scaffolding (prepared, unused in Phase 1).
CREATE TABLE IF NOT EXISTS users (
    id         BIGSERIAL PRIMARY KEY,
    email      TEXT UNIQUE NOT NULL,
    plan       TEXT NOT NULL DEFAULT 'free',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS subscriptions (
    id         BIGSERIAL PRIMARY KEY,
    user_id    BIGINT REFERENCES users(id),
    status     TEXT NOT NULL DEFAULT 'inactive',
    provider   TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS user_watchlists (
    id         BIGSERIAL PRIMARY KEY,
    user_id    BIGINT REFERENCES users(id),
    market_id  TEXT REFERENCES markets(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS alerts (
    id         BIGSERIAL PRIMARY KEY,
    user_id    BIGINT REFERENCES users(id),
    market_id  TEXT REFERENCES markets(id),
    kind       TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
