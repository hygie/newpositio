"""PostgreSQL access layer (psycopg 3). Schema mirrors docs/DATA_MODEL.md and
infra/postgres/init.sql."""

from __future__ import annotations

from contextlib import contextmanager
from datetime import datetime
from typing import Iterable, Iterator

import psycopg

from .config import get_config
from .models import (
    CotFlowAnalysis,
    CotIndicators,
    CotObservation,
    CotRegime,
    IngestionRun,
    Market,
    MarketNarrative,
)

SCHEMA = """
CREATE TABLE IF NOT EXISTS markets (
    id              TEXT PRIMARY KEY,
    slug            TEXT UNIQUE NOT NULL,
    name            TEXT NOT NULL,
    family          TEXT NOT NULL,
    futures_symbol  TEXT NOT NULL,
    cot_report_type TEXT NOT NULL,
    cftc_market_code TEXT NOT NULL,
    description     TEXT,
    macro_sensitivity TEXT[],
    interpretation_sense TEXT,
    methodology_notes TEXT,
    active          BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS cot_observations (
    id              BIGSERIAL PRIMARY KEY,
    market_id       TEXT NOT NULL REFERENCES markets(id),
    report_date     DATE NOT NULL,
    report_type     TEXT NOT NULL,
    group_name      TEXT NOT NULL,
    long_positions  BIGINT NOT NULL,
    short_positions BIGINT NOT NULL,
    spread_positions BIGINT NOT NULL DEFAULT 0,
    net_position    BIGINT NOT NULL,
    open_interest   BIGINT NOT NULL DEFAULT 0,
    source          TEXT NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (market_id, report_date, report_type, group_name)
);
CREATE INDEX IF NOT EXISTS idx_obs_market_date ON cot_observations(market_id, report_date);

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
    id              BIGSERIAL PRIMARY KEY,
    market_id       TEXT NOT NULL REFERENCES markets(id),
    report_date     DATE NOT NULL,
    net_position    BIGINT NOT NULL,
    net_position_change BIGINT NOT NULL DEFAULT 0,
    percentile_52w  NUMERIC,
    percentile_156w NUMERIC,
    percentile_260w NUMERIC,
    zscore          NUMERIC,
    weeks_in_regime INT,
    price_change_4w NUMERIC,
    price_change_12w NUMERIC,
    divergence_flag BOOLEAN NOT NULL DEFAULT FALSE,
    crowding_score  INT,
    data_quality_score INT,
    price_data_status TEXT,
    institutional_bullish_ratio NUMERIC,
    institutional_bullish_ratio_change NUMERIC,
    zero_line_cross TEXT,
    fifty_percent_cross TEXT,
    dominant_flow_type TEXT,
    price_cot_alignment TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (market_id, report_date)
);

CREATE TABLE IF NOT EXISTS cot_regimes (
    id              BIGSERIAL PRIMARY KEY,
    market_id       TEXT NOT NULL REFERENCES markets(id),
    report_date     DATE NOT NULL,
    regime          TEXT NOT NULL,
    confidence      TEXT NOT NULL,
    trapped_side    TEXT,
    dominant_risk   TEXT,
    summary         TEXT,
    analyst_note    TEXT,
    data_warnings   TEXT[],
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (market_id, report_date)
);
CREATE INDEX IF NOT EXISTS idx_regimes_regime ON cot_regimes(regime);

CREATE TABLE IF NOT EXISTS cot_flow_analysis (
    id              BIGSERIAL PRIMARY KEY,
    market_id       TEXT NOT NULL REFERENCES markets(id),
    report_date     DATE NOT NULL,
    group_name      TEXT NOT NULL,
    long_positions  BIGINT,
    short_positions BIGINT,
    net_position    BIGINT,
    long_change_1w  NUMERIC,
    short_change_1w NUMERIC,
    net_change_1w   NUMERIC,
    long_change_4w  NUMERIC,
    short_change_4w NUMERIC,
    net_change_4w   NUMERIC,
    bullish_ratio   NUMERIC,
    bullish_ratio_change_1w NUMERIC,
    zero_line_status TEXT,
    bullish_ratio_status TEXT,
    dominant_flow_type TEXT,
    price_cot_alignment TEXT,
    true_buying_score INT,
    true_selling_score INT,
    short_covering_score INT,
    deleveraging_score INT,
    participation_score INT,
    interpretation  TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (market_id, report_date, group_name)
);

CREATE TABLE IF NOT EXISTS market_narratives (
    id              BIGSERIAL PRIMARY KEY,
    market_id       TEXT NOT NULL REFERENCES markets(id),
    report_date     DATE NOT NULL,
    summary         TEXT,
    positioning_read TEXT,
    price_positioning_read TEXT,
    trapped_read    TEXT,
    dominant_risk   TEXT,
    what_to_watch_next TEXT,
    caution_note    TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (market_id, report_date)
);

CREATE TABLE IF NOT EXISTS waitlist (
    id          BIGSERIAL PRIMARY KEY,
    email       TEXT NOT NULL,
    profile     TEXT,
    markets     TEXT,
    message     TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ingestion_runs (
    id          BIGSERIAL PRIMARY KEY,
    job_name    TEXT NOT NULL,
    started_at  TIMESTAMPTZ NOT NULL,
    finished_at TIMESTAMPTZ,
    status      TEXT NOT NULL,
    mode        TEXT,
    source      TEXT,
    source_report_date DATE,
    rows_fetched INT DEFAULT 0,
    rows_inserted INT DEFAULT 0,
    rows_updated INT DEFAULT 0,
    error_message TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Phase 4 scaffolding (prepared, unused in Phase 1).
CREATE TABLE IF NOT EXISTS users (
    id          BIGSERIAL PRIMARY KEY,
    email       TEXT UNIQUE NOT NULL,
    plan        TEXT NOT NULL DEFAULT 'free',
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS subscriptions (
    id          BIGSERIAL PRIMARY KEY,
    user_id     BIGINT REFERENCES users(id),
    status      TEXT NOT NULL DEFAULT 'inactive',
    provider    TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS user_watchlists (
    id          BIGSERIAL PRIMARY KEY,
    user_id     BIGINT REFERENCES users(id),
    market_id   TEXT REFERENCES markets(id),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS alerts (
    id          BIGSERIAL PRIMARY KEY,
    user_id     BIGINT REFERENCES users(id),
    market_id   TEXT REFERENCES markets(id),
    kind        TEXT NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
"""


@contextmanager
def connection() -> Iterator[psycopg.Connection]:
    cfg = get_config()
    conn = psycopg.connect(cfg.database_url)
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def migrate() -> None:
    with connection() as conn:
        conn.execute(SCHEMA)


def healthcheck() -> dict:
    with connection() as conn:
        row = conn.execute("SELECT 1").fetchone()
        counts = {}
        for table in ("markets", "cot_observations", "cot_indicators", "cot_regimes"):
            counts[table] = conn.execute(
                f"SELECT count(*) FROM {table}"
            ).fetchone()[0]
        return {"db": "ok" if row else "error", "counts": counts}


def seed_markets(markets: Iterable[Market]) -> int:
    sql = """
    INSERT INTO markets (id, slug, name, family, futures_symbol, cot_report_type,
        cftc_market_code, description, macro_sensitivity, interpretation_sense,
        methodology_notes, active, updated_at)
    VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s, now())
    ON CONFLICT (id) DO UPDATE SET
        slug=EXCLUDED.slug, name=EXCLUDED.name, family=EXCLUDED.family,
        futures_symbol=EXCLUDED.futures_symbol, cot_report_type=EXCLUDED.cot_report_type,
        cftc_market_code=EXCLUDED.cftc_market_code, description=EXCLUDED.description,
        macro_sensitivity=EXCLUDED.macro_sensitivity,
        interpretation_sense=EXCLUDED.interpretation_sense,
        methodology_notes=EXCLUDED.methodology_notes, active=EXCLUDED.active,
        updated_at=now();
    """
    count = 0
    with connection() as conn:
        for m in markets:
            conn.execute(
                sql,
                (
                    m.id, m.slug, m.name, m.family.value, m.futures_symbol,
                    m.cot_report_type.value, m.cftc_market_code, m.description,
                    list(m.macro_sensitivity), m.interpretation_sense,
                    m.methodology_notes, m.active,
                ),
            )
            count += 1
    return count


def upsert_observations(observations: Iterable[CotObservation]) -> tuple[int, int]:
    sql = """
    INSERT INTO cot_observations (market_id, report_date, report_type, group_name,
        long_positions, short_positions, spread_positions, net_position,
        open_interest, source)
    VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
    ON CONFLICT (market_id, report_date, report_type, group_name) DO UPDATE SET
        long_positions=EXCLUDED.long_positions, short_positions=EXCLUDED.short_positions,
        spread_positions=EXCLUDED.spread_positions, net_position=EXCLUDED.net_position,
        open_interest=EXCLUDED.open_interest, source=EXCLUDED.source
    RETURNING (xmax = 0) AS inserted;
    """
    inserted = updated = 0
    with connection() as conn:
        for o in observations:
            row = conn.execute(
                sql,
                (
                    o.market_id, o.report_date, o.report_type.value, o.group_name,
                    o.long_positions, o.short_positions, o.spread_positions,
                    o.net_position, o.open_interest, o.source,
                ),
            ).fetchone()
            if row and row[0]:
                inserted += 1
            else:
                updated += 1
    return inserted, updated


def upsert_indicators(ind: CotIndicators) -> None:
    sql = """
    INSERT INTO cot_indicators (market_id, report_date, net_position,
        net_position_change, percentile_52w, percentile_156w, percentile_260w,
        zscore, weeks_in_regime, price_change_4w, price_change_12w, divergence_flag,
        crowding_score, data_quality_score, price_data_status,
        institutional_bullish_ratio, institutional_bullish_ratio_change,
        zero_line_cross, fifty_percent_cross, dominant_flow_type, price_cot_alignment)
    VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
    ON CONFLICT (market_id, report_date) DO UPDATE SET
        net_position=EXCLUDED.net_position,
        net_position_change=EXCLUDED.net_position_change,
        percentile_52w=EXCLUDED.percentile_52w, percentile_156w=EXCLUDED.percentile_156w,
        percentile_260w=EXCLUDED.percentile_260w, zscore=EXCLUDED.zscore,
        weeks_in_regime=EXCLUDED.weeks_in_regime, price_change_4w=EXCLUDED.price_change_4w,
        price_change_12w=EXCLUDED.price_change_12w, divergence_flag=EXCLUDED.divergence_flag,
        crowding_score=EXCLUDED.crowding_score, data_quality_score=EXCLUDED.data_quality_score,
        price_data_status=EXCLUDED.price_data_status,
        institutional_bullish_ratio=EXCLUDED.institutional_bullish_ratio,
        institutional_bullish_ratio_change=EXCLUDED.institutional_bullish_ratio_change,
        zero_line_cross=EXCLUDED.zero_line_cross, fifty_percent_cross=EXCLUDED.fifty_percent_cross,
        dominant_flow_type=EXCLUDED.dominant_flow_type, price_cot_alignment=EXCLUDED.price_cot_alignment;
    """
    with connection() as conn:
        conn.execute(sql, (
            ind.market_id, ind.report_date, ind.net_position, ind.net_position_change,
            ind.percentile_52w, ind.percentile_156w, ind.percentile_260w, ind.zscore,
            ind.weeks_in_regime, ind.price_change_4w, ind.price_change_12w,
            ind.divergence_flag, ind.crowding_score, ind.data_quality_score,
            ind.price_data_status, ind.institutional_bullish_ratio,
            ind.institutional_bullish_ratio_change, ind.zero_line_cross.value,
            ind.fifty_percent_cross.value, ind.dominant_flow_type.value,
            ind.price_cot_alignment.value,
        ))


def upsert_regime(r: CotRegime) -> None:
    sql = """
    INSERT INTO cot_regimes (market_id, report_date, regime, confidence, trapped_side,
        dominant_risk, summary, analyst_note, data_warnings)
    VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s)
    ON CONFLICT (market_id, report_date) DO UPDATE SET
        regime=EXCLUDED.regime, confidence=EXCLUDED.confidence,
        trapped_side=EXCLUDED.trapped_side, dominant_risk=EXCLUDED.dominant_risk,
        summary=EXCLUDED.summary, analyst_note=EXCLUDED.analyst_note,
        data_warnings=EXCLUDED.data_warnings;
    """
    with connection() as conn:
        conn.execute(sql, (
            r.market_id, r.report_date, r.regime.value, r.confidence, r.trapped_side,
            r.dominant_risk, r.summary, r.analyst_note, r.data_warnings,
        ))


def upsert_flow_analysis(f: CotFlowAnalysis) -> None:
    sql = """
    INSERT INTO cot_flow_analysis (market_id, report_date, group_name, long_positions,
        short_positions, net_position, long_change_1w, short_change_1w, net_change_1w,
        long_change_4w, short_change_4w, net_change_4w, bullish_ratio,
        bullish_ratio_change_1w, zero_line_status, bullish_ratio_status,
        dominant_flow_type, price_cot_alignment, true_buying_score, true_selling_score,
        short_covering_score, deleveraging_score, participation_score, interpretation)
    VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
    ON CONFLICT (market_id, report_date, group_name) DO UPDATE SET
        long_positions=EXCLUDED.long_positions, short_positions=EXCLUDED.short_positions,
        net_position=EXCLUDED.net_position, long_change_1w=EXCLUDED.long_change_1w,
        short_change_1w=EXCLUDED.short_change_1w, net_change_1w=EXCLUDED.net_change_1w,
        long_change_4w=EXCLUDED.long_change_4w, short_change_4w=EXCLUDED.short_change_4w,
        net_change_4w=EXCLUDED.net_change_4w, bullish_ratio=EXCLUDED.bullish_ratio,
        bullish_ratio_change_1w=EXCLUDED.bullish_ratio_change_1w,
        zero_line_status=EXCLUDED.zero_line_status,
        bullish_ratio_status=EXCLUDED.bullish_ratio_status,
        dominant_flow_type=EXCLUDED.dominant_flow_type,
        price_cot_alignment=EXCLUDED.price_cot_alignment,
        true_buying_score=EXCLUDED.true_buying_score,
        true_selling_score=EXCLUDED.true_selling_score,
        short_covering_score=EXCLUDED.short_covering_score,
        deleveraging_score=EXCLUDED.deleveraging_score,
        participation_score=EXCLUDED.participation_score,
        interpretation=EXCLUDED.interpretation;
    """
    with connection() as conn:
        conn.execute(sql, (
            f.market_id, f.report_date, f.group_name, f.long_positions, f.short_positions,
            f.net_position, f.long_change_1w, f.short_change_1w, f.net_change_1w,
            f.long_change_4w, f.short_change_4w, f.net_change_4w, f.bullish_ratio,
            f.bullish_ratio_change_1w, f.zero_line_status.value, f.bullish_ratio_status.value,
            f.dominant_flow_type.value, f.price_cot_alignment.value, f.true_buying_score,
            f.true_selling_score, f.short_covering_score, f.deleveraging_score,
            f.participation_score, f.interpretation,
        ))


def upsert_narrative(n: MarketNarrative) -> None:
    sql = """
    INSERT INTO market_narratives (market_id, report_date, summary, positioning_read,
        price_positioning_read, trapped_read, dominant_risk, what_to_watch_next, caution_note)
    VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s)
    ON CONFLICT (market_id, report_date) DO UPDATE SET
        summary=EXCLUDED.summary, positioning_read=EXCLUDED.positioning_read,
        price_positioning_read=EXCLUDED.price_positioning_read,
        trapped_read=EXCLUDED.trapped_read, dominant_risk=EXCLUDED.dominant_risk,
        what_to_watch_next=EXCLUDED.what_to_watch_next, caution_note=EXCLUDED.caution_note;
    """
    with connection() as conn:
        conn.execute(sql, (
            n.market_id, n.report_date, n.summary, n.positioning_read,
            n.price_positioning_read, n.trapped_read, n.dominant_risk,
            n.what_to_watch_next, n.caution_note,
        ))


def record_ingestion_run(run: IngestionRun) -> None:
    sql = """
    INSERT INTO ingestion_runs (job_name, started_at, finished_at, status, mode, source,
        source_report_date, rows_fetched, rows_inserted, rows_updated, error_message)
    VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s);
    """
    with connection() as conn:
        conn.execute(sql, (
            run.job_name, run.started_at, run.finished_at, run.status, run.mode,
            run.source, run.source_report_date, run.rows_fetched, run.rows_inserted,
            run.rows_updated, run.error_message,
        ))


def latest_report_date(market_id: str) -> object | None:
    with connection() as conn:
        row = conn.execute(
            "SELECT max(report_date) FROM cot_observations WHERE market_id=%s",
            (market_id,),
        ).fetchone()
        return row[0] if row else None


def load_observations(market_id: str, report_type: CotReportType) -> list[CotObservation]:
    with connection() as conn:
        rows = conn.execute(
            "SELECT report_date, group_name, long_positions, short_positions, "
            "spread_positions, net_position, open_interest, source "
            "FROM cot_observations WHERE market_id=%s ORDER BY report_date",
            (market_id,),
        ).fetchall()
    return [
        CotObservation(
            market_id=market_id,
            report_date=r[0],
            report_type=report_type,
            group_name=r[1],
            long_positions=r[2],
            short_positions=r[3],
            spread_positions=r[4],
            net_position=r[5],
            open_interest=r[6],
            source=r[7],
        )
        for r in rows
    ]


def get_price_changes(market_id: str) -> tuple[float | None, float | None]:
    """Returns (4w, 12w) percentage close changes from price_series, or (None, None)."""
    with connection() as conn:
        rows = conn.execute(
            "SELECT close FROM price_series WHERE market_id=%s AND close IS NOT NULL "
            "ORDER BY date DESC LIMIT 70",
            (market_id,),
        ).fetchall()
    closes = [float(r[0]) for r in rows]
    if len(closes) < 25:
        return None, None
    latest = closes[0]
    c4 = closes[min(20, len(closes) - 1)]
    c12 = closes[min(60, len(closes) - 1)]
    p4 = round((latest - c4) / c4 * 100, 1) if c4 else None
    p12 = round((latest - c12) / c12 * 100, 1) if c12 else None
    return p4, p12


def store_prices(market_id: str, bars, source: str) -> tuple[int, int]:
    sql = """
    INSERT INTO price_series (market_id, date, open, high, low, close, volume, source,
        contract_symbol, is_continuous)
    VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
    ON CONFLICT (market_id, date, source, contract_symbol) DO UPDATE SET
        open=EXCLUDED.open, high=EXCLUDED.high, low=EXCLUDED.low, close=EXCLUDED.close,
        volume=EXCLUDED.volume
    RETURNING (xmax = 0) AS inserted;
    """
    inserted = updated = 0
    with connection() as conn:
        for b in bars:
            row = conn.execute(
                sql,
                (market_id, b.date, b.open, b.high, b.low, b.close, b.volume, source, "", True),
            ).fetchone()
            if row and row[0]:
                inserted += 1
            else:
                updated += 1
    return inserted, updated


def now() -> datetime:
    return datetime.utcnow()
