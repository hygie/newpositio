"""Pure indicator math. Mirrors web/lib/cot/indicators.ts."""

from __future__ import annotations

import math
from typing import Optional, Sequence


def percentile_rank(value: float, series: Sequence[float]) -> float:
    if not series:
        return 50.0
    below = sum(1 for v in series if v <= value)
    return round((below / len(series)) * 100, 1)


def mean(series: Sequence[float]) -> float:
    return sum(series) / len(series) if series else 0.0


def stddev(series: Sequence[float]) -> float:
    if len(series) < 2:
        return 0.0
    m = mean(series)
    variance = sum((v - m) ** 2 for v in series) / (len(series) - 1)
    return math.sqrt(variance)


def zscore(value: float, series: Sequence[float]) -> float:
    sd = stddev(series)
    if sd == 0:
        return 0.0
    return round((value - mean(series)) / sd, 2)


def crowding_score(percentile_260w: float, z: float) -> int:
    from_middle = abs(percentile_260w - 50) / 50
    z_component = max(0.0, min(1.0, abs(z) / 2.5))
    return int(round(max(0.0, min(100.0, from_middle * 60 + z_component * 40))))


def detect_divergence(net_change: float, price_change: Optional[float]) -> bool:
    if price_change is None:
        return False
    if abs(price_change) < 0.5:
        return False
    sign_net = (net_change > 0) - (net_change < 0)
    sign_price = (price_change > 0) - (price_change < 0)
    return sign_net != 0 and sign_net != sign_price
