"""Positio pipeline CLI.

Commands:
  positio db migrate
  positio db seed-markets
  positio ingest --mock
  positio ingest-cot-history
  positio ingest-cot-latest
  positio ingest-prices
  positio compute
  positio generate-narratives
  positio run-weekly
  positio healthcheck
"""

from __future__ import annotations

import sys

import click

from . import database as db
from .analysis import analyze_market
from .config import get_config
from .markets import MARKETS, MARKETS_BY_ID
from .mock import generate_history
from .models import IngestionRun


def _echo_ok(msg: str) -> None:
    click.echo(click.style("✓ ", fg="green") + msg)


def _echo_warn(msg: str) -> None:
    click.echo(click.style("! ", fg="yellow") + msg)


@click.group()
def main() -> None:
    """Positio COT pipeline."""


# --- db ---------------------------------------------------------------------


@main.group()
def db_group() -> None:
    """Database commands."""


# Register as `db` (avoids shadowing the imported module name).
main.add_command(db_group, name="db")


@db_group.command("migrate")
def db_migrate() -> None:
    db.migrate()
    _echo_ok("Schéma de base appliqué.")


@db_group.command("seed-markets")
def db_seed_markets() -> None:
    count = db.seed_markets(MARKETS)
    _echo_ok(f"{count} marchés insérés / mis à jour.")


# --- ingestion --------------------------------------------------------------


@main.command("ingest")
@click.option("--mock", "use_mock", is_flag=True, help="Génère des données mock crédibles.")
def ingest(use_mock: bool) -> None:
    if not use_mock:
        _echo_warn("Phase 1 : utilisez --mock. Pour le réel : ingest-cot-history.")
        return
    started = db.now()
    total_in = total_up = total_fetched = 0
    for market in MARKETS:
        obs = generate_history(market)
        ins, upd = db.upsert_observations(obs)
        total_in += ins
        total_up += upd
        total_fetched += len(obs)
    db.record_ingestion_run(
        IngestionRun(
            job_name="ingest-mock", started_at=started, finished_at=db.now(),
            status="success", mode="mock", source="mock-generator",
            source_report_date=None, rows_fetched=total_fetched,
            rows_inserted=total_in, rows_updated=total_up,
        )
    )
    _echo_ok(f"Mock ingéré : {total_in} insérées, {total_up} mises à jour.")


@main.command("ingest-cot-history")
@click.option("--weeks", default=260, show_default=True)
def ingest_cot_history(weeks: int) -> None:
    """Phase 2: full CFTC history per market via the Socrata public API."""
    from .cftc_client import CftcClient

    client = CftcClient(get_config())
    started = db.now()
    total_in = total_up = total_fetched = 0
    for market in MARKETS:
        try:
            obs = client.fetch_market(market, limit=weeks)
        except Exception as exc:  # noqa: BLE001
            _echo_warn(f"{market.name}: {exc}")
            continue
        ins, upd = db.upsert_observations(obs)
        total_in += ins
        total_up += upd
        total_fetched += len(obs)
        _echo_ok(f"{market.name}: {len(obs)} lignes.")
    db.record_ingestion_run(
        IngestionRun(
            job_name="ingest-cot-history", started_at=started, finished_at=db.now(),
            status="success", mode="cftc", source="cftc-socrata",
            source_report_date=None, rows_fetched=total_fetched,
            rows_inserted=total_in, rows_updated=total_up,
        )
    )
    _echo_ok(f"Historique CFTC ingéré : {total_in} insérées, {total_up} mises à jour.")


@main.command("ingest-cot-latest")
def ingest_cot_latest() -> None:
    """Phase 2: fetch only the most recent CFTC report (idempotent)."""
    from .cftc_client import CftcClient

    client = CftcClient(get_config())
    started = db.now()
    total_in = total_up = 0
    for market in MARKETS:
        try:
            obs = client.fetch_market(market, limit=2)
        except Exception as exc:  # noqa: BLE001
            _echo_warn(f"{market.name}: {exc}")
            continue
        ins, upd = db.upsert_observations(obs)
        total_in += ins
        total_up += upd
    db.record_ingestion_run(
        IngestionRun(
            job_name="ingest-cot-latest", started_at=started, finished_at=db.now(),
            status="success", mode="cftc", source="cftc-socrata",
            source_report_date=None, rows_inserted=total_in, rows_updated=total_up,
        )
    )
    _echo_ok(f"Dernier COT ingéré : {total_in} insérées, {total_up} mises à jour.")


@main.command("ingest-prices")
@click.option("--lookback-days", default=120, show_default=True)
def ingest_prices(lookback_days: int) -> None:
    """Phase 3: fetch EOD prices via the configured PRICE_PROVIDER."""
    from .price_client import get_price_provider

    cfg = get_config()
    provider = get_price_provider(cfg)
    if provider.name == "none":
        _echo_warn("PRICE_PROVIDER=none : aucun prix ingéré.")
        return
    started = db.now()
    total_in = total_up = 0
    for market in MARKETS:
        try:
            bars = provider.fetch_eod(market, lookback_days)
        except NotImplementedError as exc:
            _echo_warn(str(exc))
            return
        ins, upd = db.store_prices(market.id, bars, provider.name)
        total_in += ins
        total_up += upd
    db.record_ingestion_run(
        IngestionRun(
            job_name="ingest-prices", started_at=started, finished_at=db.now(),
            status="success", mode="cftc+prices", source=provider.name,
            source_report_date=None, rows_inserted=total_in, rows_updated=total_up,
        )
    )
    _echo_ok(f"Prix ingérés ({provider.name}) : {total_in} insérées, {total_up} mises à jour.")


# --- compute ----------------------------------------------------------------


@main.command("compute")
def compute() -> None:
    """Compute indicators, flow analysis and regimes from stored observations."""
    count = 0
    for market in MARKETS:
        obs = db.load_observations(market.id, market.cot_report_type)
        if not obs:
            _echo_warn(f"{market.name}: aucune observation, ignoré.")
            continue
        p4, p12 = db.get_price_changes(market.id)
        indicators, flows, regime, _ = analyze_market(market, obs, p4, p12)
        db.upsert_indicators(indicators)
        db.upsert_regime(regime)
        for f in flows:
            db.upsert_flow_analysis(f)
        count += 1
    _echo_ok(f"Indicateurs / régimes calculés pour {count} marchés.")


@main.command("generate-narratives")
def generate_narratives() -> None:
    count = 0
    for market in MARKETS:
        obs = db.load_observations(market.id, market.cot_report_type)
        if not obs:
            continue
        p4, p12 = db.get_price_changes(market.id)
        _, _, _, narrative = analyze_market(market, obs, p4, p12)
        db.upsert_narrative(narrative)
        count += 1
    _echo_ok(f"Narratives générées pour {count} marchés.")


# --- orchestration ----------------------------------------------------------


@main.command("run-weekly")
@click.option("--mock", "use_mock", is_flag=True, help="Utilise la source mock.")
def run_weekly(use_mock: bool) -> None:
    """Weekly job: ingest -> compute -> regimes -> narratives -> record run."""
    cfg = get_config()
    started = db.now()
    try:
        db.healthcheck()  # 1. verify db
    except Exception as exc:  # noqa: BLE001
        click.echo(click.style(f"DB indisponible : {exc}", fg="red"))
        sys.exit(1)

    mode = "mock" if use_mock else ("cftc" if cfg.cftc_use_public_api else "mock")
    total_in = total_up = 0
    for market in MARKETS:
        if use_mock:
            obs = generate_history(market)
        else:
            from .cftc_client import CftcClient

            try:
                obs = CftcClient(cfg).fetch_market(market, limit=4)
            except Exception as exc:  # noqa: BLE001
                _echo_warn(f"{market.name}: {exc}")
                continue
        ins, upd = db.upsert_observations(obs)  # 3. dedupe via upsert
        total_in += ins
        total_up += upd

        full = db.load_observations(market.id, market.cot_report_type)
        p4, p12 = db.get_price_changes(market.id)
        indicators, flows, regime, narrative = analyze_market(market, full, p4, p12)
        db.upsert_indicators(indicators)   # 4. indicators
        db.upsert_regime(regime)           # 5. regimes
        for f in flows:
            db.upsert_flow_analysis(f)
        db.upsert_narrative(narrative)     # 6. narratives

    db.record_ingestion_run(               # 7. record run
        IngestionRun(
            job_name="run-weekly", started_at=started, finished_at=db.now(),
            status="success", mode=mode, source="run-weekly",
            source_report_date=None, rows_inserted=total_in, rows_updated=total_up,
        )
    )
    _echo_ok(f"run-weekly terminé : {total_in} insérées, {total_up} mises à jour.")  # 8. status


@main.command("healthcheck")
def healthcheck() -> None:
    try:
        result = db.healthcheck()
    except Exception as exc:  # noqa: BLE001
        click.echo(click.style(f"✗ DB indisponible : {exc}", fg="red"))
        sys.exit(1)
    _echo_ok("Base accessible.")
    for table, n in result["counts"].items():
        click.echo(f"  {table}: {n}")


if __name__ == "__main__":
    main()
