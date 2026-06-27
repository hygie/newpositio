"""Domain models — dataclasses and enums mirroring web/lib/cot/types.ts."""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date, datetime
from enum import Enum
from typing import Optional


class MarketFamily(str, Enum):
    FX = "fx"
    INDEX = "index"
    METAL = "metal"
    ENERGY = "energy"
    RATES = "rates"


class CotReportType(str, Enum):
    TFF = "TFF"
    DISAGGREGATED = "Disaggregated"
    LEGACY = "Legacy"


class ZeroLineStatus(str, Enum):
    NET_POSITIVE = "net_positive"
    NET_NEGATIVE = "net_negative"
    CROSSING_ABOVE_ZERO = "crossing_above_zero"
    CROSSING_BELOW_ZERO = "crossing_below_zero"
    NEAR_ZERO = "near_zero"


class BullishRatioStatus(str, Enum):
    SELLERS_DOMINANT = "sellers_dominant"
    TRANSITION = "transition"
    BUYERS_DOMINANT = "buyers_dominant"
    CROSS_ABOVE_50 = "cross_above_50"
    CROSS_BELOW_50 = "cross_below_50"


class DominantFlowType(str, Enum):
    TRUE_BUYING = "true_buying"
    SHORT_COVERING = "short_covering"
    TRUE_SELLING = "true_selling"
    DELEVERAGING = "deleveraging"
    DIVIDED_MARKET = "divided_market"
    REDUCED_PARTICIPATION = "reduced_participation"


class PriceCotAlignment(str, Enum):
    BREAKOUT_CONFIRMED = "breakout_confirmed"
    BREAKOUT_WITHOUT_PARTICIPATION = "breakout_without_participation"
    COT_STRONG_PRICE_BLOCKED = "cot_strong_price_blocked"
    BEARISH_COT_PRICE_HOLDS = "bearish_cot_price_holds"
    BULLISH_COT_PRICE_FAILS = "bullish_cot_price_fails"
    PROFIT_TAKING = "profit_taking"
    AGGRESSIVE_SHORT_BUILD = "aggressive_short_build"
    AGGRESSIVE_LONG_BUILD = "aggressive_long_build"
    INCOMPLETE = "incomplete"


class RegimeKey(str, Enum):
    CROWDED_LONGS = "crowded_longs"
    CROWDED_SHORTS = "crowded_shorts"
    LONG_BUILDUP = "long_buildup"
    SHORT_BUILDUP = "short_buildup"
    LONG_UNWIND = "long_unwind"
    SHORT_COVERING = "short_covering"
    BALANCED = "balanced"
    DIVERGENT = "divergent"
    TRANSITION = "transition"


class PriceState(str, Enum):
    BREAKOUT_UP = "breakout_up"
    BREAKOUT_DOWN = "breakout_down"
    BLOCKED_RESISTANCE = "blocked_resistance"
    HOLDING_SUPPORT = "holding_support"
    RANGE = "range"


@dataclass(frozen=True)
class Market:
    id: str
    slug: str
    name: str
    family: MarketFamily
    futures_symbol: str
    cot_report_type: CotReportType
    cftc_market_code: str
    description: str
    unit: str
    interpretation_sense: str
    macro_sensitivity: tuple[str, ...]
    methodology_notes: str
    active: bool = True


@dataclass
class CotObservation:
    market_id: str
    report_date: date
    report_type: CotReportType
    group_name: str
    long_positions: int
    short_positions: int
    spread_positions: int
    net_position: int
    open_interest: int
    source: str


@dataclass
class NetDecomposition:
    long_change: float
    short_change: float
    net_change: float
    long_driver: float
    short_driver: float
    flow_type: DominantFlowType


@dataclass
class FlowScores:
    true_buying_score: int
    true_selling_score: int
    short_covering_score: int
    deleveraging_score: int
    participation_score: int


@dataclass
class CotFlowAnalysis:
    market_id: str
    report_date: date
    group_name: str
    long_positions: int
    short_positions: int
    net_position: int
    long_change_1w: float
    short_change_1w: float
    net_change_1w: float
    long_change_4w: float
    short_change_4w: float
    net_change_4w: float
    bullish_ratio: float
    bullish_ratio_change_1w: float
    zero_line_status: ZeroLineStatus
    bullish_ratio_status: BullishRatioStatus
    dominant_flow_type: DominantFlowType
    price_cot_alignment: PriceCotAlignment
    true_buying_score: int
    true_selling_score: int
    short_covering_score: int
    deleveraging_score: int
    participation_score: int
    interpretation: str


@dataclass
class CotIndicators:
    market_id: str
    report_date: date
    net_position: int
    net_position_change: int
    percentile_52w: float
    percentile_156w: float
    percentile_260w: float
    zscore: float
    weeks_in_regime: int
    price_change_4w: Optional[float]
    price_change_12w: Optional[float]
    divergence_flag: bool
    crowding_score: int
    data_quality_score: int
    price_data_status: str
    institutional_bullish_ratio: float
    institutional_bullish_ratio_change: float
    zero_line_cross: ZeroLineStatus
    fifty_percent_cross: BullishRatioStatus
    dominant_flow_type: DominantFlowType
    price_cot_alignment: PriceCotAlignment


@dataclass
class CotRegime:
    market_id: str
    report_date: date
    regime: RegimeKey
    confidence: str
    trapped_side: str
    dominant_risk: str
    summary: str
    analyst_note: str
    data_warnings: list[str] = field(default_factory=list)


@dataclass
class MarketNarrative:
    market_id: str
    report_date: date
    summary: str
    positioning_read: str
    price_positioning_read: str
    trapped_read: str
    dominant_risk: str
    what_to_watch_next: str
    caution_note: str


@dataclass
class IngestionRun:
    job_name: str
    started_at: datetime
    finished_at: Optional[datetime]
    status: str
    mode: str
    source: str
    source_report_date: Optional[date]
    rows_fetched: int = 0
    rows_inserted: int = 0
    rows_updated: int = 0
    error_message: Optional[str] = None
