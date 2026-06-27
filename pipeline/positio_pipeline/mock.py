"""Deterministic mock COT history generator (Phase 1).

Produces credible weekly observations per market and group so the pipeline can
run end-to-end without any external data source or API key.
"""

from __future__ import annotations

import random
from datetime import date, timedelta

from .markets import component_groups
from .models import CotObservation, Market

HISTORY_WEEKS = 260
LATEST_REPORT_DATE = date(2026, 6, 23)  # most recent Tuesday


def _weekly_dates(count: int) -> list[date]:
    return [LATEST_REPORT_DATE - timedelta(weeks=(count - 1 - i)) for i in range(count)]


def generate_history(market: Market, weeks: int = HISTORY_WEEKS) -> list[CotObservation]:
    rng = random.Random(hash(market.id) & 0xFFFFFFFF)
    scale = 40000 + int(rng.random() * 160000)
    dates = _weekly_dates(weeks)
    observations: list[CotObservation] = []

    for group in component_groups(market):
        gscale = scale * (0.4 + rng.random() * 0.8)
        longs = gscale * (0.4 + rng.random() * 0.4)
        shorts = gscale * (0.4 + rng.random() * 0.4)
        drift_l = (rng.random() - 0.5) * gscale * 0.01
        drift_s = (rng.random() - 0.5) * gscale * 0.01
        for i, d in enumerate(dates):
            if i % 26 == 0:
                drift_l = (rng.random() - 0.5) * gscale * 0.012
                drift_s = (rng.random() - 0.5) * gscale * 0.012
            longs = max(gscale * 0.05, longs + drift_l + (rng.random() - 0.5) * gscale * 0.04)
            shorts = max(gscale * 0.05, shorts + drift_s + (rng.random() - 0.5) * gscale * 0.04)
            l_i = int(round(longs))
            s_i = int(round(shorts))
            observations.append(
                CotObservation(
                    market_id=market.id,
                    report_date=d,
                    report_type=market.cot_report_type,
                    group_name=group,
                    long_positions=l_i,
                    short_positions=s_i,
                    spread_positions=int(min(l_i, s_i) * 0.05),
                    net_position=l_i - s_i,
                    open_interest=int((l_i + s_i) * (1.3 + rng.random() * 0.4)),
                    source="mock",
                )
            )
    return observations
