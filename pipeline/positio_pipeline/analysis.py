"""Analysis engine: observation history -> indicators, flows, regime, narrative.

Mirrors web/lib/cot/mock.ts:generateSnapshot but operates on real (or mock)
observation rows, so the same methodology drives both the demo and live data.
"""

from __future__ import annotations

from collections import defaultdict
from typing import Optional

from . import flow as flowmod
from .indicators import crowding_score, detect_divergence, percentile_rank, zscore
from .markets import composite_group, composite_members
from .models import (
    CotFlowAnalysis,
    CotIndicators,
    CotObservation,
    CotRegime,
    Market,
    MarketNarrative,
    PriceState,
)
from .narratives import build_analyst_note, generate_market_narrative
from .quality import build_data_warnings, data_quality_score
from .regimes import RISK_BY_REGIME, classify_regime, trapped_side_for


def _confidence(z: float, data_quality: int, price_available: bool) -> str:
    if data_quality < 70 or not price_available or abs(z) < 0.5:
        return "low"
    if abs(z) > 1.5 and data_quality >= 80:
        return "high"
    return "medium"


def _build_flow(
    market: Market,
    report_date,
    group_name: str,
    longs: list[int],
    shorts: list[int],
    price_state: PriceState,
    divergence: bool,
    crossed_threshold: bool,
    price_available: bool,
) -> CotFlowAnalysis:
    cur_l, cur_s = longs[-1], shorts[-1]
    prev_l = longs[-2] if len(longs) >= 2 else cur_l
    prev_s = shorts[-2] if len(shorts) >= 2 else cur_s
    l4 = longs[-5] if len(longs) >= 5 else longs[0]
    s4 = shorts[-5] if len(shorts) >= 5 else shorts[0]

    decomp = flowmod.decompose_net_position_change(cur_l, cur_s, prev_l, prev_s)
    net = cur_l - cur_s
    prev_net = prev_l - prev_s
    bull = flowmod.calculate_bullish_ratio(cur_l, cur_s)
    prev_bull = flowmod.calculate_bullish_ratio(prev_l, prev_s)
    base = (cur_l + cur_s) / 2

    scores = flowmod.compute_flow_scores(decomp, base)
    zls = flowmod.classify_zero_line_status(net, prev_net, cur_l + cur_s)
    brs = flowmod.classify_bullish_ratio_status(bull, prev_bull)
    align = flowmod.classify_price_cot_alignment(
        price_state, decomp.flow_type, crossed_threshold, divergence, price_available
    )

    return CotFlowAnalysis(
        market_id=market.id,
        report_date=report_date,
        group_name=group_name,
        long_positions=cur_l,
        short_positions=cur_s,
        net_position=net,
        long_change_1w=decomp.long_change,
        short_change_1w=decomp.short_change,
        net_change_1w=decomp.net_change,
        long_change_4w=cur_l - l4,
        short_change_4w=cur_s - s4,
        net_change_4w=net - (l4 - s4),
        bullish_ratio=round(bull, 4),
        bullish_ratio_change_1w=round(bull - prev_bull, 4),
        zero_line_status=zls,
        bullish_ratio_status=brs,
        dominant_flow_type=decomp.flow_type,
        price_cot_alignment=align,
        true_buying_score=scores.true_buying_score,
        true_selling_score=scores.true_selling_score,
        short_covering_score=scores.short_covering_score,
        deleveraging_score=scores.deleveraging_score,
        participation_score=scores.participation_score,
        interpretation=flowmod.FLOW_TYPE_READS[decomp.flow_type],
    )


def analyze_market(
    market: Market,
    observations: list[CotObservation],
    price_change_4w: Optional[float] = None,
    price_change_12w: Optional[float] = None,
) -> tuple[CotIndicators, list[CotFlowAnalysis], CotRegime, MarketNarrative]:
    by_group: dict[str, dict] = defaultdict(dict)
    for o in observations:
        by_group[o.group_name][o.report_date] = (o.long_positions, o.short_positions)

    dates = sorted({o.report_date for o in observations})
    report_date = dates[-1]
    members = composite_members(market)

    comp_long: list[int] = []
    comp_short: list[int] = []
    for d in dates:
        comp_long.append(sum(by_group[g].get(d, (0, 0))[0] for g in members))
        comp_short.append(sum(by_group[g].get(d, (0, 0))[1] for g in members))

    net_series = [l - s for l, s in zip(comp_long, comp_short)]
    n = len(net_series)
    current_net = net_series[-1]
    net_4w_ago = net_series[-5] if n >= 5 else net_series[0]
    prev_net = net_series[-2] if n >= 2 else current_net

    percentile_52 = percentile_rank(current_net, net_series[-52:])
    percentile_156 = percentile_rank(current_net, net_series[-156:])
    percentile_260 = percentile_rank(current_net, net_series)
    z = zscore(current_net, net_series)

    price_available = price_change_4w is not None
    price_state = PriceState.RANGE
    if price_available:
        if price_change_4w > 3:
            price_state = PriceState.BREAKOUT_UP
        elif price_change_4w < -3:
            price_state = PriceState.BREAKOUT_DOWN
    divergence = detect_divergence(current_net - net_4w_ago, price_change_4w)
    crossed = abs(z) > 1.2

    def build(group_name: str, longs: list[int], shorts: list[int]) -> CotFlowAnalysis:
        return _build_flow(
            market, report_date, group_name, longs, shorts, price_state, divergence,
            crossed, price_available,
        )

    composite = build(composite_group(market), comp_long, comp_short)
    member_flows = [
        build(g, [by_group[g].get(d, (0, 0))[0] for d in dates],
              [by_group[g].get(d, (0, 0))[1] for d in dates])
        for g in members
    ]
    flows = [composite] + member_flows

    data_quality = data_quality_score(
        observed_groups=len([g for g in by_group if by_group[g]]),
        expected_groups=4,
        history_weeks=n,
        price_available=price_available,
    )
    regime_key = classify_regime(percentile_260, z, composite.dominant_flow_type, divergence)
    trapped = trapped_side_for(regime_key, current_net)
    confidence = _confidence(z, data_quality, price_available)
    warnings = build_data_warnings(price_available, data_quality, n, market.family.value)

    price_status = "available" if price_available else "not_configured"

    indicators = CotIndicators(
        market_id=market.id,
        report_date=report_date,
        net_position=current_net,
        net_position_change=current_net - prev_net,
        percentile_52w=percentile_52,
        percentile_156w=percentile_156,
        percentile_260w=percentile_260,
        zscore=z,
        weeks_in_regime=1,
        price_change_4w=price_change_4w,
        price_change_12w=price_change_12w,
        divergence_flag=divergence,
        crowding_score=crowding_score(percentile_260, z),
        data_quality_score=data_quality,
        price_data_status=price_status,
        institutional_bullish_ratio=composite.bullish_ratio,
        institutional_bullish_ratio_change=composite.bullish_ratio_change_1w,
        zero_line_cross=composite.zero_line_status,
        fifty_percent_cross=composite.bullish_ratio_status,
        dominant_flow_type=composite.dominant_flow_type,
        price_cot_alignment=composite.price_cot_alignment,
    )

    regime = CotRegime(
        market_id=market.id,
        report_date=report_date,
        regime=regime_key,
        confidence=confidence,
        trapped_side=trapped,
        dominant_risk=RISK_BY_REGIME[regime_key],
        summary=f"{market.name} : régime de positionnement « {regime_key.value.replace('_', ' ')} ».",
        analyst_note="",
        data_warnings=warnings,
    )
    regime.analyst_note = build_analyst_note(regime, indicators)

    narrative = generate_market_narrative(market, indicators, regime, composite)

    return indicators, flows, regime, narrative
