from positio_pipeline.analysis import analyze_market
from positio_pipeline.markets import MARKETS, MARKETS_BY_ID
from positio_pipeline.mock import HISTORY_WEEKS, generate_history


def test_mock_history_is_deterministic():
    market = MARKETS_BY_ID["sp500"]
    a = generate_history(market)
    b = generate_history(market)
    assert len(a) == len(b)
    assert all(
        (x.report_date, x.group_name, x.long_positions, x.short_positions)
        == (y.report_date, y.group_name, y.long_positions, y.short_positions)
        for x, y in zip(a, b)
    )


def test_mock_history_covers_all_weeks_and_groups():
    market = MARKETS_BY_ID["eur-usd"]
    obs = generate_history(market)
    dates = {o.report_date for o in obs}
    groups = {o.group_name for o in obs}
    assert len(dates) == HISTORY_WEEKS
    assert len(groups) == 4  # 4 component groups per market


def test_analyze_runs_for_every_market():
    for market in MARKETS:
        obs = generate_history(market)
        indicators, flows, regime, narrative = analyze_market(market, obs)
        assert indicators.market_id == market.id
        assert flows and flows[0].market_id == market.id
        assert regime.regime is not None
        assert narrative.summary


def test_analyze_is_idempotent():
    market = MARKETS_BY_ID["wti"]
    obs = generate_history(market)
    r1 = analyze_market(market, obs)[0]
    r2 = analyze_market(market, obs)[0]
    assert r1.net_position == r2.net_position
    assert r1.percentile_260w == r2.percentile_260w
    assert r1.dominant_flow_type == r2.dominant_flow_type
