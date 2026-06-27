"""Price provider abstraction (Phase 3).

Providers:
  - none      : no price data (price_data_status = not_configured)
  - mock      : deterministic synthetic EOD series
  - databento : real futures EOD (requires DATABENTO_API_KEY)

The interface is intentionally small so a new provider only implements
`fetch_eod`. The compute step degrades gracefully when prices are unavailable.
"""

from __future__ import annotations

import random
from datetime import date, timedelta
from typing import Protocol

from .config import Config
from .models import Market


class PriceBar:
    __slots__ = ("date", "open", "high", "low", "close", "volume")

    def __init__(self, d: date, o: float, h: float, low: float, c: float, v: int):
        self.date = d
        self.open = o
        self.high = h
        self.low = low
        self.close = c
        self.volume = v


class PriceProvider(Protocol):
    name: str

    def fetch_eod(self, market: Market, lookback_days: int) -> list[PriceBar]: ...


class NonePriceProvider:
    name = "none"

    def fetch_eod(self, market: Market, lookback_days: int) -> list[PriceBar]:
        return []


class MockPriceProvider:
    name = "mock"

    def fetch_eod(self, market: Market, lookback_days: int) -> list[PriceBar]:
        rng = random.Random(hash(market.id) & 0xFFFFFFFF)
        bars: list[PriceBar] = []
        price = 100.0
        start = date.today() - timedelta(days=lookback_days)
        for i in range(lookback_days):
            d = start + timedelta(days=i)
            if d.weekday() >= 5:  # skip weekends
                continue
            drift = (rng.random() - 0.5) * 1.5
            price = max(1.0, price + drift)
            high = price + rng.random()
            low = price - rng.random()
            bars.append(PriceBar(d, price, high, low, price, int(rng.random() * 1e5)))
        return bars


class DatabentoPriceProvider:
    name = "databento"

    def __init__(self, api_key: str):
        self.api_key = api_key

    def fetch_eod(self, market: Market, lookback_days: int) -> list[PriceBar]:
        if not self.api_key:
            raise RuntimeError("DATABENTO_API_KEY is not configured.")
        # Phase 3 implementation hook: call Databento's timeseries API for the
        # market's continuous futures symbol and map to PriceBar. Left as a
        # documented stub so Phase 1/2 have no paid dependency.
        raise NotImplementedError(
            "Databento provider not implemented yet. Set PRICE_PROVIDER=mock or none."
        )


def get_price_provider(config: Config) -> PriceProvider:
    provider = (config.price_provider or "none").lower()
    if provider == "mock":
        return MockPriceProvider()
    if provider == "databento":
        return DatabentoPriceProvider(config.databento_api_key)
    return NonePriceProvider()
