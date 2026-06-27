from positio_pipeline.models import DominantFlowType, RegimeKey
from positio_pipeline.regimes import (
    REGIMES,
    RISK_BY_REGIME,
    classify_regime,
    trapped_side_for,
)


def test_divergence_takes_priority():
    assert classify_regime(50, 0, DominantFlowType.TRUE_BUYING, True) == RegimeKey.DIVERGENT


def test_crowded_longs_at_high_percentile():
    assert classify_regime(90, 0.5, DominantFlowType.TRUE_BUYING, False) == RegimeKey.CROWDED_LONGS


def test_crowded_shorts_at_low_percentile():
    assert classify_regime(10, -0.5, DominantFlowType.TRUE_SELLING, False) == RegimeKey.CROWDED_SHORTS


def test_flow_maps_to_regime():
    assert classify_regime(50, 0, DominantFlowType.SHORT_COVERING, False) == RegimeKey.SHORT_COVERING
    assert classify_regime(50, 0, DominantFlowType.DELEVERAGING, False) == RegimeKey.LONG_UNWIND


def test_trapped_side():
    assert trapped_side_for(RegimeKey.CROWDED_LONGS, 100) == "longs"
    assert trapped_side_for(RegimeKey.CROWDED_SHORTS, -100) == "shorts"
    assert trapped_side_for(RegimeKey.BALANCED, 0) == "none"


def test_every_regime_has_definition_and_risk():
    for key in RegimeKey:
        assert key in REGIMES
        assert key in RISK_BY_REGIME
        assert REGIMES[key].pedagogy
