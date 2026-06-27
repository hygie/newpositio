from positio_pipeline.flow import (
    calculate_bullish_ratio,
    classify_bullish_ratio_status,
    classify_dominant_flow_type,
    classify_price_cot_alignment,
    classify_zero_line_status,
    compute_flow_scores,
    decompose_net_position_change,
)
from positio_pipeline.models import (
    BullishRatioStatus,
    DominantFlowType,
    PriceCotAlignment,
    PriceState,
    ZeroLineStatus,
)


def test_bullish_ratio_no_positions():
    assert calculate_bullish_ratio(0, 0) == 0.5


def test_bullish_ratio_basic():
    assert abs(calculate_bullish_ratio(60, 40) - 0.6) < 1e-9


def test_zero_line_cross_above():
    assert classify_zero_line_status(100, -50) == ZeroLineStatus.CROSSING_ABOVE_ZERO


def test_zero_line_cross_below():
    assert classify_zero_line_status(-100, 50) == ZeroLineStatus.CROSSING_BELOW_ZERO


def test_zero_line_near_zero():
    assert classify_zero_line_status(10, 12, 10000) == ZeroLineStatus.NEAR_ZERO


def test_bullish_ratio_status_cross_above():
    assert classify_bullish_ratio_status(0.52, 0.48) == BullishRatioStatus.CROSS_ABOVE_50


def test_bullish_ratio_status_sellers():
    assert classify_bullish_ratio_status(0.40, 0.41) == BullishRatioStatus.SELLERS_DOMINANT


def test_flow_table():
    assert classify_dominant_flow_type("up", "down") == DominantFlowType.TRUE_BUYING
    assert classify_dominant_flow_type("flat", "down") == DominantFlowType.SHORT_COVERING
    assert classify_dominant_flow_type("down", "up") == DominantFlowType.TRUE_SELLING
    assert classify_dominant_flow_type("down", "flat") == DominantFlowType.DELEVERAGING
    assert classify_dominant_flow_type("up", "up") == DominantFlowType.DIVIDED_MARKET
    assert classify_dominant_flow_type("down", "down") == DominantFlowType.REDUCED_PARTICIPATION


def test_decompose_true_buying():
    d = decompose_net_position_change(12000, 8000, 10000, 9000)
    assert d.long_change == 2000
    assert d.short_change == -1000
    assert d.net_change == 3000
    assert d.flow_type == DominantFlowType.TRUE_BUYING


def test_decompose_short_covering():
    d = decompose_net_position_change(10050, 7000, 10000, 9000)
    assert d.flow_type == DominantFlowType.SHORT_COVERING


def test_flow_scores_bounds():
    d = decompose_net_position_change(12000, 8000, 10000, 9000)
    s = compute_flow_scores(d, 10000)
    for v in (
        s.true_buying_score, s.true_selling_score, s.short_covering_score,
        s.deleveraging_score, s.participation_score,
    ):
        assert 0 <= v <= 100


def test_alignment_breakout_confirmed():
    assert (
        classify_price_cot_alignment(
            PriceState.BREAKOUT_UP, DominantFlowType.TRUE_BUYING, True, False, True
        )
        == PriceCotAlignment.BREAKOUT_CONFIRMED
    )


def test_alignment_without_participation():
    assert (
        classify_price_cot_alignment(
            PriceState.BREAKOUT_UP, DominantFlowType.SHORT_COVERING, False, False, True
        )
        == PriceCotAlignment.BREAKOUT_WITHOUT_PARTICIPATION
    )


def test_alignment_incomplete_without_price():
    assert (
        classify_price_cot_alignment(
            PriceState.RANGE, DominantFlowType.TRUE_BUYING, True, False, False
        )
        == PriceCotAlignment.INCOMPLETE
    )
